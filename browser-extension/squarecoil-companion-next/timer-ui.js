import {directory} from './routes.js';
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

    palette:'M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.1-1.8-1-2-.3-3.2 2-3.2H17a4.5 4.5 0 0 0 4-4.7C21 6.8 17.2 3 12 3z M7.5 10h.1M11 7.5h.1M15 8h.1M17.2 11.3h.1',
    plus:'M12 5v14M5 12h14',back:'M10 6l-6 6 6 6M4 12h16',
    edit:'M14 5l5 5 M4 20l5-1L21 7l-5-5L4 14z',
    restart:'M3 11a9 9 0 1 1 2.5 8M3 5v6h6M12 7v5l3 2',
    fold:'M5 12h14',restore:'M4 5h16v14H4zM4 10h16',
    search:'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    open:'M13 4h7v7m0-7L10 14M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4',undo:'M9 5l-5 5 5 5M4 10h11a5 5 0 0 1 0 10h-2',pause:'M8 5v14 M16 5v14',stop:'M6 6h12v12H6z',play:'M7 5v14l12-7z',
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

// Use pointer capture inside Companion. No native drag payload can reach
// SquareCoil file drop zones and the page never receives synthetic clicks.
function attachDrag(tab,list,slots,id,move,close){
  let grab=null,ghost=null,block=false,over=null;
  const done=()=>{
    if(over)over.removeAttribute('data-drop');
    ghost?.remove();ghost=null;over=null;
    tab.parentElement?.classList.remove('moving');
    list.removeAttribute('data-grab');
    const pointer=grab?.pointer;
    grab=null;
    if(pointer!=null&&tab.hasPointerCapture(pointer))tab.releasePointerCapture(pointer);
  };
  const cancel=()=>{if(grab){block=true;done()}};
  tab.addEventListener('pointerdown',e=>{
    if(!e.isTrusted||e.button!==0||!e.isPrimary)return;
    block=false;
    grab={pointer:e.pointerId,x:e.clientX,y:e.clientY};
    tab.setPointerCapture(e.pointerId);
    list.dataset.grab=id;
  });
  tab.addEventListener('pointermove',e=>{
    if(!grab||grab.pointer!==e.pointerId)return;
    const x=e.clientX,y=e.clientY;
    if(!ghost&&Math.hypot(x-grab.x,y-grab.y)<6)return;
    if(!ghost){
      block=true;
      ghost=el('div',undefined,'drag-label');
      list.closest('.companion').append(ghost);
      tab.parentElement.classList.add('moving');
    }
    const box=list.getBoundingClientRect();
    const away=x<box.left-28||x>box.right+28||y<box.top-30||y>box.bottom+30;
    if(over)over.removeAttribute('data-drop');
    grab.close=away;
    ghost.classList.toggle('dismiss',away);
    write(ghost,away?'Release to close '+id:'Move '+id);
    ghost.style.left=Math.max(5,Math.min(innerWidth-ghost.offsetWidth-5,x+12))+'px';
    ghost.style.top=Math.max(5,Math.min(innerHeight-ghost.offsetHeight-5,y-45))+'px';
    if(away)return;
    if(x<box.left+24)list.scrollLeft-=14;
    if(x>box.right-24)list.scrollLeft+=14;
    const home=slots.indexOf(tab.parentElement);
    let dest=0;
    for(const slot of slots){
      if(slot===tab.parentElement)continue;
      const r=slot.getBoundingClientRect();
      if(x>r.left+r.width/2)dest++;
    }
    grab.to=dest;
    over=slots[dest];
    if(home!==dest)over.dataset.drop=dest<home?'before':'after';
  });
  tab.addEventListener('pointerup',e=>{
    if(!grab||grab.pointer!==e.pointerId)return;
    const action=grab,dragging=!!ghost;
    done();
    if(!dragging)return;
    e.preventDefault();e.stopPropagation();
    if(action.close)close();
    else if(action.to!==slots.indexOf(tab.parentElement))move(action.to);
  });
  tab.addEventListener('pointercancel',cancel);
  tab.addEventListener('lostpointercapture',cancel);
  tab.addEventListener('keydown',e=>{if(e.key==='Escape'&&grab){cancel();e.stopPropagation()}});
  tab.addEventListener('click',e=>{
    if(block&&e.detail){block=false;e.preventDefault();e.stopImmediatePropagation()}
  },true);
}

export function picker(tabs,closed,open,cancel){
  const box=el('div',undefined,'tab-picker');
  const head=el('div',undefined,'edit-head');
  head.append(icon('jobs'),el('b','Add a job tab'),glyph('close','Close job picker',cancel));
  const field=el('input');
  field.type='search';field.placeholder='Search jobs and closed tabs';field.setAttribute('aria-label','Search job tabs');
  const results=el('div',undefined,'picker-results');
  const update=()=>{
    const q=field.value.trim().toLowerCase();results.replaceChildren();
    const unseen=[...tabs.jobs.keys()].filter(k=>!tabs.ids.includes(k)&&!closed.includes(k));
    const groups=[['Recently closed',closed],['Other jobs',unseen],['Open tabs',tabs.ids]];
    for(const [title,keys] of groups){
      let total=0;
      for(const k of keys){
        const job=tabs.jobs.get(k);
        if(!job||!(k+' '+job.label).toLowerCase().includes(q))continue;
        if(!total++)results.append(el('h3',title));
        const exists=tabs.ids.includes(k);
        const row=button('',()=>open(k,exists),'picker-job');
        row.setAttribute('aria-label',(exists?'Show tab ':'Open tab ')+k);
        row.append(el('b',k),el('span',describe(job)),icon(exists?'right':'plus'));
        results.append(row);
        if(total>=30)break;
      }
    }
    if(!results.childElementCount)results.append(el('p','No matching jobs. Open a job in SquareCoil to add it.','hint'));
  };
  field.addEventListener('input',update);
  field.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
  });
  box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cancel()}});
  box.append(head,field,results);update();
  queueMicrotask(()=>field.focus({preventScroll:true}));
  return box;
}

export function jobTabs(data,selected,choose,send,expandTab){
  const {state:s,openJobs,context:c}=data;
  const active=s.settings.followClock?s.follow?.jobId:s.active?.jobId;
  const pins=s.pins??[],jobs=directory(data);
  const closed=new Set(s.closedTabs??[]);
  const initial=[active,...pins,c?.job?.id,...openJobs.map(j=>j.id),
    ...s.sessions.slice(-20).reverse().map(v=>v.orderId??v.jobId)];
  const candidates=s.tabOrder?[...s.tabOrder,active,...pins,c?.job?.id]:initial;
  const ids=[...new Set(candidates)].filter(k=>jobs.has(k)&&!closed.has(k)).slice(0,s.tabOrder?undefined:5);
  const slots=[];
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
    tab.title=(describe(j)||id)+' · Preview · Double-click for details';
    const name=el('span',id);
    if(pins.includes(id))name.append(icon('pin'));
    const time=el('small','');
    clocks.set(id,time);tab.append(name,time);
    const slot=el('div',undefined,'tab-slot');
    const close=()=>send('tab-close',{id,ids});
    const move=to=>send('tab-move',{id,ids,to});
    const x=glyph('close','Close tab '+id,close,'icon tab-x');
    x.title='Close '+id+' · Timing continues';
    slots.push(slot);
    attachDrag(tab,list,slots,id,move,close);
    // The strip is repainted on a preview change, so the two releases can
    // land on different nodes. Track their identity at the dock level.
    tab.addEventListener('click',e=>{
      if(e.isTrusted&&e.detail>0&&expandTab(id,e.timeStamp)){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);

    tab.addEventListener('keydown',e=>{
      if(e.key==='Delete'){e.preventDefault();close();return}
      if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        const p=ids.indexOf(id)+(e.key==='ArrowLeft'?-1:1);
        if(p>=0&&p<ids.length)move(p);
        return;
      }
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const target=e.key==='Home'?0:e.key==='End'?ids.length-1:(ids.indexOf(id)+(e.key==='ArrowLeft'?-1:1)+ids.length)%ids.length;
      slots[target].querySelector('.job-tab').focus();
    });
    slot.append(tab,x);
    if(j.url&&!j.unresolved){
      const jump=glyph('open','Open job '+id,()=>send('navigate',{id,url:j.url}),'icon tab-open');
      jump.title='Open job '+id+' in SquareCoil';
      slot.append(jump);
    }
    list.append(slot);
  }
  if(!ids.length)list.append(el('small','No open tabs','no-tabs'));
  list.addEventListener('wheel',e=>{
    if(!e.deltaY||e.ctrlKey||list.scrollWidth<=list.clientWidth)return;
    list.scrollLeft+=e.deltaY;e.preventDefault();e.stopPropagation();
  },{passive:false});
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

    if(selected===active||!active)tools.append(glyph('back','Close preview',()=>choose('')));
  }
  return {list,tools,ids,selected,shown,job:jobs.get(shown),active,jobs,update(totals){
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

export function tabScroller(list,strip){
  const prev=glyph('left','Previous job tabs',()=>step(-1),'icon tab-cycle');
  const next=glyph('right','Next job tabs',()=>step(1),'icon tab-cycle');
  const step=way=>{
    const instant=strip.closest('.still')||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const item=list.querySelector('.tab-slot');
    if(!item)return;
    const stride=item.getBoundingClientRect().width+parseFloat(getComputedStyle(list).columnGap);
    list.scrollBy({left:way*stride,behavior:instant?'instant':'smooth'});
  };
  prev.hidden=next.hidden=true;
  list.before(prev);list.after(next);
  const edges=()=>{
    prev.disabled=list.scrollLeft<1;
    next.disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-1;
  };
  const measure=()=>{
    if(!strip.isConnected)return;
    const old=list.scrollLeft;
    prev.hidden=next.hidden=true;
    list.classList.remove('paged');
    const slots=[...list.querySelectorAll('.tab-slot')];
    const gap=parseFloat(getComputedStyle(list).columnGap);
    const overflow=slots.length>1&&list.scrollWidth>list.clientWidth+1;
    const minimum=Math.max(98,...slots.map(s=>s.getBoundingClientRect().width));
    prev.hidden=next.hidden=!overflow;
    const width=list.clientWidth-4;
    const fit=Math.max(1,Math.floor((width+gap)/(minimum+gap)));
    list.classList.toggle('paged',overflow);
    list.style.setProperty('--tab-fit',((width+gap)/fit-gap)+'px');
    list.scrollLeft=old;
    edges();
  };
  const observer=new ResizeObserver(measure);
  list.addEventListener('scroll',edges,{passive:true});observer.observe(strip);measure();
  return ()=>observer.disconnect();
}
