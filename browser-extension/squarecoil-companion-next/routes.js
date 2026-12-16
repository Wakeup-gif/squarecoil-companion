import {cleanJob,siteUrl} from './ledger.js';

// A visible project title and a design pane can describe two distinct IDs
// at the same location. Never invent a route from either ID.
export function headingLink(href,ids,label,ambiguous){
  const url=siteUrl(href);
  if(ambiguous||!url||ids.length!==1||!/^\d{4,12}$/.test(ids[0])||
     !/^\/projects\/[^/]+\/?$/.test(new URL(url).pathname))return null;
  return cleanJob({id:ids[0],label:label||ids[0],url});
}

// Prefer an open page to a stored link. Two open locations with the same
// identity must agree on the project path before we offer either.
export function openLocations(entries,activeId){
  const found=new Map(),blocked=new Set();
  for(const [tab,ctx] of entries){
    if(!ctx.ready||ctx.ambiguous)continue;
    for(const row of [ctx.job,ctx.project]){
      const job=cleanJob(row);
      if(!job?.url||blocked.has(job.id))continue;
      const old=found.get(job.id);
      if(old&&new URL(old.url).pathname.replace(/\/$/,'')!==new URL(job.url).pathname.replace(/\/$/,'')){
        blocked.add(job.id);found.delete(job.id);continue;
      }
      if(!old||Number(tab)===activeId)found.set(job.id,{...job,tabId:Number(tab)});
    }
  }
  return {routes:[...found.values()],blocked:[...blocked]};
}

export function directory({context:c,openJobs,state,locations}){
  const rows=new Map(),blocked=new Set(locations?.blocked);
  // A heading supplies a destination for a known project. Do not invent
  // a second timer candidate just because its order is open.
  const matched=(locations?.routes??[]).filter(j=>Object.hasOwn(state.jobs,j.id));
  for(const j of [c?.job,...openJobs,...matched,...c?.jobs??[],...Object.values(state.jobs).reverse()]){
    if(!j||rows.has(j.id))continue;
    rows.set(j.id,blocked.has(j.id)?{...j,unresolved:true}:j);
  }
  return rows;
}

export function rememberActiveLink(state,locations){
  const id=state.follow?.jobId;
  if(!id||state.follow.phase!=='running'||state.jobs[id]?.source!=='company')return state;
  const current=locations.routes.find(j=>j.id===id);
  if(!current)return state;
  const project=cleanJob(current);
  if(!project?.url)return state;
  return {...state,jobs:{...state.jobs,[id]:project}};
}
