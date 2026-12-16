// Pure, passive reader. No timers, page events, network calls, or page changes.
export function readCompany(doc,path){
  const text=n=>n?.innerText?.trim().replace(/\s+/g,' ')??'';
  const all=(q,r=doc)=>[...r.querySelectorAll(q)].filter(n=>
    !n.closest('[hidden],[inert],[aria-hidden="true"]')&&n.getClientRects().length&&
    n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}));
  const main=all('main,[role="main"]');
  const empty={state:'unknown'};
  if(main.length!==1||main[0].matches('[aria-busy=true]'))return empty;
  const panel=main[0];
  const time=/^\/(?:timecards|time|my-time)\/?$/.test(path);
  const dashboard=/^\/(?:dashboard\/?)?$/.test(path);
  const stamp=/^\d{1,4}:[0-5]\d:[0-5]\d$/;
  const seconds=v=>v.split(':').map(Number).reduce((t,x)=>t*60+x,0);
  const project=v=>/^(\d{6})(?![\d-])/.exec(v)?.[1];
  const summary={};
  if(time||dashboard){
    for(const [key,pattern] of [['day',/^today$/i],['week',/^this week$/i]]){
      const values=all('p',panel).filter(n=>pattern.test(text(n))).map(n=>text(n.nextElementSibling))
        .filter(v=>/^\d{1,3}(?:\.\d+)?\s*h(?:\s*[0-5]?\d\s*m)?$/i.test(v));
      if(values.length===1)summary[key]=values[0];
    }
  }
  const headers=all('header.bg-sidebar button').map(n=>{
    const parts=[...n.children].map(text);
    if(![n.children[1],n.children[2]].every(el=>el?.checkVisibility({checkVisibilityCSS:true})))return null;
    if(parts.length!==3||!stamp.test(parts[1])||!project(parts[2]))return null;
    return {id:project(parts[2]),seconds:seconds(parts[1])};
  }).filter(Boolean);
  const conflict={state:'conflict',summary};
  if(headers.length>1)return conflict;
  const h=headers[0];
  const labels=r=>all('button,[role="button"]',r).filter(n=>!n.disabled&&n.getAttribute('aria-disabled')!=='true')
    .map(n=>(n.getAttribute('aria-label')||text(n)).trim().toLowerCase());
  const nav=all('header.bg-sidebar').flatMap(labels);
  let source='header';
  if(time){
    const actions=labels(panel);
    if(actions.includes('clock in')&&!actions.includes('clock out'))return h?conflict:{state:'out',summary};
    const outgoing=all('button',panel).filter(n=>/^clock out$/i.test(n.getAttribute('aria-label')||text(n)));
    if(outgoing.length!==1||!actions.includes('clock out'))return {...empty,summary};
    const card=outgoing[0].parentElement?.parentElement;
    if(!card||card===panel)return {...empty,summary};
    const fields=all('span',card).map(text);
    if(fields.some(t=>/^(paused|on break)$/i.test(t)))return {state:'paused',summary};
    const clocks=[...new Set(fields.filter(v=>stamp.test(v)))];
    const projects=[...new Set(fields.map(project).filter(Boolean))];
    if(!h||clocks.length!==1||projects.length!==1||!fields.some(v=>/^running$/i.test(v))||
       !labels(card).includes('switch job')||projects[0]!==h.id||Math.abs(seconds(clocks[0])-h.seconds)>2)return conflict;
    source='timecard';
  }
  if(dashboard){
    const statuses=all('p',panel);
    if(statuses.some(n=>/^(clocked out|not clocked in)$/i.test(text(n))))return h?conflict:{state:'out',summary};
    const current=statuses.filter(n=>/^clocked in$/i.test(text(n)));
    if(current.length===1){
      const ids=all('p',current[0].parentElement).map(n=>project(text(n))).filter(Boolean);
      if(!h||ids.length!==1||ids[0]!==h.id)return conflict;
      source='dashboard';
    }
  }
  if(nav.includes('clock in'))return h?conflict:{state:'out',summary};
  if(!h)return {...empty,summary};
  return {state:'running',...h,summary,source};
}

export const lease=9000;
export function fresh(f,now=Date.now()){
  return !!f?.last&&now>=f.last&&now-f.last<=lease;
}

// This exception is for a throttled tab, never for a restart, a new
// document, a manual hold, a contradictory clock or a foreground gap.
export const maxBackgroundGap=12*3600000;
const agrees=(seconds,ms)=>seconds>0&&ms>0&&Math.abs(seconds*1000-ms)<=1150;

export function backgroundCheck(f,before,current,chosen){
  if(f?.phase!=='running'||f.manual||!f.join||!f.last||!Number.isInteger(f.seconds)||
     !current.documentId||before?.documentId!==current.documentId||
     chosen!==current.signal||chosen?.state!=='running'||chosen.id!==f.jobId||
     before.signal?.state!=='running'||before.signal.id!==f.jobId)return {};
  const gap=current.at-f.last,delta=chosen.seconds-f.seconds;
  if(gap<3500||current.at<before.at)return {};
  // A visibility event can run before the site redraws the header.
  // Keep the last confirmed checkpoint, never post speculative time.
  const waiting=before.pending?.anchor===f.last?before.pending:null;
  const hidden=!before.visible&&Math.abs(before.at-f.last)<=lease&&
    Math.abs(before.signal.seconds-f.seconds)<=2;
  if(!hidden&&!waiting)return {};
  if(gap>maxBackgroundGap||delta<0||chosen.seconds<before.signal.seconds)return {missed:true};
  if(agrees(delta,gap))return {recovered:true};
  const since=waiting?.visibleAt??(current.visible?current.at:null);
  if(delta*1000<gap&&(since===null||current.at-since<4000))
    return {pending:{anchor:f.last,visibleAt:since}};
  return {missed:true};
}

// Only corroborated forward readings earn time. An observed hidden interval
// must pass the same elapsed-time check as a foreground tick.
export function followSample(prior,signal,now,background=false){
  const f={...prior};
  const ok=signal?.state==='running'&&/^\d{6}$/.test(signal.id)&&Number.isInteger(signal.seconds)&&signal.seconds>=0;
  if(!ok){
    f.phase=['paused','conflict','out'].includes(signal?.state)?signal.state:'unknown';
    delete f.last;delete f.seconds;
    f.join=false;
    if(f.phase==='out')delete f.manual;
    return {follow:f};
  }
  const same=f.jobId===signal.id;
  const recent=same&&fresh(f,now)&&Number.isInteger(f.seconds);
  const delta=signal.seconds-f.seconds;
  const gap=now-f.last;
  const resumed=background&&same&&prior.phase==='running'&&!prior.manual&&prior.join&&
    gap<=maxBackgroundGap&&agrees(delta,gap);
  const canCount=(recent&&agrees(delta,gap))||resumed;
  if(!same){delete f.manual;f.jobId=signal.id}
  if(recent&&delta===0){
    if(gap>=3500){f.phase='paused';f.join=false}
    return {follow:f};
  }
  f.last=now;f.seconds=signal.seconds;
  f.phase=f.manual?'manual':canCount?'running':'checking';
  if(!canCount||f.manual){f.join=false;return {follow:f}}
  // Use the interval between accepted observations. Subtracting integer
  // display seconds here would split one session at each rounded tick.
  const start=prior.last;
  f.join=true;
  return {follow:f,interval:{jobId:f.jobId,start,end:now},extend:!!prior.join,resumed};
}

export function reconcile(samples,now){
  const recent=samples.filter(x=>x&&now>=x.at&&now-x.at<=lease);
  const visible=recent.filter(x=>x.visible);
  const pool=visible.length?visible:recent;
  const held=recent.find(x=>['paused','conflict','out'].includes(x.signal.state));
  if(held)return held.signal;
  const active=pool.filter(x=>x.signal.state==='running');
  if(!active.length)return {state:'unknown'};
  if(new Set(active.map(x=>x.signal.id)).size!==1)return {state:'conflict'};
  const chosen=active.sort((a,b)=>b.at-a.at)[0];
  if(active.some(v=>Math.abs(v.signal.seconds+(chosen.at-v.at)/1000-chosen.signal.seconds)>3))
    return {state:'conflict'};
  return chosen.signal;
}
