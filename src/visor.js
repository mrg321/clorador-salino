import {setup,family} from './catalogo.js';
import {ClipboardList,BookOpen} from 'lucide';
import {comparison,names} from './comparar.js';
import {Columns2,Palette} from 'lucide';
import {createLayers} from './capas.js';
import {createMeter} from './medir.js';
import {List,Layers,Ruler,Undo2,Trash2} from 'lucide';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {createElement,Waves,CircleHelp,Maximize,Minimize,PanelLeftOpen,PanelLeftClose,
 Search,MousePointer2,Plus,Minus,RotateCcw,X,Scan,Box,Grid2x2,PanelTop,PanelRight,
 ChevronRight,BrickWall,Cog,Route,SlidersHorizontal,Zap,FlaskConical,Droplets,Cable,Tag,MoveRight} from 'lucide';

const $=id=>document.getElementById(id);
const icons={ClipboardList,BookOpen,Columns2,Palette,List,Layers,Ruler,Undo2,Trash2,Waves,CircleHelp,Maximize,PanelLeftOpen,PanelLeftClose,Search,MousePointer2,Plus,Minus,RotateCcw,X,Scan,Box,Grid2x2,PanelTop,PanelRight};
document.querySelectorAll('[data-icon]').forEach(i=>i.replaceWith(createElement(icons[i.dataset.icon])));
const groups={
 equipos:['Equipos',Cog],hidraulica:['Tuberías',Route],valvulas:['Válvulas y racores',SlidersHorizontal],
 electrolisis:['Electrólisis salina',Zap],analisis:['Análisis de agua',FlaskConical],
 dosificacion:['Dosificación de pH',Droplets],electricidad:['Electricidad',Cable],
 arqueta:['Arqueta y repisa',BrickWall],flujo:['Sentido del agua',MoveRight],etiquetas:['Rótulos',Tag]
};
const canvas=$('scene'),stage=$('stage'),mobile=matchMedia('(max-width:880px)');
let version='to-be', catalog, model, selected, groupsById, entries=[], renderer, controls, raf, preset='iso';
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,40);
const center=new T.Vector3(.47,.37,-.55);
const views={iso:[.66,1.13,1.42],front:[0,0,1],side:[1,0,0],top:[0,1,.00001]};
const draco=new DRACOLoader().setDecoderPath('./lib/draco/').setWorkerLimit(3);
const loader=new GLTFLoader().setDRACOLoader(draco);
const cache=new Map();
function togglePanel(show){
 $('panel').hidden=!show;
 $('openpanel').hidden=show;
}
togglePanel(!mobile.matches);
mobile.onchange=()=>togglePanel(!mobile.matches);
$('openpanel').onclick=()=>togglePanel(true);
$('closepanel').onclick=()=>togglePanel(false);
$('help').onclick=()=>$('guide').showModal();
$('dismiss').onclick=()=>$('guide').close();
$('full').onclick=async()=>{
 try{
   if(document.fullscreenElement) await document.exitFullscreen();
   else if(document.fullscreenEnabled) await document.documentElement.requestFullscreen();
   else {document.body.classList.toggle('compact');togglePanel(false);syncFull();}
 }catch{document.body.classList.toggle('compact');togglePanel(false);syncFull();}
};
function syncFull(){
 const full=!!document.fullscreenElement||document.body.classList.contains('compact');
 $('full').replaceChildren(createElement(full?Minimize:Maximize));
 $('full').title=full?'Salir de pantalla completa':'Pantalla completa';
 $('full').setAttribute('aria-label',$('full').title);
}
document.onfullscreenchange=syncFull;
let roots=[],split=false,paneWidth=0,paneHeight=0;
const compare=comparison(()=>{
 pick(null);
 for(const e of entries)layers.apply(e);
 listing();render();
});
const meter=createMeter(render,()=>pick(null));
const layers=createLayers({groups,comparison:compare,resetSelection:()=>pick(null),onHide:meter.hide,select:pick,
 redraw:()=>{if(renderer)renderer.shadowMap.needsUpdate=true;render()}});
function project(coords){
 const p=new T.Vector3(...coords).project(camera);
 return [(p.x+1)*stage.clientWidth/2,(1-p.y)*stage.clientHeight/2];
}
function render(){
 if(raf||!renderer)return;
 raf=requestAnimationFrame(()=>{
   raf=0;
   if(split)compare.draw(renderer,scene,camera,roots,ghost);
   else renderer.render(scene,camera);
   layers.position(project,selected,stage.clientWidth,stage.clientHeight);
   meter.draw(project);
   const inv=camera.quaternion.clone().invert();
   $('axes').innerHTML=[['X',1,0,0,'#c55652'],['Y',0,0,-1,'#32886b'],['Z',0,1,0,'#3b77b6']].map(([label,x,y,z,c])=>{
     const v=new T.Vector3(x,y,z).applyQuaternion(inv);
     const px=v.x*32,py=-v.y*32;
     return Math.hypot(px,py)<2?'':'<g><line x2="'+px+'" y2="'+py+'" stroke="'+c+'" stroke-width="2"/><circle cx="'+px+'" cy="'+py+'" r="9" fill="'+c+'"/><text x="'+px+'" y="'+(py+3.6)+'" fill="white" text-anchor="middle" font-size="10" font-weight="650">'+label+'</text></g>';
   }).join('')+'<circle r="3" fill="#68818e"/>';
 });
}
function frame(box,margin=1){
 const inv=camera.quaternion.clone().invert();
 const b=new T.Box3();
 for(let i=0;i<8;i++){
   const v=new T.Vector3(...['x','y','z'].map((k,j)=>box[i&(1<<j)?'max':'min'][k]));
   b.expandByPoint(v.sub(controls.target).applyQuaternion(inv));
 }
 const w=paneWidth,h=paneHeight;
 const size=b.getSize(new T.Vector3());
 camera.zoom=T.MathUtils.clamp(Math.min((w-65)/size.x,Math.max(h*.55,h-110)/size.y)*2/h*margin,.18,25);
 camera.updateProjectionMatrix();render();
}
function mark(name){
 preset=name;
 document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.view===name));
}
function view(name){
 if(!controls)return;
 mark(name);
 controls.target.copy(center);
 camera.position.copy(center).addScaledVector(new T.Vector3(...views[name]).normalize(),4);
 controls.update();
 const box=new T.Box3(new T.Vector3(-.07,-.08,-1.185),new T.Vector3(1.09,.86,.07));
 // Fit the projected geometry instead of the corners above the open side.
 if(model){
   const proj=new T.Box3(),inv=camera.quaternion.clone().invert();
   for(const e of entries){
     if(e.row.sistema==='etiquetas')continue;
     for(const row of e.rows){
     const [a,b]=row.limites_mm;
     for(let i=0;i<8;i++){
       proj.expandByPoint(new T.Vector3((i&1?b:a)[0],(i&2?b:a)[2],-(i&4?b:a)[1]).multiplyScalar(.001).sub(center).applyQuaternion(inv));
     }
   }
   }
   const shift=proj.getCenter(new T.Vector3());shift.z=0;shift.applyQuaternion(camera.quaternion);
   controls.target.add(shift);camera.position.add(shift);
   const w=paneWidth,h=paneHeight,s=proj.getSize(new T.Vector3());
   camera.zoom=split?Math.min((w-42)/s.x,(h-18)/s.y)*2/h:Math.min((w-(w<600?28:100))/s.x,Math.max(h*.54,h-(h<460?85:144))/s.y)*2/h;
   camera.updateProjectionMatrix();controls.update();render();
 }else frame(box);
}
let previousFit;
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 [paneWidth,paneHeight]=split?compare.layout(w,h):[w,h];
 const fit=split?Math.min((paneWidth-42)/paneHeight,1-18/paneHeight):Math.min((w-(w<600?28:100))/h,Math.max(.54,1-(h<460?85:144)/h));
 if(!preset&&previousFit)camera.zoom=T.MathUtils.clamp(camera.zoom*fit/previousFit,.18,25);
 previousFit=fit;
 renderer.setSize(w,h,false);
 camera.left=-paneWidth/paneHeight;camera.right=paneWidth/paneHeight;
 controls.panSpeed=h/paneHeight;
 if(split)camera.clearViewOffset();
 else
 camera.setViewOffset(w,h,0,h<460?17:12,w,h);
 camera.updateProjectionMatrix();
 if(preset)view(preset);
 render();
}
function zoom(f){
 if(!controls)return;
 mark(null);camera.zoom=T.MathUtils.clamp(camera.zoom*f,.18,25);
 camera.updateProjectionMatrix();controls.update();render();
}
function init(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 scene.add(new T.HemisphereLight(0xf4faff,0xdbe3e9,1.65));
 const key=new T.DirectionalLight(0xfff8eb,2.1);
 key.position.set(2.6,5,1.6);key.target.position.copy(center);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:1,far:10});
 key.shadow.normalBias=.0011;key.shadow.bias=-.00015;key.shadow.radius=3;
 scene.add(key,key.target);
 const fill=new T.DirectionalLight(0xe4f6ff,.83);fill.position.set(-2,2,-3);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({opacity:.085}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.081;floor.receiveShadow=true;floor.name='contact-shadow';scene.add(floor);
 controls=new OrbitControls(camera,canvas);
 controls.minZoom=.18;controls.maxZoom=25;controls.zoomSpeed=1.15;
 controls.addEventListener('change',render);
 canvas.addEventListener('wheel',()=>mark(null),{passive:true});
 canvas.addEventListener('pointermove',e=>{if(e.buttons&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){mark(null);down=null;}});
 new ResizeObserver(resize).observe(stage);resize();
}
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function listing(){
 const q=normal($('query').value.trim()), list=$('list');
 list.replaceChildren();let total=0;
 for(const [system,[label,icon]] of Object.entries(groups)){
   const found=entries.filter(e=>compare.visible(e)&&e.row.sistema===system&&normal([e.row.nombre,e.row.referencia,e.row.texto,label,names[e.status]].join(' ')).includes(q));
   if(!found.length)continue;
   total+=found.length;
   const btn=document.createElement('button'),sub=document.createElement('div'),num=document.createElement('span');
   btn.className='group';num.textContent=found.length;
   btn.append(createElement(icon),label,num,createElement(ChevronRight));
   sub.hidden=!q;btn.setAttribute('aria-expanded',!sub.hidden);
   btn.onclick=()=>{sub.hidden=!sub.hidden;btn.setAttribute('aria-expanded',!sub.hidden)};
   for(const entry of found){
     const part=document.createElement('button');part.textContent=entry.row.nombre;
     if(split){part.dataset.state=entry.status;part.title=names[entry.status]+' · '+entry.row.nombre;}
     part.className='part';part.dataset.id=entry.id;part.setAttribute('aria-pressed',entry===selected);
     part.onclick=()=>pick(entry);sub.append(part);
   }
   list.append(btn,sub);
 }
 $('count').textContent=total+' elementos';
 if(!total)list.innerHTML='<p class="empty">No se encontraron piezas.</p>';
}
$('query').oninput=listing;
let ghost;
function unclip(){
 if(ghost){
   ghost.removeFromParent();
   ghost.traverse(m=>{if(m.isMesh)m.material.dispose()});
   ghost=null;
 }
 render();
}
function pick(e){
 unclip();
 if(selected){
   for(const m of selected.meshes){m.material.dispose();m.material=m.userData.original;}
   layers.apply(selected);
 }
 selected=null;
 if(e){
   if(meter.active)meter.stop();
   layers.reveal(e);
 }
 selected=e;
 $('sheet').hidden=!e||!family(e.row);
 $('info').hidden=!e;
 if(e){
   if(mobile.matches)togglePanel(false);
   for(const obj of e.objects)obj.visible=e.layer!=='etiquetas';
   $('status').hidden=!split;
   if(split){
     $('status').dataset.state=e.status;
     $('status').textContent=names[e.status]+(e.status==='nuevo'?' · Solo propuesta':e.status==='retirado'?' · Solo estado actual':' · Ambas versiones');
   }
   for(const m of e.meshes){
     m.userData.original=m.material;m.material=m.material.clone();
     m.material.color.setHex(split?0x1673ff:0x00bcae);m.material.emissive.setHex(split?0x002f98:0x006f69);
     m.material.opacity=1;m.material.transparent=false;
   }
   $('system').textContent=groups[e.row.sistema][0];$('name').textContent=e.row.nombre;
   $('ref').textContent=e.change?.nota||(split&&e.change.cambioMaterialVisual?'Material visual diferente':e.row.referencia?'Referencia '+e.row.referencia:(e.row.texto||''));
 }
 document.querySelectorAll('.part').forEach(p=>p.setAttribute('aria-pressed',p.dataset.id===e?.id));
 render();
}
$('clear').onclick=()=>pick(null);
$('focus').onclick=()=>{
 if(!selected)return;
 unclip();
 mark(null);
 const b=new T.Box3();
 for(const obj of selected.objects)b.expandByObject(obj,true);
 const c=b.getCenter(new T.Vector3());
 camera.position.add(c.clone().sub(controls.target));controls.target.copy(c);controls.update();frame(b,.53);
 // A translucent silhouette marks the portion hidden by other equipment.
 ghost=new T.Group();
 for(const m of selected.meshes){
   const outline=new T.Mesh(m.geometry,new T.MeshBasicMaterial({
     color:split?0x166aff:0x00d7c6,transparent:true,opacity:.38,depthWrite:false,depthFunc:T.GreaterDepth
   }));
   outline.matrixAutoUpdate=false;outline.matrix.copy(m.matrixWorld);
   outline.userData.side=m.userData.side;outline.renderOrder=99;ghost.add(outline);
 }
 scene.add(ghost);render();
};
$('plus').onclick=()=>zoom(1.25);$('minus').onclick=()=>zoom(.8);
$('reset').onclick=()=>{unclip();pick(null);view('iso')};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{unclip();view(b.dataset.view)});
const params=new URLSearchParams(location.search);
const proposalButtons=document.querySelectorAll('[data-proposal]');
let proposal=params.get('propuesta')==='salttek'?'salttek':'to-be';
let request=0;
async function load(key){
 if(key==='salttek'||key==='to-be')proposal=key;
 const seq=++request;
 $('load').hidden=false;$('retry').hidden=true;$('message').textContent='Cargando modelo…';
 $('load').firstElementChild.hidden=false;
 try{
   if(!renderer)init();
   if(!catalog){
     const res=await fetch('./datos/componentes.json?v=compare2');if(!res.ok)throw Error(res.status);
     catalog=await res.json();
   }
   const keys=key==='compare'?['as-is',proposal]:[key];
   const loaded=await Promise.all(keys.map(k=>{
     if(!cache.has(k))cache.set(k,loader.loadAsync('./'+catalog.modelos[k].archivo)
       .catch(err=>{cache.delete(k);throw err}));
     return cache.get(k);
   }));
   if(seq!==request)return;
   meter.stop();pick(null);unclip();
   for(const root of roots)scene.remove(root);
   for(const btn of proposalButtons)btn.setAttribute('aria-pressed',btn.dataset.proposal===proposal);
   version=key;split=key==='compare';roots=loaded.map(g=>g.scene);
   model=roots[0];scene.add(...roots);
   groupsById=new Map();
   const byId=new Map();
   roots.forEach((root,side)=>root.traverse(o=>{
     const id=o.userData.id;if(!id)return;
     const item=catalog.piezas[id],row=item[keys[side]];
     o.visible=false;
     if(split&&['etiquetas','flujo'].includes(row.sistema))return;
     const entry=byId.get(id)??{id,row,obj:o,meshes:[],objects:[],rows:[],change:item.comparaciones[keys[1]??key],status:split?item.comparaciones[keys[1]].estado:null};
     entry.objects.push(o);entry.rows.push(row);
     o.traverse(m=>{if(m.isMesh){
       m.userData.side=side;
       entry.meshes.push(m);groupsById.set(m,entry);
       m.receiveShadow=!split;
     }});
     byId.set(id,entry);
   }));
   entries=[...byId.values()];
   compare.mount(split,entries);
   renderer.shadowMap.enabled=!split;
   scene.getObjectByName('contact-shadow').visible=!split;
   if(mobile.matches)togglePanel(false);
   entries.sort((a,b)=>a.row.nombre.localeCompare(b.row.nombre,'es',{numeric:true}));
   layers.mount(entries);$('query').value='';listing();
   document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.key));
   renderer.shadowMap.needsUpdate=true;
   resize();render();$('load').hidden=true;
 }catch(err){
   console.error(err);cache.delete(key);if(seq!==request)return;
   $('load').firstElementChild.hidden=true;
   $('message').textContent=renderer?'No se pudo cargar el modelo.':'Activa WebGL 2 para ver el modelo.';
   $('retry').hidden=false;$('retry').onclick=()=>load(key);
 }
}
document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>load(b.dataset.key));
const ray=new T.Raycaster();let down;
canvas.onpointerdown=e=>{
 if(mobile.matches)togglePanel(false);
 if(!e.isPrimary||e.button!==0)mark(null);
 down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;
};
canvas.onpointerup=e=>{
 if(!down||!model||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
 const r=canvas.getBoundingClientRect();
 const x=e.clientX-r.left,y=e.clientY-r.top;
 const local=split?compare.pointer(x,y):{side:0,x:2*x/r.width-1,y:1-2*y/r.height};
 if(!local){down=null;return}
 ray.setFromCamera(new T.Vector2(local.x,local.y),camera);
 ray.near=camera.near;
 const hit=ray.intersectObject(roots[local.side],true).find(h=>{
   const e=groupsById.get(h.object);
   return layers.interactive(e)&&(!meter.active||e.layer!=='flujo');
 });
 if(meter.active){down=null;meter.add(hit,hit&&groupsById.get(hit.object));return}
 unclip();pick(hit?groupsById.get(hit.object):null);down=null;
};
document.addEventListener('keydown',e=>{
 if($('catalogue').open||$('guide').open||['INPUT','SELECT'].includes(e.target.tagName)||!model)return;
 const k=e.key;
 if(k==='Escape'){meter.stop();unclip();pick(null);if(mobile.matches)togglePanel(false)}
 if(k.toLowerCase()==='r')$('reset').click();
 if(k==='+'||k==='=')zoom(1.25);
 if(k==='-')zoom(.8);
 if(k.startsWith('Arrow')){
   e.preventDefault();mark(null);
   const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
   s.theta+=k==='ArrowRight'?.12:k==='ArrowLeft'?-.12:0;
   s.phi+=k==='ArrowDown'?.12:k==='ArrowUp'?-.12:0;
   s.phi=T.MathUtils.clamp(s.phi,.00001,Math.PI-.00001);
   camera.position.setFromSpherical(s).add(controls.target);controls.update();
 }
});
const openSheet=setup(async()=>catalog||await (await fetch('./datos/componentes.json?v=compare2')).json(),async(key,id)=>{
 if(version!==key)await load(key);
 const entry=entries.find(e=>e.id===id);
 if(version===key&&entry){pick(entry);$('focus').click()}
});
$('sheet').onclick=()=>openSheet(selected.id);
for(const btn of proposalButtons)btn.onclick=()=>{
 proposal=btn.dataset.proposal;
 load('compare');
};
const vista=params.get('vista');
if(vista==='catalogo')openSheet();
load(['compare','salttek','as-is'].includes(vista)?vista:version);
