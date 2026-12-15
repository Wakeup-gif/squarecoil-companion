import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

const [playwrightPath,chromePath,evidencePath,refreshPath,editorPath,extensionPath]=process.argv.slice(2);
if(!playwrightPath||!chromePath||!evidencePath)throw Error('Supply Playwright entry, Chrome executable and evidence folder.');
const {chromium}=await import(pathToFileURL(resolve(playwrightPath)));
const extension=extensionPath?resolve(extensionPath):resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fixture=await readFile(new URL('./project.html',import.meta.url),'utf8');
const evidence=resolve(evidencePath);
await mkdir(evidence,{recursive:true});
const profile=await mkdtemp(resolve(tmpdir(),'sc-next-fixture-'));
const launch=()=>chromium.launchPersistentContext(profile,{
  executablePath:chromePath,headless:true,viewport:{width:1500,height:1000},
  ignoreDefaultArgs:['--disable-extensions'],
  args:['--enable-unsafe-extension-debugging','--disable-background-networking','--disable-component-update',
    '--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND','--no-first-run'],
});
let ctx=await launch();
const writes=[];
const allowed=new Set(['/design','/timecards','/projects/demo', '/projects/second','/projects/third','/projects/revision']);
const check=async(fn,message)=>{
  for(let i=0;i<35;i++){
    if(await fn())return;
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  throw Error(message);
};
const base='https://app.squarecoil.com';
try{
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.protocol==='chrome-extension:')return route.continue();
    if(url.origin===base&&req.method()!=='GET')writes.push(req.method());
    if(url.origin===base&&allowed.has(url.pathname)&&req.method()==='GET'){
      return route.fulfill({status:200,contentType:'text/html',body:fixture});
    }
    return route.abort();
  });
  if(refreshPath||editorPath)await ctx.addInitScript(()=>{
    globalThis.GM_addStyle=css=>{const style=document.createElement('style');style.textContent=css;(document.head||document.documentElement).append(style);return style};
    globalThis.GM_getValue=(key,initial)=>initial;
    globalThis.GM_setValue=()=>{};
  });
  const browser=ctx.browser();
  const cdp=await browser.newBrowserCDPSession();
  const {id}=await cdp.send('Extensions.loadUnpacked',{path:extension});
  ctx.setDefaultTimeout(6500);
  const live=await ctx.newPage();
  ctx.setDefaultTimeout(6500);
  await live.goto(base+'/projects/demo');
  const dock=live.locator('#squarecoil-companion-next');
  const card=live.locator('#squarecoil-companion-details');
  const by=(root,name)=>root.getByRole('button',{name,exact:true});
  const shot=async(root,name)=>root.screenshot({path:resolve(evidence,name+'.png')});
  const native=live.locator('#native');
  const nativeHandle=await native.elementHandle();
  const genie=live.locator('button[aria-label="Genie"]');
  await card.getByText('Following',{exact:true}).waitFor();
  await dock.locator('.mini').waitFor();
  assert.equal(await genie.isVisible(),false);
  assert.equal(await native.isVisible(),true);
  assert.ok(await card.evaluate(n=>n.parentElement.matches('.hours')&&n.previousElementSibling.id==='native'));
  assert.equal(await card.count(),1);
  assert.ok(await nativeHandle.evaluate(n=>n===document.querySelector('#native')));
  await by(card,'Tag this order').click();
  await card.getByText('Tagged',{exact:true}).waitFor();
  await check(async()=>await card.locator('.metric strong').nth(1).innerText()!=='00:00:00','Order did not accrue.');
  await shot(card,'tagged');
  await live.screenshot({path:resolve(evidence,'job-details.png')});
  await by(card,'End tag').click();
  await card.getByText('Following',{exact:true}).waitFor();
  await live.waitForTimeout(1600);
  const held=await card.locator('.metric strong').nth(1).innerText();
  await live.waitForTimeout(1600);
  assert.equal(await card.locator('.metric strong').nth(1).innerText(),held);
  await by(card,'Pause locally').click();
  await card.getByText('Paused',{exact:true}).waitFor();
  await by(card,'Resume locally').click();
  await card.getByText('Following',{exact:true}).waitFor();
  await by(card,'My jobs').click();
  await dock.locator('.hero').waitFor();
  await by(dock,'Pin 900021-D2').click();
  await by(dock,'Unpin 900021-D2').waitFor();
  await live.evaluate(()=>{
    const a=document.createElement('a');a.href='/projects/second';a.textContent='900022 · Studio entry';
    const b=document.createElement('a');b.href='/projects/third';b.textContent='900023 · Window signage';
    document.querySelector('main').append(a,b);
  });
  await by(dock,'Pin 900022').click();
  await by(dock,'Unpin 900022').waitFor();
  await by(dock,'Pin 900023').click();
  await by(dock,'Unpin 900023').waitFor();
  await by(dock,'Preview 900022').click();
  await by(dock,'Move tab left').click();
  const ids=()=>dock.locator('.job-tab').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label').slice(8)));
  await check(async()=>(await ids())[1]==='900022','Tab did not move');
  await by(dock,'Move tab right').click();
  await check(async()=>(await ids())[2]==='900022','Tab did not move back');
  await by(dock,'Move tab left').click();
  await check(async()=>(await ids())[1]==='900022','Move did not stick');
  assert.equal(await dock.locator('.context b').innerText(),'900021');
  await by(dock,'Minimize').click();
  await dock.locator('.mini').waitFor();
  await live.waitForTimeout(300);
  await shot(dock.locator('.mini'),'preview-tab');
  const tabY=async()=>Math.round((await by(dock,'Preview 900022').boundingBox()).y);
  const y1=await tabY();
  await by(dock,'Close preview').click();
  assert.equal(await tabY(),y1,'Preview moved job tabs away from pointer');
  await shot(dock.locator('.mini'),'compact');
  assert.equal(await dock.locator('.job-tab').evaluateAll(ns=>new Set(ns.map(n=>n.offsetTop)).size),1);
  await by(dock,'Find a job').click();
  await dock.getByLabel('Find job').fill('Studio');
  assert.equal(await dock.locator('.job').count(),1);
  await dock.getByLabel('Find job').clear();
  await by(dock,'Minimize').click();
  await dock.locator('.mini').waitFor();
  assert.equal(await live.evaluate(()=>window.attempts),0);
  await live.reload();
  await card.getByText('Following',{exact:true}).waitFor();
  await dock.locator('.mini').waitFor();
  assert.deepEqual(await ids(),['900021','900022','900021-D2','900023']);
  await by(dock,'Pause locally').click();
  await card.getByText('Paused',{exact:true}).waitFor();
  await by(dock,'Resume locally').click();
  await card.getByText('Following',{exact:true}).waitFor();
  await by(dock,'Expand').click();
  await by(dock,'Settings').click();
  await dock.getByLabel('Hide Genie button').uncheck();
  await dock.getByLabel('Show time inside job details').uncheck();
  await by(dock,'Save settings').click();
  await genie.waitFor();await card.waitFor({state:'detached'});
  await dock.getByLabel('Hide Genie button').check();
  await dock.getByLabel('Show time inside job details').check();
  await by(dock,'Save settings').click();
  await genie.waitFor({state:'hidden'});await card.waitFor();
  await by(dock,'Timer').click();
  await by(dock,'Preview 900023').click();
  await by(dock.locator('.peek'),'Unpin').click();
  await check(async()=>!(await ids()).includes('900023'),'Unpin failed');
  await by(dock,'Minimize').click();
  await dock.locator('.mini').waitFor();
  await live.evaluate(()=>{
    const old=document.querySelector('section');old.replaceWith(old.cloneNode(true));
  });
  await card.locator('.embedded').waitFor();
  assert.equal(await card.count(),1);
  await live.evaluate(()=>document.querySelector('section h2').textContent='900022-D2');
  await card.waitFor({state:'detached'});
  await live.evaluate(()=>document.querySelector('section h2').textContent='900021-D2');
  await card.waitFor();
  if(refreshPath)await live.addScriptTag({path:refreshPath});
  if(editorPath){
    await live.addScriptTag({path:editorPath});
    const editor=live.locator('#sc-personal-theme-menu');
    const accent=root=>root.evaluate(n=>getComputedStyle(n).getPropertyValue('--companion-accent').trim());
    const before=await accent(card.locator('.embedded'));
    await by(editor,'Colors').click();
    await by(editor,'Pine').click();
    await by(editor,'Done').click();
    await check(async()=>{
      const after=await accent(card.locator('.embedded'));
      return after&&before!==after&&after===await accent(dock.locator('.companion'));
    },'Editor color did not reach both the dock and the card.');
    await shot(card,'detail-theme');
  }
  await live.setViewportSize({width:390,height:844});
  await card.scrollIntoViewIfNeeded();
  assert.ok(await card.locator('.embedded').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  const unobstructed=async()=>{
    const a=await card.boundingBox(),b=await dock.boundingBox();
    return a.y+a.height<=b.y||a.y>=b.y+b.height||a.x>=b.x+b.width||a.x+a.width<=b.x;
  };
  await check(unobstructed,'Compact dock overlaps the details panel on a narrow page');
  await shot(card,'narrow-details');
  await live.setViewportSize({width:1500,height:760});
  await card.scrollIntoViewIfNeeded();
  await check(unobstructed,'Compact dock overlaps job details on a short desktop');
  await live.setViewportSize({width:1500,height:1000});
  await live.evaluate(()=>document.querySelector('section').remove());
  await card.waitFor({state:'detached'});
  await live.evaluate(()=>document.querySelector('main h2').textContent='Overview');
  await card.waitFor();
  await check(()=>card.evaluate(n=>n.previousElementSibling?.matches('.summary')),'No overview mount');
  await shot(card,'overview');
  assert.equal(await live.evaluate(()=>window.attempts),0);
  assert.deepEqual(writes,[]);
  console.log('Passed inline tagging, automatic clock, native controls, compact tabs, preview, pin/reorder, reload, remount, Genie preference, responsive layout, theme and overview. Site clicks and writes = 0.');
}finally{await ctx.close()}
