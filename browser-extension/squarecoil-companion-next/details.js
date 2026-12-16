import {summary,jobTime,timerValue} from './ledger.js';
import {fresh,readCompany} from './company.js';
import {visibleClocks,inspectSite} from './site.js';
import {applyTheme,icon} from './view.js';

const fmt=ms=>{
  const t=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
};
const visible=n=>n&&!n.closest('[hidden],[inert],[aria-hidden=true],[data-state=closed]')&&
  n.getClientRects().length>0&&n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true});

// Return an insertion point only. Never move or replace native fields.
export function detailTarget(doc,context){
  if(!context.ready||context.ambiguous||!context.job)return null;
  const main=doc.querySelector('main,[role=main]');
  if(!main)return null;
  const titles=[...main.querySelectorAll('h1')].filter(visible);
  if(titles.length!==1)return null;
  const heading=titles[0];
  const numbers=[...heading.querySelectorAll(':scope > span')].filter(visible)
    .map(n=>n.innerText.trim()).filter(n=>/^\d{6}$/.test(n));
  const project=numbers[0],id=context.job.id;
  if(numbers.length!==1||id.split('-')[0]!==project)return null;
  if(id===project){
    // Only use the verified standalone project summary, outside its controls.
    const summary=heading.parentElement?.parentElement?.parentElement;
    if(!summary?.matches('div.flex.flex-col')||!summary.querySelector('.rounded-xl.text-brand-foreground')||
      !summary.parentElement||summary.closest('form,a,button,[role=button],[contenteditable=true]'))return null;
    return {node:summary,after:true,project,id};
  }
  if(!/^\d{6}-D\d+$/.test(id))return null;
  const orders=[...main.querySelectorAll('[role=region] h2')].filter(n=>visible(n)&&n.innerText.trim()===id);
  if(orders.length!==1)return null;
  const pane=orders[0].closest('[role=region]');
  const hours=[...pane.querySelectorAll('p,label')].filter(n=>visible(n)&&/^hours$/i.test(n.innerText.trim()));
  if(hours.length!==1)return null;
  const fields=hours[0].closest('div.grid.border-y');
  const node=fields&&[...fields.children].find(n=>n.contains(hours[0]));
  if(!node||node!==fields.lastElementChild||!pane.contains(fields)||!visible(node)||
    node.closest('form,a,button,[role=button],[contenteditable=true]'))return null;
  const style=doc.defaultView.getComputedStyle(node);
  if(style.display!=='grid'&&!(style.display==='flex'&&(style.flexWrap==='wrap'||style.flexDirection==='column')))return null;
  return {node,after:false,project,id};
}

export function confirmOrder(){
  if(document.hidden)return null;
  const target=detailTarget(document,inspectSite(document,location.href));
  const signal=readCompany(document,location.pathname);
  if(target&&!target.after&&signal.state==='running'&&signal.id===target.project)return target.id;
  return null;
}

function make(tag,cls,text=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;
  return el;
}
const set=(n,s)=>{if(n.textContent!==s)n.textContent=s};

export function createDetails(openWorkspace){
  const host=document.createElement('sc-companion-details');
  host.id='squarecoil-companion-details';
  host.setAttribute('data-sc-owned','inline-13');
  const shadow=host.attachShadow({mode:'open'});
  for(const type of ['click','keydown','keyup','pointerdown','mousedown','input','change','submit'])
    host.addEventListener(type,event=>event.stopPropagation());
  const css=make('link','');css.rel='stylesheet';css.href=chrome.runtime.getURL('theme.css');
  const root=make('div','companion embedded');
  root.setAttribute('role','region');root.setAttribute('aria-label','Companion job time');
  shadow.append(css,root);
  const top=make('div','detail-top'),brand=make('b','detail-brand','Companion'),status=make('span','phase');
  const grid=make('div','detail-grid'),controls=make('div','detail-actions');
  const info=make('p','detail-note'),warning=make('p','detail-warning');
  warning.setAttribute('role','status');
  let current=null,data=null,busy=false,error='',enabled=true;
  const metric=title=>{
    const item=make('div','metric'),value=make('strong',''),label=make('small','',title);
    item.append(label,value);grid.append(item);return {label,value};
  };
  const projectTime=metric('Project today'),designTime=metric('Order today'),siteTime=metric('Site timer');
  function button(text,cls,fn){
    const n=make('button',cls,text);n.type='button';
    n.addEventListener('click',e=>{if(e.isTrusted&&!busy)fn()});
    return n;
  }
  const dial=button('','metric-edit',()=>openWorkspace(current.project));
  const dialText=make('span','');
  dial.append(dialText,icon('edit'));
  projectTime.value.before(dial);
  const orderDial=button('','metric-edit',()=>openWorkspace(current.id));
  const orderText=make('span','');
  orderDial.append(orderText,icon('edit'));
  designTime.value.before(orderDial);
  const open=button('My jobs','workspace-link',()=>openWorkspace());
  const pause=button('Pause locally','local-pause',()=>{
    const s=data.state;
    if(s.settings.followClock)act(s.follow.manual?'release':'hold',current.project);
    else act(s.active?.since==null?'resume':'pause',s.active?.jobId);
  });
  const tag=button('Tag this order','local-tag',()=>act(data.state.follow.orderId===current.id?'untag':'tag',current.id));
  const clear=button('End tag','local-clear',()=>act('untag',data.state.follow.orderId));
  brand.prepend(icon('clock'));open.prepend(icon('jobs'));
  top.append(brand,status,open);controls.append(tag,pause,clear);root.append(top,grid,info,warning,controls);
  async function act(type,id){
    if(!current||!host.isConnected||!data)return;
    busy=true;error='';
    try{
      const result=await chrome.runtime.sendMessage({type,id,revision:data.state.revision});
      if(!result?.state)throw Error(result?.error||'Refresh Companion to reconnect.');
      if(result.state.revision>=data.state.revision)data=result;
    }catch(e){error=e.message}
    finally{busy=false;paint()}
  }
  function place(target){
    // Some page transitions clone the outer markup without its shadow tree.
    for(const shell of document.querySelectorAll('sc-companion-details[data-sc-owned="inline-13"]')){
      if(shell!==host&&!shell.shadowRoot&&!shell.hasChildNodes())shell.remove();
    }
    if(!target||!enabled){
      const changed=host.isConnected;
      host.remove();current=null;return changed;
    }
    const changed=!host.isConnected||current?.node!==target.node||current?.id!==target.id;
    if(changed){
      current=target;error='';
      if(target.after)target.node.after(host);else target.node.append(host);
      root.classList.toggle('summary-card',target.after);
      paint();
    }
    return changed;
  }
  function paint(){
    if(!data||!current||!host.isConnected)return;
    const s=data.state,f=s.follow,{id,project,after}=current;
    if(data.context?.job?.id!==id){root.hidden=true;return}
    root.hidden=false;
    const totals=summary(s),auto=s.settings.followClock,live=fresh(f),mine=live&&f?.jobId===project;
    const match=auto&&mine&&f.phase==='running';
    const manual=auto&&mine&&f.phase==='manual';
    const tagged=match&&f.orderId===id;
    const elapsed=jobTime(totals,project);
    const native=after?null:visibleClocks(document,id).order;
    const state=!auto?'Manual':f?.phase==='out'?'Clocked out':f?.phase==='conflict'?'Check clock':
      !live?'Waiting':!mine?'Other job':manual||f.phase==='paused'?'Paused':tagged?'Tagged':match?'Following':'Checking';
    status.className='phase '+(match?'following':'idle');set(status,state);
    const editable=s.settings.pinPanel&&!!s.jobs[project];
    dial.hidden=!editable;projectTime.value.hidden=editable;
    dial.setAttribute('aria-label','Edit local timer for '+project);
    set(projectTime.label,editable&&s.timers?.[project]?'Local timer':'Project today');
    set(dialText,fmt(timerValue(s,project,Date.now(),totals)));
    set(projectTime.value,fmt(elapsed));
    const orderEditable=!after&&s.settings.pinPanel&&data.context?.job?.id===id;
    orderDial.hidden=!orderEditable;designTime.value.hidden=!!orderEditable;
    orderDial.setAttribute('aria-label','Edit local timer for '+id);
    set(orderText,fmt(timerValue(s,id,Date.now(),totals)));
    set(designTime.label,after?'Project week':orderEditable&&s.timers?.[id]?'Order timer':'Order today');
    set(designTime.value,after?fmt(jobTime(totals,project,'week')):fmt(jobTime(totals,id)));
    set(siteTime.label,native?'Design timer':'Site timer');
    set(siteTime.value,native?.time??(mine?fmt(f.seconds*1000):'—'));
    const taggedElsewhere=!!f?.orderId&&f.orderId!==id;
    const localHere=!auto&&s.active&&[project,id].includes(s.active.jobId);
    const isPaused=manual||(localHere&&s.active.since==null);
    const notice=!auto?(localHere?(isPaused?'Local timer paused.':'Timing '+s.active.jobId+' manually.'):'Manual timing is available in My jobs.'):
      live&&!mine?'Company clock on '+f.jobId+'. No time added here.':
      tagged?'Time on '+id+' is included in the project total.':
      taggedElsewhere&&mine?'Tagging '+f.orderId+'.':
      manual?'Locally paused. SquareCoil is unchanged.':
      match&&!after?'Tracking project '+project+'. Tag this order to split out its time.':
      match?'Tracking project '+project+'.':'No new time added here.';
    set(info,notice);
    const stray=(data.runningOrders??[]).filter(key=>!live||key.split('-')[0]!==f?.jobId);
    const warn=error||(stray.length?'Separate design timer on '+stray[0]+(stray.length>1?' and '+(stray.length-1)+' more.':'.'):
      s.settings.warnMinutes&&elapsed>=s.settings.warnMinutes*60000?'Daily project warning reached.':'');
    set(warning,warn);warning.hidden=!warn;
    open.hidden=!s.settings.pinPanel;
    pause.hidden=!match&&!manual&&!localHere;
    const control=(node,label,glyph)=>{
      if(node.textContent!==label||!node.querySelector('svg'))node.replaceChildren(icon(glyph),document.createTextNode(label));
    };
    control(pause,isPaused?'Resume locally':'Pause locally',isPaused?'play':'pause');
    tag.hidden=after||!match;
    control(tag,tagged?'End tag':taggedElsewhere?'Move tag here':'Tag this order','tag');
    tag.classList.toggle('primary',!tagged);
    clear.hidden=!match||!after||!f?.orderId;
    controls.hidden=tag.hidden&&pause.hidden&&clear.hidden;
  }
  setInterval(()=>{if(!document.hidden)paint()},1000);
  return {
    place,
    get attached(){return host.isConnected},
    update(next){
      data=next;enabled=next.state.settings.embed!==false;
      if(!enabled){place(null);return}
      applyTheme(root,next.context?.theme);
      place(detailTarget(document,next.context??{}));
      paint();
    },
  };
}
