import {change,cleanJob,empty,origin,stateKey} from './ledger.js';

const contextKey='companion.contexts.v1';
let queued=Promise.resolve();
const safeOrigin=value=>{try{return new URL(value).origin===origin}catch{return false}};
const own=sender=>sender.id===chrome.runtime.id;
function serial(fn){
  const work=queued.then(fn);
  queued=work.catch(()=>{});
  return work;
}
async function state(){
  const stored=(await chrome.storage.local.get(stateKey))[stateKey];
  return stored?.version===1&&Array.isArray(stored.sessions)&&stored.jobs?stored:empty();
}
const contexts=async()=>(await chrome.storage.session.get(contextKey))[contextKey]??{};
async function persist(previous,action){
  const next=change(previous,action);
  if(next!==previous)await chrome.storage.local.set({[stateKey]:next});
  return next;
}
async function focused(){
  return (await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0];
}
async function remember(message,tab){
  const current=await contexts();
  const theme=Object.fromEntries(Object.entries(message.theme??{}).filter(([key,value])=>
    ['canvas','surface','ink','muted','line','accent','onAccent','font','scheme','outlined'].includes(key)&&
    (typeof value==='boolean'||typeof value==='string'&&value.length<=160)));
  const known=message.context??{};
  const update={job:cleanJob(known.job),jobs:(Array.isArray(known.jobs)?known.jobs.slice(0,100):[]).map(cleanJob).filter(Boolean),
    company:typeof known.company==='string'?known.company.slice(0,80):'unknown',
    design:typeof known.design==='string'?known.design.slice(0,80):'unknown',ready:known.ready===true,theme,updatedAt:Date.now()};
  current[tab.id]=update;
  await chrome.storage.session.set({[contextKey]:current});
  if((await focused())?.id===tab.id)await persist(await state(),{type:'context',job:update.job});
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(!own(sender)||typeof message?.type!=='string')return false;
  const live=safeOrigin(sender.url)&&sender.frameId===0;
  const popup=sender.url===chrome.runtime.getURL('popup.html');
  if(!live&&!popup)return false;
  serial(async()=>{
    if(message.type==='observe'){
      if(!live||sender.tab?.id==null)throw Error('Unrecognized page context.');
      await remember(message,sender.tab);
      return {};
    }
    const all=await contexts();
    const active=live?sender.tab:await focused();
    const rememberedTheme=popup?Object.values(all).sort((a,b)=>b.updatedAt-a.updatedAt)[0]?.theme:null;
    const context=all[active?.id]??(rememberedTheme?{theme:rememberedTheme,job:null,jobs:[],ready:false}:null);
    const previous=await state();
    if(message.type==='read')return {state:previous,context};
    if(message.type==='navigate'){
      const job=[...(context?.jobs??[]),...Object.values(previous.jobs)].find(j=>j.id===message.id);
      if(!job)throw Error('The job link is unavailable.');
      await chrome.tabs.create({url:job.url});
      return {state:previous,context};
    }
    if(message.revision!==previous.revision)throw Error('Changed in another tab. Try again.');
    const action={type:message.type};
    if(message.type==='start'){
      action.job=[...(context?.jobs??[]),...Object.values(previous.jobs)].find(j=>j.id===message.id);
    }
    if(message.type==='settings')action.settings=message.settings;
    if(message.type==='restore')action.backup=message.backup;
    return {state:await persist(previous,action),context};
  }).then(reply,e=>reply({error:e.message}));
  return true;
});

chrome.tabs.onActivated.addListener(({tabId})=>{serial(async()=>{
  const tab=await focused();
  if(tab?.id!==tabId)return;
  await chrome.tabs.sendMessage(tabId,{type:'refresh-local-context'}).catch(()=>{});
}).catch(()=>{})});
chrome.tabs.onUpdated.addListener((tabId,info)=>{if(info.status==='loading')serial(async()=>{
  const all=await contexts();
  if(Object.hasOwn(all,tabId)){delete all[tabId];await chrome.storage.session.set({[contextKey]:all});}
}).catch(()=>{})});
chrome.tabs.onRemoved.addListener(tabId=>{serial(async()=>{
  const all=await contexts(); delete all[tabId];await chrome.storage.session.set({[contextKey]:all});
}).catch(()=>{})});
