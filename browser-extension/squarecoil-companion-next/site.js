import {headingLink} from './routes.js';
import {cleanJob,origin,siteUrl} from './ledger.js';

const display=/\b\d{4,12}-(?:D|WO)\d{1,8}\b/gi;
const projectDisplay=/^\s*(?:project\s*#?\s*)?(\d{4,12})(?=\s*$|\s+[-–—:·])/i;
const txt=n=>(n?.innerText??n?.textContent??'').trim().replace(/\s+/g,' ');
const ids=value=>[...new Set((value.match(display)??[]).map(s=>s.toUpperCase()))];
const shown=n=>{
  if(!n||n.closest('[hidden],[inert],[aria-hidden="true"],[data-state="closed"]'))return false;
  if(!n.getClientRects().length||n.checkVisibility&&!n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;
  for(let p=n.parentElement;p&&p.tagName!=='BODY';p=p.parentElement){
    if(!p.clientHeight&&p.ownerDocument.defaultView.getComputedStyle(p).overflowY!=='visible')return false;
  }
  return true;
};
const visible=(scope,selector)=>[...scope.querySelectorAll(selector)].filter(shown);
const controls=scope=>visible(scope,'button,[role="button"]').map(n=>(n.getAttribute('aria-label')||txt(n)).trim());
const labels=(values,pattern)=>[...new Set(values.filter(v=>pattern.test(v)))].join(' · ')||'unknown';

export function inspectSite(doc,href){
  const url=new URL(href);
  const mains=visible(doc,'main,[role="main"]');
  const main=mains[0];
  const blank={job:null,jobs:[],company:'unknown',design:'unknown',ready:false};
  if(url.origin!==origin||mains.length!==1||main.matches('[aria-busy="true"]')||
    visible(main,'[aria-busy="true"]').length)return blank;
  const onTime=/^\/(?:timecards|my-time|time)\/?$/.test(url.pathname);
  const company=onTime?labels(controls(main),/^(?:Clock in|Clock out|Switch job)$/i):'unknown';
  const scoped=!!siteUrl(href);
  const headings=visible(main,'h1,h2,h3,[role="heading"]');
  const titles=headings.filter(n=>n.matches('h1,[aria-level="1"]'));
  const title=titles.length===1?titles[0]:null;
  const parts=title?visible(title,':scope > span').map(txt):[];
  const titleIds=parts.map(x=>projectDisplay.exec(x)?.[1]).filter(Boolean);
  if(!titleIds.length&&title&&projectDisplay.test(txt(title)))titleIds.push(projectDisplay.exec(txt(title))[1]);
  const project=titleIds.length===1?titleIds[0]:undefined;
  const name=(parts.length>1?parts.filter(x=>x!==project).join(' '):txt(title).replace(projectDisplay,'')).replace(/^\s*[-·–—:]\s*/,'').trim();
  const markers=visible(main,'[role="region"] p').filter(n=>/^design order$/i.test(txt(n)));
  const pane=markers.length===1?markers[0].closest('[role="region"]'):null;
  const candidates=pane?visible(pane,'h2,[role="heading"]'):headings.filter(n=>/^(?:(?:design|work) order\s*#?\s*)?\d{4,12}-(?:D|WO)\d+\b/i.test(txt(n)));
  const matches=candidates.flatMap(n=>ids(txt(n)));
  const conflict=titleIds.length>1||markers.length>1||titles.length>1||matches.length>1||
    (markers.length===1&&(matches.length!==1||!matches[0].includes('-D')))||
    (project&&matches.length===1&&!matches[0].startsWith(project+'-'));
  // Never promote a collapsed or unresolved order to its parent project.
  const unresolved=!matches.length&&(url.pathname.includes('/work-orders/')||
    ['designOrderId','orderId','designId','designOrder'].some(k=>url.searchParams.has(k))||
    headings.some(h=>/^design orders?\b/i.test(txt(h))));
  const id=conflict||unresolved?null:matches[0]??project;
  const job=scoped&&id?cleanJob({id,label:name||id,url:href}):null;
  const jobs=new Map();
  const ambiguous=new Set();
  for(const anchor of main.querySelectorAll('a[href]')){
    if(jobs.size>=100)break;
    if(!anchor.href.startsWith(origin+'/projects/')||!shown(anchor))continue;
    const text=txt(anchor), list=ids(text);
    const key=list.length===1?list[0]:list.length===0?projectDisplay.exec(text)?.[1]:null;
    if(!key||ambiguous.has(key))continue;
    const item=cleanJob({id:key,label:text,url:anchor.href});
    if(!item)continue;
    if(jobs.has(key)&&jobs.get(key).url!==item.url){jobs.delete(key);ambiguous.add(key);continue}
    jobs.set(key,item);
  }
  if(job)jobs.set(job.id,job);
  let design='unknown';
  if(job?.id.includes('-D')){
    const scope=pane??main;
    const hours=visible(scope,'label,p,h2,h3,span,dt').filter(n=>/^hours$/i.test(txt(n)));
    if(hours.length===1){
      const words=controls(scope);
      const stop=words.filter(v=>/^\d{1,4}:[0-5]\d:[0-5]\d\s*[·•-]\s*Stop$/i.test(v));
      const explicit=words.filter(v=>/^(?:Start|Pause|Resume|Stop) timer$/i.test(v));
      if((stop.length===1||explicit.filter(v=>/^Stop timer$/i.test(v)).length===1)&&!explicit.some(v=>/^Start/i.test(v))){
        const pair=words.filter(v=>/^(Pause|Resume)( timer)?$/i.test(v));
        if(pair.length<=1)design=[...pair,stop.length?'Stop':'Stop timer'].join(' · ');
      }else if(!stop.length&&explicit.length===1)design=explicit[0];
    }
  }
  return {job,project:scoped?headingLink(href,titleIds,name,conflict||unresolved):null,jobs:[...jobs.values()],ready:true,company,design,ambiguous:conflict||unresolved};
}

// A displayed duration is evidence about that label alone. Never use it
// to start a local interval, infer a payroll state, or populate backup data.
export function visibleClocks(doc,jobId){
  const stamp=/\b\d{1,4}:[0-5]\d:[0-5]\d\b/g;
  const candidates=visible(doc,'header.bg-sidebar button').map(txt).filter(v=>
    !/\b(?:AM|PM)\b/i.test(v)&&v.match(stamp)?.length===1&&v.match(/\b\d{6}\b/g)?.length===1);
  const header=candidates.length===1?candidates[0]:null;
  const result={header:header?{id:header.match(/\b\d{6}\b/)[0],time:header.match(stamp)[0]}:null,order:null};
  if(!jobId?.includes('-D'))return result;
  const panes=visible(doc,'main [role="region"] p').filter(p=>/^design order$/i.test(txt(p)));
  if(panes.length!==1)return result;
  const pane=panes[0].closest('[role="region"]');
  const orders=visible(pane,'h2').flatMap(h=>ids(txt(h)));
  if(orders.length!==1||orders[0]!==jobId)return result;
  const stops=visible(pane,'button[aria-label="Stop timer" i]').filter(n=>!n.disabled);
  const times=stops.length===1?txt(stops[0]).match(stamp):null;
  if(times?.length===1)result.order={id:jobId,time:times[0]};
  return result;
}

const tokens={
  canvas:['--sc-refresh-canvas','--sc-theme-app','--background'],
  raised:['--sc-refresh-raised','--sc-theme-raised','--secondary'],
  field:['--sc-refresh-field','--sc-theme-field','--input'],
  selection:['--sc-refresh-selection','--sc-theme-selection'],
  surface:['--sc-refresh-surface','--sc-theme-surface','--card'],
  ink:['--sc-refresh-ink','--sc-theme-text','--foreground'],
  muted:['--sc-refresh-muted','--sc-theme-subdued','--muted-foreground'],
  line:['--sc-refresh-line','--sc-theme-border','--border'],
  accent:['--sc-refresh-accent','--sc-theme-accent','--primary'],
  onAccent:['--sc-refresh-on-accent','--sc-theme-onAccent','--primary-foreground'],
};
export function sampleTheme(doc){
  const html=doc.documentElement;
  const view=doc.defaultView;
  const style=view.getComputedStyle(html);
  const body=view.getComputedStyle(doc.body??html);
  const theme={};
  for(const [key,names] of Object.entries(tokens)){
    for(const name of names){
      const color=style.getPropertyValue(name).trim()||body.getPropertyValue(name).trim();
      if(!color)continue;
      if(view.CSS.supports('color',color)){theme[key]=color;break}
      if(/^[-.\d]+(?:deg)?\s+[-.\d]+%\s+[-.\d]+%$/.test(color)){theme[key]='hsl('+color+')';break}
    }
  }
  const editor=html.getAttribute('data-sc-personal-theme');
  theme.outlined=editor==='outlined';
  theme.scheme=html.classList.contains('dark')||style.colorScheme==='dark'||body.colorScheme==='dark'||
    (style.colorScheme!=='light'&&body.colorScheme!=='light'&&!html.classList.contains('light')&&view.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
  theme.font=view.getComputedStyle(doc.querySelector('main')??doc.body??html).fontFamily.slice(0,160);
  return theme;
}
