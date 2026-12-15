import {backupOf,stateKey,summary} from './ledger.js';

const fmt=ms=>{
  const n=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
};
export function applyTheme(target,theme){
  for(const key of ['canvas','surface','ink','muted','line','accent','onAccent']){
    const value=theme?.[key];
    if(typeof value==='string'&&CSS.supports('color',value))target.style.setProperty('--companion-'+key,value);
    else target.style.removeProperty('--companion-'+key);
  }
  if(theme?.font&&CSS.supports('font-family',theme.font))target.style.fontFamily=theme.font;
  else target.style.removeProperty('font-family');
  target.style.colorScheme=theme?.scheme==='dark'?'dark':theme?.scheme==='light'?'light':'light dark';
  target.classList.toggle('outlined',theme?.outlined===true);
}

export function mount(root,{panel=false}={}){
  root.className='companion'+(panel?' overlay':'');
  const el=(tag,text,klass)=>{
    const item=document.createElement(tag);
    if(text!==undefined)item.textContent=text;
    if(klass)item.className=klass;
    return item;
  };
  const button=(title,fn,klass)=>{
    const b=el('button',title,klass);b.type='button';b.addEventListener('click',fn);return b;
  };
  let data=null,section='Timer',selected='',query='',collapsed=false,error='',busy=false;
  let confirmation='';
  let tick=()=>{};
  async function send(type,props={}){
    if(busy&&type!=='read')return;
    if(type!=='read'){busy=true;error='';confirmation='';}
    try{
      const result=await chrome.runtime.sendMessage({type,revision:data?.state.revision,...props});
      if(result?.error)throw Error(result.error);
      if(result?.state)data=result;
      if(type==='restore')confirmation='Backup merged.';
    }catch(e){error=e.message;}
    finally{if(type!=='read')busy=false;}
    render();
  }
  function render(){
    tick=()=>{};
    const header=el('header');
    header.append(el('strong','Companion'),el('span','Local timer','subtitle'));
    if(panel)header.append(button(collapsed?'Expand':'Minimize',()=>{collapsed=!collapsed;render()},'quiet'));
    root.replaceChildren(header);
    if(!data){root.append(el('p',error?'Connection unavailable':'Loading local timer…','notice'));return}
    applyTheme(root,data.context?.theme);
    const s=data.state,c=data.context;
    if(panel&&!s.settings.pinPanel){root.hidden=true;return}
    root.hidden=false;
    if(collapsed)return;
    const nav=el('nav');
    for(const page of ['Timer','History','Settings']){
      const item=button(page,()=>{section=page;render()});
      item.setAttribute('aria-pressed',String(section===page));nav.append(item);
    }
    root.append(nav);
    if(error){const alert=el('p',error,'notice');alert.setAttribute('role','alert');root.append(alert)}
    if(confirmation){const status=el('p',confirmation,'notice');status.setAttribute('role','status');root.append(status)}
    if(section==='Timer'){
      const active=s.active;
      const clock=el('div',undefined,'clock');
      const amount=el('span','');amount.className='elapsed';
      const phase=el('span',active?(active.since==null?'Paused':'Running'):'Inactive','badge');
      clock.append(amount,phase);
      root.append(clock,el('p',active?s.jobs[active.jobId]?.label??active.jobId:c?.job?.label??'Choose a job','context'));
      const totals=el('div',undefined,'totals');
      const today=el('span',''),week=el('span',''),jobToday=el('span',''),warning=el('p','Daily job threshold reached','warning');
      warning.setAttribute('role','status');
      totals.append(today,week,jobToday);root.append(totals,warning);
      tick=()=>{
        const now=Date.now();
        const aggregate=summary(s,now);
        const duration=aggregate.byJob[active?.jobId]?.today??0;
        const previous=active?s.sessions.filter(x=>x.jobId===active.jobId&&x.start>=(active.startedAt??now))
          .reduce((total,x)=>total+x.end-x.start,0):0;
        amount.textContent=fmt(previous+(active?.since==null?0:now-active.since));
        today.textContent='Today '+fmt(aggregate.daily);
        week.textContent='This week '+fmt(aggregate.weekly);
        jobToday.textContent=active?'Job today '+fmt(duration):'';
        warning.hidden=!s.settings.warnMinutes||!active||duration<s.settings.warnMinutes*60000;
      };tick();
      const actions=el('div',undefined,'actions');
      if(active)actions.append(button(active.since==null?'Resume':'Pause',()=>send(active.since==null?'resume':'pause'),'primary'),button('Stop',()=>send('stop')));
      else{
        const start=button('Start local timer',()=>send('start',{id:selected||c?.job?.id}),'primary');
        start.disabled=!(selected||c?.job?.id);actions.append(start);
      }
      root.append(actions);
      if(!c?.ready)root.append(el('p','SquareCoil page disconnected. Saved local jobs are available.','notice'));
      else{
        const status=el('p','Company timecard: '+(c.company==='unknown'?'Unverified here':c.company)+' · Design timer: '+(c.design==='unknown'?'Unverified here':c.design),'site-state');
        root.append(status);
      }
      const search=el('input');search.type='search';search.placeholder='Find job';search.value=query;search.setAttribute('aria-label','Find job');
      const resultList=el('div',undefined,'job-list');
      const updateJobs=()=>{
        resultList.replaceChildren();
        const jobs=new Map(Object.values(s.jobs).map(job=>[job.id,job]));
        for(const j of c?.jobs??[])jobs.set(j.id,j);
        for(const j of [...jobs.values()].filter(j=>(j.id+' '+j.label).toLowerCase().includes(query.toLowerCase())).slice(0,15)){
          const item=el('div',undefined,'job');
          const select=button(j.label.startsWith(j.id)?j.label:j.id+' · '+j.label,()=>{selected=j.id;render()},'job-label');
          select.setAttribute('aria-pressed',String(j.id===selected));
          item.append(select,button(active?'Switch':'Track',()=>send('start',{id:j.id})),button('Open',()=>send('navigate',{id:j.id}),'quiet'));
          resultList.append(item);
        }
        if(!resultList.childElementCount)resultList.append(el('p','No matching jobs','empty'));
      };
      search.addEventListener('input',()=>{query=search.value;updateJobs()});updateJobs();
      root.append(search,resultList);
    }else if(section==='History'){
      const title=el('h2','History');
      const totals=summary(s);
      root.append(title,el('p','Today '+fmt(totals.daily)+' · This week '+fmt(totals.weekly),'totals'));
      const jobs=Object.entries(totals.byJob).filter(([,t])=>t.week>0);
      if(jobs.length){
        root.append(el('h3','Time by job'));
        for(const [id,t] of jobs)root.append(el('p',id+' · '+fmt(t.today)+' today · '+fmt(t.week)+' this week','entry'));
      }
      root.append(el('h3','Saved sessions'));
      for(const item of s.sessions.slice(-80).reverse()){
        root.append(el('p',item.jobId+' · '+new Date(item.start).toLocaleString()+' · '+fmt(item.end-item.start),'entry'));
      }
      if(!s.sessions.length)root.append(el('p','No completed sessions yet.','empty'));
    }else{
      root.append(el('h2','Settings'));
      const form=el('form');
      const setting=(title,type,value)=>{
        const l=el('label',title);
        const input=el('input');input.type=type;
        if(type==='checkbox')input.checked=value;
        else{input.value=value;input.min='0';input.max='1440';input.required=true;}
        l.append(input);form.append(l);return input;
      };
      const follow=setting('Follow job tabs while running','checkbox',s.settings.followTabs);
      const pin=setting('Show timer on SquareCoil','checkbox',s.settings.pinPanel);
      const warn=setting('Daily job warning in minutes (0 turns it off)','number',s.settings.warnMinutes);
      const save=el('button','Save settings','primary');save.type='submit';form.append(save);
      form.addEventListener('submit',e=>{
        e.preventDefault();send('settings',{settings:{followTabs:follow.checked,pinPanel:pin.checked,warnMinutes:warn.value}});
      });
      root.append(form,el('p','Appearance follows SquareCoil and your Color Editor.','notice'),el('h3','Backup'));
      root.append(button('Save backup',()=>{
        const url=URL.createObjectURL(new Blob([JSON.stringify(backupOf(s),null,2)],{type:'application/json'}));
        const link=el('a');link.download='squarecoil-companion-backup.json';link.href=url;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }));
      const file=el('input');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Restore Companion backup');
      file.addEventListener('change',async()=>{
        try{
          const input=file.files[0];if(!input)return;
          if(input.size>4_000_000)throw Error('Backup is too large.');
          await send('restore',{backup:JSON.parse(await input.text())});
        }catch(e){error=e.message;render();}
      });
      root.append(el('p','Restore merges completed sessions. Stop local timing first.','notice'),file);
    }
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes[stateKey]||area==='session'&&changes['companion.contexts.v1']&&!panel)send('read');
  });
  setInterval(()=>{tick()},1000);
  send('read');
  return ()=>send('read');
}
