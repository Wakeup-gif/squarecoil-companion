import {timerValue,parseTimer,jobTime} from './ledger.js';
import {fresh} from './company.js';

const fmt=ms=>{
  const n=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
};
const short=ms=>ms<60000?Math.floor(ms/1000)+'s':(ms>=3600000?Math.floor(ms/3600000)+'h ':'')+Math.floor(ms/60000)%60+'m';
const describe=j=>j?.label?.replace(new RegExp('^'+j.id+'\\s*[-·–—:]?\\s*'),'')||'';
const write=(n,t)=>{if(n.textContent!==t)n.textContent=t};
function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function button(label,fn,cls){
  const n=el('button',label,cls);
  n.type='button';n.addEventListener('click',event=>{if(event.isTrusted)fn()});
  return n;
}
export function icon(name){
  const paths={
    clock:'M9 2h6 M12 5v2 M19 6l-1.6 1.6 M12 9v4l3 2 M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    minimize:'M5 9l7 7 7-7',expand:'M5 15l7-7 7 7',
    jobs:'M3 6h18v14H3z M8 6V3h8v3 M3 11h18 M10 11v2h4v-2',
    tag:'M3 3h8l10 10-8 8L3 11z M8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
    pin:'M16 3l5 5-3 1-5 5 1 4-1 1-8-8 1-1 4 1 5-5z M9 15l-6 6',
    left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6L6 18',
    History:'M3 12a9 9 0 1 0 2.5-6L3 9m0-6v6h6M12 7v5l3 2',
    Settings:'M3 6h6m4 0h8M9 4h4v4H9zM3 17h11m4 0h3M14 15h4v4h-4z',

    edit:'M14 5l5 5 M4 20l5-1L21 7l-5-5L4 14z',
    restart:'M3 11a9 9 0 1 1 2.5 8M3 5v6h6M12 7v5l3 2',
    fold:'M5 12h14',restore:'M4 5h16v14H4zM4 10h16',
    search:'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    open:'M7 17 17 7M7 7h10v10',pause:'M8 5v14 M16 5v14',stop:'M6 6h12v12H6z',play:'M7 5v14l12-7z',
  };
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[name]);svg.append(p);
  return svg;
}
function glyph(key,title,fn,cls='icon'){
  const n=button('',fn,cls);n.title=title;n.setAttribute('aria-label',title);n.append(icon(key));return n;
}


export {el,button,glyph,fmt,short,describe,write};

export function jobTabs(data,selected,choose,send){
  const {state:s,openJobs,context:c}=data;
  const active=s.settings.followClock?s.follow?.jobId:s.active?.jobId;
  const pins=s.pins??[],jobs=new Map();
  for(const j of [c?.job,...openJobs,...c?.jobs??[],...Object.values(s.jobs)]){
    if(j&&!jobs.has(j.id))jobs.set(j.id,j);
  }
  const ids=[...new Set([active,...pins,c?.job?.id,...openJobs.map(j=>j.id),
    ...s.sessions.slice(-20).reverse().map(v=>v.orderId??v.jobId)])].filter(k=>jobs.has(k)).slice(0,5);
  const list=el('div',undefined,'job-tabs');
  list.setAttribute('role','group');list.setAttribute('aria-label','Job tabs');
  const clocks=new Map();
  if(!ids.includes(selected))selected='';
  const shown=selected||active||c?.job?.id;
  for(const id of ids){
    const j=jobs.get(id);
    const tab=button('',()=>choose(selected===id?'':id),'job-tab');
    tab.setAttribute('aria-label','Preview '+id);
    tab.setAttribute('aria-pressed',String(shown===id));
    tab.classList.toggle('is-current',id===active);
    tab.title=(describe(j)||id)+' · View this timer';
    const name=el('span',id);
    if(pins.includes(id))name.append(icon('pin'));
    const time=el('small','');
    clocks.set(id,time);tab.append(name,time);
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const target=e.key==='Home'?0:e.key==='End'?ids.length-1:(ids.indexOf(id)+(e.key==='ArrowLeft'?-1:1)+ids.length)%ids.length;
      list.children[target].focus();
    });
    list.append(tab);
  }
  list.hidden=!ids.length;
  const tools=el('div',undefined,'tab-tools');
  tools.hidden=!selected;
  if(selected){
    const j=jobs.get(selected),idx=pins.indexOf(selected);
    const act=type=>()=>send(type,{id:j.id});
    const pin=button(idx>=0?'Unpin':'Pin tab',act(idx>=0?'unpin':'pin'));
    pin.prepend(icon('pin'));tools.append(pin);
    if(idx>=0){
      const earlier=glyph('left','Move tab left',act('earlier')),later=glyph('right','Move tab right',act('later'));
      earlier.disabled=idx===0;later.disabled=idx===pins.length-1;
      tools.append(earlier,later);
    }
    if(j.url)tools.append(glyph('open','Go to '+j.id,act('navigate')));
    tools.append(glyph('close','Close preview',()=>choose('')));
  }
  return {list,tools,selected,shown,job:jobs.get(shown),active,jobs,update(totals){
    for(const [id,n] of clocks){
      const ms=timerValue(s,id,Date.now(),totals);
      write(n,fmt(ms));
      n.parentElement.classList.toggle('warn',s.settings.warnMinutes>0&&jobTime(totals,id)>=s.settings.warnMinutes*60000);
    }
  }};
}

export function timeButton(id,onEdit,cls='elapsed'){
  const n=button('',()=>onEdit(id),cls+' edit-time');
  const value=el('span','00:00:00');
  n.append(value,icon('edit'));
  n.setAttribute('aria-label','Edit local timer for '+id);
  n.title='Edit local timer · '+id;
  return {node:n,update:ms=>write(value,fmt(ms))};
}

export function editor(s,edit,commit,cancel){
  const {id}=edit;
  const wrap=el('div',undefined,'timer-editor');
  wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Edit local timer');
  const h=el('div',undefined,'edit-head');
  h.append(icon('clock'),el('b','Edit local timer'),el('span',id),glyph('close','Cancel edit',cancel));
  const field=el('input');field.type='text';field.autocomplete='off';field.spellcheck=false;
  field.setAttribute('aria-label','Hours minutes seconds');field.value=edit.value;
  field.maxLength=11;field.placeholder='00:00:00';
  const warn=el('p','','notice');warn.hidden=true;warn.setAttribute('role','alert');
  const show=message=>{warn.hidden=!message;write(warn,message);field.setAttribute('aria-invalid',String(!!message))};
  const sync=()=>{edit.value=field.value;show('')};
  field.addEventListener('input',sync);
  const controls=el('div',undefined,'adjust');
  const changeBy=delta=>{
    try{
      field.value=fmt(delta===0?0:Math.max(0,Math.min(359999999000,parseTimer(field.value)+delta)));
      sync();
    }catch(e){show(e.message)}
    field.focus();field.select();
  };
  const reset=button('Restart',()=>changeBy(0));reset.prepend(icon('restart'));
  controls.append(button('−5 min',()=>changeBy(-300000)),button('+5 min',()=>changeBy(300000)),reset);
  const auto=s.settings.followClock,f=s.follow;
  const canFollow=auto&&id===f?.jobId&&fresh(f)&&['running','manual'].includes(f.phase);
  const mode=el('div',undefined,'edit-modes');
  mode.hidden=!canFollow;
  const actions=el('div',undefined,'edit-actions');
  const hint=el('p','','hint');
  const save=paused=>{
    try{
      const ms=parseTimer(field.value);
      const manual=auto&&(!canFollow||edit.manual);
      commit(manual?(paused?'manual-hold':'manual'):(paused?'pause':'resume'),ms);
    }catch(e){show(e.message);field.focus()}
  };
  const hold=button('Save paused',()=>save(true));
  const go=button('',()=>save(false),'primary');
  const syncMode=()=>{
    const manual=auto&&(!canFollow||edit.manual);
    go.replaceChildren(icon('play'),document.createTextNode(manual?'Run manually':'Save & resume'));
    for(const [i,n] of [...mode.children].entries())n.setAttribute('aria-pressed',String(!!i===edit.manual));
    write(hint,manual?'Switches Companion to manual until you choose Follow. SquareCoil stays unchanged.':
      !auto&&s.active&&s.active.jobId!==id?'Saving switches your local timer to this job. Recorded hours stay intact.':
      'Only this stopwatch changes. Recorded hours and SquareCoil stay intact.');
  };
  for(const manual of [false,true]){
    mode.append(button(manual?'Manual':'Follow SquareCoil',()=>{edit.manual=manual;syncMode()}));
  }
  syncMode();
  actions.append(hold,go);
  wrap.append(h,mode,field,controls,warn,hint,actions);
  if(s.timers?.[id])wrap.append(button("Use today's tracked time",()=>commit('clear',0),'use-tracked'));
  field.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();save(true)}
  });
  wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cancel()}});
  queueMicrotask(()=>{field.focus({preventScroll:true});field.select()});
  return wrap;
}
