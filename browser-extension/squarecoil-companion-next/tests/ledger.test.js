import test from 'node:test';
import assert from 'node:assert/strict';
import {importCsv,elapsed,csvOf,backupOf,change,empty,summary,siteUrl} from '../ledger.js';
const first={id:'900001-D1',label:'Sample design',url:'https://app.squarecoil.com/projects/sample?designOrderId=sample'};
const other={id:'900002-D1',label:'Sample revision',url:'https://app.squarecoil.com/projects/revision'};
const at=Date.parse('2026-12-15T11:00:00');
const manual=()=>({...empty(),settings:{...empty().settings,followClock:false}});
const start=()=>change(manual(),{type:'start',job:first},at);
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
  const restored=change(manual(),{type:'restore',backup:{...backup,active:start().active}},at+40);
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

test('pause gap is excluded even if the job is reselected instead of resumed',()=>{
  const paused=change(start(),{type:'pause'},at+1000);
  const resumed=change(paused,{type:'start',job:first},at+5000);
  assert.equal(elapsed(resumed,at+7000),3000);
  assert.equal(summary(resumed,at+7000).byJob[first.id].today,3000);
});
test('a live backup freezes only time earned so far and cannot start a timer',()=>{
  const running=start();
  const backup=backupOf(running,at+3000);
  assert.equal(running.sessions.length,0);
  const restored=change(manual(),{type:'restore',backup},at+4000);
  assert.equal(restored.active,null);
  assert.equal(summary(restored,at+4000).weekly,3000);
  assert.throws(()=>change(running,{type:'restore',backup},at+5000),/Stop/);
  assert.throws(()=>change(manual(),{type:'restore',backup},at+1000),/Invalid/);
});
test('daily and Monday totals split at local midnight',()=>{
  const mon=new Date(2026,11,14,0,0,0).getTime();
  const s=change(manual(),{type:'start',job:first},mon-1000);
  const totals=summary(s,mon+2000);
  assert.equal(totals.daily,2000);assert.equal(totals.weekly,2000);
  assert.equal(elapsed(s,mon+2000),3000);
});
test('recovery stops charging at last heartbeat and preserves paused elapsed',()=>{
  const paused=change(start(),{type:'recover'},at+2500);
  assert.equal(paused.active.recovered,true);
  assert.equal(elapsed(paused,at+36000000),2500);
  assert.equal(change(paused,{type:'resume'},at+30000).active.recovered,undefined);
});
test('no future clock time, untrusted spreadsheet text or unsafe URLs enter output',()=>{
  assert.equal(elapsed(start(),at-5000),0);
  const s=change(manual(),{type:'start',job:{...first,label:'=TEST()'}},at);
  assert.doesNotMatch(csvOf(s,at+2000),/TEST/);
  for(const url of ['/projects/new','/projects/id/delete','/projects/%2E%2E','//example.com/projects/id','javascript:void(0)','/timecards'])
    assert.equal(siteUrl(url),null);
});
test('archive cannot clear sessions while active or with a stale count',()=>{
  const s=start();
  assert.throws(()=>change(s,{type:'archive',count:0},at+1),/Stop/);
  const stopped=change(s,{type:'stop'},at+2000);
  assert.throws(()=>change(stopped,{type:'archive',count:2}),/backup/);
  assert.equal(change(stopped,{type:'archive',count:1}).sessions.length,0);
});

test('legacy CSV uses dated project sessions once and skips mismatches, never aggregate rows',()=>{
  const known={...first,id:'900001'};
  const schema='squarecoil-job-timer-csv-v1';
  const csv=['schema,record_type,project_id,label,session_start_at,session_end_at,session_duration_ms',
    schema+',context,900001,Example,,,',
    schema+',session,900001,"Test, quoted",1000,2500,1500',
    schema+',session,900001,"Test, quoted",1000,2500,1500',
    schema+',session,900002,Unknown,1000,2500,1500',
    schema+',session,900001,Inconsistent,1000,2500,500',
  ].join('\r\n');
  const {backup,skipped}=importCsv(csv,[known],empty().settings,at);
  assert.equal(skipped,2);
  const merged=change(manual(),{type:'restore',backup},at);
  assert.equal(merged.sessions.length,1);
  assert.equal(merged.active,null);
  assert.throws(()=>importCsv(csv,[first],empty().settings),/No matched/);
  assert.deepEqual(importCsv(csvOf(merged),[known],empty().settings).backup.sessions,merged.sessions);
});
