import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {validateBytes} from 'gltf-validator';
import assert from 'node:assert/strict';
const work='documentacion/mediciones/';
const comparison=JSON.parse(fs.readFileSync(work+'comparacion.json'));
const keys=['as-is','to-be','salttek'];
const data={}, reports={};
for(const key of keys){
  const file=key+'.glb', bin=fs.readFileSync(work+file);
  assert.equal(createHash('sha256').update(bin).digest('hex'),comparison.files[key],'Regenera la comparación de mallas');
  const check=await validateBytes(new Uint8Array(bin),{uri:file,maxIssues:50});
  fs.writeFileSync(work+key+'-gltf.json',JSON.stringify(check,null,2));
  const g=JSON.parse(bin.toString('utf8',20,20+bin.readUInt32LE(12)));
  const rows=JSON.parse(fs.readFileSync(work+key+'.json'));
  const err=JSON.parse(fs.readFileSync(work+key+'-control.json'));
  console.log(key,bin.length,'bytes',check.issues.numErrors,'errores',check.issues.numWarnings,'avisos',Math.max(...Object.values(err)),'mm');
  assert.equal(check.issues.numErrors,0);
  assert.equal(g.nodes.length,Object.keys(rows).length);
  assert.equal(g.nodes.length,Object.keys(err).length);
  assert.ok(Math.max(...Object.values(err))<0.5);
  assert.ok(!JSON.stringify(g).match(/Users[\\/]|file:|[A-Z]:\\\\/i));
  for (const n of g.nodes){
    assert.equal(n.name,n.extras.id);
    assert.equal(rows[n.name].sistema,n.extras.sistema);
    assert.ok(g.meshes[n.mesh].primitives.every(p=>p.material!==undefined));
  }
  data[key]=rows;
  reports[key]={archivo:'modelos/'+file,bytes:bin.length,piezas:g.nodes.length,materiales:g.materials.length,transparentes:g.materials.filter(m=>m.alphaMode==='BLEND').length,errorMaximoMm:Math.max(...Object.values(err))};
}
const a=data['as-is'];
const piezas={},totales={};
// El estado describe el alcance de la reforma. Un cable flexible puede reutilizarse
// con otro recorrido sin sustituir el cuadro, el motor ni el propio cable.
const cableMotor='cable-visible-cuadro-caja-de-bornes';
const extremos=['neoteck-prensaestopas','motor-caja-de-bornes'];
for(const key of keys){
  for(const [id,{firma,...info}] of Object.entries(data[key])){
    (piezas[id]??={comparaciones:{}})[key]=info;
  }
}
for(const proposal of keys.slice(1)){
  const b=data[proposal],counts=totales[proposal]={};
  const mismosExtremos=extremos.every(k=>a[k]&&b[k]&&a[k].firma===b[k].firma);
  for(const id of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()){
    const diff=comparison.results[proposal][id];
    const sameRef=a[id]?.referencia===b[id]?.referencia;
    const sameShape=diff?diff.mm<0.5:a[id]?.firma===b[id]?.firma;
    const reutilizado=id===cableMotor&&mismosExtremos&&sameRef&&a[id]&&b[id]&&!sameShape;
    const estado=!a[id]?'nuevo':!b[id]?'retirado':(sameShape&&sameRef)||reutilizado?'conservado':'modificado';
    counts[estado]=(counts[estado]||0)+1;
    const change=piezas[id].comparaciones[proposal]={estado};
    if(reutilizado)change.nota='Se prevé reutilizar el cable existente. El recorrido cambia para evitar el retorno del clorador. Comprobar la holgura en obra.';
    if(diff&&!diff.sameMaterial)change.cambioMaterialVisual=true;
  }
}
console.log(totales);
for(const k of keys)fs.copyFileSync(work+k+'.glb','docs/modelos/'+k+'.glb');
fs.writeFileSync('docs/datos/componentes.json',JSON.stringify({ejes:'Blender XYZ, mm',modelos:reports,totales,piezas},null,2)+'\n');
