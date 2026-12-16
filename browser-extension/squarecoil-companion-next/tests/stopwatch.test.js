import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,change,observeCompany,summary,timerValue,parseTimer,csvOf,backupOf} from '../ledger.js';

const at=new Date(2026,1,2,10).getTime(),id='900021';
const job={id,label:'Visitor hall',url:'https://app.squarecoil.com/projects/demo'};
const other={...job,id:'900022'},order={...job,id:id+'-D2'};
const tick=(s,n,project=id)=>observeCompany(s,{state:'running',id:project,seconds:100+n},at+n*1000);
const start=()=>tick(tick(empty(),0),2);
const set=(s,ms,n,mode='resume',target=job)=>change(s,{type:'set-timer',id:target.id,job:target,mode,ms},at+n*1000);
const value=(s,n,key=id)=>timerValue(s,key,at+n*1000);

test('timer editor validates HH:MM:SS and rejects bad inputs at both boundaries',()=>{
  assert.equal(parseTimer('1:05:09'),3909000);
  for(const text of ['00:60:01','0:00','00:03:60','-1:00:00','9h','','1.5:00:00',null])
    assert.throws(()=>parseTimer(text));
  for(const ms of [-1,NaN,2.5,'600',Infinity,360000000000])assert.throws(()=>set(start(),ms,3));
  assert.throws(()=>set(start(),0,3,'fake'));
  assert.throws(()=>change(start(),{type:'set-timer',job,id:other.id,mode:'manual',ms:0},at+3000));
});
test('adjustment splits a sampled interval at click time and leaves recorded hours and CSV intact',()=>{
  const a=start(),b=set(a,60000,2.5),c=tick(b,4);
  assert.deepEqual(b.sessions,a.sessions);
  assert.equal(value(c,4),61500);
  assert.equal(summary(c,at+4000).daily,4000);
  assert.equal(csvOf(c),csvOf(tick(a,4)));
  const reset=set(c,0,4.5);
  assert.equal(value(tick(reset,6),6),1500);
  assert.equal(value(set(reset,0,5,'clear'),5),4000);
});
test('save paused then resume on the confirmed company clock skips held time',()=>{
  const paused=tick(set(start(),8100000,2.25,'pause'),6);
  assert.equal(paused.follow.phase,'manual');
  assert.equal(value(paused,6),8100000);
  const resume=change(paused,{type:'release',id},at+6300);
  const next=tick(tick(resume,7),10);
  assert.equal(value(next,10),8103000);
  assert.equal(summary(next,at+10000).daily,5000);
  assert.equal(summary(next,at+10000).weekly,5000);
});
test('one explicit manual override freezes automatic following, then Follow stops manual accrual',()=>{
  const a=set(start(),120000,3,'manual',other);
  assert.equal(a.settings.followClock,false);assert.equal(a.follow,undefined);
  assert.equal(tick(a,8),a);
  assert.equal(value(a,8,other.id),125000);
  assert.equal(value(a,8),2000);
  const b=change(a,{type:'follow-again'},at+8000);
  assert.equal(b.active,null);assert.equal(b.settings.followClock,true);
  const c=tick(tick(b,11),13);
  assert.equal(summary(c,at+13000).daily,9000);
  assert.equal(value(c,13,other.id),125000);
});
test('manual edits, pause, recovery, JSON merge and restart never invent an interval',()=>{
  const hold=set(start(),3600000,3,'manual-hold');
  assert.equal(hold.active.since,null);
  const a=set(hold,2700000,5);
  const paused=change(a,{type:'recover'},at+7000);
  assert.equal(value(paused,26),2702000);
  const done=change(paused,{type:'stop'},at+26000);
  const copy=backupOf(done,at+26000);
  const loaded=change(empty(),{type:'restore',backup:copy},at+27000);
  assert.equal(value(loaded,27),2702000);
  const restarted=set(loaded,0,28);
  assert.equal(value(restarted,30),2000);
  assert.equal(summary(restarted,at+30000).daily,6000);
  const nextDay=change(restarted,{type:'pause'},at+30000);
  assert.equal(value(nextDay,30+86400),2000);
  copy.timers[id].at=at+29000;
  assert.throws(()=>change(empty(),{type:'restore',backup:copy},at+27000));
});
test('clock conflict blocks automatic resume but allows deliberate manual timing',()=>{
  const conflict=observeCompany(start(),{state:'conflict'},at+3000);
  assert.throws(()=>set(conflict,15000,4));
  assert.throws(()=>set(start(),15000,20));
  assert.throws(()=>set(start(),15000,3,'resume',other));
  const local=set(conflict,15000,4,'manual',order);
  assert.equal(value(local,5,order.id),16000);
  assert.equal(value(local,5),2000);
});
test('an edited project freezes on a switch and resumes only matching increments',()=>{
  const a=set(start(),15000,2);
  const b=tick(tick(tick(a,4),5,other.id),8,other.id);
  assert.equal(value(b,8),17000);
  const back=tick(tick(b,10),12);
  assert.equal(value(back,12),19000);
  assert.equal(value(back,12,other.id),3000);
});
