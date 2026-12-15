import {fresh,readCompany} from './company.js';
import {visibleClocks} from './site.js';
import {importCsv,backupOf,csvOf,elapsed,stateKey,summary} from './ledger.js';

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
function icon(name){
  const paths={
    clock:'M9 2h6 M12 5v2 M19 6l-1.6 1.6 M12 9v4l3 2 M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    minimize:'M5 12h14',expand:'M5 12h14 M12 5v14',
    search:'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    open:'M7 17 17 7M7 7h10v10',pause:'M8 5v14 M16 5v14',stop:'M6 6h12v12H6z',play:'M7 5v14l12-7z',
  };
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[name]);svg.append(p);
  return svg;
}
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

export function mount(root,{panel=false}={}){
  root.className='companion'+(panel?' overlay':'');
  let data=null,section='Timer',query='',collapsed=false,error='',busy=false,signature='',notice='',limit=25;
  let readouts=0;
  let tick=()=>{},draft=null,archiveRevision=null;
  async function send(type,props={}){
    const read=type==='read';
    if(busy&&!read)return;
    if(!read){busy=true;error='';notice=''}
    try{
      const result=await chrome.runtime.sendMessage({type,revision:data?.state.revision,...props});
      if(result?.error)throw Error(result.error);
      if(!result?.state)throw Error('Reload the page to reconnect Companion.');
      if(data&&result.state.revision<data.state.revision)return;
      const {theme,...rest}=result.context??{};
      applyTheme(root,theme);
      const next=JSON.stringify([result.state.revision,rest,result.openJobs,result.runningOrders]);
      if(read&&data&&signature===next){
        Object.assign(data.state,result.state);
        tick();return;
      }
      data=result;
      signature=next;
      if(type==='settings'){draft=null;notice='Settings saved.'}
      if(type==='restore'){draft=null;notice='Backup merged.'}
      if(type==='archive'){archiveRevision=null;notice='Local history archived.'}
    }catch(e){
      error=e.message;
      if(read){data=null;signature=''}
    }finally{if(!read)busy=false;}
    render();
  }
  function render(){
    tick=()=>{};
    const header=el('header');
    const s=data?.state,c=data?.context,auto=s?.settings.followClock;
    const a=auto?s.follow:s?.active;
    const running=auto?a?.phase==='running'&&fresh(a):a?.since!=null;
    const title={checking:'Checking',paused:'Paused',conflict:'Check clock',out:'Clocked out',unknown:'Waiting',manual:'Paused',full:'History full',running:'Following'};
    const phase=auto?(!fresh(a)&&['running','manual','checking'].includes(a?.phase)?'Waiting':title[a?.phase]??'Waiting'):running?'Running':a?'Paused':'Inactive';
    root.hidden=!!(panel&&s&&!s.settings.pinPanel);
    root.classList.toggle('mini',collapsed);
    header.append(icon('clock'),el('strong',collapsed&&a?.jobId?a.jobId:'Companion'));
    const status=el('span',phase,'phase '+phase.toLowerCase());
    header.append(status);
    if(panel){
      const toggle=button('',()=>{collapsed=!collapsed;render()},'icon');
      toggle.title=collapsed?'Expand':'Minimize';toggle.setAttribute('aria-label',toggle.title);
      toggle.append(icon(collapsed?'expand':'minimize'));header.append(toggle);
    }
    root.replaceChildren(header);
    if(!s){root.append(el('p',error||'Loading local timer…','notice'));return}
    if(collapsed){
      tick=()=>write(status,auto?(a?.jobId?fmt(summary(s).byJob[a.jobId]?.today??0)+' · ':'')+
        (running&&!fresh(s.follow)?'Waiting':phase):a?fmt(elapsed(s))+' · '+phase:'Local');
      tick();return;
    }
    const nav=el('nav');nav.setAttribute('aria-label','Companion');
    for(const page of ['Timer','History','Settings']){
      const n=button(page,()=>{section=page;error=notice='';render()});
      n.setAttribute('aria-pressed',String(section===page));nav.append(n);
    }
    root.append(nav);
    const body=el('div',undefined,'page');root.append(body);
    if(error||notice){
      const message=el('p',error||notice,'notice');message.setAttribute('role',error?'alert':'status');
      body.append(message);
    }
    if(section==='Timer'){
      const jobs=new Map();
      const saved=Object.values(s.jobs).reverse();
      if(auto)saved.sort((a,b)=>Number(b.id===s.follow?.jobId)-Number(a.id===s.follow?.jobId));
      for(const j of [c?.job,...data.openJobs,...(c?.jobs??[]),...saved]){
        if(j&&!jobs.has(j.id))jobs.set(j.id,j);
      }
      const focus=auto?jobs.get(a?.jobId):a?s.jobs[a.jobId]:c?.job;
      const card=el('section',undefined,'hero');
      const info=el('div',undefined,'context');
      if(auto)info.append(el('b',focus?.id??'Company clock'),el('span',focus?'Tracked today':'Waiting for a job'));
      else info.append(el('b',focus?.id??'Local timer'),el('span',focus?describe(focus):'Choose a job below'));
      info.title=info.textContent;
      const amount=el('div','','elapsed');
      const actions=el('div',undefined,'actions');
      const action=(title,type,graphic,cls='primary')=>{
        const b=button(title,()=>send(type,{id:focus?.id}),cls);b.prepend(icon(graphic));
        b.disabled=!focus;actions.append(b);
      };
      if(auto){
        if(running)action('Pause locally','hold','pause');
        else if(a?.phase==='manual'&&fresh(a))action('Resume locally','release','play');
      }else if(a){action(running?'Pause':'Resume',running?'pause':'resume',running?'pause':'play');action('Stop','stop','stop','secondary')}
      else action('Start local timer','start','play');
      const meter=el('progress');meter.setAttribute('aria-label','Daily job warning');
      const stats=el('div',undefined,'stats');
      const cells=(auto?['Site timer','Local today','Local week']:['Job today','Today','This week']).map(label=>{
        const col=el('div'),val=el('strong','');col.append(el('small',label),val);stats.append(col);return val;
      });
      const threshold=s.settings.warnMinutes*60000;
      meter.hidden=!focus||!threshold;meter.max=threshold||1;
      const warning=el('div','Daily job threshold reached','warning');warning.setAttribute('role','status');
      card.append(info,amount,meter,warning,actions);
      body.append(card,stats);
      const caution=el('p','','notice');caution.hidden=true;
      if(auto)body.append(caution);
      if(a?.recovered)body.append(el('p','Chrome restarted. Paused at the last saved check.','notice'));
      if(!auto&&!c?.ready)body.append(el('p',c?.theme&&panel?'Waiting for SquareCoil…':'SquareCoil disconnected. Local jobs still work.','notice'));
      else if(!auto&&c?.ambiguous)body.append(el('p','No single order identified. Choose a job below.','notice'));
      const searchBar=el('div',undefined,'search');
      const search=el('input');search.type='search';search.placeholder='Find job by name or number';search.value=query;search.setAttribute('aria-label','Find job');
      searchBar.append(icon('search'),search);
      const results=el('div',undefined,'job-list');
      if(auto)results.classList.add('follow-jobs');
      const openIds=new Set(data.openJobs.map(j=>j.id));
      const clocks=new Map();
      const updateJobs=()=>{
        results.replaceChildren();clocks.clear();
        const filtered=[...jobs.values()].filter(j=>(j.id+' '+j.label).toLowerCase().includes(query.trim().toLowerCase()));
        let count=0;
        for(const j of filtered.slice(0,limit)){
          if(count===0||openIds.has(filtered[count-1]?.id)!==openIds.has(j.id))
            results.append(el('h3',openIds.has(j.id)?'Open tabs':'Other jobs'));
          count++;
          const row=el('div',undefined,'job'+(j.id===a?.jobId?' current':''));
          const label=el('div',undefined,'job-name');
          label.append(el('b',j.id),el('small',describe(j)||'Project detail'));
          label.title=j.label;
          const time=el('span','','time');clocks.set(j.id,time);
          const track=button(j.id===a?.jobId?'Current':a?'Switch':'Track',()=>send('start',{id:j.id}),'track');
          track.disabled=j.id===a?.jobId;
          const open=button('',()=>send('navigate',{id:j.id}),'icon');
          open.append(icon('open'));open.setAttribute('aria-label','Open '+j.id);open.title='Go to project';
          row.append(label,time);
          if(!auto)row.append(track);
          if(j.url)row.append(open);
          results.append(row);
        }
        if(filtered.length>limit)results.append(button('Show more',()=>{limit+=25;updateJobs()},'more'));
        if(!count)results.append(el('p',jobs.size?'No matching jobs':'Open a SquareCoil project to begin.','empty'));
        tick();
      };
      search.addEventListener('input',()=>{query=search.value;limit=25;updateJobs()});
      body.append(searchBar,results);
      const seen=el('div',undefined,'site-state');
      let readout;
      if(auto&&c?.ready){
        const totalsLine=el('small'),orderLine=el('small');
        seen.classList.add('company-state');seen.append(totalsLine,orderLine);body.insertBefore(seen,searchBar);
        readout=async()=>{
          if(!seen.isConnected||root.hidden||document.hidden)return;
          const seq=++readouts;
          try{
            const snapshot=panel?{summary:readCompany(document,location.pathname).summary,
              order:visibleClocks(document,c.job?.id).order}:await chrome.runtime.sendMessage({type:'read-clocks'});
            if(seq!==readouts)return;
            const {day,week}=snapshot?.summary??{};
            write(totalsLine,day&&week?'SquareCoil · Today '+day+' · Week '+week:'');
            const order=snapshot?.order;
            const other=(data.runningOrders??[]).filter(id=>!fresh(s.follow)||id.split('-')[0]!==s.follow.jobId);
            const mismatch=other.length>0;
            const message=mismatch?'Design '+other[0]+(other.length>1?' +'+(other.length-1):'')+' still shows a timer. Excluded.':
              order?'Design '+order.id+' · '+order.time+' · Separate timer':'';
            write(orderLine,message);
            orderLine.classList.toggle('mismatch',mismatch);
            seen.hidden=!message&&!totalsLine.textContent;
          }catch{seen.hidden=true}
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
        const today=totals.byJob[focus?.id]?.today??0;
        write(amount,fmt(auto?today:elapsed(s,now)));
        [today,totals.daily,totals.weekly].forEach((ms,i)=>write(cells[i],short(ms)));
        if(auto){
          const f=s.follow,stale=!fresh(f,now);
          const label=stale&&['manual','running','checking'].includes(f?.phase)?'Waiting':phase;
          write(status,label);status.className='phase '+label.toLowerCase();
          write(cells[0],!stale&&f?.seconds!=null?fmt(f.seconds*1000):'—');
          const notices={'Waiting':'Counting paused until the company clock is visible.',
            'Check clock':'Conflicting clocks. No time added.',
            'Clocked out':'Clocked out. Companion stopped counting.',
            'History full':'Save a backup and archive your history.',
            'Paused':f?.manual?'Paused locally. The company clock is unchanged.':'Company clock paused or no longer advancing.'};
          write(caution,notices[label]??'');caution.hidden=!caution.textContent;
          const localAction=actions.querySelector('button');if(localAction)localAction.disabled=stale;
        }
        meter.value=today;meter.title=short(today)+' of '+s.settings.warnMinutes+' min';
        warning.hidden=!threshold||today<threshold;
        card.classList.toggle('over',!warning.hidden);
        for(const [id,n] of clocks){
          const ms=totals.byJob[id]?.today??0;
          write(n,short(ms));n.classList.toggle('over',!!threshold&&ms>=threshold);
          n.title='Today · '+fmt(ms);
        }
      };
      updateJobs();
    }else if(section==='History'){
      const head=el('div',undefined,'row');
      head.append(el('h2','Time by job'),button('Save CSV',()=>download('sessions.csv',csvOf(s),'text/csv')));
      const grid=el('div',undefined,'ledger');
      const history=el('div',undefined,'ledger sessions');
      const more=button('Show more',()=>{limit+=25;render()},'more');
      body.append(head,grid,el('h3','Saved sessions'),history);
      for(const entry of s.sessions.slice(-limit).reverse()){
        const line=el('div',undefined,'row');
        const when=new Date(entry.start).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
        line.append(el('b',entry.jobId),el('small',when),el('span',fmt(entry.end-entry.start)));
        line.title=new Date(entry.start).toLocaleString()+' – '+new Date(entry.end).toLocaleString();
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
          for(const value of values)line.append(el('span',value));
          grid.append(line);
        }
      };tick();
    }else{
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
      setting('Daily job warning in minutes (0 turns it off)','warnMinutes','number');
      const save=el('button','Save settings','primary');save.type='submit';form.append(save);
      form.addEventListener('submit',e=>{
        e.preventDefault();
        if(e.isTrusted)send('settings',{settings:draft??s.settings});
      });
      body.append(form,el('p',auto?'The company clock selects the job. Turn off following to use manual timing or restore history.':'Colors and outlines follow SquareCoil and your Color Editor.','hint'),el('h3','Backup & recovery'));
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
    root.append(el('footer',auto?'Read only · Company clock controls tracking':'Local only · SquareCoil clocks stay unchanged'));
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes[stateKey]||area==='session'&&changes['companion.contexts.v1'])send('read');
  });
  setInterval(()=>tick(),1000);
  send('read');
  return ()=>send('read');
}
