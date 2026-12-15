import {inspectSite,sampleTheme} from './site.js';
import {mount,applyTheme} from './view.js';

const host=document.createElement('aside');
host.id='squarecoil-companion-next';
const shadow=host.attachShadow({mode:'open'});
const css=document.createElement('link');
css.rel='stylesheet';
css.href=chrome.runtime.getURL('theme.css');
shadow.append(css);
const container=document.createElement('div');
shadow.append(container);
document.body.append(host);
const refresh=mount(container,{panel:true});

let last='';
async function observe(force=false){
  const context=inspectSite(document,location.href);
  const theme=sampleTheme(document);
  const signature=JSON.stringify([context,theme]);
  if(!force&&last===signature)return;
  last=signature;
  applyTheme(container,theme);
  try{await chrome.runtime.sendMessage({type:'observe',context,theme});refresh()}
  catch{last=''}
}
let queued=false;
new MutationObserver(mutations=>{
  if(queued||!mutations.some(m=>m.target!==host&&!host.contains(m.target)))return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;observe()});
}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,
  attributeFilter:['class','style','data-sc-personal-theme','aria-label']});
chrome.runtime.onMessage.addListener(message=>{
  if(message.type==='refresh-local-context')observe(true);
});
window.addEventListener('focus',()=>observe(true));
setInterval(observe,1000);
observe(true);
