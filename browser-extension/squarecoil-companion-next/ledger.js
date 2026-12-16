import {cleanLook} from './look.js';
import {followSample,fresh} from './company.js';
export const origin='https://app.squarecoil.com';
export const stateKey='companion.next.v1';
export const defaultSettings={followClock:true,embed:true,hideGenie:true,followTabs:false,warnMinutes:120,pinPanel:true};
const limit=10000;
const id=/^\d{4,12}(?:-(?:D|WO)\d{1,8})?$/;
export const empty=()=>({version:1,revision:0,active:null,jobs:{},sessions:[],settings:{...defaultSettings}});

export function siteUrl(value){
  try{
    if(typeof value!=='string'||value.length>1024)return null;
    const url=new URL(value,origin);
    if(url.origin!==origin||url.username||url.password||
       !/^\/projects\/[a-z0-9_-]{1,120}(?:\/work-orders\/[a-z0-9_-]{1,120})?\/?$/i.test(url.pathname)||
       /\/(?:new|create|edit|delete|update|start|stop|clock|logout)(?:\/|$)/i.test(url.pathname))return null;
    for(const key of [...url.searchParams.keys()]){
      if(!['designOrderId','orderId','tab','designId','designOrder'].includes(key)||url.searchParams.getAll(key).length!==1||!/^[a-z0-9_-]{1,100}$/i.test(url.searchParams.get(key)))url.searchParams.delete(key);
    }
    url.hash='';
    return url.href;
  }catch{return null}
}

export function cleanJob(job){
  const key=typeof job?.id==='string'?job.id.toUpperCase():'';
  const url=siteUrl(job?.url);
  if(job?.source==='company'&&/^\d{6}$/.test(key)&&job.url===null)
    return {id:key,label:'Company project',source:'company',url:null};
  if(!id.test(key)||!url)return null;
  return {id:key,label:(typeof job.label==='string'?job.label.trim().slice(0,160):'')||key,url};
}

export function cleanSettings(settings){
  const warn=Number(settings?.warnMinutes);
  return {
    followClock:settings?.followClock===true,
    followTabs:settings?.followClock!==true&&settings?.followTabs===true,
    warnMinutes:Number.isInteger(warn)&&warn>=0&&warn<=1440?warn:defaultSettings.warnMinutes,
    hideGenie:settings?.hideGenie!==false,
    embed:settings?.embed!==false,
    pinPanel:settings?.pinPanel!==false,
  };
}

function finalize(state,now){
  const active=state.active;
  if(active?.since!=null&&now>active.since){
    if(state.sessions.length>=limit)throw Error('Local history is full. Back it up before continuing.');
    state.sessions.push({jobId:active.jobId,start:active.since,end:now});
  }
}

function startTime(state,now){
  if(state.sessions.length>=limit)throw Error('History is full. Save and archive completed sessions before starting.');
  return Math.max(now,state.sessions.at(-1)?.end??0);
}

// Stopwatch edits are local display anchors. No fabricated sessions, negative
// intervals or modifications to the daily, weekly or company totals.
export function parseTimer(text){
  const m=typeof text==='string'&&/^(\d{1,5}):([0-5]\d):([0-5]\d)$/.exec(text.trim());
  if(!m)throw Error('Enter hours, minutes and seconds, like 01:25:00.');
  return (+m[1]*3600 + +m[2]*60 + +m[3])*1000;
}
function validAnchor(a,now){
  return a&&Number.isSafeInteger(a.at)&&a.at>0&&a.at<=now&&
    Number.isSafeInteger(a.ms)&&a.ms>=0&&a.ms<360000000000;
}
export function timerValue(state,id,now=Date.now(),totals){
  if(!id)return 0;
  const mark=state.timers?.[id];
  if(!mark)return jobTime(totals??summary(state,now),id);
  let ms=mark.ms;
  for(let i=state.sessions.length-1;i>=0;i--){
    const entry=state.sessions[i];
    if(entry.end<=mark.at)break;
    if(entry.jobId===id||entry.orderId===id)
      ms+=Math.max(0,Math.min(now,entry.end)-Math.max(mark.at,entry.start));
  }
  const a=state.active;
  if(a?.jobId===id&&a.since!=null)ms+=Math.max(0,now-Math.max(mark.at,a.since));
  return ms;
}

function setHold(state,id,paused,now){
  const f=state.follow;
  if(!state.settings.followClock||!fresh(f,now)||!['running','manual'].includes(f.phase)||
      f.jobId!==id)throw Error('Wait for a matching active company clock.');
  if(paused)delete f.cuts;
  f.manual=paused;
  f.phase=f.manual?'manual':'checking';
  f.join=false;
  // Never credit the interval across a pause or release.
  if(!f.manual){
    if(f.orderId)f.resumeTag={last:f.last,seconds:f.seconds};
    delete f.last;delete f.seconds;
  }
}

export function change(previous,action,now=Date.now()){
  const state=structuredClone(previous);
  const before=JSON.stringify(state);
  const job=cleanJob(action.job);
  if(state.settings.followClock&&['context','start','resume','pause','stop'].includes(action.type))
    throw Error('Use the local pause control or turn off company following first.');
  switch(action.type){
    case 'follow-again':
      if(state.settings.followClock)break;
      finalize(state,now);
      state.active=null;
      delete state.follow;
      state.settings.followClock=true;
      state.settings.followTabs=false;
      break;
    case 'set-timer': {
      const {id,mode}=action;
      if(!job||id!==job.id)throw Error('Choose an available job first.');
      if(mode==='clear'){
        if(state.timers)delete state.timers[id];
        break;
      }
      if(!['pause','resume','manual','manual-hold'].includes(mode))throw Error('Choose a local timer action.');
      const mark={at:now,ms:action.ms};
      if(!validAnchor(mark,now))throw Error('Invalid timer value.');
      const f=state.follow,auto=state.settings.followClock;
      const linked=auto&&f&&f.jobId===id;
      if(mode==='manual'||mode==='manual-hold'){
        // Explicit command. Drop the follow lease, never continue two clocks.
        state.settings.followClock=false;
        state.settings.followTabs=false;
        delete state.follow;
        finalize(state,now);
        state.active={jobId:id,since:mode==='manual'?startTime(state,now):null,startedAt:now};
      }else if(auto){
        if(!linked||!fresh(f,now)||!['running','manual'].includes(f.phase))
          throw Error('The company clock changed. Reopen the timer to continue.');
        if(mode==='pause'){
          setHold(state,id,true,now);
        }else if(f.manual){
          setHold(state,f.jobId,false,now);
        }
      }else if(mode==='resume'){
        if(state.active?.jobId!==id||state.active?.since==null){
          finalize(state,now);
          state.active={jobId:id,since:startTime(state,now),startedAt:now};
        }
      }else{
        finalize(state,now);
        state.active={jobId:id,since:null,startedAt:now};
      }
      state.jobs[id]=job;
      (state.timers??={})[id]=mark;
      break;
    }
    case 'show-dock':
      state.settings.pinPanel=action.value===true;
      break;
    case 'tab-close':
    case 'tab-open':
    case 'tab-move': {
      if(!job||job.id!==action.id||!Array.isArray(action.visible)||action.visible.length>limit)
        throw Error('Choose a known tab.');
      const hidden=state.closedTabs??=[];
      const order=[];
      for(const item of action.visible){
        const known=cleanJob(item);
        if(!known||hidden.includes(known.id)||order.includes(known.id))throw Error('Tabs changed. Try again.');
        order.push(known.id);
        state.jobs[known.id]=known;
      }
      // Retain any tabs that are currently only present in another window.
      for(const key of state.tabOrder??[])if(!order.includes(key)&&!hidden.includes(key))order.push(key);
      const index=order.indexOf(job.id);
      state.jobs[job.id]=job;
      if(action.type==='tab-close'){
        if(index<0)throw Error('Tab already closed.');
        order.splice(index,1);
        state.lastDismissed={id:job.id,index,pinned:!!state.pins?.includes(job.id)};
        state.closedTabs=[job.id,...hidden.filter(k=>k!==job.id)];
        state.pins=(state.pins??[]).filter(k=>k!==job.id);
      }else if(action.type==='tab-open'){
        state.closedTabs=hidden.filter(k=>k!==job.id);
        const saved=state.lastDismissed;
        if(action.undo){
          if(!saved||saved.id!==job.id||hidden[0]!==job.id||index>=0)throw Error('This tab has already changed.');
          order.splice(Math.min(order.length,saved.index),0,job.id);
          if(saved.pinned&&(state.pins??[]).length<4)
            state.pins=order.filter(k=>k===job.id||state.pins?.includes(k));
        }else if(index<0)order.push(job.id);
        if(saved?.id===job.id)delete state.lastDismissed;
      }else{
        if(index<0||!Number.isInteger(action.to)||action.to<0||action.to>=order.length)
          throw Error('Invalid tab position.');
        order.splice(index,1);
        order.splice(action.to,0,job.id);
        if(state.pins)state.pins=order.filter(k=>state.pins.includes(k));
      }
      state.tabOrder=order;
      break;
    }
    case 'compact':
      state.compact=action.value===true;
      break;
    case 'pin':
    case 'unpin':
    case 'earlier':
    case 'later': {
      const pins=state.pins??=[];
      const at=pins.indexOf(action.id);
      if(action.type==='pin'){
        if(!job||job.id!==action.id)throw Error('That job is no longer available.');
        if(at>=0)break;
        if(pins.length>=4)throw Error('Four saved tabs. Unpin one to make room.');
        state.jobs[job.id]=job;
        pins.push(job.id);
        if(state.closedTabs)state.closedTabs=state.closedTabs.filter(k=>k!==job.id);
        if(state.tabOrder&&!state.tabOrder.includes(job.id))state.tabOrder.push(job.id);
      }else if(at>=0){
        if(action.type==='unpin')pins.splice(at,1);
        else{
          const to=at+(action.type==='earlier'?-1:1);
          if(to>=0&&to<pins.length){
            const order=state.tabOrder;
            if(order&&order.includes(pins[at])&&order.includes(pins[to])){
              const i=order.indexOf(pins[at]),j=order.indexOf(pins[to]);
              [order[i],order[j]]=[order[j],order[i]];
            }
            [pins[at],pins[to]]=[pins[to],pins[at]];
          }
        }
      }
      break;
    }
    case 'tag':
    case 'untag': {
      const f=state.follow;
      if(!state.settings.followClock||f?.phase!=='running'||!fresh(f,now))throw Error('Wait for a confirmed company clock.');
      if(action.type==='tag'){
        if(!job||!validOrder(job.id,f.jobId)||job.id!==action.id)throw Error('This order does not match the active project.');
        if(f.orderId===job.id)break;
        state.jobs[job.id]=job;
      }else if(!f.orderId||action.id!==f.orderId)throw Error('This tag has already changed.');
      // Mark the boundary. Only a later advancing clock can credit either side.
      f.cuts=[...(f.cuts??[]),{at:now,prior:f.orderId??null}];
      if(action.type==='tag')f.orderId=job.id;
      else delete f.orderId;
      break;
    }
    case 'hold':
    case 'release':
      setHold(state,action.id,action.type==='hold',now);
      break;
    case 'context':
      if(job&&state.jobs[job.id]&&JSON.stringify(state.jobs[job.id])!==JSON.stringify(job))state.jobs[job.id]=job;
      if(!job||!state.settings.followTabs||state.active?.since==null||state.active.jobId===job.id)break;
      finalize(state,now);
      state.jobs[job.id]=job;
      state.active={jobId:job.id,since:startTime(state,now),startedAt:startTime(state,now)};
      break;
    case 'start':
      if(!job)throw Error('Open or choose a verified job first.');
      if(state.active?.jobId===job.id){
        if(state.active.since==null){state.active.since=startTime(state,now);delete state.active.recovered;}
        break;
      }
      finalize(state,now);
      state.jobs[job.id]=job;
      state.active={jobId:job.id,since:startTime(state,now),startedAt:startTime(state,now)};
      break;
    case 'recover':
    case 'pause':
      if(state.active?.since==null)break;
      finalize(state,now);
      state.active.since=null;
      if(action.type==='recover')state.active.recovered=true;
      break;
    case 'resume':
      if(state.active&&state.active.since==null){state.active.since=startTime(state,now);delete state.active.recovered;}
      break;
    case 'stop':
      finalize(state,now);
      state.active=null;
      break;
    case 'archive':
      if(state.active||state.settings.followClock)throw Error('Stop local timing and switch to manual mode before archiving.');
      if(!state.sessions.length||action.count!==state.sessions.length)throw Error('Save a current backup before archiving.');
      state.sessions=[];
      delete state.timers;
      break;
    case 'settings': {
      const settings=cleanSettings(action.settings);
      if(!!state.settings.followClock!==settings.followClock){
        if(state.active)throw Error('Stop the manual timer before changing modes.');
        delete state.follow;
      }
      state.settings=settings;
      break;
    }
    case 'restore': {
      if(state.active||state.settings.followClock&&state.follow?.jobId)throw Error('Stop the local timer and use manual mode before restoring history.');
      const backup=validateBackup(action.backup,now);
      state.jobs={...backup.jobs,...state.jobs};
      const unique=new Map([...state.sessions,...backup.sessions].map(s=>[s.jobId+':'+s.start+':'+s.end,s]));
      const sessions=[...unique.values()].sort((a,b)=>a.start-b.start);
      if(Object.keys(state.jobs).length>limit||sessions.length>limit)throw Error('Combined history is too large.');
      if(sessions.some((s,i)=>i>0&&s.start<sessions[i-1].end))throw Error('The backup overlaps local history.');
      state.sessions=sessions;
      for(const [key,mark] of Object.entries(backup.timers)){
        if(!state.timers?.[key]||state.timers[key].at<mark.at)(state.timers??={})[key]=mark;
      }
      state.settings=backup.settings;
      if(backup.appearance)state.appearance=backup.appearance;
      // Merging an older backup must not resurrect tabs deliberately closed here.
      if(backup.pins)state.pins=[...new Set([...(state.pins??[]),...backup.pins])]
        .filter(k=>!state.closedTabs?.includes(k)).slice(0,4);
      if(!state.tabOrder&&backup.tabOrder){
        state.tabOrder=backup.tabOrder;
        state.closedTabs=backup.closedTabs.filter(k=>!state.pins?.includes(k));
      }
      delete state.follow;
      break;
    }
    default: throw Error('Unsupported local timer action.');
  }
  if(Object.keys(state.jobs).length>limit)throw Error('Too many saved jobs.');
  if(JSON.stringify(state)===before)return previous;
  state.revision++;
  return state;
}

export function backupOf(state,now=Date.now()){
  const copy=structuredClone(state);
  finalize(copy,now);
  return {version:1,jobs:copy.jobs,sessions:copy.sessions,settings:copy.settings,pins:copy.pins??[],timers:copy.timers??{},
    ...(copy.appearance?{appearance:cleanLook(copy.appearance)}:{}),
    ...(copy.tabOrder?{tabOrder:copy.tabOrder,closedTabs:copy.closedTabs??[]}:{} )};
}

export function elapsed(state,now=Date.now()){
  const a=state.active;
  if(!a)return 0;
  const prior=state.sessions.reduce((ms,s)=>s.jobId===a.jobId&&s.start>=a.startedAt?ms+s.end-s.start:ms,0);
  return prior+(a.since==null?0:Math.max(0,now-a.since));
}

// Export machine-safe fields only. Job names can contain arbitrary spreadsheet formulas.
export function csvOf(state,now=Date.now()){
  const tagged=state.sessions.some(s=>s.orderId);
  return ['Job ID,Start UTC,End UTC,Seconds'+(tagged?',Design order':''),...backupOf(state,now).sessions.map(s=>
    [s.jobId,new Date(s.start).toISOString(),new Date(s.end).toISOString(),(s.end-s.start)/1000,...(tagged?[s.orderId??'']:[])].join(',')
  )].join('\r\n')+'\r\n';
}

function validateBackup(data,now){
  if(data?.version!==1||!Array.isArray(data.sessions)||data.sessions.length>limit||!data.jobs||Array.isArray(data.jobs)||typeof data.jobs!=='object'){
    throw Error('Invalid Companion backup.');
  }
  const jobs={};
  for(const [key,value] of Object.entries(data.jobs)){
    const job=cleanJob(value);
    if(!job||job.id!==key)throw Error('Invalid job in backup.');
    jobs[key]=job;
  }
  if(Object.keys(jobs).length>limit)throw Error('Backup contains too many jobs.');
  const sessions=data.sessions.map(s=>{
    if(!s||typeof s.jobId!=='string'||!Object.hasOwn(jobs,s.jobId)||!Number.isSafeInteger(s.start)||!Number.isSafeInteger(s.end)||
      s.start<0||s.start>=s.end||s.end>now)throw Error('Invalid time entry in backup.');
    if(s.orderId!==undefined&&(!validOrder(s.orderId,s.jobId)||!jobs[s.orderId]))throw Error('Invalid order tag in backup.');
    return {jobId:s.jobId,start:s.start,end:s.end,...(s.orderId?{orderId:s.orderId}:{})};
  });
  const pins=data.pins;
  if(pins!==undefined&&(!Array.isArray(pins)||pins.length>4||pins.some(k=>typeof k!=='string'||!Object.hasOwn(jobs,k))))throw Error('Invalid saved tabs.');
  const timers={};
  if(data.timers!==undefined){
    if(!data.timers||typeof data.timers!=='object'||Array.isArray(data.timers))throw Error('Invalid local timers.');
    for(const [key,mark] of Object.entries(data.timers)){
      if(!Object.hasOwn(jobs,key)||!validAnchor(mark,now))throw Error('Invalid local timer in backup.');
      timers[key]={ms:mark.ms,at:mark.at};
    }
  }
  const tabOrder=data.tabOrder,closedTabs=data.closedTabs??[];
  if(tabOrder!==undefined||data.closedTabs!==undefined){
    if(!Array.isArray(tabOrder)||!Array.isArray(closedTabs)||
      tabOrder.length+closedTabs.length>limit)throw Error('Invalid tab list.');
    const all=[...tabOrder,...closedTabs];
    if(new Set(all).size!==all.length||all.some(k=>typeof k!=='string'||!Object.hasOwn(jobs,k))||
      closedTabs.some(k=>pins?.includes(k)))throw Error('Invalid tab list.');
  }
  return {jobs,sessions,settings:cleanSettings(data.settings),pins,timers,tabOrder,closedTabs,appearance:data.appearance?cleanLook(data.appearance):null};
}

export function summary(state,now=Date.now()){
  const today=new Date(now);
  today.setHours(0,0,0,0);
  const week=new Date(today);
  week.setDate(today.getDate()-(today.getDay()+6)%7);
  const byJob={},byOrder={};
  let daily=0,weekly=0;
  const entries=state.active?.since==null?state.sessions:
    [...state.sessions,{jobId:state.active.jobId,start:state.active.since,end:now}];
  for(const entry of entries){
    const duration=from=>Math.max(0,Math.min(now,entry.end)-Math.max(+from,entry.start));
    const d=duration(today),w=duration(week);
    const totals=byJob[entry.jobId]??={today:0,week:0};
    totals.today+=d;totals.week+=w;daily+=d;weekly+=w;
    if(entry.orderId){
      const order=byOrder[entry.orderId]??={today:0,week:0};
      order.today+=d;order.week+=w;
    }
  }
  return {daily,weekly,byJob,byOrder};
}

// Legacy exports contain both aggregate rows and timed intervals. Only exact,
// already identified jobs and consistent, completed intervals can be merged.
function csvRows(text){
  const rows=[];
  let row=[],field='',quoted=false;
  for(let i=0;i<=text.length;i++){
    const ch=text[i]??'\n';
    if(ch==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++}
      else quoted=!quoted;
    }else if(!quoted&&[',','\r','\n'].includes(ch)){
      row.push(field);field='';
      if(row.length>64||rows.length>30000)throw Error('Too many rows or columns.');
      if(ch!==','){
        if(row.some(Boolean))rows.push(row);
        row=[];
        if(ch==='\r'&&text[i+1]==='\n')i++;
      }
    }else field+=ch;
  }
  if(quoted||!rows.length)throw Error('Invalid CSV.');
  return rows;
}

export function importCsv(text,known,settings,now=Date.now()){
  const [header,...rows]=csvRows(text.replace(/^\uFEFF/,''));
  const column=(row,k)=>row[header.indexOf(k)];
  const legacy=header.includes('schema')&&header.includes('record_type');
  const tagged=header.join(',')==='Job ID,Start UTC,End UTC,Seconds,Design order';
  if(!legacy&&!tagged&&header.join(',')!=='Job ID,Start UTC,End UTC,Seconds')throw Error('Unknown Companion CSV format.');
  const verified=new Map(known.map(cleanJob).filter(Boolean).map(j=>[j.id,j]));
  const jobs={},sessions=[];
  let skipped=0;
  for(const row of rows){
    if(legacy&&column(row,'record_type')==='context')continue;
    if(row.length!==header.length||legacy&&(column(row,'schema')!=='squarecoil-job-timer-csv-v1'||column(row,'record_type')!=='session')){
      skipped++;continue;
    }
    const jobId=legacy?column(row,'project_id'):row[0];
    const job=verified.get(jobId);
    const start=legacy?Number(column(row,'session_start_at')):Date.parse(row[1]);
    const end=legacy?Number(column(row,'session_end_at')):Date.parse(row[2]);
    const duration=legacy?Number(column(row,'session_duration_ms')):Math.round(Number(row[3])*1000);
    if(!job||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<=0||start>=end||end>now||duration!==end-start){
      skipped++;continue;
    }
    const orderId=tagged?row[4]:null;
    if(orderId){
      if(!validOrder(orderId,jobId)||!verified.has(orderId)){skipped++;continue}
      jobs[orderId]=verified.get(orderId);
    }
    jobs[jobId]=job;
    sessions.push({jobId,start,end,...(orderId?{orderId}:{})});
  }
  if(!sessions.length)throw Error('No matched sessions. Open the matching projects and check the CSV dates.');
  return {backup:{version:1,jobs,sessions,settings},skipped};
}

function validOrder(order,project){
  return typeof order==='string'&&/^\d{6}-D\d{1,8}$/.test(order)&&order.split('-')[0]===project;
}

export function jobTime(totals,id,period='today'){
  return (totals.byJob[id]?.[period]??0)+(totals.byOrder[id]?.[period]??0);
}

// Every automatic interval ends at an observed reading, even across a
// background suspension. Never extrapolate from computer time alone.
export function observeCompany(previous,signal,now=Date.now(),background={}){
  if(!previous.settings.followClock||previous.active)return previous;
  const old=previous.follow;
  const {follow,interval,extend,resumed}=followSample(old,signal,now,background.recovered===true);
  if(background.missed&&old?.last)follow.gapAt=now;
  if(old?.jobId!==follow.jobId||follow.phase==='out')delete follow.gapAt;
  // A local hold can keep the tag, but only if the first post-resume
  // sample still agrees with the same fresh, uninterrupted site clock.
  const resume=old?.resumeTag;
  const continuous=resume&&fresh(resume,now)&&follow.phase==='checking'&&
    follow.seconds>=resume.seconds&&Math.abs((follow.seconds-resume.seconds)*1000-(now-resume.last))<=1150;
  delete follow.resumeTag;
  if(old?.jobId!==follow.jobId||(!fresh(old,now)&&!continuous&&!resumed)||['out','unknown','conflict','full'].includes(follow.phase)||
    (follow.phase==='checking'&&old?.phase!=='manual'&&old?.last!==undefined)){
    delete follow.orderId;delete follow.cuts;
  }
  const s={...previous,follow};
  if(follow.jobId&&!s.jobs[follow.jobId]){
    const id=follow.jobId;
    if(Object.keys(s.jobs).length>=limit)return previous;
    s.jobs={...s.jobs,[id]:{id,label:'Company project',source:'company',url:null}};
  }
  if(interval){
    const append=(from,to,orderId)=>{
      const tail=s.sessions.at(-1);
      const start=Math.max(from,tail?.end??0);
      if(start>=to)return;
      if(extend&&tail?.jobId===interval.jobId&&tail.end===start&&tail.orderId===(orderId||undefined))
        s.sessions=[...s.sessions.slice(0,-1),{...tail,end:to}];
      else if(s.sessions.length<limit)
        s.sessions=[...s.sessions,{jobId:interval.jobId,start,end:to,...(orderId?{orderId}:{})}];
      else{follow.phase='full';follow.join=false}
    };
    let from=interval.start;
    for(const cut of follow.cuts??[]){
      const end=Math.max(from,Math.min(cut.at,interval.end));
      append(from,end,cut.prior);from=end;
    }
    append(from,interval.end,follow.orderId);
    delete follow.cuts;
  }
  if(JSON.stringify(old)===JSON.stringify(follow))return previous;
  if(old?.phase!==follow.phase||old?.jobId!==follow.jobId||old?.orderId!==follow.orderId)s.revision++;
  return s;
}
