import {cleanJob,origin} from './ledger.js';

const display=/\b\d{4,12}(?:-(?:D|WO)\d{1,8})\b/gi;
const projectDisplay=/^\s*(?:project\s*#?\s*)?(\d{4,12})(?=\s*$|\s+[-–—:])/i;
const txt=node=>node?.textContent?.trim().replace(/\s+/g,' ')??'';
const ids=value=>[...new Set((value.match(display)??[]).map(s=>s.toUpperCase()))];

export function inspectSite(doc,href){
  const url=new URL(href);
  const main=doc.querySelector('main');
  if(!main||main.getAttribute('aria-busy')==='true')return {job:null,jobs:[],company:'unknown',design:'unknown',ready:false};
  const shown=node=>typeof node.getClientRects!=='function'||node.getClientRects().length>0;
  const headings=[...main.querySelectorAll('h1,h2,h3,[role="heading"]')].filter(shown).map(txt);
  const markers=[...main.querySelectorAll('[role="region"] p')].filter(node=>shown(node)&&/^design order$/i.test(txt(node)));
  const pane=markers.length===1?markers[0].closest('[role="region"]'):null;
  const paneTitle=markers.length===1?markers[0].nextElementSibling?.querySelector('h2'):null;
  const paneIds=paneTitle&&shown(paneTitle)?ids(txt(paneTitle)):[];
  const scoped=/^\/projects\/[^/]+(?:\/work-orders\/[^/]+)?\/?$/.test(url.pathname);
  const headingIds=paneIds.length?paneIds:[...new Set(headings.flatMap(ids))];
  const projectIds=[...new Set([...headings,...[...main.querySelectorAll('h1 > span')].filter(shown).map(txt)]
    .map(s=>projectDisplay.exec(s)?.[1]).filter(Boolean))];
  const title=paneIds.length===1?txt(paneTitle):headingIds.length===1?headings.find(h=>ids(h).includes(headingIds[0])):headings.find(h=>projectDisplay.test(h));
  const currentId=headingIds.length===1?headingIds[0]:headingIds.length===0&&projectIds.length===1?projectIds[0]:null;
  const job=scoped&&currentId?cleanJob({id:currentId,label:title,url:href}):null;
  const jobs=new Map();
  for(const anchor of main.querySelectorAll('a[href]')){
    if(!shown(anchor)||jobs.size>=100)continue;
    const text=txt(anchor), maybe=ids(text);
    const key=maybe.length===1?maybe[0]:projectDisplay.exec(text)?.[1];
    if(!key||!anchor.href?.startsWith(origin+'/projects/'))continue;
    const item=cleanJob({id:key,label:text,url:anchor.href});
    if(item)jobs.set(item.id,item);
  }
  if(job)jobs.set(job.id,job);
  const buttons=(scope,pattern)=>[...scope.querySelectorAll('button,[role="button"]')]
    .filter(shown).map(x=>(x.getAttribute('aria-label')||txt(x)).trim()).filter(x=>pattern.test(x));
  const onTime=/^\/(?:timecards|my-time|time)\/?$/.test(url.pathname);
  const clock=onTime?[...new Set(buttons(main,/^(?:Clock in|Clock out|Switch job)$/i))]:[];
  const timer=job?.id.includes('-D')?[...new Set(buttons(pane??main,/^(?:Start|Pause|Resume|Stop) timer$/i))]:[];
  return {job,jobs:[...jobs.values()],ready:true,
    company:clock.length?clock.join(' · '):'unknown',
    design:timer.length?timer.join(' · '):'unknown'};
}

const tokens={
  canvas:['--sc-refresh-canvas','--sc-theme-app','--background'],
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
  theme.font=body.fontFamily.slice(0,160);
  return theme;
}
