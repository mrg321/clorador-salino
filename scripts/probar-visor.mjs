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
 const errors=[];
 for(const phone of [false,true]){
   const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:840},isMobile:phone,hasTouch:phone});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
   page.setDefaultTimeout(14000);
   const click=async selector=>{const el=page.locator(selector).first();if(phone)await el.tap();else await el.click()};
   const snap=async n=>{await page.waitForTimeout(500);await page.screenshot({path:'documentacion/'+n+'.jpg',quality:90})};
   await page.goto(url);
   await click('#quote');
   await page.waitForSelector('h1');
   assert.match(await page.title(),/Solicitud de presupuesto/);
   assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
   if(!phone){
     const print=await page.pdf({preferCSSPageSize:true});
     assert.equal(print.toString('latin1').match(/\/Type \/Page\b/g)?.length,1);
   }
   await click(phone?'nav a:last-child':'nav a:first-child');
   await page.waitForSelector(phone?'#catalogue[open] #families button':'[data-key=compare][aria-pressed=true]');
   await page.goto(url);
   await page.waitForSelector('#load[hidden]',{state:'attached'});
   assert.equal(await page.locator('#count').textContent(),'575 elementos');
   await snap(phone?'mobile':'desktop');
   await click('[data-key=salttek]');
   await page.waitForSelector('[data-key=salttek][aria-pressed=true]');
   assert.equal(await page.innerText('#count'),'757 elementos');
   await click('[data-key=compare]');
   await page.waitForSelector('[data-key=compare][aria-pressed=true]');
   assert.equal(await page.getAttribute('[data-proposal=salttek]','aria-pressed'),'true');
   const bypass=['bypass-entrada-codo-sobre-la-repisa','entrada-bypass-dosificador-tramo-visible'];
   for(const [proposal,state,count] of [['to-be','conservado','1'],['salttek','conservado','9']]){
     await click('[data-proposal="'+proposal+'"]');
     await page.waitForSelector('[data-proposal="'+proposal+'"][aria-pressed=true]');
     await page.waitForSelector('#load[hidden]',{state:'attached'});
     for(const id of bypass)assert.equal(await page.getAttribute('.part[data-id="'+id+'"]','data-state'),state);
     assert.equal(await page.textContent('[data-filter=modificado] b'),count);
   }
   await click('[data-key=to-be]');
   await page.waitForSelector('[data-key=to-be][aria-pressed=true]');
   await click('#book');
   assert.equal(await page.locator('#families button').count(),20);
   await page.fill('#lookup','05141');
   await click('#families button');
   await snap(phone?'catalogo-movil':'catalogo');
   await click('#detail button');
   assert.match(await page.innerText('#name'),/05141/);
   await click('#sheet');
   assert.match(await page.innerText('#detail'),/PP53/);
   await click('#closeBook');
   await click('[data-key=compare]');
   await page.waitForSelector('[data-key=compare][aria-pressed=true]');
   assert.equal(await page.locator('#count').textContent(),'540 elementos');
   assert.deepEqual(await page.locator('[data-filter] b').allTextContents(),['274','262','1','3']);
   await snap(phone?'comparacion-movil':'comparacion');
   const pin=async (x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y);
   if(phone)await pin(191,344);else await pin(558,458);
   await page.waitForSelector('#status');
   console.log('Actual',await page.locator('#name').textContent());
   await click('#clear');
   if(phone)await pin(191,620);else await pin(1090,458);
   await page.waitForSelector('#status');
   console.log('Propuesta',await page.locator('#name').textContent());
   await click('#clear');
   await click('[data-filter=conservado]');
   assert.equal(await page.locator('#count').textContent(),'266 elementos');
   await click('[data-view=top]');
   await snap(phone?'cambios-movil':'cambios');
   await click('#palette');await click('#palette');
   await click('[data-filter=conservado]');
   if(phone)await click('#openpanel');
   await page.fill('#query','cable visible cuadro');
   await click('.part');
   assert.match(await page.locator('#status').textContent(),/Conservado/);
   assert.match(await page.locator('#ref').textContent(),/reutilizar/);
   await click('#clear');
   if(phone)await click('#openpanel');
   await page.fill('#query','retirado');
   assert.equal(await page.locator('.part').count(),3);
   await click('.part');await click('#focus');
   assert.match(await page.locator('#status').textContent(),/Retirado/);
   await click('#reset');
   await click('[data-key=to-be]');
   await page.waitForSelector('[data-key=to-be][aria-pressed=true]');
   assert.equal(await page.locator('#count').textContent(),'575 elementos');
   if(phone)await page.touchscreen.tap(195,435);else await page.mouse.click(830,410);
   await page.waitForSelector('#info');
   await click('#clear');
   if(phone)await click('#openpanel');
   await click('#layersTab');
   assert.equal(await page.locator('[data-eye]').count(),11);
   await click('[data-fade=paredes]');
   await click('[data-eye=flujo]');
   await click('[data-eye=etiquetas]');
   await click('[data-eye=valvulas]');
   await page.waitForSelector('#labels button:visible');
   await snap(phone?'capas-movil':'capas');
   if(phone)await click('#closepanel');
   await click('#ruler');
   const point=async (x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y);
   if(phone){await point(167,427);await point(225,481)}
   else {await point(775,378);await point(919,434)}
   console.log(await page.locator('#distance').textContent());
   await page.waitForSelector('#overlay text');
   const measured=await page.locator('#distance').textContent();
   assert.match(measured,/^[0-9]+,[0-9] mm$/);
   await click('[data-view=top]');
   await snap(phone?'medicion-movil':'medicion');
   assert.equal(await page.locator('#distance').textContent(),measured);
   await click('#undo');assert.match(await page.locator('#distance').textContent(),/segundo/);
   await click('#erase');assert.equal(await page.locator('#overlay circle').count(),0);
   if(!phone){
     // In plan, the 1254.234 mm extent spans 622 px at this viewport.
     await page.evaluate(()=>{
       for(const el of document.querySelectorAll('[data-eye][aria-pressed=true]'))
         if(el.dataset.eye!=='arqueta')el.click();
     });
     await point(870,445);await point(970,445);
     const mm=parseFloat((await page.locator('#distance').textContent()).replace(',','.'));
     console.log('Control de escala en el suelo',mm);
     assert.ok(Math.abs(mm-100*1254.234/622)<0.1);
     await click('[data-eye=arqueta]');
     assert.equal(await page.locator('#overlay circle').count(),0);
   }
   await click('#stop');await click('#reset');
   if(phone)await click('#openpanel');
   await click('#restore');
   assert.equal(await page.locator('[data-fade=paredes]').getAttribute('aria-pressed'),'false');
   await click('#partsTab');
   await page.fill('#query','05141');
   assert.equal(await page.locator('.part').count(),3);
   await click('.part');await click('#focus');
   await snap(phone?'mobilefocus':'focus');
   await click('#clear');await click('#reset');
   for(const v of ['top','side','front','iso']){
     await click('[data-view='+v+']');
     assert.equal(await page.locator('[data-view='+v+']').getAttribute('aria-pressed'),'true');
   }
   await click('#plus');await click('#minus');
   if(!phone){
     await click('#full');assert.ok(await page.evaluate(()=>!!document.fullscreenElement));await click('#full');
     await page.mouse.move(820,410);await page.mouse.down();await page.mouse.move(965,480,{steps:5});await page.mouse.up();
     assert.equal(await page.locator('#views [aria-pressed=true]').count(),0);
     await page.keyboard.press('r');
   }
   await click('[data-key=as-is]');await page.waitForSelector('[data-key=as-is][aria-pressed=true]');
   assert.equal(await page.locator('#count').textContent(),'307 elementos');
   if(phone)await click('#openpanel');
   await click('#layersTab');
   await click('[data-eye=paredes]');
   if(phone)await click('#closepanel');
   await click('#help');await click('#dismiss');
   await click('[data-key=to-be]');await page.waitForSelector('[data-key=to-be][aria-pressed=true]');
   assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
   console.log(phone?'Móvil OK':'Escritorio OK');await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}

