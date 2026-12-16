import test from 'node:test';
import assert from 'node:assert/strict';
import {backgroundCheck,maxBackgroundGap,reconcile,lease,fresh} from '../company.js';
import {empty,change,summary,observeCompany,backupOf} from '../ledger.js';

const at=new Date(2026,11,15,11).getTime();
const first='900011',second='900012';
const sample=(seconds,id=first)=>({state:'running',id,seconds});
const run=()=>observeCompany(observeCompany(empty(),sample(2100),at),sample(2102),at+2000);

test('initial company elapsed is displayed but never backfilled or double counted',()=>{
  const s=run();
  assert.equal(s.follow.seconds,2102);
  assert.equal(summary(s,at+9999999).daily,2000);
  assert.equal(observeCompany(s,sample(2102),at+2100),s);
  assert.equal(backupOf(s,at+3000).sessions.length,1);
});
test('switching jobs closes the old interval even if a design timer is left running',()=>{
  const s=run();
  const before=observeCompany(s,{...sample(2,second),design:'Pause'},at+3100);
  const after=observeCompany(before,sample(4,second),at+5100);
  const totals=summary(after,at+6500);
  assert.equal(totals.byJob[first].today,2000);
  assert.equal(totals.byJob[second].today,2000);
  assert.equal(totals.daily,4000);
  assert.equal(after.sessions.length,2);
});
test('a pause, sign-out, conflicting or missing clock never accrues',()=>{
  for(const state of ['paused','unknown','out','conflict']){
    const s=observeCompany(run(),{state,design:'Pause'},at+4100);
    assert.equal(s.follow.phase,state);
    assert.equal(summary(s,at+500000).daily,2000);
    const later=observeCompany(s,sample(2260),at+160000);
    assert.equal(summary(later,at+160000).daily,2000);
    assert.equal(later.follow.phase,'checking');
  }
});
test('frozen, reset, jumping and stale clocks do not bridge gaps',()=>{
  const s=run();
  assert.equal(observeCompany(s,sample(2102),at+6100).follow.phase,'paused');
  for(const [stamp,ms] of [[0,4000],[9999,4500],[2112,12000]]){
    const next=observeCompany(s,sample(stamp),at+ms);
    assert.equal(next.follow.phase,'checking');
    assert.equal(summary(next,at+ms).daily,2000);
  }
  assert.equal(fresh(s.follow,at+2001+lease),false);
});
test('manual pause sticks on the same project and only a fresh match can resume it',()=>{
  const held=change(run(),{type:'hold',id:first},at+2500);
  const s=observeCompany(held,sample(2106),at+6000);
  assert.equal(s.follow.phase,'manual');
  assert.equal(summary(s,at+6000).daily,2000);
  assert.throws(()=>change(s,{type:'release',id:second},at+6200),/matching/);
  assert.throws(()=>change(s,{type:'release',id:first},at+20000),/matching/);
  const released=change(s,{type:'release',id:first},at+6200);
  assert.equal(observeCompany(released,sample(2108),at+8000).follow.phase,'checking');
});
test('concurrent tabs agree or stop, stale signals expire, foreground overrides older background job',()=>{
  const a={visible:true,signal:sample(60),at},b={visible:true,signal:sample(60,second),at};
  assert.equal(reconcile([a,b],at).state,'conflict');
  assert.equal(reconcile([a,{...b,visible:false}],at).id,first);
  assert.equal(reconcile([a],at+lease+1).state,'unknown');
  assert.equal(reconcile([a,{at,signal:{state:'out'}}],at).state,'out');
});
test('manual and automatic writers cannot run together, even on a stale tab',()=>{
  const auto=run();
  for(const type of ['start','resume','stop','context'])assert.throws(()=>change(auto,{type}),/following/);
  const manual=change(auto,{type:'settings',settings:{followClock:false}});
  assert.equal(manual.follow,undefined);
  assert.equal(observeCompany(manual,sample(2400),at+300000),manual);
});
test('automatic job backups retain no guessed URL or running clock',()=>{
  const s=run();
  const restored=change(empty(),{type:'restore',backup:backupOf(s)},at+8000);
  assert.equal(restored.follow,undefined);assert.equal(restored.active,null);
  assert.equal(restored.jobs[first].url,null);
  assert.equal(restored.sessions.length,1);
});

test('eight hours of integer display ticks at 1.6 second cadence remain one continuous session',()=>{
  let state=empty();
  const shift=8*3600*1000;
  for(let ms=0;ms<=shift;ms+=1600)
    state=observeCompany(state,sample(1200+Math.floor(ms/1000)),at+ms);
  assert.equal(state.sessions.length,1);
  assert.equal(summary(state,at+shift).daily,shift);
});


// The worker uses the immediately preceding observation of this same tab.
const checkpoint=at+2000;
const page=(ms,seconds=2102,visible=false)=>({
  at:checkpoint+ms,visible,documentId:'fixture-a',signal:sample(seconds)
});
const evidence=(s,b,a)=>backgroundCheck(s.follow,b,a,a.signal);
const take=(s,b,a)=>{
  const info=evidence(s,b,a);
  return info.pending?s:observeCompany(s,a.signal,a.at,info);
};

test('minute-spaced background ticks, a frozen window and a duplicate restore count once',()=>{
  let s=run(),last=page(230);
  for(let sec=60;sec<=3600;sec+=60){
    const next=page(sec*1000,2102+sec);
    s=take(s,last,next);last=next;
  }
  const wake=page(9900000,12002,true);
  s=take(s,last,wake);
  assert.equal(s.sessions.length,1);
  assert.equal(summary(s,wake.at).daily,9902000);
  assert.equal(take(s,wake,wake),s);
  assert.equal(s.follow.phase,'running');
});
test('a stale first paint after freeze waits for the clock, preserving a tagged split',()=>{
  const job={id:first+'-D1',label:'Fictional order',url:'https://app.squarecoil.com/projects/demo'};
  const s=change(run(),{type:'tag',id:job.id,job},checkpoint+200);
  const b=page(400),stale=page(63000),wake=page(63350,2102,true);
  stale.pending=evidence(s,b,stale).pending;
  assert.ok(stale.pending);
  wake.pending=evidence(s,stale,wake).pending;
  assert.ok(wake.pending);
  const restored=take(s,wake,page(64000,2166,true));
  assert.equal(restored.follow.orderId,job.id);
  const totals=summary(restored,checkpoint+64000);
  assert.equal(totals.byJob[first].today,66000);
  assert.equal(totals.byOrder[job.id].today,63800);
  assert.equal(totals.daily,66000);
});
test('missed foreground data, a new document, excessive gaps or a different job never bridge',()=>{
  const s=run(),b=page(200),a=page(60000,2162,true);
  for(const [prior,next] of [
    [{...b,visible:true},a],
    [b,{...a,documentId:'fixture-b'}],
    [undefined,a],[b,{...a,signal:sample(2162,second)}],
    [b,page(maxBackgroundGap+1000,2103+maxBackgroundGap/1000)],
    [b,page(60000,0,true)],[b,page(60000,2199,true)]
  ])assert.deepEqual(take(s,prior,next).sessions,s.sessions);
  assert.deepEqual(backgroundCheck(s.follow,b,a,{state:'conflict'}),{});
  assert.deepEqual(backgroundCheck(s.follow,b,a,{...a.signal}),{});
});
test('pause, conflict, missing company clock, manual hold and clock-out all break continuity',()=>{
  const s=run(),a=page(60000,2162,true),b=page(350);
  for(const state of ['paused','out','unknown','conflict']){
    const held=observeCompany(s,{state},checkpoint+300);
    assert.deepEqual(take(held,b,a).sessions,s.sessions);
  }
  const manual=change(s,{type:'hold',id:first},checkpoint+370);
  const after=take(manual,b,a);
  assert.deepEqual(after.sessions,s.sessions);
  assert.equal(after.follow.phase,'manual');
});
test('a clock still behind after restore never earns the unconfirmed gap',()=>{
  const s=run(),wake=page(360000,2103,true);
  wake.pending=evidence(s,page(250),wake).pending;
  assert.ok(wake.pending);
  const late=page(365000,2108,true);
  assert.ok(evidence(s,wake,late).missed);
  const before=take(s,wake,late);
  assert.equal(before.follow.gapAt,late.at);
  assert.deepEqual(before.sessions,s.sessions);
  const resume=take(before,late,page(366000,2109,true));
  assert.equal(summary(resume,checkpoint+366000).daily,3000);
});
test('manual time uses the original start across a suspended interval and excludes a pause',()=>{
  const job={id:first,label:'Demo',url:'https://app.squarecoil.com/projects/demo'};
  const manual=change(empty(),{type:'settings',settings:{followClock:false}},at);
  const started=change(manual,{type:'start',job},at);
  assert.equal(summary(started,at+900000).daily,900000);
  const paused=change(started,{type:'pause'},at+900000);
  assert.equal(summary(paused,at+1800000).daily,900000);
});
