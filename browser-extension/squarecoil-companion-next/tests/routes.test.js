import test from 'node:test';
import assert from 'node:assert/strict';
import {change,empty,observeCompany,backupOf} from '../ledger.js';
import {directory,headingLink,openLocations,rememberActiveLink} from '../routes.js';
const page='https://app.squarecoil.com/projects/hall';
const id='900031',project=headingLink(page,[id],'West hall',false);
const order={...project,id:id+'-D1'},other={id:'900032',url:page+'-2',label:'East hall'};
const seen={job:order,project,ready:true};
const live=openLocations([['4',seen]],4);
const running=observeCompany(observeCompany(empty(),{state:'running',id,seconds:842},10000),
  {state:'running',id,seconds:843},11000);

test('heading links require one exact visible ID and a verified project page',()=>{
  assert.deepEqual(project,{id,label:'West hall',url:page});
  for(const ids of [[],[id,id],[id,other.id],[order.id],['123']])
    assert.equal(headingLink(page,ids,'Test',false),null);
  for(const url of [page+'/work-orders/demo',page.replace('hall','new'),page.replace('hall','stop'),'https://example.org/projects/hall'])
    assert.equal(headingLink(url,[id],'Test',false),null);
  assert.equal(headingLink(page,[id],'Test',true),null);
});
test('order and heading are independent. No ID is derived by cutting off an order suffix',()=>{
  assert.deepEqual(live.routes.map(j=>j.id),[order.id,id]);
  const missing=openLocations([['4',{ready:true,job:order}]],4);
  assert.deepEqual(missing.routes.map(j=>j.id),[order.id]);
  assert.equal(rememberActiveLink(running,missing),running);
  assert.deepEqual([...directory({context:seen,openJobs:[order],locations:live,state:empty()}).keys()],[order.id]);
});
test('same-window destination uses the current tab and conflicting paths block stale navigation',()=>{
  assert.ok(openLocations([['4',seen],['7',seen]],7).routes.every(j=>j.tabId===7));
  for(const context of [{...seen,ready:false},{...seen,ambiguous:true}])
    assert.equal(openLocations([['5',context]],5).routes.length,0);
  const mismatch=openLocations([['4',seen],['5',{ready:true,job:{...project,url:other.url}}]],4);
  assert.deepEqual(mismatch.blocked,[id]);
  assert.equal(directory({context:seen,openJobs:[project],locations:mismatch,state:running}).get(id).unresolved,true);
  assert.equal(rememberActiveLink(running,mismatch),running);
});
test('the active clock can remember a matched destination without changing time or recording other projects',()=>{
  const changed=rememberActiveLink(running,live);
  assert.deepEqual(changed.jobs,{[id]:project});
  assert.equal(changed.revision,running.revision);
  assert.deepEqual(changed.follow,running.follow);
  assert.deepEqual(changed.sessions,running.sessions);
  const held=observeCompany(running,{state:'out'},12000);
  assert.equal(rememberActiveLink(held,live),held);
  assert.deepEqual(backupOf(changed,13000).jobs[id],project);
});
test('undo restores original position and pin without undoing time or dismissing another job',()=>{
  const s=change(running,{type:'pin',job:order,id:order.id},11020);
  const closed=change(s,{type:'tab-close',id:order.id,job:order,visible:[project,order,other]},11040);
  const later=observeCompany(closed,{state:'running',id,seconds:844},12000);
  const action={type:'tab-open',id:order.id,job:order,visible:[project,other],undo:true};
  const restored=change(later,action,12020);
  assert.deepEqual(restored.tabOrder,[id,order.id,other.id]);
  assert.deepEqual(restored.pins,[order.id]);
  assert.deepEqual(restored.sessions,later.sessions);
  assert.throws(()=>change(restored,action,12030));
});
