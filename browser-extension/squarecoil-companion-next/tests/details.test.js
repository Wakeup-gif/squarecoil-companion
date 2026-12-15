import test from 'node:test';
import assert from 'node:assert/strict';
import {backupOf,change,csvOf,empty,importCsv,jobTime,observeCompany,summary} from '../ledger.js';

const base=new Date(2026,11,15,10).getTime();
const project='900021';
const a={id:project+'-D1',label:'Lobby',url:'https://app.squarecoil.com/projects/demo'};
const b={id:project+'-D2',label:'Doors',url:'https://app.squarecoil.com/projects/demo'};
const other={...a,id:'900022-D1'};
const advance=(s,sec,id=project)=>observeCompany(s,{state:'running',id,seconds:sec+30},base+sec*1000);
const start=()=>advance(advance(empty(),0),2);
const tag=(s,j,ms)=>change(s,{type:'tag',job:j,id:j.id},base+ms);

test('a tag credits only confirmed time after selection, with a single project total',()=>{
  const s=advance(tag(start(),a,2500),4);
  const totals=summary(s,base+5000);
  assert.equal(jobTime(totals,project),4000);
  assert.equal(jobTime(totals,a.id),1500);
  assert.equal(totals.daily,4000);
  assert.equal(totals.weekly,4000);
  assert.equal(s.sessions.length,2);
});
test('rapid order reassignment splits one confirmed sample without retroactive labels',()=>{
  const s=advance(tag(tag(start(),a,2200),b,2800),3);
  const stopped=change(s,{type:'untag',id:b.id},base+3300);
  const sums=summary(advance(stopped,5),base+6000);
  assert.equal(sums.daily,5000);
  assert.equal(jobTime(sums,a.id),600);assert.equal(jobTime(sums,b.id),500);
});
test('rejects a different project, stale signal, manual hold and missing company clock',()=>{
  assert.throws(()=>tag(start(),other,2200));
  assert.throws(()=>tag(start(),a,13000));
  assert.throws(()=>tag(empty(),a,2000));
  assert.throws(()=>tag(change(start(),{type:'hold',id:project},base+2100),a,2200));
});
test('project switches, signal loss, clock-out and long gaps clear the order tag',()=>{
  const s=advance(tag(start(),a,2400),4);
  for(const next of [advance(s,5,'900022'),advance(s,16),...['out','unknown','conflict'].map(state=>observeCompany(s,{state},base+6000))]){
    assert.equal(next.follow.orderId,undefined);
    assert.equal(jobTime(summary(next,base+18000),a.id),1600);
  }
});
test('tagged JSON and CSV preserve attribution and prevent foreign order IDs',()=>{
  const s=advance(tag(start(),a,2200),4);
  const backup=backupOf(s);
  const copy=change(empty(),{type:'restore',backup},base+5000);
  assert.deepEqual(copy.sessions,s.sessions);
  assert.deepEqual(importCsv(csvOf(s),Object.values(s.jobs),s.settings,base+5000).backup.sessions,s.sessions);
  backup.sessions[1].orderId=other.id;
  assert.throws(()=>change(empty(),{type:'restore',backup},base+5000));
});
test('tab pin, reorder, unpin, restore and compact view never change timing',()=>{
  let s=start();
  const current=s.follow;
  for(const job of [a,b])s=change(s,{type:'pin',id:job.id,job});
  s=change(s,{type:'earlier',id:b.id});
  const restored=change(empty(),{type:'restore',backup:backupOf(s)},base+4000);
  assert.deepEqual(restored.pins,[b.id,a.id]);
  s=change(s,{type:'unpin',id:b.id});s=change(s,{type:'compact',value:true});
  assert.deepEqual(s.pins,[a.id]);
  assert.deepEqual(s.follow,current);
  assert.equal(s.sessions.length,1);
});

test('local pause and resume retain a tag only with an uninterrupted same-project clock',()=>{
  const tagged=advance(tag(start(),a,2400),4);
  const paused=change(tagged,{type:'hold',id:project},base+4300);
  const released=change(advance(paused,6),{type:'release',id:project},base+6200);
  const running=advance(advance(released,7),8);
  assert.equal(running.follow.orderId,a.id);
  const totals=summary(running,base+9000);
  assert.equal(jobTime(totals,a.id),2600);
  assert.equal(totals.daily,5000);
  assert.equal(advance(released,7,'900022').follow.orderId,undefined);
  assert.equal(advance(released,16).follow.orderId,undefined);
  assert.equal(observeCompany(released,{state:'running',id:project,seconds:1},base+7000).follow.orderId,undefined);
});
