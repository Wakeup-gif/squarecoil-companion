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
  const failures=[];
  live.on('pageerror',e=>failures.push(e.message));
  live.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))failures.push(m.text())});
  ctx.setDefaultTimeout(6500);
  await live.goto(base+'/projects/demo');
  const dock=live.locator('#squarecoil-companion-next');
  const card=live.locator('#squarecoil-companion-details');
  const by=(root,name)=>root.getByRole('button',{name,exact:true});
  const shot=async(root,name)=>root.screenshot({path:resolve(evidence,name+'.png')});
  const native=live.locator('#native');
  const nativeHandle=await native.elementHandle();
  const genie=live.locator('button[aria-label="Genie"]');
  assert.equal(live.url(),base+'/projects/demo');
  assert.equal(await live.locator('main h1').count(),1);
  assert.ok((await live.locator('main').innerText()).length>100);
  assert.equal(await live.locator('vite-error-overlay,nextjs-portal,[data-nextjs-dialog-overlay]').count(),0);
  await card.getByText('Following',{exact:true}).waitFor();
  await dock.locator('.mini').waitFor();
  assert.equal(await genie.isVisible(),false);
  assert.equal(await native.isVisible(),true);
  assert.ok(await card.evaluate(n=>n.parentElement.matches('.hours')&&n.previousElementSibling.id==='native'));
  assert.equal(await card.count(),1);
  assert.ok(await nativeHandle.evaluate(n=>n===document.querySelector('#native')));
  const panel=dock.locator('.companion'),root=live.locator('html');
  const original=await live.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor);
  const hasRule=()=>root.evaluate(n=>getComputedStyle(n).getPropertyValue('--sc-refresh-canvas').trim()!=='');
  assert.equal(await hasRule(),false);
  const openSettings=async()=>{
    if(await by(dock,'Expand').isVisible())await by(dock,'Expand').click();
    await by(dock,'Settings').click();
    await dock.getByLabel('Workspace Refresh').waitFor();
  };
  await live.waitForTimeout(400);
  // Measure the rendered dock while opening. A CSS rule alone doesn't
  // establish that Chrome actually shows any intermediate positions.
  await panel.evaluate(n=>{
    window.motionTrail=[];
    const trace=()=>{
      const r=n.getBoundingClientRect();
      window.motionTrail.push([r.right,r.bottom,r.height]);
      if(window.motionTrail.length<120)requestAnimationFrame(trace);
    };
    trace();
  });
  await by(dock,'Expand').click();
  const moving=()=>panel.evaluate(n=>n.getAnimations().some(a=>a.playState==='running'&&a.effect.getKeyframes().some(k=>k.height)));
  assert.ok(await moving(),'Expansion has no height animation');
  await live.waitForTimeout(350);
  const trail=await live.evaluate(()=>window.motionTrail);
  const deltas=[0,1].map(i=>Math.max(...trail.map(r=>Math.abs(r[i]-trail[0][i]))));
  const unique=new Set(trail.map(r=>Math.round(r[2]))).size;
  assert.ok(unique>3,'Expansion jumped directly to its final size');
  assert.ok(deltas.every(n=>n<2),'The anchored corner moved');
  console.log('Expansion checked at '+unique+' distinct heights. Corner drift in px: '+deltas.join(', '));
  await by(dock,'Minimize').click();
  await by(dock,'Website appearance').click();
  await dock.getByLabel('Workspace Refresh').check();
  await check(hasRule,'No layout rules applied.');
  assert.equal(await live.locator('#sc-workspace-refresh-style').count(),1);
  await by(dock,'Pine').click();
  await check(()=>dock.locator('.color-drawer').evaluate(n=>n.offsetHeight>100&&!n.inert),'The custom color drawer did not open');
  await check(async()=>await live.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor)==='rgb(14, 23, 23)','Site color did not apply.');
  await check(async()=>await panel.evaluate(n=>getComputedStyle(n,n.querySelector(':scope > .strip')?'::before':null).backgroundColor)==='rgb(32, 51, 51)','Pine not applied to timer.');
  await panel.locator('.page').evaluate(n=>n.scrollTop=0);
  await live.waitForTimeout(320);
  await shot(panel,'appearance');
  await live.screenshot({path:resolve(evidence,'website.png')});
  await dock.getByLabel('Outlines',{exact:true}).uncheck();
  await check(async()=>await root.getAttribute('data-sc-personal-theme')==='flat','Outline toggle did not work.');
  const input=dock.getByLabel('Panels hex code');
  await input.fill('#294149');
  await input.press('Tab');
  await check(async()=>await panel.evaluate(n=>getComputedStyle(n,n.querySelector(':scope > .strip')?'::before':null).backgroundColor)==='rgb(41, 65, 73)','Custom panel color failed.');
  const second=await ctx.newPage();await second.goto(base+'/projects/demo');
  const other=second.locator('#squarecoil-companion-next').locator('.companion');
  await check(async()=>await other.evaluate(n=>getComputedStyle(n,n.querySelector(':scope > .strip')?'::before':null).backgroundColor)==='rgb(41, 65, 73)','No cross-tab theme.');
  await second.close();await live.bringToFront();await live.reload();
  await dock.getByText('Following',{exact:true}).waitFor();
  await openSettings();
  assert.equal(await input.inputValue(),'#294149');
  assert.ok(await dock.getByLabel('Workspace Refresh').isChecked());
  for(const [preset,hex] of [['Paper','#FFFFFF'],['Iris','#302C42'],['Slate','#242933']]){
    await by(dock,preset).click();
    await check(async()=>await input.inputValue()===hex,'Preset failed '+preset);
  }
  await by(dock,'Use site colors').click();
  await check(()=>dock.locator('.color-drawer').evaluate(n=>!n.offsetHeight&&n.inert),'Hidden controls remained visible')
    .catch(async e=>{console.log(await dock.locator('.color-drawer').evaluate(n=>[n.offsetHeight,n.inert,n.className,getComputedStyle(n).gridTemplateRows]));throw e});
  await check(async()=>await root.getAttribute('data-sc-personal-theme')===null,'Could not remove colors');
  await dock.getByLabel('Workspace Refresh').uncheck();
  await check(async()=>!(await hasRule()),'Stylesheet left behind.');
  assert.equal(await live.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor),original);
  await dock.getByLabel('Smooth transitions').uncheck();
  await check(()=>panel.evaluate(n=>n.classList.contains('still')),'Motion setting failed');
  await by(dock,'Minimize').click();
  assert.equal(await moving(),false);
  await openSettings();
  await dock.getByLabel('Smooth transitions').check();
  await live.emulateMedia({reducedMotion:'reduce'});
  await by(dock,'Minimize').click();
  assert.equal(await moving(),false);
  // Check rapid edits with repeated switches across sampling boundaries.
  await live.emulateMedia({reducedMotion:'no-preference'});
  const clock=by(dock,'Edit local timer for 900021');
  for(let i=0;i<6;i++){
    await dock.getByText('Following',{exact:true}).waitFor();
    await clock.click();
    await by(dock,'Manual').click();
    await dock.getByLabel('Hours minutes seconds').fill('01:0'+i+':00');
    await by(dock,'Run manually').click();
    await dock.getByText('Running',{exact:true}).waitFor();
    assert.ok((await clock.innerText()).startsWith('01:0'+i+':'));
    await by(dock,'Pause').click();
    await dock.getByText('Paused',{exact:true}).waitFor();
    await by(dock,'Resume').click();
    await dock.getByText('Running',{exact:true}).waitFor();
    await by(dock,'Follow SquareCoil again').click();
  }
  await dock.getByText('Following',{exact:true}).waitFor();
  console.log('Six edit / manual / pause / resume / follow cycles passed.');
  assert.equal(await live.evaluate(()=>window.attempts),0);
  assert.deepEqual(writes,[]);assert.deepEqual(failures,[]);
  console.log('Workspace + four presets, custom hex, outlines, persistence, tab sync, native reset and three motion modes passed. Zero site writes or site clicks.');
}finally{await ctx.close()}
