import {externalScripts,styleSite} from './style-site.js';
import {createDetails,confirmOrder,detailTarget} from './details.js';
import {readCompany} from './company.js';
import {inspectSite,sampleTheme,visibleClocks} from './site.js';
import {mount,applyTheme} from './view.js';

const host=document.createElement('aside');
host.id='squarecoil-companion-next';
// Contain local interaction so page-level bubbling shortcuts and delegated
// controls cannot treat searches or timer clicks as SquareCoil commands.
const shadow=host.attachShadow({mode:'open'});
for(const type of ['keydown','keyup','click','input','change','submit','pointerdown','pointermove','pointerup','pointercancel','mousedown','mouseup']){
  host.addEventListener(type,e=>e.stopPropagation());
}
const css=document.createElement('link');
css.rel='stylesheet';
css.href=chrome.runtime.getURL('theme.css');
shadow.append(css);
const container=document.createElement('div');
shadow.append(container);
document.body.append(host);
// The narrow selector matches the launcher alone. Keep the drawer, all
// shortcuts and every other SquareCoil button intact.
const launcherStyle=document.createElement('style');
launcherStyle.textContent='button.rounded-full[aria-label="Genie"]:has(> img){display:none!important}';
const details=createDetails(id=>id?refresh.edit(id):refresh.open());
// A fixed corner and an explicit fold control keep scrolling predictable.
function syncPage(next){
  if(next.state.settings.hideGenie!==false){
    if(!launcherStyle.isConnected)document.head.append(launcherStyle);
    host.setAttribute('data-bottom','low');
  }else{
    launcherStyle.remove();host.removeAttribute('data-bottom');
  }
  styleSite(next.state.appearance);
  details.update(next);
  return details.attached;
}
const refresh=mount(container,{panel:true,syncPage});

let last='',pending,orderId=null;
async function observe(activated=false){
  if(!chrome.runtime?.id)return;
  const context=inspectSite(document,location.href);
  orderId=context.design!=='unknown'?context.job?.id:null;
  const theme={...sampleTheme(document),...externalScripts()};
  const moved=details.place(detailTarget(document,context));
  const signature=JSON.stringify([context,theme]);
  if(!activated&&last===signature){if(moved)refresh();return}
  last=signature;
  applyTheme(container,theme);
  try{
    const answer=await chrome.runtime.sendMessage({type:'observe',context,theme,activated});
    if(answer?.error)last='';
    refresh();
  }catch{last='';refresh()}
}
function schedule(){
  if(pending)return;
  pending=setTimeout(()=>{pending=null;observe()},180);
}
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true,attributes:true,
  attributeFilter:['class','style','data-sc-personal-theme','aria-label','hidden','aria-expanded','aria-busy','aria-hidden']});
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id)return;
  if(message.type==='visible-clocks')reply({...visibleClocks(document,orderId),summary:readCompany(document,location.pathname).summary});
  if(message.type==='verify-local-tag')reply(confirmOrder());
  if(message.type==='refresh-local-view')refresh();
  if(message.type==='refresh-local-context')observe(true);
});
window.addEventListener('pageshow',()=>{last='';schedule()});
window.addEventListener('popstate',schedule);
setInterval(()=>observe(),5000);
setInterval(()=>chrome.runtime?.id&&chrome.runtime.sendMessage({type:'heartbeat'}).catch(()=>{}),30000);
observe();

// This stream is independent of the current project page and design controls.
let sampling=false,following=true,resample=false;
async function sample(){
  if(!following||!chrome.runtime?.id)return;
  if(sampling){resample=true;return}
  sampling=true;
  try{
    const {state,id,seconds}=readCompany(document,location.pathname);
    const result=await chrome.runtime.sendMessage({type:'sample',visible:!document.hidden,signal:{state,id,seconds}});
    if(result?.following===false)following=false;
  }catch{/* Without samples the ledger cannot grow. */}
  finally{
    sampling=false;
    if(resample){resample=false;queueMicrotask(sample)}
  }
}
chrome.storage.onChanged.addListener((changes,area)=>{
  const delta=changes['companion.next.v1'];
  if(area!=='local'||!delta)return;
  const prior=following;
  following=delta.newValue?.settings?.followClock===true;
  if(following&&!prior)sample();
});
function wake(){
  sample();
  if(document.hidden)return;
  // Restore the local stopwatch immediately. Re-read the site after it
  // has painted a new clock, even if the regular interval is throttled.
  refresh();
  requestAnimationFrame(()=>requestAnimationFrame(()=>sample()));
  setTimeout(sample,425);
}
document.addEventListener('visibilitychange',wake);
document.addEventListener('resume',wake);
window.addEventListener('pageshow',wake);
// No synthetic ticks. Sample the visible counter at second resolution.
setInterval(sample,1000);
sample();
