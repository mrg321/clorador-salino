import * as T from 'three';
const $=id=>document.getElementById(id);
const colors={conservado:0x9cadb6,nuevo:0x0baa6a,modificado:0xff9015,retirado:0xeb3447};
export const names={conservado:'Conservado',nuevo:'Nuevo',modificado:'Modificado',retirado:'Retirado'};

export function comparison(refresh){
 const materials=new WeakMap(),off=new Set();
 const filters=[...document.querySelectorAll('[data-filter]')];
 let colored=true,rects=[];
 function material(base,status){
   if(!colored||!status)return base;
   if(!materials.has(base))materials.set(base,{});
   const variants=materials.get(base);
   if(!variants[status]){
     const m=base.clone();
     m.color.setHex(colors[status]);m.metalness=.05;m.roughness=.66;
     if(status!=='conservado')m.emissive.setHex(colors[status]).multiplyScalar(.09);
     variants[status]=m;
   }
   return variants[status];
 }
 function sync(){
   for(const btn of filters){
     const key=btn.dataset.filter;
     btn.setAttribute('aria-pressed',!off.has(key));
     btn.title=(off.has(key)?'Mostrar ':'Ocultar ')+btn.firstChild.textContent.trim().toLowerCase();
   }
   $('palette').setAttribute('aria-pressed',colored);
   $('palette').title=colored?'Ver colores originales':'Colorear por estado';
   $('palette').setAttribute('aria-label',$('palette').title);
 }
 for(const btn of filters)btn.onclick=()=>{
   const state=btn.dataset.filter;
   if(off.has(state))off.delete(state);
   else if(off.size===3)off.clear();
   else off.add(state);
   sync();refresh();
 };
 $('palette').onclick=()=>{colored=!colored;sync();refresh()};
 function mount(active,items){
   $('comparison').hidden=!active;
   $('stage').classList.toggle('comparing',active);
   off.clear();colored=true;
   if(!active)return;
   for(const btn of filters)btn.querySelector('b').textContent=items.filter(e=>e.status===btn.dataset.filter).length;
   sync();
 }
 function layout(w,h){
   const vertical=w<600&&h>w,short=h<=460;
   const top=short?38:w<=670?75:65;
   const bottom=short?51:81;
   const height=h-top-bottom;
   const width=vertical?w:Math.floor(w/2);
   const fullHeight=vertical?Math.floor(height/2):height;
   const plotHeight=Math.max(50,fullHeight-28);
   rects=[0,1].map(i=>{
     const x=vertical?0:i*width,y=top+(vertical?i*fullHeight:0);
     const title=$(i?'after':'before');
     title.style.left=x+width/2+'px';title.style.top=y+2+'px';
     return {x,y:y+28,w:width,h:plotHeight};
   });
   Object.assign($('divide').style,vertical?
    {left:'5%',width:'90%',height:'1px',top:top+fullHeight-2+'px'}:
    {top:top+'px',height:height+'px',width:'1px',left:width+'px'});
   return [width,plotHeight];
 }
 function draw(renderer,scene,camera,roots,ghost){
   const w=$('stage').clientWidth,h=$('stage').clientHeight;
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.clear();
   renderer.setScissorTest(true);
   rects.forEach(({x,y,w,h:ph},i)=>{
     roots.forEach((root,j)=>root.visible=i===j);
     if(ghost)for(const m of ghost.children)m.visible=m.userData.side===i;
     renderer.setViewport(x,h-y-ph,w,ph);
     renderer.setScissor(x,h-y-ph,w,ph);
     renderer.render(scene,camera);
   });
   roots.forEach(root=>root.visible=true);
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
 }
 function pointer(x,y){
   const i=rects.findIndex(r=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h);
   if(i<0)return null;
   const r=rects[i];
   return {side:i,x:2*(x-r.x)/r.w-1,y:1-2*(y-r.y)/r.h};
 }
 return {material,mount,layout,draw,pointer,visible:e=>!off.has(e.status)};
}
