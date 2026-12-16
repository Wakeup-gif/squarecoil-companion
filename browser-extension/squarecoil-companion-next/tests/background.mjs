// Offline extension acceptance test. Playwright forces tabs to appear focused,
// so use a private pipe to a new, headless, network-isolated test browser.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,mkdtemp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {setTimeout as wait} from 'node:timers/promises';

const [,chromePath,,,,extensionPath]=process.argv.slice(2);
if(!chromePath)throw Error('Use the same arguments as tests/browser.mjs.');
const extension=extensionPath?resolve(extensionPath):resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fixture=(await readFile(new URL('./project.html',import.meta.url),'utf8'))
  .replace('window.seconds=2460;', 'window.started=Date.now(); window.changes=[]; for(const name of ["visibilitychange","freeze","resume"])document.addEventListener(name,()=>changes.push(name+"-"+document.visibilityState));')
  .replace("setInterval(()=>{document.querySelector('#elapsed')","setInterval(()=>{if(window.still)return;document.querySelector('#elapsed')")
  .replace('++window.seconds*1000','2460000+Date.now()-window.started').replace('},1000);','},150);');
const profile=await mkdtemp(resolve(tmpdir(),'sc-background-test-'));
const chrome=spawn(chromePath,['--headless=new','--user-data-dir='+profile,'--remote-debugging-pipe',
  '--enable-unsafe-extension-debugging','--disable-background-networking','--disable-component-update',
  '--disable-sync','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND','--no-first-run','--no-default-browser-check','about:blank'],
  {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const url='https://app.squarecoil.com/projects/demo',writes=[];
let seq=0,buffer='',session;
const pending=new Map();
function send(method,params={},sessionId){
  return new Promise((yes,no)=>{
    const id=++seq;
    const timeout=setTimeout(()=>no(Error('Timed out: '+method)),9000);
    pending.set(id,m=>{
      clearTimeout(timeout);
      if(m.error)no(Error(method+' '+m.error.message));else yes(m.result);
    });
    chrome.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
}
const page=(method,params)=>send(method,params,session);
chrome.stdio[4].setEncoding('utf8').on('data',part=>{
  buffer+=part;
  let end;
  while((end=buffer.indexOf('\0'))!==-1){
    const msg=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
    if(msg.id){pending.get(msg.id)?.(msg);pending.delete(msg.id)}
    if(msg.method==='Fetch.requestPaused'){
      const {requestId,request}=msg.params;
      if(request.method!=='GET')writes.push(request.method);
      if(request.url===url&&request.method==='GET')
        void page('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from(fixture).toString('base64')});
      else void page('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
    }
  }
});
async function read(expression){
  const answer=await page('Runtime.evaluate',{expression,returnByValue:true});
  if(answer.exceptionDetails)throw Error(answer.exceptionDetails.exception.description);
  return answer.result.value;
}
const root='document.querySelector("#squarecoil-companion-next")?.shadowRoot';
const digits=async()=> (await read(root+'.querySelector(".mini-time span")?.innerText')??'00').split(':').reduce((a,t)=>a*60+Number(t),0);
try{
  await send('Extensions.loadUnpacked',{path:extension});
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  session=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await page('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
  await page('Page.navigate',{url});
  for(let i=0;i<60&&(await digits())<2;i++)await wait(150);
  assert.equal(await read('document.title'),'Fictional project · Companion');
  const {windowId}=await send('Browser.getWindowForTarget',{targetId});
  const from=await digits(),start=Date.now();
  assert.ok(from>=2,'Timer did not start.');
  const bounds=windowState=>send('Browser.setWindowBounds',{windowId,bounds:{windowState}});
  await bounds('minimized');
  await wait(600);
  const minimized=(await send('Browser.getWindowBounds',{windowId})).bounds.windowState;
  const hidden=await read('document.hidden');
  console.log('Headless window:',minimized,'hidden:',hidden);
  assert.equal(minimized,'minimized');
  assert.equal(hidden,true);
  await wait(400);
  await page('Page.setWebLifecycleState',{state:'frozen'});
  await wait(65000);
  await page('Page.setWebLifecycleState',{state:'active'});
  await bounds('normal');
  await send('Target.activateTarget',{targetId});
  await wait(3000);
  const elapsed=(Date.now()-start)/1000,credited=(await digits())-from;
  const transitions=await read('window.changes');
  console.log({transitions,elapsed,credited});
  assert.ok(transitions.includes('visibilitychange-hidden'));
  assert.ok(transitions.includes('freeze-hidden'));
  assert.ok(transitions.includes('visibilitychange-visible'));
  assert.ok(Math.abs(credited-elapsed)<2.1,'Incorrect time after restore');
  assert.equal(await read(root+'.querySelector(".phase").textContent'),'Following');
  // Negative control. Keep the fictional clock stationary through a second
  // suspension. A wall-clock-only implementation would fail this check.
  await read('window.still=true');
  await wait(1300);
  const held=await digits();
  await bounds('minimized');
  await wait(500);
  assert.equal(await read('document.hidden'),true);
  await page('Page.setWebLifecycleState',{state:'frozen'});
  await wait(12000);
  await page('Page.setWebLifecycleState',{state:'active'});
  await bounds('normal');
  await send('Target.activateTarget',{targetId});
  await wait(5800);
  const extra=(await digits())-held;
  console.log('Unconfirmed seconds added:',extra);
  assert.equal(extra,0);
  assert.equal(await read('window.attempts'),0);
  assert.deepEqual(writes,[]);
}finally{
  await send('Browser.close').catch(()=>chrome.kill());
}
