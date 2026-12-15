import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

const [playwrightPath,chromePath,evidencePath,refreshPath,editorPath,extensionPath]=process.argv.slice(2);
if(!playwrightPath||!chromePath||!evidencePath)throw Error('Supply Playwright entry, Chrome executable and evidence folder.');
const {chromium}=await import(pathToFileURL(resolve(playwrightPath)));
const extension=extensionPath?resolve(extensionPath):resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fixture=await readFile(new URL('./fixture.html',import.meta.url),'utf8');
const evidence=resolve(evidencePath);
await mkdir(evidence,{recursive:true});
const profile=await mkdtemp(resolve(tmpdir(),'sc-next-fixture-'));
const ctx=await chromium.launchPersistentContext(profile,{
  executablePath:chromePath,headless:true,viewport:{width:1280,height:800},
  ignoreDefaultArgs:['--disable-extensions'],
  args:['--enable-unsafe-extension-debugging','--disable-background-networking','--disable-component-update',
    '--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND','--no-first-run'],
});
const writes=[];
const allowed=new Set(['/design','/timecards','/projects/proof','/projects/revision']);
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
  const first=await ctx.newPage();
  await first.goto(base+'/projects/proof');
  const panel=first.locator('#squarecoil-companion-next');
  const byButton=(a,name)=>a.getByRole('button',{name,exact:true});
  await byButton(panel,'Start local timer').click();
  await panel.getByText('Running',{exact:true}).waitFor();
  assert.match(await panel.locator('.site-state').innerText(),/Design timer: Start timer/);
  const second=await ctx.newPage();
  await second.goto(base+'/projects/revision');
  const pane2=second.locator('#squarecoil-companion-next');
  await pane2.getByText('Running',{exact:true}).waitFor();
  assert.match(await pane2.locator('.context').innerText(),/900001-D1/);
  await byButton(pane2,'Pause').click();
  await panel.getByText('Paused',{exact:true}).waitFor();
  await byButton(pane2,'Resume').click();
  await pane2.getByText('Running',{exact:true}).waitFor();
  await byButton(pane2.locator('.job').filter({hasText:'900002-D1'}),'Switch').click();
  await check(async()=>/900002-D1/.test(await panel.locator('.context').innerText()),'Local switch did not sync.');
  await second.reload();
  await pane2.getByText('Running',{exact:true}).waitFor();
  assert.match(await pane2.locator('.context').innerText(),/900002-D1/);
  await first.bringToFront();
  await first.screenshot({path:resolve(evidence,'running.png')});
  const bg=()=>panel.locator('.companion').evaluate(n=>getComputedStyle(n).backgroundColor);
  const light=await bg();
  await first.locator('#theme').click();
  await check(async()=>(await bg())!==light,'Native theme change was not inherited.');
  const dark=await bg();
  await first.screenshot({path:resolve(evidence,'native-dark.png')});
  if(refreshPath)await first.addScriptTag({path:refreshPath});
  if(editorPath){
    await first.addScriptTag({path:editorPath});
    const editor=first.locator('#sc-personal-theme-menu');
    await byButton(editor,'Colors').click();
    await byButton(editor,'Pine').click();
    await check(async()=>(await bg())!==dark,'Editor preset did not update Companion.');
    const field=editor.getByRole('textbox',{name:'Panels hex code'});
    await field.fill('#28413F');
    await field.press('Tab');
    await check(async()=>(await bg())==='rgb(40, 65, 63)','Custom editor color did not propagate.');
    const outlines=editor.locator('#outlines');
    if(await outlines.isChecked())await outlines.uncheck();
    await check(async()=>!(await panel.locator('.companion').evaluate(n=>n.classList.contains('outlined'))),'Outline preference did not propagate.');
    await byButton(editor,'Done').click();
    await first.screenshot({path:resolve(evidence,'custom-theme.png')});
  }
  const popup=await ctx.newPage();
  await popup.goto('chrome-extension://'+id+'/popup.html');
  await popup.getByText('Running',{exact:true}).waitFor();
  await byButton(popup,'Stop').click();
  await panel.getByText('Inactive',{exact:true}).waitFor();
  await byButton(popup,'History').click();
  await popup.getByText('Saved sessions',{exact:true}).waitFor();
  await popup.locator('#app').screenshot({path:resolve(evidence,'history.png')});
  await byButton(popup,'Settings').click();
  await popup.getByText('Follow job tabs while running',{exact:true}).waitFor();
  await popup.getByLabel('Daily job warning in minutes (0 turns it off)').fill('15');
  await byButton(popup,'Save settings').click();
  await popup.reload();
  await byButton(popup,'Settings').click();
  assert.equal(await popup.getByLabel('Daily job warning in minutes (0 turns it off)').inputValue(),'15');
  const downloadEvent=popup.waitForEvent('download');
  await byButton(popup,'Save backup').click();
  const backup=await downloadEvent;
  assert.equal(backup.suggestedFilename(),'squarecoil-companion-backup.json');
  const backupPath=await backup.path();
  assert.match(await readFile(backupPath,'utf8'),/900002-D1/);
  await popup.getByLabel('Restore Companion backup').setInputFiles(backupPath);
  await popup.getByText('Backup merged.',{exact:true}).waitFor();
  await popup.locator('#app').screenshot({path:resolve(evidence,'settings.png')});
  const time=await ctx.newPage();
  await time.goto(base+'/timecards');
  const timePanel=time.locator('#squarecoil-companion-next');
  await check(async()=>/Clock out/.test(await timePanel.locator('.site-state').innerText().catch(()=>'')),'Company controls were not represented separately.');
  for(const page of [first,second,time])assert.equal(await page.locator('html').getAttribute('data-work-clock-attempts'),null);
  assert.deepEqual(writes,[]);
  console.log(JSON.stringify({installedChrome:true,localControls:true,crossTab:true,reloadRecovery:true,
    nativeTheme:true,actualColorEditor:!!editorPath,settingsPersistence:true,backupRoundTrip:true,
    companyWriteAttempts:writes.length,previews:true}));
}finally{await ctx.close()}
