import cards from '../docs/datos/catalogo.json' with {type:'json'};
export function family({nombre:n,sistema:s,referencia:r=''}) {
 if(['flujo','etiquetas'].includes(s))return;
 if(/^PREMIUM PL-20/.test(n))return 'salt-control';
 if(/^Salt-TEK/.test(n))return 'salt-cell';
 if(/^PSD-2/.test(n))return 'psd';
 if(/05141/.test(r)||/^(Microdos · Toma [AB]|SEKO · Inyección) · (Oreja|Tuerca|Perno|Reborde|Rosca|Toma)/.test(n))return 'saddle';
 if(/^(Cepex |0)(?:.*)/.test(r))return 'cepex';
 if(r.startsWith('721'))return 'gf';
 if(/^(Hidroten|Codo)/.test(r))return 'elbow';
 for(const [re,id] of [[/^Ei²/,'control'],[/^Zodiac/,'cell'],[/^SEKO/,'acid'],[/^EMEC/,'sample'],[/^Microdos/,'probe'],[/^(Bomba|Prefiltro|Motor)/,'pump'],[/^(Filtro|Manómetro|Racor .*depósito)/,'sand'],[/^Selectora/,'selector'],[/dosificador/i,'dose']])if(re.test(n))return id;
 return ({valvulas:'valve',electricidad:'power',arqueta:'site'})[s]||'pipes';
}
const $=id=>document.getElementById(id);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function setup(getData,show){
 const dlg=$('catalogue'),list=$('families'),detail=$('detail'),query=$('lookup'),scope=$('scope');
 const keys=['to-be','salttek','as-is'],labels={'as-is':'Estado actual','to-be':'Propuesta Zodiak',salttek:'Propuesta SaltTek'};
 let groups,active,preferred;
 function draw(target){
  const q=norm(query.value.trim());
  list.replaceChildren();
  const matches=groups.filter(c=>(!scope.value||c.items.some(i=>i[scope.value]))&&c.index.includes(q));
  active=matches.find(c=>c.id===target)||matches[0];
  if(!active){list.textContent='Sin resultados. Prueba otra referencia.';detail.replaceChildren();return}
  for(const c of matches){
   const b=document.createElement('button');
   b.innerHTML='<strong>'+c.titulo+'</strong><small>'+c.modelo+'</small>';
   b.setAttribute('aria-pressed',c===active);
   b.onclick=()=>{preferred=null;draw(c.id);dlg.classList.add('reading');$('backList').focus({preventScroll:true})};
   list.append(b);
  }
  const c=active;
  detail.innerHTML='<small>FICHA TÉCNICA</small><h2>'+c.titulo+'</h2><strong>'+c.modelo+'</strong><p>'+c.datos+'</p>'+
   (c.url?'<a target="_blank" rel="noopener noreferrer" href="'+c.url+'">'+c.fuente+' ↗</a>':'')+
   '<section><b>Por confirmar con el proveedor</b><p>'+c.revisar+'</p></section><h3>Piezas en el visor</h3><p>Dimensiones aproximadas en los ejes X × Y × Z del modelo, incluida la inclinación de cada pieza.</p>';
  for(const k of keys){
   const rows=c.items.filter(i=>i[k]);
   if(!rows.length||scope.value&&scope.value!==k)continue;
   rows.sort((a,b)=>Number(!!b[k].referencia)-Number(!!a[k].referencia));
   const div=document.createElement('div');
   div.innerHTML='<label>'+labels[k]+' · '+rows.length+(rows.length===1?' pieza 3D':' piezas 3D')+'<select></select></label><div><span></span><button>Ver en 3D</button></div>';
   const sel=div.querySelector('select');
   rows.forEach(i=>sel.add(new Option(i[k].nombre,i.id)));
   if(rows.some(i=>i.id===preferred))sel.value=preferred;
   sel.onchange=()=>{
    const row=rows.find(i=>i.id===sel.value)[k], [lo,hi]=row.limites_mm;
    div.querySelector('span').textContent=hi.map((x,j)=>Math.round(x-lo[j])).join(' × ')+' mm'+(row.referencia?' · '+row.referencia:'');
   };
   sel.onchange();
   div.querySelector('button').onclick=()=>{dlg.close();show(k,sel.value)};
   detail.append(div);
  }
  detail.scrollTop=0;
 }
 async function open(id){
  dlg.classList.toggle('reading',!!id);dlg.showModal();
  query.value=scope.value='';preferred=id;
  try{
   if(!groups){
    const data=await getData();
    const items=Object.entries(data.piezas).map(([id,i])=>({id,...i,type:family(i['to-be']||i['as-is']||i.salttek)}));
    groups=cards.map(c=>{
     const rows=items.filter(i=>i.type===c.id);
     return {...c,items:rows,index:norm([c.titulo,c.modelo,c.datos,...rows.flatMap(i=>keys.map(k=>i[k]?.nombre))].join(' '))};
    });
   }
   draw(groups.find(c=>c.items.some(i=>i.id===id))?.id);
   list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }catch(err){console.error(err);list.textContent='No se ha podido abrir el inventario.';dlg.classList.remove('reading')}
 }
 $('book').onclick=()=>open();
 $('backList').onclick=()=>dlg.classList.remove('reading');
 $('closeBook').onclick=()=>dlg.close();
 query.oninput=scope.onchange=()=>{preferred=null;draw()};
 return open;
}
