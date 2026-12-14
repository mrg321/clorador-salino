const $=id=>document.getElementById(id);
const fmt=n=>Math.abs(n*1000).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1,useGrouping:false});
export function createMeter(render,clearSelection){
 let active=false,points=[];
 function refresh(){
   const count=points.length;
   if(!count)$('overlay').replaceChildren();
   $('meter').hidden=!active;$('stage').classList.toggle('measuring',active);
   $('ruler').setAttribute('aria-pressed',active);
   $('undo').disabled=$('erase').disabled=!count;
   $('deltas').textContent='';
   if(count===0||count%2)$('distance').textContent=count?'Marca el segundo punto':'Marca el primer punto';
   else{
     const [a,b]=points.slice(-2).map(p=>p.pos),d=b.clone().sub(a);
     $('distance').textContent=fmt(d.length())+' mm';
     $('deltas').textContent='X '+fmt(d.x)+' · Y '+fmt(d.z)+' · Z '+fmt(d.y);
   }
   render();
 }
 function stop(){
   active=false;points=[];$('overlay').replaceChildren();refresh();
 }
 $('ruler').onclick=()=>{
   if(active)return stop();
   clearSelection();active=true;refresh();
 };
 $('undo').onclick=()=>{points.pop();refresh()};
 $('erase').onclick=()=>{points=[];refresh()};
 $('stop').onclick=stop;
 function hide(layer){
   if(!points.length)return;
   const keep=[];
   for(let i=0;i<points.length;i+=2){
     const pair=points.slice(i,i+2);
     if(!pair.some(p=>p.layer===layer))keep.push(...pair);
   }
   points=keep;refresh();
 }
 function add(hit,entry){
   if(!hit){
     $('distance').textContent='Pulsa sobre una superficie';
     $('deltas').textContent='';return;
   }
   points.push({pos:hit.point.clone(),layer:entry.layer});refresh();
 }
 function draw(project){
   if(!active)return;
   let svg='';
   for(let i=0;i<points.length;i+=2){
     const a=points[i],b=points[i+1];
     const [x,y]=project(a.pos.toArray());
     const dot=(cx,cy)=>'<circle cx="'+cx+'" cy="'+cy+'" r="5" stroke="white" stroke-width="2" fill="#c94d0b"/>';
     if(!b){svg+=dot(x,y);break}
     const [u,v]=project(b.pos.toArray());
     const line='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"';
     svg+=line+' stroke="white" stroke-width="4"/>'+line+' stroke="#c94d0b" stroke-width="2"/>'+dot(x,y)+dot(u,v);
     const label=fmt(a.pos.distanceTo(b.pos))+' mm',w=label.length*8+12;
     svg+='<g transform="translate('+((x+u)/2)+' '+((y+v)/2-20)+')"><rect x="'+(-w/2)+'" y="-13" width="'+w+'" height="25" rx="6" fill="#193545"/><text text-anchor="middle" y="4">'+label+'</text></g>';
   }
   $('overlay').innerHTML=svg;
 }
 return {get active(){return active},draw,stop,add,hide};
}
