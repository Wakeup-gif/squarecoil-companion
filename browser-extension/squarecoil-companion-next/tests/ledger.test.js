import test from 'node:test';
import assert from 'node:assert/strict';
import {backupOf,change,empty,summary,siteUrl} from '../ledger.js';
const first={id:'900001-D1',label:'Sample design',url:'https://app.squarecoil.com/projects/sample?designOrderId=sample'};
const other={id:'900002-D1',label:'Sample revision',url:'https://app.squarecoil.com/projects/revision'};
const at=Date.parse('2026-12-15T11:00:00');
const start=()=>change(empty(),{type:'start',job:first},at);
test('one writer keeps duplicate starts, switches and pauses from overlapping',()=>{
  const s=start();
  assert.equal(change(s,{type:'start',job:first},at+1000),s);
  const switched=change(s,{type:'start',job:other},at+2000);
  const paused=change(switched,{type:'pause'},at+3000);
  assert.equal(paused.active.since,null);
  assert.deepEqual(paused.sessions.map(x=>x.end-x.start),[2000,1000]);
  assert.equal(summary(paused,at+9000).daily,3000);
  const resumed=change(paused,{type:'resume'},at+4000);
  assert.equal(summary(resumed,at+9000).weekly,8000);
});
test('tab following only applies to a running opt-in local timer',()=>{
  const s=start();
  assert.equal(change(s,{type:'context',job:other},at+1),s);
  const ready=change(s,{type:'settings',settings:{followTabs:true}},at+1);
  const followed=change(ready,{type:'context',job:other},at+2);
  assert.equal(followed.active.jobId,other.id);
  const paused=change(followed,{type:'pause'},at+4);
  assert.equal(change(paused,{type:'context',job:first},at+5),paused);
});
test('restore rejects overlap and never restores a running timer',()=>{
  const stopped=change(start(),{type:'stop'},at+30);
  const backup=backupOf(stopped);
  const restored=change(empty(),{type:'restore',backup:{...backup,active:start().active}},at+40);
  assert.equal(restored.active,null);
  assert.equal(restored.sessions.length,1);
  assert.deepEqual(change(restored,{type:'restore',backup},at+50),restored);
  assert.throws(()=>change(stopped,{type:'restore',backup:{...backup,sessions:[{...backup.sessions[0],end:at+35}]}},at+40),/overlaps/);
});
test('navigation allows only bounded SquareCoil job routes',()=>{
  assert.equal(siteUrl('https://example.com/projects/demo'),null);
  assert.equal(siteUrl('https://app.squarecoil.com/api/timecards/start'),null);
  assert.equal(siteUrl(first.url+'&auth=fictional'),first.url);
});
