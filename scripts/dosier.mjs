import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
const root=resolve('docs');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.woff2':'font/woff2','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));
 try{
   if(!file.startsWith(root+sep))throw Error();
   const bytes=await readFile(file);
   res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});
   res.end(bytes);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const url='http://127.0.0.1:'+server.address().port+'/';
 const dir='documentacion/presupuesto/';
 const base=process.argv[2];
 if(base)assert.match(base,/^https:\/\/[a-z0-9.-]+\/[a-z0-9_/-]*\/$/i);
 const {mkdir,writeFile}=await import('node:fs/promises');
 await mkdir(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1180,height:855},deviceScaleFactor:1.6});
 await page.goto(url);
 await page.addStyleTag({content:'#stage > :not(canvas){visibility:hidden!important}'});
 const images={};
 for(const k of ['to-be','as-is']){
  if(k==='as-is')await page.click('[data-key=as-is]');
  await page.waitForSelector('[data-key="'+k+'"][aria-pressed=true]');
  await page.waitForSelector('#load[hidden]',{state:'attached'});
  await page.waitForTimeout(750);
  const bytes=await page.locator('#scene').screenshot({type:'jpeg',quality:94});
  images[k]='data:image/jpeg;base64,'+bytes.toString('base64');
 }
 const links=base?'<a href="'+base+'index.html?vista=compare">Comparar en 3D</a> · <a href="'+base+'index.html?vista=catalogo">Catálogo técnico</a> · <a href="'+base+'presupuesto.html">Solicitud completa</a>':'Podemos facilitar los modelos 3D y coordinar una visita a la instalación.';
 const html=(await readFile('scripts/dosier.html','utf8')).replaceAll('@actual',images['as-is']).replaceAll('@propuesta',images['to-be']).replaceAll('@links',links).replace('@font','data:font/woff2;base64,'+(await readFile('docs/lib/inter.woff2')).toString('base64'));
 const pdfPage=await browser.newPage();
 await pdfPage.setContent(html);
 await pdfPage.evaluate(()=>document.fonts.ready);
 const pdf=await pdfPage.pdf({preferCSSPageSize:true,printBackground:true});
 assert.equal(pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length,2);
 await writeFile(dir+'Cloracion-salina.pdf',pdf);
 const mail=(await readFile('scripts/correo.txt','utf8')).replace('@web',base?'Podéis consultar la solicitud y comparar los modelos 3D aquí\n'+base+'presupuesto.html':'También puedo facilitaros los modelos 3D para revisar el espacio disponible.');
 await writeFile(dir+'Correo-proveedores.txt',mail);
}finally{await browser?.close();server.close()}

