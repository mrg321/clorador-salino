import {createElement,Eye,EyeOff,BrickWall} from 'lucide';

const source={
 'emec-rotulo':'analisis','rotulo-portasondas':'analisis','rotulo-bomba-peristaltica':'dosificacion',
 'rotulo-controlador':'electrolisis','rotulo-cuadro':'electricidad','rotulo-bomba':'equipos',
 'rotulo-filtro':'equipos','rotulo-selectora':'equipos','rotulo-dosificador':'equipos',
 'rotulo-lavado':'valvulas','rotulo-fondo':'valvulas','rotulo-skimmer':'valvulas','rotulo-ducha':'valvulas',
 'rotulo-entrada-agua':'valvulas','rotulo-desague':'valvulas','rotulo-desague-en-lavado':'valvulas'
};
const $=id=>document.getElementById(id);
export function createLayers({groups,redraw,resetSelection,onHide,select,comparison}){
 const hidden=new Set(['etiquetas']), faded=new Set(), translucent=new WeakMap();
 const definitions={paredes:['Paredes',BrickWall],...groups,arqueta:['Suelo y repisa',groups.arqueta[1]]};
 let entries=[],labels=[],activeTab=false;
 function tab(layers){
   activeTab=layers;
   $('partsTab').setAttribute('aria-pressed',!layers);
   $('layersTab').setAttribute('aria-pressed',layers);
   $('layers').hidden=!layers;
   for(const el of document.querySelectorAll('#panel .search,#panel .caption,#list,#panel footer'))el.hidden=layers;
   $('panelText').textContent=layers?'Capas':'Componentes';
 }
 $('partsTab').onclick=()=>tab(false);
 $('layersTab').onclick=()=>tab(true);
 function apply(e){
   const fade=faded.has(e.layer);
   for(const obj of e.objects)obj.visible=comparison.visible(e)&&!hidden.has(e.layer)&&e.layer!=='etiquetas';
   for(const m of e.meshes){
     const base=comparison.material(m.userData.base,e.status);
     if(fade&&!translucent.has(base)){
       const mat=base.clone();
       mat.transparent=true;mat.opacity=base.opacity*.2;mat.depthWrite=false;
       translucent.set(base,mat);
     }
     m.material=fade?translucent.get(base):base;
     m.castShadow=!fade&&!base.transparent&&!['etiquetas','flujo'].includes(e.layer);
   }
 }
 function update(key){
   resetSelection();
   for(const e of entries)if(!key||e.layer===key)apply(e);
   if(key&&(hidden.has(key)||faded.has(key)))onHide(key);
   if(!key)onHide('etiquetas');
   for(const row of $('layersList').children){
     const k=row.dataset.layer,off=hidden.has(k),dim=faded.has(k);
     row.classList.toggle('off',off);
     const eye=row.querySelector('[data-eye]'),fade=row.querySelector('[data-fade]');
     eye.replaceChildren(createElement(off?EyeOff:Eye));eye.setAttribute('aria-pressed',!off);
     eye.title=(off?'Mostrar ':'Ocultar ')+definitions[k][0];eye.setAttribute('aria-label',eye.title);
     if(fade){
       fade.disabled=off;fade.setAttribute('aria-pressed',dim);
       fade.title=(dim?'Restaurar opacidad de ':'Atenuar ')+definitions[k][0];fade.setAttribute('aria-label',fade.title);
     }
   }
   redraw();
 }
 $('restore').onclick=()=>{hidden.clear();hidden.add('etiquetas');faded.clear();update()};
 function mount(items){
   entries=items;
   $('layersList').replaceChildren();$('labels').replaceChildren();labels=[];
   for(const e of entries){
     e.layer=e.id.startsWith('pared-')?'paredes':e.row.sistema;
     for(const m of e.meshes)m.userData.base??=m.material;
     if(e.layer==='etiquetas'){
       const btn=document.createElement('button');
       btn.textContent=e.row.texto.replace(/\s+/g,' ');btn.hidden=true;
       btn.onclick=()=>select(e);
       const [p,q]=e.row.limites_mm;
       const xyz=p.map((n,i)=>(n+q[i])/2000);
       labels.push({e,btn,pos:[xyz[0],xyz[2],-xyz[1]]});
       $('labels').append(btn);
     }
   }
   for(const [k,[name,icon]] of Object.entries(definitions)){
     if(!entries.some(e=>e.layer===k))continue;
     const row=document.createElement('div'),label=document.createElement('span');
     row.className='layer';row.dataset.layer=k;label.textContent=name;row.append(createElement(icon),label);
     if(!['etiquetas','flujo'].includes(k)){
       const fade=document.createElement('button');fade.dataset.fade=k;fade.innerHTML='<i class="fade"></i>';
       fade.onclick=()=>{if(faded.has(k))faded.delete(k);else faded.add(k);update(k)};
       row.append(fade);
     }
     const eye=document.createElement('button');eye.dataset.eye=k;
     eye.onclick=()=>{if(hidden.has(k))hidden.delete(k);else hidden.add(k);update(k)};
     row.append(eye);$('layersList').append(row);
   }
   update();tab(activeTab);
 }
 function position(project,selected,width,height){
   const used=[];
   for(const {e,btn,pos} of labels){
     const active=e===selected;
     const [x,y]=project(pos);
     if(((hidden.has('etiquetas')||hidden.has(source[e.id]||'hidraulica'))&&!active)||x<0||x>width||y<0||y>height){btn.hidden=true;continue}
     btn.hidden=false;btn.classList.toggle('active',active);
     const w=btn.offsetWidth,h=btn.offsetHeight;
     const left=Math.round(x-w/2),top=Math.round(y-h/2);
     if(!active&&(left<0||left+w>width||top<0||top+h>height-72||
       used.some(([l,t,r,b])=>left<r+4&&left+w>l-4&&top<b+4&&top+h>t-4))){
       btn.hidden=true;continue;
     }
     used.push([left,top,left+w,top+h]);
     btn.style.transform='translate('+left+'px,'+top+'px)';
     btn.style.zIndex=active?'1':'0';
   }
 }
 function reveal(e){
   if(e.layer==='etiquetas')return;
   if(hidden.has(e.layer)||faded.has(e.layer)){
     hidden.delete(e.layer);faded.delete(e.layer);update(e.layer);
   }
 }
 return {mount,position,apply,reveal,interactive:e=>e&&e.obj.visible&&!faded.has(e.layer)};
}
