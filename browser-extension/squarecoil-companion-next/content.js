import {createDetails,confirmOrder,detailTarget} from './details.js';
import {readCompany} from './company.js';
import {inspectSite,sampleTheme,visibleClocks} from './site.js';
import {mount,applyTheme} from './view.js';

const host=document.createElement('aside');
host.id='squarecoil-companion-next';
// Contain local interaction so page-level bubbling shortcuts and delegated
// controls cannot treat searches or timer clicks as SquareCoil commands.
const shadow=host.attachShadow({mode:'open'});
for(const type of ['keydown','keyup','click','input','change','submit']){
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
const details=createDetails(()=>refresh.open());
// Leave room for native Hours controls and our inline card. Only move our
// own closed dock. Opening a tab preview grows away from the pointer.
function dockPosition(){
  const node=details.anchor;
  let side='';
  if(node&&container.classList.contains('mini')&&!container.hidden){
    const rect=node.getBoundingClientRect(),width=host.offsetWidth;
    const bottom=innerHeight-(host.hasAttribute('data-bottom')?16:Math.min(84,innerHeight*.1));
    const reserve=Math.min(300,innerHeight*.44);
    if(rect.right>innerWidth-width-32&&rect.bottom>bottom-reserve&&rect.top<bottom+8){
      if(rect.left>width+40){
        side='beside';
        const offset=Math.ceil(innerWidth-rect.left+18)+'px';
        if(host.style.getPropertyValue('--sc-dock-right')!==offset)host.style.setProperty('--sc-dock-right',offset);
      }else if(rect.top>76+reserve||rect.top>innerHeight-rect.bottom+76)side='above';
    }
  }
  if(side!==host.dataset.dock)host.dataset.dock=side;
}
let frame;
function scheduleDock(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;dockPosition()});
}
window.addEventListener('scroll',scheduleDock,{capture:true,passive:true});
window.addEventListener('resize',scheduleDock);
new ResizeObserver(scheduleDock).observe(host);
function syncPage(next){
  if(next.state.settings.hideGenie!==false){
    if(!launcherStyle.isConnected)document.head.append(launcherStyle);
    host.setAttribute('data-bottom','low');
  }else{
    launcherStyle.remove();host.removeAttribute('data-bottom');
  }
  details.update(next);
  scheduleDock();
  return details.attached;
}
const refresh=mount(container,{panel:true,syncPage});

let last='',pending,orderId=null;
async function observe(activated=false){
  if(!chrome.runtime?.id)return;
  const context=inspectSite(document,location.href);
  orderId=context.design!=='unknown'?context.job?.id:null;
  const theme=sampleTheme(document);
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
let sampling=false,following=true;
async function sample(){
  if(sampling||!following||!chrome.runtime?.id)return;
  sampling=true;
  try{
    const {state,id,seconds}=readCompany(document,location.pathname);
    const result=await chrome.runtime.sendMessage({type:'sample',visible:!document.hidden,signal:{state,id,seconds}});
    if(result?.following===false)following=false;
  }catch{/* Without samples the ledger cannot grow. */}
  finally{sampling=false}
}
chrome.storage.onChanged.addListener((changes,area)=>{
  const delta=changes['companion.next.v1'];
  if(area!=='local'||!delta)return;
  const prior=following;
  following=delta.newValue?.settings?.followClock===true;
  if(following&&!prior)sample();
});
document.addEventListener('visibilitychange',sample);
// No synthetic ticks. Sample the visible counter at second resolution.
setInterval(sample,1000);
sample();
