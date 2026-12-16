import {transition} from './motion.js';
import {websiteSettings} from './appearance.js';
import {fresh,readCompany} from './company.js';
import {visibleClocks} from './site.js';
import {jobTime,importCsv,backupOf,csvOf,timerValue,stateKey,summary} from './ledger.js';

import {el,button,glyph,fmt,short,describe,write,icon,jobTabs,timeButton,editor,picker,tabScroller} from './timer-ui.js';
export {icon};
function download(name,text,type){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=el('a');link.download='companion-'+name;link.href=url;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
export function applyTheme(target,theme){
  for(const key of ['canvas','surface','raised','field','selection','ink','muted','line','accent','onAccent']){
    const value=theme?.[key];
    if(typeof value==='string'&&CSS.supports('color',value))target.style.setProperty('--companion-'+key,value);
    else target.style.removeProperty('--companion-'+key);
  }
  if(theme?.font&&CSS.supports('font-family',theme.font))target.style.fontFamily=theme.font;
  else target.style.removeProperty('font-family');
  target.style.colorScheme=['light','dark'].includes(theme?.scheme)?theme.scheme:'light dark';
  target.classList.toggle('outlined',theme?.outlined===true);
}

function comparison(host,day,week,totals){
  if(!day||!week){host.replaceChildren();host.hidden=true;return}
  const rows=[['','Today','This week'],['SquareCoil',day,week],['Companion',short(totals.daily),short(totals.weekly)]];
  if(host.dataset.key===JSON.stringify(rows))return;
  host.dataset.key=JSON.stringify(rows);host.hidden=false;host.replaceChildren();
  host.setAttribute('aria-label','SquareCoil and Companion time');
  for(const row of rows){
    const line=el('div',undefined,'compare-row');
    for(const cell of row)line.append(el('span',cell));
    host.append(line);
  }
}

export function mount(root,{panel=false,syncPage}={}){
  let selected='',attached=false,tucked=false,editingTimer=null,picking=false;
  const hide=async()=>{
    if(busy||root.hidden)return;
    if(data?.state.appearance?.motion!==false&&matchMedia('(prefers-reduced-motion: no-preference)').matches){
      const out=root.animate([{opacity:1},{opacity:0,transform:'translateY(6px)'}],
        {duration:145,easing:'ease-out',fill:'forwards'});
      try{await out.finished;await send('show-dock',{value:false})}
      finally{out.cancel()}
    }else await send('show-dock',{value:false});
  };
  function pick(value){
    picking=value;error='';signature='';render();
    if(!value)root.querySelector('.add-tab')?.focus({preventScroll:true});
  }
  function openEdit(id,zero=false){
    if(!id||!data||busy)return;
    const s=data.state;
    picking=false;
    editingTimer={id,revision:s.revision,manual:false,value:fmt(zero?0:timerValue(s,id))};
    tucked=false;
    error='';render();
  }
  function cancelEdit(){
    editingTimer=null;signature='';error='';render();
    root.querySelector('.edit-time')?.focus({preventScroll:true});
  }
  function saveTimer(mode,ms){
    if(!editingTimer||busy)return;
    const {revision,id}=editingTimer;
    if(data.state.revision!==revision){
      error='The timer changed in another view. Close and reopen this editor.';render();return;
    }
    send('set-timer',{mode,ms,id,revision});
  }
  let releaseStrip,previousTap;
  function expandTab(id,at){
    if(previousTap?.id===id&&at-previousTap.at>=0&&at-previousTap.at<350){
      previousTap=null;selected=id;setCompact(false);return true;
    }
    previousTap={id,at};return false;
  }
  function choose(id){
    const previous=selected;
    selected=id;section='Timer';render();
    const focused=[...root.querySelectorAll('.job-tab')].find(n=>n.getAttribute('aria-label')==='Preview '+(id||previous));
    focused?.focus({preventScroll:true});
  }
  async function setCompact(value,target='Timer'){
    if(busy)return;
    tucked=false;
    if(!value)section=target;
    if(value===collapsed){render();return}
    await send('compact',{value});
  }
  root.className='companion'+(panel?' overlay':'');
  let data=null,section='Timer',query='',collapsed=false,error='',busy=false,signature='',notice='',limit=25;
  let readouts=0,syncWebsite,readPending=false;
  // Keep observers active, but never replace a captured tab or repaint
  // an editor from the middle of its own storage write.
  const deferRead=()=>busy||!!root.querySelector('.job-tabs[data-grab]');
  const flushRead=()=>{
    if(readPending&&!deferRead()){readPending=false;send('read')}
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture','keyup'])
    root.addEventListener(type,()=>{if(readPending)setTimeout(flushRead,0)},true);
  let tick=()=>{},draft=null,archiveRevision=null;
  async function send(type,props={}){
    const read=type==='read';
    if(read&&deferRead()){readPending=true;return}
    if(busy&&!read)return;
    if(!read){busy=true;error='';notice=''}
    try{
      const result=await chrome.runtime.sendMessage({type,revision:data?.state.revision,...props});
      if(read&&deferRead()){readPending=true;return}
      if(result?.error)throw Error(result.error);
      if(!result?.state)throw Error('Reload the page to reconnect Companion.');
      if(data&&result.state.revision<data.state.revision)return;
      if(type==='navigate'){
        if(result.here){
          const tip=el('div','Already on this job','job-feedback');
          tip.setAttribute('role','status');
          root.querySelector('.job-feedback')?.remove();root.append(tip);
          setTimeout(()=>tip.remove(),1900);
        }
        return;
      }
      const {theme,updatedAt,...rest}=result.context??{};
      if(panel){
        const placed=syncPage?.(result);
        if(result.state.compact!==undefined)collapsed=result.state.compact;
        else if(placed!==attached)collapsed=!!placed;
        attached=placed;
      }
      applyTheme(root,theme);
      if(!root.classList.contains('surface-ready'))
        requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('surface-ready')));
      root.classList.toggle('still',result.state.appearance?.motion===false);
      syncWebsite?.(result.state.appearance,theme);
      if(type==='tab-open'){picking=false;selected=props.id;section='Timer'}
      if(type==='tab-close'&&selected===props.id)selected='';
      if(type==='show-dock')draft=null;
      if((editingTimer||picking)&&read&&data&&result.state.settings.pinPanel===data.state.settings.pinPanel){
        data=result;
        return;
      }
      if(type==='set-timer'||type==='follow-again'){
        editingTimer=null;selected='';section='Timer';
      }
      const next=JSON.stringify([result.state.revision,rest,result.openJobs,result.runningOrders,result.locations,attached]);
      // A write and its storage notification can arrive in either order.
      // Paint each layout only once so the second reply cannot cancel the motion.
      if(data&&signature===next&&(read||['tab-close','tab-move','compact','show-dock'].includes(type))){
        Object.assign(data.state,result.state);
        data.context=result.context;
        tick();return;
      }
      const incoming=result.state.settings.followClock?result.state.follow?.jobId:result.state.active?.jobId;
      const old=data?.state;
      if(old&&result.state.settings.followClock&&incoming&&incoming!==old.follow?.jobId)selected='';
      data=result;
      signature=next;
      if(type==='settings'){draft=null;notice='Settings saved.'}
      if(type==='restore'){draft=null;notice='Backup merged.'}
      if(type==='archive'){archiveRevision=null;notice='Local history archived.'}
    }catch(e){
      error=e.message;
      if(read){data=null;signature=''}
    }finally{if(!read){busy=false;flushRead()}}
    render();
  }
  function render(){
    // Arrow-key moves and dismissals keep focus in the strip, even when
    // Chrome notifies other panels before this action's response arrives.
    const focus=root.getRootNode().activeElement;
    const target=root.contains(focus)?focus?.closest('.tab-slot'):null;
    const label=target?.firstElementChild?.getAttribute('aria-label');
    const slot=target?[...target.parentElement.children].indexOf(target):-1;
    transition(root,paint,data?.state.appearance?.motion!==false);
    if(slot>=0&&!editingTimer&&!picking){
      const tabs=[...root.querySelectorAll('.job-tab')];
      const next=tabs.find(n=>n.getAttribute('aria-label')===label)??tabs[Math.min(slot,tabs.length-1)];
      (next??root.querySelector('.add-tab'))?.focus({preventScroll:true});
    }
  }
  function paint(){
    releaseStrip?.();releaseStrip=null;
    syncWebsite=null;
    const samePage=root.querySelector('nav button[aria-pressed=true]')?.textContent===section;
    const pageY=samePage?root.querySelector('.page')?.scrollTop??0:0;
    const stripX=root.querySelector('.job-tabs')?.scrollLeft??0;
    const editing=root.getRootNode().activeElement;
    const hadSearch=root.contains(editing)&&editing.type==='search';
    const cursor=hadSearch?editing.selectionStart:null;
    tick=()=>{};
    const header=el('header');
    const s=data?.state,c=data?.context,auto=s?.settings.followClock;
    const a=auto?s.follow:s?.active;
    const running=auto?a?.phase==='running'&&fresh(a):a?.since!=null;
    const title={checking:'Checking',paused:'Paused',conflict:'Check clock',out:'Clocked out',unknown:'Waiting',manual:'Paused',full:'History full',running:'Following'};
    const phase=auto?(!fresh(a)&&['running','manual','checking'].includes(a?.phase)?'Waiting':title[a?.phase]??'Waiting'):running?'Running':a?'Paused':'Inactive';
    root.hidden=!!(panel&&s&&!s.settings.pinPanel);
    root.classList.toggle('mini',collapsed);
    root.classList.toggle('editing',!!editingTimer||picking);
    root.classList.toggle('tucked',tucked&&collapsed);
    root.classList.toggle('timer-page',section==='Timer');
    root.replaceChildren();
    if(!s){root.append(el('p',error||'Loading local timer…','notice'));return}
    if(editingTimer){
      root.append(editor(s,editingTimer,saveTimer,cancelEdit));
      if(error)root.append(el('p',error,'notice'));
      return;
    }
    const tabs=jobTabs(data,selected,choose,send,expandTab);
    selected=tabs.selected;
    if(picking){
      root.append(picker(tabs,s.closedTabs??[],(id,exists)=>{
        if(exists){picking=false;choose(id)}
        else send('tab-open',{id,ids:tabs.ids});
      },()=>pick(false)));
      if(error)root.append(el('p',error,'notice'));
      return;
    }
    const focus=tabs.job;
    const viewing=!!selected&&selected!==a?.jobId;
    const subject=focus?.id;
    const status=el('span',phase,'phase '+phase.toLowerCase());
    status.title=phase==='Check clock'?'SquareCoil clocks disagree. Time is paused. Click the digits to run manually.':
      auto?'Following the company project clock':'Companion only';
    const quickLabel=auto?(running?'Pause locally':'Resume locally'):(running?'Pause':'Resume');
    const quickType=auto?(running?'hold':'release'):(running?'pause':'resume');
    const canToggle=a&&(!auto||(fresh(a)&&(running||a?.phase==='manual')));
    const launchSearch=async()=>{
      await setCompact(false,'Jobs');root.querySelector('input[type=search]')?.focus({preventScroll:true});
    };
    const openAppearance=async()=>{
      await setCompact(false,'Settings');
      const page=root.querySelector('.page');
      if(page)page.scrollTop=0;
      page?.querySelector('.website-settings input:enabled')?.focus({preventScroll:true});
    };
    const drop=()=>{tucked=!tucked;render()};
    const quick=()=>glyph(running?'pause':'play',quickLabel,()=>send(quickType,{id:a.jobId}),'icon quick');
    const follow=()=>send('follow-again');
    const tools=el('div',undefined,'dock-actions');
    const compactTime=subject?timeButton(subject,openEdit,'mini-time'):null;
    const projectName=describe(focus);
    const canOpen=!!focus?.url&&!focus.unresolved;
    const openJob=()=>{
      const n=button(canOpen?'Open Job':'No link',()=>send('navigate',{id:subject,url:focus.url}),'open-job');
      n.prepend(icon('open'));n.disabled=!canOpen;
      n.title=canOpen?'Open '+subject+' in SquareCoil':focus?.unresolved?'Multiple project pages disagree.':'Open this project in SquareCoil once to connect it.';
      return n;
    };
    if((collapsed&&!tucked)||(!collapsed&&['Timer','Jobs'].includes(section))){
      const strip=el('div',undefined,'strip');
      strip.append(tabs.list,glyph('plus','Add job tab',()=>pick(true),'icon add-tab'),
        glyph('palette','Website appearance',openAppearance,'icon color-tools'));
      const closed=s.lastDismissed?.id;
      if(closed&&closed===s.closedTabs?.[0]){
        const undo=button('Undo',()=>send('tab-open',{id:closed,ids:tabs.ids,undo:true}),'undo-tab');
        undo.prepend(icon('undo'));undo.title='Reopen '+closed;
        undo.setAttribute('aria-label','Undo close '+closed);tabs.list.after(undo);
      }
      root.append(strip);
      releaseStrip=tabScroller(tabs.list,strip);
      const chosen=tabs.list.querySelector('[aria-pressed=true]')?.parentElement;
      tabs.list.scrollLeft=stripX;
      if(chosen&&chosen.offsetLeft+chosen.offsetWidth>tabs.list.clientWidth+stripX)
        tabs.list.scrollLeft=chosen.offsetLeft+chosen.offsetWidth-tabs.list.clientWidth+2;
      else if(chosen&&chosen.offsetLeft<stripX)tabs.list.scrollLeft=chosen.offsetLeft-2;
    }
    if(collapsed){
      if(!tucked){
        const label=el('div',undefined,'dock-name');
        label.append(el('strong',subject||'Job timer'),el('small',projectName||'SquareCoil Companion'));
        label.title=projectName||subject||'Companion';
        header.append(label);
      }
      if(compactTime)header.append(compactTime.node);
      if(!tucked&&subject)header.append(openJob());
      if(!tucked){
        if(viewing){
          const back=glyph('back','Close preview',()=>choose(''));
          if(!auto)tools.append(glyph('play','Switch locally',()=>send('start',{id:subject})));
          if(a?.jobId){
            back.append(el('span',a.jobId));
            back.title='View current job '+a.jobId;
            back.classList.add('return-job');
          }
          tools.append(back);
        }else{
          header.append(status);
          if(canToggle)tools.append(quick());
          else if(!auto&&subject)tools.append(glyph('play','Start local timer',()=>send('start',{id:subject})));
        }
        if(subject)tools.append(glyph('restart','Restart local timer',()=>openEdit(subject,true)));
        if(!auto)tools.append(glyph('clock','Follow SquareCoil again',follow));
        tools.append(glyph('search','Find a job',launchSearch),glyph('expand','Expand',()=>setCompact(false)));
      }
      tools.append(glyph(tucked?'restore':'fold',tucked?'Show tabs':'Fold timer',drop));
      tools.append(glyph('close','Hide timer panel',hide));
      header.append(tools);
      root.append(header);
      if(error)root.append(el('p',error,'notice'));
      tick=()=>{
        const now=Date.now(),totals=summary(s,now);tabs.update(totals);
        compactTime?.update(timerValue(s,subject,now,totals));
        const stale=auto&&running&&!fresh(s.follow);
        write(status,stale?'Waiting':phase);
        const item=header.querySelector('.quick');
        if(item&&auto)item.disabled=!fresh(s.follow);
      };
      tick();return;
    }
    const brand=el('div',undefined,'brand');
    brand.append(el('small','SquareCoil Companion'),el('strong','Job timer'));
    header.append(icon('clock'),brand);
    header.append(status);
    if(!auto)header.append(button('Follow',follow,'follow-again'));
    if(panel)header.append(glyph('minimize','Minimize',()=>setCompact(true)),glyph('close','Hide timer panel',hide));
    else if(!s.settings.pinPanel)header.append(button('Show timer',()=>send('show-dock',{value:true}),'primary'));
    root.append(header);
    const nav=el('nav');nav.setAttribute('aria-label','Companion');
    for(const page of ['Timer','Jobs','History','Settings']){
      const n=button(page,()=>{section=page;error=notice='';render();if(page==='Jobs')root.querySelector('input[type=search]')?.focus({preventScroll:true})});
      n.prepend(icon(page==='Timer'?'clock':page==='Jobs'?'jobs':page));
      n.setAttribute('aria-pressed',String(section===page));nav.append(n);
    }
    root.append(nav);
    const body=el('div',undefined,'page');root.append(body);
    if(error||notice){
      const message=el('p',error||notice,'notice');message.setAttribute('role',error?'alert':'status');
      body.append(message);
    }
    if(section==='Timer'){
      const card=el('section',undefined,'hero');
      const info=el('div',undefined,'context');
      info.append(el('b',subject??(auto?'Company clock':'Local timer')),
        el('span',projectName||(focus?'Time today':'Choose a job')));
      info.title=info.textContent;
      const amount=subject?timeButton(subject,openEdit):null;
      const actions=el('div',undefined,'actions');
      const action=(title,type,graphic,cls='primary')=>{
        const b=button(title,()=>send(type,{id:focus?.id}),cls);b.prepend(icon(graphic));
        b.disabled=!focus;actions.append(b);
      };
      if(viewing){
        if(!auto)action(a?'Switch locally':'Track locally','start','play');
      }else if(auto){
        if(running)action('Pause locally','hold','pause');
        else if(a?.phase==='manual'&&fresh(a))action('Resume locally','release','play');
      }else if(a){action(running?'Pause':'Resume',running?'pause':'resume',running?'pause':'play');action('Stop','stop','stop','secondary')}
      else action('Start local timer','start','play');
      if(subject){
        actions.append(openJob());
        const reset=button('Restart',()=>openEdit(subject,true),'secondary');
        reset.prepend(icon('restart'));actions.append(reset);
      }
      const meter=el('progress');meter.setAttribute('aria-label','Daily job warning');
      const stats=el('div',undefined,'stats');
      const cells=(auto?['Site timer','Local today','Local week']:['Job today','Today','This week']).map(label=>{
        const col=el('div'),val=el('strong','');col.append(el('small',label),val);stats.append(col);return val;
      });
      const threshold=s.settings.warnMinutes*60000;
      meter.hidden=!focus||!threshold;meter.max=threshold||1;
      const warning=el('div','Daily job threshold reached','warning');warning.setAttribute('role','status');
      const titleRow=el('div',undefined,'timer-title');
      titleRow.append(info,tabs.tools);
      const caption=el('small',s.timers?.[subject]?'Adjusted stopwatch':viewing?'Selected timer':'Tracked today','duration-title');
      const jobSummary=el('div',undefined,'job-summary'),watch=el('div');
      watch.append(caption,amount?.node??el('div','00:00:00','elapsed'));
      const jobWeek=el('strong',''),weekCol=el('div',undefined,'job-week');
      weekCol.append(el('small','Job this week'),jobWeek);
      weekCol.hidden=!subject;
      jobSummary.append(watch,weekCol);
      card.append(titleRow,jobSummary,meter,warning,actions);
      if(subject&&!canOpen)card.append(el('p',focus?.unresolved?'Two open pages disagree on this job link.':'Open this project in SquareCoil once to connect its link.','missing-link'));
      let currentTime;
      if(viewing&&a?.jobId){
        const bar=el('div',undefined,'current-strip');
        const jump=button('View current',()=>choose(''),'back-current');
        jump.prepend(icon('back'));jump.setAttribute('aria-label','Close preview');
        currentTime=el('strong','');
        bar.append(el('span',running?'Working now':'Current timer'),el('b',a.jobId,'actual-job'),currentTime,jump);
        body.append(bar);
      }
      body.append(card,stats);
      const caution=el('p','','notice');caution.hidden=true;
      if(auto)body.append(caution);
      if(a?.recovered)body.append(el('p','Chrome restarted. Paused at the last saved check.','notice'));
      if(!auto&&!c?.ready)body.append(el('p',c?.theme&&panel?'Waiting for SquareCoil…':'SquareCoil disconnected. Local jobs still work.','notice'));
      else if(!auto&&c?.ambiguous)body.append(el('p','No single order identified. Select a job in Jobs.','notice'));
      const seen=el('div',undefined,'site-state');
      let readout;
      const compare=el('div',undefined,'comparison');compare.hidden=true;
      if(auto&&c?.ready){
        const totalsLine=el('small'),orderLine=el('small');
        body.append(compare);
        seen.classList.add('company-state');seen.append(totalsLine,orderLine);body.append(seen);
        readout=async()=>{
          if(!seen.isConnected||root.hidden||document.hidden)return;
          const seq=++readouts;
          try{
            const snapshot=panel?{summary:readCompany(document,location.pathname).summary,
              order:visibleClocks(document,c.job?.id).order}:await chrome.runtime.sendMessage({type:'read-clocks'});
            if(seq!==readouts)return;
            const {day,week}=snapshot?.summary??{};
            comparison(compare,day,week,summary(s));
            write(totalsLine,s.follow?.orderId?'Tagging '+s.follow.orderId:'');
            const order=snapshot?.order;
            const other=(data.runningOrders??[]).filter(id=>!fresh(s.follow)||id.split('-')[0]!==s.follow.jobId);
            const mismatch=other.length>0;
            const message=mismatch?'Design '+other[0]+(other.length>1?' +'+(other.length-1):'')+' still shows a timer. Excluded.':
              order?'Design '+order.id+' · '+order.time+' · Separate timer':'';
            write(orderLine,message+(other.length>1?' Also '+other.slice(1).join(', '):''));
            orderLine.classList.toggle('mismatch',mismatch);
            seen.hidden=!message&&!totalsLine.textContent;
          }catch{seen.hidden=true;compare.hidden=true}
        };
      }else if(c?.ready){
        const onPage=el('small'),onOrder=el('small');
        seen.append(onPage,onOrder);
        readout=async()=>{
          if(!seen.isConnected||root.hidden||document.hidden)return;
          const seq=++readouts;
          let visible;
          try{
            visible=panel?visibleClocks(document,c.design!=='unknown'?c.job?.id:null):await chrome.runtime.sendMessage({type:'read-clocks'});
          }catch{visible={}}
          if(seq!==readouts)return;
          const label=(n,key,obj)=>{
            n.hidden=!obj;
            write(n,obj?key+' · '+obj.id+' · '+obj.time:'');
          };
          label(onPage,'Site header',visible?.header);
          label(onOrder,'Order',visible?.order?.id===c.job?.id?visible?.order:null);
          seen.hidden=seen.childElementCount===2&&onPage.hidden&&onOrder.hidden;
        };
        for(const [k,v] of [['Company timecard',c.company],['Design timer',c.design]]){
          if(v&&v!=='unknown')seen.append(el('small',k+': '+v+(k==='Design timer'&&c.job?' · '+c.job.id:'')));
        }
        if(seen.childElementCount)body.append(seen);
      }
      tick=()=>{
        readout?.();
        const now=Date.now(),totals=summary(s,now);
        tabs.update(totals);
        const today=jobTime(totals,focus?.id);
        write(jobWeek,fmt(jobTime(totals,subject,'week')));
        if(currentTime)write(currentTime,fmt(timerValue(s,a.jobId,now,totals)));
        amount?.update(timerValue(s,subject,now,totals));
        [today,totals.daily,totals.weekly].forEach((ms,i)=>write(cells[i],short(ms)));
        if(auto){
          const f=s.follow,stale=!fresh(f,now);
          const label=stale&&['manual','running','checking'].includes(f?.phase)?'Waiting':phase;
          write(status,label);status.className='phase '+label.toLowerCase();
          write(cells[0],!stale&&f?.seconds!=null?fmt(f.seconds*1000):'—');
          const notices={'Waiting':'Waiting for the company clock to confirm time.',
            'Check clock':'SquareCoil clocks disagree. Tracking is paused. Click the time to run manually.',
            'Clocked out':'Clocked out. Companion stopped counting.',
            'History full':'Save a backup and archive your history.',
            'Paused':f?.manual?'Paused locally. The company clock is unchanged.':'Company clock paused or no longer advancing.'};
          const gap=f?.gapAt&&now-f.gapAt<90000?'SquareCoil could not confirm the time away. That gap was left out.':'';
          write(caution,notices[label]??gap);caution.hidden=!caution.textContent;
          const localAction=actions.querySelector('.primary');if(!viewing&&localAction)localAction.disabled=stale;
        }
        meter.value=today;meter.title=short(today)+' of '+s.settings.warnMinutes+' min';
        warning.hidden=!threshold||today<threshold;
        card.classList.toggle('over',!warning.hidden);
      };
      tick();
    }else if(section==='Jobs'){
      const jobs=tabs.jobs;
      const searchBar=el('div',undefined,'search');
      const search=el('input');search.type='search';search.placeholder='Find job by name or number';search.value=query;search.setAttribute('aria-label','Find job');
      searchBar.append(icon('search'),search);
      const results=el('div',undefined,'job-list');
      if(auto)results.classList.add('follow-jobs');
      const openIds=new Set(data.locations.routes.map(j=>j.id));
      const clocks=new Map();
      const updateJobs=()=>{
        results.replaceChildren();clocks.clear();
        const filtered=[...jobs.values()].filter(j=>(j.id+' '+j.label).toLowerCase().includes(query.trim().toLowerCase()))
          .sort((x,y)=>Number(openIds.has(y.id))-Number(openIds.has(x.id)));
        let count=0;
        for(const j of filtered.slice(0,limit)){
          if(count===0||openIds.has(filtered[count-1]?.id)!==openIds.has(j.id))
            results.append(el('h3',openIds.has(j.id)?'Open tabs':'Other jobs'));
          count++;
          const row=el('div',undefined,'job'+(j.id===a?.jobId?' current':''));
          const label=button('',()=>tabs.ids.includes(j.id)?choose(j.id):send('tab-open',{id:j.id,ids:tabs.ids}),'job-name');
          label.setAttribute('aria-label','View timer '+j.id);
          label.append(el('b',j.id),el('small',describe(j)||'Project detail'));
          label.title='View timer · '+j.label;
          const time=el('span','','time');clocks.set(j.id,time);
          const track=button(j.id===a?.jobId?'Current':a?'Switch':'Track',()=>send('start',{id:j.id}),'track');
          track.disabled=j.id===a?.jobId;
          const open=button('Open',()=>send('navigate',{id:j.id,url:j.url}),'job-open');
          open.append(icon('open'));open.setAttribute('aria-label','Open '+j.id);open.title='Go to project';
          row.append(label,time);
          const pinned=(s.pins??[]).includes(j.id);
          const pin=glyph('pin',(pinned?'Unpin ':'Pin ')+j.id,()=>send(pinned?'unpin':'pin',{id:j.id}));
          pin.classList.toggle('pinned',pinned);row.append(pin);
          if(!auto)row.append(track);
          if(j.url&&!j.unresolved)row.append(open);
          else row.append(el('small','No link','row-no-link'));
          results.append(row);
        }
        if(filtered.length>limit)results.append(button('Show more',()=>{limit+=25;updateJobs()},'more'));
        if(!count)results.append(el('p',jobs.size?'No matching jobs':'Open a SquareCoil project to begin.','empty'));
        tick();
      };
      search.addEventListener('input',()=>{query=search.value;limit=25;updateJobs()});
      search.addEventListener('keydown',e=>{
        if(e.key==='Escape'){
          if(!search.value){e.preventDefault();section='Timer';render()}
        }else if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
      });
      body.append(searchBar,results);
      tick=()=>{
        const totals=summary(s),threshold=s.settings.warnMinutes*60000;
        tabs.update(totals);
        for(const [id,n] of clocks){
          const ms=jobTime(totals,id);
          write(n,short(ms));n.classList.toggle('over',!!threshold&&ms>=threshold);
          n.title='Today · '+fmt(ms);
        }
      };
      updateJobs();
    }else if(section==='History'){
      const historyJob=id=>{
        const j=tabs.jobs.get(id);
        if(!j?.url||j.unresolved)return el('span',id);
        const jump=button(id,()=>send('navigate',{id,url:j.url}),'history-jump');
        jump.append(icon('open'));jump.title='Open job '+id;return jump;
      };
      const head=el('div',undefined,'row');
      head.append(el('h2','Time by job'),button('Save CSV',()=>download('sessions.csv',csvOf(s),'text/csv')));
      const grid=el('div',undefined,'ledger');
      const history=el('div',undefined,'ledger sessions');
      const more=button('Show more',()=>{limit+=25;render()},'more');
      body.append(head,grid,el('h3','Saved sessions'),history);
      for(const entry of s.sessions.slice(-limit).reverse()){
        const line=el('div',undefined,'row');
        const when=new Date(entry.start).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
        line.append(historyJob(entry.orderId??entry.jobId),el('small',when),el('span',fmt(entry.end-entry.start)));
        line.title=(entry.orderId?'Part of '+entry.jobId+' · ':'')+new Date(entry.start).toLocaleString()+' – '+new Date(entry.end).toLocaleString();
        history.append(line);
      }
      if(s.sessions.length>limit)body.append(more);
      if(!s.sessions.length)history.append(el('p','No completed sessions yet.','empty'));
      let prev='';
      tick=()=>{
        const totals=summary(s);
        const rows=[...Object.entries(totals.byJob).filter(([,t])=>t.week>0).map(([id,t])=>[id,fmt(t.today),fmt(t.week)]),
          ['Total',fmt(totals.daily),fmt(totals.weekly)]];
        if(JSON.stringify(rows)===prev)return;
        prev=JSON.stringify(rows);grid.replaceChildren();
        for(const values of [['Job','Today','This week'],...rows]){
          const line=el('div',undefined,'row');
          line.append(historyJob(values[0]),el('span',values[1]),el('span',values[2]));
          grid.append(line);
        }
      };tick();
    }else{
      syncWebsite=websiteSettings(body,s,c?.theme);
      const form=el('form');
      const settings=draft??s.settings;
      const setting=(label,key,type='checkbox')=>{
        const row=el('label',label),n=el('input');n.type=type;
        if(type==='checkbox')n.checked=settings[key];
        else{n.value=settings[key];n.min='0';n.max='1440';n.required=true}
        n.addEventListener('input',()=>{draft={...(draft??s.settings),[key]:type==='checkbox'?n.checked:n.value}});
        row.append(n);form.append(row);
      };
      setting('Follow SquareCoil clock','followClock');
      const clockSwitch=form.lastChild.querySelector('input');
      setting('Follow job tabs while running','followTabs');
      const tabsSwitch=form.lastChild.querySelector('input');
      const syncMode=()=>{
        tabsSwitch.disabled=clockSwitch.checked;
        if(clockSwitch.checked)tabsSwitch.checked=false;
      };
      clockSwitch.addEventListener('input',syncMode);syncMode();
      setting('Show timer on SquareCoil','pinPanel');
      setting('Show time inside job details','embed');
      setting('Hide Genie button','hideGenie');
      setting('Daily job warning in minutes (0 turns it off)','warnMinutes','number');
      const save=el('button','Save settings','primary');save.type='submit';form.append(save);
      form.addEventListener('submit',e=>{
        e.preventDefault();
        if(e.isTrusted)send('settings',{settings:draft??s.settings});
      });
      body.append(form,el('p',auto?'The company clock selects the job. Turn off following to use manual timing or restore history.':'Manual timing continues until you pause, stop or choose Follow.','hint'),el('h3','Backup & recovery'));
      const backup=button('Save backup',()=>{
        download('backup.json',JSON.stringify(backupOf(s)),'application/json');
      });
      const rail=el('div',undefined,'actions');rail.append(backup);body.append(rail);
      if(panel)body.append(el('p','Use the Chrome popup to restore or archive history.','hint'));
      else{
        const file=el('input');file.type='file';file.hidden=true;file.accept='.json,.csv,application/json,text/csv';
        file.setAttribute('aria-label','Restore Companion backup');
        const pick=button('Restore',()=>file.click());pick.disabled=auto||!!a;
        rail.append(pick,file);
        const archive=button('Archive saved sessions',()=>{archiveRevision=s.revision;file.click()},'more');
        archive.disabled=auto||!!a||!s.sessions.length;
        file.addEventListener('cancel',()=>{archiveRevision=null});
        file.addEventListener('change',async()=>{
          try{
            const input=file.files[0];if(!input)return;
            if(input.size>10_000_000)throw Error('Backup is too large.');
            const raw=await input.text();
            if(archiveRevision===null&&/\.csv$/i.test(input.name)){
              const {backup,skipped}=importCsv(raw,[...Object.values(s.jobs),...data.openJobs,...(c?.jobs??[])],s.settings);
              const revision=s.revision;
              const review=el('div',undefined,'notice');
              review.append(el('p',backup.sessions.length+' matched · '+skipped+' skipped. Summary rows excluded.'));
              review.append(button('Merge CSV',()=>{
                if(data.state.revision!==revision){error='History changed. Review your CSV again.';render();return}
                send('restore',{backup});
              }),button('Cancel',render));
              rail.replaceWith(review);return;
            }
            const backup=JSON.parse(raw);
            if(archiveRevision!==null){
              if(archiveRevision!==s.revision||JSON.stringify(backup)!==JSON.stringify(backupOf(s)))
                throw Error('Choose the exact backup of your current history.');
              const confirm=button('Clear '+s.sessions.length+' backed-up sessions',()=>send('archive',{count:s.sessions.length}));
              archive.replaceWith(confirm);
            }else await send('restore',{backup});
          }catch(e){error=e.message;render()}
          finally{archiveRevision=null;file.value=''}
        });
        body.append(el('p',a?'Stop local timing to restore or archive.':'Restore JSON or review CSV sessions. Archiving requires an exact JSON backup.','hint'),archive);
      }
    }
    if(hadSearch){
      const search=root.querySelector('input[type=search]');
      search?.focus({preventScroll:true});search?.setSelectionRange(cursor,cursor);
      body.scrollTop=pageY;
    }
    if(section==='Settings'&&pageY)body.scrollTop=pageY;
    root.append(el('footer',auto?'Read only · Company clock controls tracking':'Local only · SquareCoil clocks stay unchanged'));
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes[stateKey]||area==='session'&&changes['companion.contexts.v1'])send('read');
  });
  // Align manual ticks to the current stopwatch.
  function nextTick(){
    tick();
    const s=data?.state,id=s?.active?.jobId;
    const ms=id&&s.active.since!=null?timerValue(s,id):0;
    setTimeout(nextTick,Math.max(60,1000-ms%1000+10));
  }
  setTimeout(nextTick,250);
  send('read');
  const refresh=()=>send('read');
  refresh.open=()=>{picking=false;selected='';editingTimer=null;setCompact(false)};
  refresh.edit=id=>openEdit(id);
  return refresh;
}
