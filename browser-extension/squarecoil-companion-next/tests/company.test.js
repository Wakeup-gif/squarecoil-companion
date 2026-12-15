import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcile,lease,fresh} from '../company.js';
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
