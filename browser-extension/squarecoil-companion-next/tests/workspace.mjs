import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

const [playwrightPath,chromePath,evidencePath,refreshPath,editorPath,extensionPath]=process.argv.slice(2);
if(!playwrightPath||!chromePath||!evidencePath)throw Error('Supply Playwright entry, Chrome executable and evidence folder.');
const {chromium}=await import(pathToFileURL(resolve(playwrightPath)));
const extension=extensionPath?resolve(extensionPath):resolve(dirname(fileURLToPath(import.meta.url)),'..');
// Both tabs observe one fictional company clock, including after a reload.
const began=Date.now();
const fixture=(await readFile(new URL('./project.html',import.meta.url),'utf8'))
  .replace('window.seconds=2460;', 'window.started='+began+';')
  .replace('++window.seconds*1000','2460000+Date.now()-window.started')
  .replace('},1000);','},150);');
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
    if(url.origin===base&&url.pathname==='/projects/second'&&req.method()==='GET'){
      const sample=fixture.replaceAll('900021','900022').replace('900022 · West Hall','900021 · West Hall')
        .replace('West Hall · Visitor signage','East Hall · Directory');
      return route.fulfill({status:200,contentType:'text/html',body:sample});
    }
    if(url.origin===base&&allowed.has(url.pathname)&&req.method()==='GET'){
      return route.fulfill({status:200,contentType:'text/html',body:fixture});
    }
    return route.abort();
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

  const settled=()=>panel.evaluate(n=>Promise.allSettled(n.getAnimations({subtree:true})
    .filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished)));
  assert.equal(await live.title(),'Fictional project · Companion');
  await by(dock,'Open Job').waitFor();
  await by(dock,'Open Job').click();
  await dock.getByText('Already on this job').waitFor();
  const liveCount=ctx.pages().length;
  await by(dock,'Open job 900021-D2').click();
  assert.equal(ctx.pages().length,liveCount);
  const second=await ctx.newPage();
  second.on('pageerror',e=>failures.push(e.message));
  await second.goto(base+'/projects/second');
  const dock2=second.locator('#squarecoil-companion-next');
  await dock2.getByText('Following',{exact:true}).waitFor();
  await by(dock2,'Open Job').click();
  await check(()=>live.evaluate(()=>document.hasFocus()),'Active job did not return to project');
  await by(dock,'Open job 900022-D2').click();
  await check(()=>second.evaluate(()=>document.hasFocus()),'Inactive tab arrow did not find open page');
  assert.equal(ctx.pages().length,liveCount+1);
  await live.bringToFront();
  await by(dock,'Preview 900022-D2').dblclick();
  await dock.locator('.current-strip').waitFor();
  await settled();
  assert.match(await dock.locator('.current-strip').innerText(),/900021/);
  assert.equal(await dock.locator('.context b').innerText(),'900022-D2');
  await dock.getByText('Working now',{exact:true}).waitFor();
  await live.mouse.move(60,140);await settled();await shot(panel,'working-now');
  await by(dock,'Open Job').click();
  await check(()=>second.evaluate(()=>document.hasFocus()),'Preview did not go to the selected project');
  await live.bringToFront();
  await by(dock,'Close preview').click();
  assert.equal(await dock.locator('.context b').innerText(),'900021');
  await by(dock,'Pause locally').waitFor();await live.mouse.move(65,105);
  await settled();await shot(panel,'open-job');
  const folder=await panel.evaluate(n=>{
    const tab=n.querySelector('.job-tab[aria-pressed=true]');
    const back=n.querySelector('.job-tab[aria-pressed=false]');
    const face=getComputedStyle(tab,'::before'),paper=getComputedStyle(n,'::before');
    const seam=n.getBoundingClientRect().top+parseFloat(paper.top);
    return {attached:tab.getBoundingClientRect().bottom-seam,
      raised:parseFloat(face.top)<parseFloat(getComputedStyle(back,'::before').top),
      sameColor:face.backgroundColor===paper.backgroundColor,
      painted:paper.backgroundColor!=='rgba(0, 0, 0, 0)'};
  });
  assert.ok(folder.attached>=0&&folder.attached<=2&&folder.raised&&folder.sameColor&&folder.painted);
  await by(dock,'Jobs').click();
  await live.mouse.move(65,105);await settled();await shot(panel,'jobs');
  await by(dock,'View timer 900022-D2').click();
  assert.equal(await dock.locator('.context b').innerText(),'900022-D2');
  await by(dock,'Close preview').click();
  await by(dock,'Close tab 900022-D2').click();
  await by(dock,'Undo close 900022-D2').waitFor();
  await settled();await shot(panel,'undo');
  await by(dock,'Undo close 900022-D2').click();
  await by(dock,'Open job 900022-D2').waitFor();
  await by(dock,'Close preview').click();
  await by(dock,'History').click();
  await dock.locator('.history-jump').first().waitFor();
  await dock.locator('.history-jump').first().click();
  await dock.getByText('Already on this job').waitFor();
  await by(dock,'Timer').click();
  await live.setViewportSize({width:390,height:844});
  await settled();
  const next=by(dock,'Next job tabs'),prev=by(dock,'Previous job tabs');
  await next.click();
  await check(()=>dock.locator('.job-tabs').evaluate(n=>n.scrollLeft>10),'Next job tabs failed');
  await prev.click();
  await check(()=>dock.locator('.job-tabs').evaluate(n=>n.scrollLeft<2),'Previous job tabs failed');
  await live.waitForTimeout(2000);await shot(panel,'mobile-job');
  assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  await live.setViewportSize({width:1500,height:1000});
  const popup=await ctx.newPage();
  await popup.goto('chrome-extension://'+id+'/popup.html');
  const menu=popup.locator('#app');
  await by(menu,'Open Job').waitFor();await popup.waitForTimeout(350);await shot(menu,'popup-job');
  await by(menu,'Open Job').click();
  await check(()=>live.evaluate(()=>document.hasFocus()),'Popup missed the company project');
  await popup.close();
  assert.equal(await live.evaluate(()=>window.attempts),0);
  // The active project was confirmed on the first page. Closing it must
  // still allow an exact saved link to reopen it from a different job.
  await second.bringToFront();await live.close();
  await dock2.getByText('Following',{exact:true}).waitFor();
  // Closing a browser page must keep its saved Companion tab. The open
  // window list must nevertheless be cleared before using the saved route.
  if(await by(dock2,'Expand').isVisible())await by(dock2,'Expand').click();
  await by(dock2,'Jobs').click();
  await check(()=>dock2.locator('.job-list').evaluate(n=>{
    const j=[...n.querySelectorAll('.job')].find(row=>row.querySelector('b').textContent==='900021');
    if(!j)return false;
    let before=j.previousElementSibling;
    while(before&&before.tagName!=='H3')before=before.previousElementSibling;
    return before?.textContent==='Other jobs';
  }),'Closed browser tab was not removed from Open tabs');
  await by(dock2,'Timer').click();
  const opened=ctx.waitForEvent('page');
  await by(dock2,'Open Job').click();
  const reopened=await opened;await reopened.waitForLoadState('domcontentloaded');
  // Chrome can start a tabs.create navigation before Playwright attaches
  // the synthetic responder. DNS is disabled throughout the test.
  if(reopened.url()==='chrome-error://chromewebdata/'){
    const session=await ctx.newCDPSession(reopened);
    const history=await session.send('Page.getNavigationHistory');
    assert.equal(history.entries[history.currentIndex].url,base+'/projects/demo');
    await session.detach();
    await reopened.reload();
  }
  assert.equal(reopened.url(),base+'/projects/demo');
  assert.equal(await reopened.title(),'Fictional project · Companion');
  await reopened.locator('#squarecoil-companion-next .companion').waitFor();
  assert.equal(await second.evaluate(()=>window.attempts),0);
  assert.equal(await reopened.evaluate(()=>window.attempts),0);
  assert.deepEqual(failures,[]);assert.deepEqual(writes,[]);
  console.log('Passed active, preview, tab arrow, same page, current return, double-click, history, undo, mobile cycling, popup and exact reopen. No site clicks or writes.');
}finally{await ctx.close()}
