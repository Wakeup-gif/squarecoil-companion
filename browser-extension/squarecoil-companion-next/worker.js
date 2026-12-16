import {directory,openLocations,rememberActiveLink} from './routes.js';
import {applyLookPatch} from './look.js';
import {backgroundCheck,reconcile} from './company.js';
import {observeCompany,change,cleanJob,empty,origin,stateKey} from './ledger.js';

const contextKey='companion.contexts.v1';
const continuity='companion.continuity.v1';
const samplesKey='companion.samples.v1';
const heartbeat='companion.seen.v1';
let queued=Promise.resolve();
const safeOrigin=value=>{try{return new URL(value).origin===origin}catch{return false}};
function serial(fn){
  const work=queued.then(fn);
  queued=work.catch(()=>{});
  return work;
}
async function state(){
  const stored=(await chrome.storage.local.get(stateKey))[stateKey];
  if(stored===undefined)return empty();
  if(stored?.version!==1||!Array.isArray(stored.sessions)||!stored.jobs||!stored.settings)
    throw Error('Local history is unreadable. Original data was left in place.');
  if(stored.settings.embed===undefined||stored.settings.hideGenie===undefined){
    stored.settings.embed??=true;stored.settings.hideGenie??=true;
    await chrome.storage.local.set({[stateKey]:stored});
  }
  if(stored.settings.followClock===undefined){
    stored.settings.followClock=!stored.active&&!stored.settings.followTabs;
    await chrome.storage.local.set({[stateKey]:stored});
  }
  return stored;
}
const contexts=async()=>(await chrome.storage.session.get(contextKey))[contextKey]??{};
async function persist(previous,action,now=Date.now()){
  const next=change(previous,action,now);
  if(next!==previous)await chrome.storage.local.set({[stateKey]:next,[heartbeat]:now});
  return next;
}
// Session storage survives worker sleep. After a browser restart, exclude the
// unattended interval instead of charging an entire night to a project.
async function recover(){
  if((await chrome.storage.session.get(continuity))[continuity])return;
  const s=await state();
  if(s.follow?.last){
    const held=observeCompany(s,{state:'unknown'});
    await chrome.storage.local.set({[stateKey]:held});
  }
  if(s.active?.since!=null){
    const seen=(await chrome.storage.local.get(heartbeat))[heartbeat];
    const cutoff=Number.isSafeInteger(seen)?Math.max(s.active.since,Math.min(seen,Date.now())):s.active.since;
    await persist(s,{type:'recover'},cutoff);
  }
  await chrome.storage.session.set({[continuity]:true});
}
async function focused(){
  return (await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0];
}
async function remember(message,tab){
  const current=await contexts();
  const theme=Object.fromEntries(Object.entries(message.theme??{}).filter(([key,value])=>
    ['canvas','surface','raised','field','selection','ink','muted','line','accent','onAccent','font','scheme','outlined','layoutExternal','colorsExternal'].includes(key)&&
    (typeof value==='boolean'||typeof value==='string'&&value.length<=160)));
  const known=message.context??{};
  const update={job:cleanJob(known.job),project:cleanJob(known.project),jobs:(Array.isArray(known.jobs)?known.jobs.slice(0,100):[]).map(cleanJob).filter(Boolean),
    company:typeof known.company==='string'?known.company.slice(0,80):'unknown',
    design:typeof known.design==='string'?known.design.slice(0,80):'unknown',ready:known.ready===true,
    ambiguous:known.ambiguous===true,theme,updatedAt:Date.now()};
  const prior=current[tab.id]?.job;
  current[tab.id]=update;
  await chrome.storage.session.set({[contextKey]:current});
  const moved=prior&&update.job&&prior.id!==update.job.id;
  if((message.activated||moved)&&update.ready&&(await focused())?.id===tab.id){
    const s=await state();
    if(!s.settings.followClock)await persist(s,{type:'context',job:update.job});
  }
}
const samples=async()=>(await chrome.storage.session.get(samplesKey))[samplesKey]??{};
async function sampleClock(previous,message,tabId,documentId){
  const now=Date.now(),all=await samples(),raw=message.signal??{};
  let signal={state:['conflict','out','paused'].includes(raw.state)?raw.state:'unknown'};
  if(raw.state==='running'&&/^\d{6}$/.test(raw.id)&&Number.isSafeInteger(raw.seconds)&&raw.seconds>=0&&raw.seconds<36_000_000)
    signal={state:'running',id:raw.id,seconds:raw.seconds};
  // The sender's document identifier lives only in the browser session.
  const before=all[tabId];
  const observation={at:now,visible:message.visible===true,signal,documentId};
  all[tabId]=observation;
  const selected=reconcile(Object.values(all),now);
  const background=backgroundCheck(previous.follow,before,observation,selected);
  if(background.pending)observation.pending=background.pending;
  await chrome.storage.session.set({[samplesKey]:all});
  if(background.pending)return;
  // Never process an earlier visible observation again at a hidden tab's time.
  if(selected.state==='running'&&selected!==signal)return;
  // An old hidden tab must not restart a job after an explicit clock-out.
  if(previous.follow?.phase==='out'&&selected.state!=='out'&&
      !Object.values(all).some(v=>v.visible&&now-v.at<4000&&v.signal.state==='running'))return;
  let next=observeCompany(previous,selected,now,background);
  if(next.follow?.phase==='running'&&next.jobs[next.follow.jobId]?.source==='company'){
    next=rememberActiveLink(next,openLocations(Object.entries(await contexts()),tabId));
  }
  if(next!==previous)await chrome.storage.local.set({[stateKey]:next});
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||typeof message?.type!=='string')return false;
  const live=safeOrigin(sender.url)&&sender.frameId===0;
  const popup=sender.url===chrome.runtime.getURL('popup.html');
  if(!live&&!popup)return false;
  if(message.type==='read-clocks'){
    (async()=>{
      const tab=live?sender.tab:await focused();
      if(!tab||!(await contexts())[tab.id]?.ready)return {};
      return await chrome.tabs.sendMessage(tab.id,{type:'visible-clocks'});
    })().then(reply,()=>reply({}));
    return true;
  }
  serial(async()=>{
    await recover();
    if(message.type==='observe'){
      if(!live||sender.tab?.id==null)throw Error('Unrecognized page context.');
      await remember(message,sender.tab);
      return {};
    }
    const previous=await state();
    if(message.type==='appearance'){
      const appearance=applyLookPatch(previous.appearance,message.patch);
      await chrome.storage.local.set({[stateKey]:{...previous,appearance}});
      return {appearance};
    }
    if(message.type==='sample'){
      if(!live||sender.tab?.id==null)throw Error('Missing SquareCoil tab.');
      if(previous.settings.followClock)await sampleClock(previous,message,sender.tab.id,sender.documentId);
      return {following:previous.settings.followClock===true};
    }
    if(message.type==='heartbeat'){
      const seen=(await chrome.storage.local.get(heartbeat))[heartbeat]??0;
      if(previous.active?.since!=null&&Date.now()-seen>=20000)await chrome.storage.local.set({[heartbeat]:Date.now()});
      return {};
    }
    const all=await contexts();
    const active=live?sender.tab:await focused();
    const ordered=Object.entries(all).sort((a,b)=>b[1].updatedAt-a[1].updatedAt);
    const context=all[active?.id]??{theme:ordered[0]?.[1]?.theme,job:null,jobs:[],ready:false};
    const open=new Map();
    for(const [tabId,c] of ordered){
      const j=c.ready&&cleanJob(c.job);
      if(j&&(!open.has(j.id)||Number(tabId)===active?.id))open.set(j.id,{...j,tabId:Number(tabId)});
    }
    const openJobs=[...open.values()];
    const runningOrders=[...new Set(ordered.map(([,c])=>c).filter(c=>c.ready&&c.job?.id.includes('-D')&&/^Pause(?: timer)? · Stop/i.test(c.design)).map(c=>c.job.id))];
    const locations=openLocations(ordered,active?.id);
    const response=state=>({state,context,openJobs,runningOrders,locations});
    const known=()=>directory(response(previous));
    const jobById=id=>known().get(id);
    if(message.type==='read')return response(previous);
    if(message.type==='navigate'){
      const entry=jobById(message.id);
      const job=cleanJob(entry);
      if(entry?.unresolved||!job?.url||message.url!==job.url)
        throw Error('The job link changed. Check the selected job and try again.');
      const target=locations.routes.find(j=>j.id===job.id);
      if(target){
        const t=await chrome.tabs.get(target.tabId);
        if(t.windowId===active?.windowId){
          if(t.status==='loading'||t.discarded)throw Error('The project page is loading. Try again in a moment.');
          const here=t.id===active.id;
          if(!here)await chrome.tabs.update(t.id,{active:true});
          return {...response(previous),here};
        }
      }
      await chrome.tabs.create({url:job.url});
      return response(previous);
    }
    if(message.revision!==previous.revision)throw Error('Changed in another tab. Try again.');
    if(!['start','pause','resume','stop','settings','restore','archive','hold','release','pin','unpin','earlier','later','tag','untag','compact','set-timer','follow-again','tab-close','tab-open','tab-move','show-dock'].includes(message.type))throw Error('Unsupported action.');
    const action={type:message.type,id:message.id};
    if(['start','pin','set-timer'].includes(message.type))action.job=jobById(message.id);
    if(message.type==='set-timer'){action.ms=message.ms;action.mode=message.mode;}
    if(message.type==='compact'||message.type==='show-dock')action.value=message.value===true;
    if(['tab-open','tab-close','tab-move'].includes(message.type)){
      if(!Array.isArray(message.ids)||message.ids.length>10000)throw Error('Invalid tab list.');
      const available=known();
      action.job=available.get(message.id);
      action.visible=message.ids.map(k=>available.get(k));
      action.to=message.to;
      if(message.type==='tab-open'&&message.undo===true)action.undo=true;
    }
    if(message.type==='tag'){
      if(!live||!context.ready||context.ambiguous||context.job?.id!==message.id||
         (await focused())?.id!==sender.tab.id||
         await chrome.tabs.sendMessage(sender.tab.id,{type:'verify-local-tag'})!==message.id)
        throw Error('Open one matching design order on the active project first.');
      action.job=context.job;
    }
    if(message.type==='settings')action.settings=message.settings;
    if(['restore','archive'].includes(message.type)&&!popup)throw Error('Use the extension popup for recovery.');
    if(message.type==='restore')action.backup=message.backup;
    if(message.type==='archive')action.count=message.count;
    const updated=await persist(previous,action);
    if(previous.settings.followClock!==updated.settings.followClock)
      await chrome.storage.session.set({[samplesKey]:{}});
    return response(updated);
  }).then(reply,e=>reply({error:e.message}));
  return true;
});
chrome.tabs.onActivated.addListener(({tabId})=>{
  chrome.tabs.sendMessage(tabId,{type:'refresh-local-context'}).catch(()=>{});
});
function forget(tabId){
  serial(async()=>{
    const clocks=await samples();
    if(Object.hasOwn(clocks,tabId)){
      delete clocks[tabId];await chrome.storage.session.set({[samplesKey]:clocks});
      const before=await state();
      if(before.settings.followClock&&Object.keys(clocks).length===0){
        const next=observeCompany(before,{state:'unknown'});
        if(next!==before)await chrome.storage.local.set({[stateKey]:next});
      }
    }
    const all=await contexts();
    if(!Object.hasOwn(all,tabId))return;
    delete all[tabId];
    await chrome.storage.session.set({[contextKey]:all});
  }).catch(()=>{});
}
chrome.tabs.onUpdated.addListener((id,info)=>{if(info.status==='loading'||info.discarded)forget(id)});
chrome.tabs.onRemoved.addListener(forget);

// Content scripts cannot subscribe to restricted session storage. Send only
// a change notice. Each panel asks the worker for its own refreshed view.
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='session'||!changes[contextKey])return;
  for(const key of Object.keys(changes[contextKey].newValue??{}))
    chrome.tabs.sendMessage(Number(key),{type:'refresh-local-view'}).catch(()=>{});
});
