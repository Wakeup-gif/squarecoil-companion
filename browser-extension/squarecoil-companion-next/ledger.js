export const origin='https://app.squarecoil.com';
export const stateKey='companion.next.v1';
export const defaultSettings={followTabs:false,warnMinutes:120,pinPanel:true};
const limit=10000;
const id=/^\d{4,12}(?:-(?:D|WO)\d{1,8})?$/;
export const empty=()=>({version:1,revision:0,active:null,jobs:{},sessions:[],settings:{...defaultSettings}});

export function siteUrl(value){
  try{
    const url=new URL(value,origin);
    if(url.origin!==origin||url.username||url.password||!/^\/(?:design|projects(?:\/[^/]+(?:\/work-orders\/[^/]+)?)?|production)\/?$/.test(url.pathname))return null;
    for(const key of [...url.searchParams.keys()]){
      if(!['designOrderId','orderId','tab','designId','designOrder'].includes(key))url.searchParams.delete(key);
    }
    url.hash='';
    return url.href;
  }catch{return null}
}

export function cleanJob(job){
  const key=typeof job?.id==='string'?job.id.toUpperCase():'';
  const url=siteUrl(job?.url);
  if(!id.test(key)||!url)return null;
  return {id:key,label:(typeof job.label==='string'?job.label.trim().slice(0,160):'')||key,url};
}

export function cleanSettings(settings){
  const warn=Number(settings?.warnMinutes);
  return {
    followTabs:settings?.followTabs===true,
    warnMinutes:Number.isInteger(warn)&&warn>=0&&warn<=1440?warn:defaultSettings.warnMinutes,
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
  return Math.max(now,state.sessions.at(-1)?.end??0);
}

export function change(previous,action,now=Date.now()){
  const state=structuredClone(previous);
  const before=JSON.stringify(state);
  const job=cleanJob(action.job);
  switch(action.type){
    case 'context':
      if(job&&state.jobs[job.id]&&JSON.stringify(state.jobs[job.id])!==JSON.stringify(job))state.jobs[job.id]=job;
      if(!job||!state.settings.followTabs||state.active?.since==null||state.active.jobId===job.id)break;
      finalize(state,now);
      state.jobs[job.id]=job;
      state.active={jobId:job.id,since:startTime(state,now),startedAt:startTime(state,now)};
      break;
    case 'start':
      if(!job)throw Error('Open or choose a verified job first.');
      if(state.active?.jobId===job.id&&state.active.since!=null)break;
      finalize(state,now);
      state.jobs[job.id]=job;
      state.active={jobId:job.id,since:startTime(state,now),startedAt:startTime(state,now)};
      break;
    case 'pause':
      if(state.active?.since==null)break;
      finalize(state,now);
      state.active.since=null;
      break;
    case 'resume':
      if(state.active&&state.active.since==null)state.active.since=startTime(state,now);
      break;
    case 'stop':
      finalize(state,now);
      state.active=null;
      break;
    case 'settings':
      state.settings=cleanSettings(action.settings);
      break;
    case 'restore': {
      if(state.active)throw Error('Stop the local timer before restoring history.');
      const backup=validateBackup(action.backup,now);
      state.jobs={...backup.jobs,...state.jobs};
      const unique=new Map([...state.sessions,...backup.sessions].map(s=>[s.jobId+':'+s.start+':'+s.end,s]));
      const sessions=[...unique.values()].sort((a,b)=>a.start-b.start);
      if(sessions.length>limit||sessions.some((s,i)=>i>0&&s.start<sessions[i-1].end))throw Error('The backup overlaps local history.');
      state.sessions=sessions;
      state.settings=backup.settings;
      break;
    }
    default: throw Error('Unsupported local timer action.');
  }
  if(JSON.stringify(state)===before)return previous;
  state.revision++;
  return state;
}

export function backupOf(state){
  return {version:1,jobs:state.jobs,sessions:state.sessions,settings:state.settings};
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
    if(!s||!Object.hasOwn(jobs,s.jobId)||!Number.isSafeInteger(s.start)||!Number.isSafeInteger(s.end)||
      s.start<0||s.start>=s.end||s.end>now)throw Error('Invalid time entry in backup.');
    return {jobId:s.jobId,start:s.start,end:s.end};
  });
  return {jobs,sessions,settings:cleanSettings(data.settings)};
}

export function summary(state,now=Date.now()){
  const today=new Date(now);
  today.setHours(0,0,0,0);
  const week=new Date(today);
  week.setDate(today.getDate()-(today.getDay()+6)%7);
  const byJob={};
  let daily=0,weekly=0;
  const entries=state.active?.since==null?state.sessions:
    [...state.sessions,{jobId:state.active.jobId,start:state.active.since,end:now}];
  for(const entry of entries){
    const duration=from=>Math.max(0,Math.min(now,entry.end)-Math.max(+from,entry.start));
    const d=duration(today),w=duration(week);
    const totals=byJob[entry.jobId]??={today:0,week:0};
    totals.today+=d;totals.week+=w;daily+=d;weekly+=w;
  }
  return {daily,weekly,byJob};
}
