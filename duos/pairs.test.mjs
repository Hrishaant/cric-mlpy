import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src=readFileSync(new URL('./lobby/pairs.js',import.meta.url),'utf8');
const play='https://cricket07.dhaiwat.com/?netplay=https://cricket07-duos-0123456789ab.example.workers.dev/'+'a'.repeat(48)+'/';

function client(seat,href=play+'#pairs'){
  let opts, shim, key, sample;
  const events=[];
  const connect=o=>{opts=o;return {attach(s){shim=s}}};
  const api={connect,gameEnv(){return {}}};
  const el={style:{},after(){},append(){}};
  vm.runInNewContext(src,{URL,location:{href},window:{RcNetplay:api,addEventListener(_,fn){key=fn}},
    document:{createElement:()=>el,getElementById:()=>el}});
  if(api.connect===connect)return null;
  const c=api.connect({version:'test'});
  opts.onLobby({players:['A1','B1','A2','B2'].map(name=>({name}))});
  opts.onStart({players:4,delay:6,you:seat});
  const game={_netplay_pop(){return 1},_netplay_msg(i){return sample[i]},_netplay_remote_input(...args){events.push(args)}};
  c.attach(game);
  return {events,pass(){key({code:'KeyT',preventDefault(){}})},
    row(f){
      sample=[1,2,f,0,0,0,0,0,0,0];
      game._input_gamepad(0,1,1<<seat,0,0,0,0);
      shim._netplay_pop();
      return Array.from({length:8},(_,i)=>shim._netplay_msg(i+1));
    },
    deliver(row){shim._netplay_remote_input(...row)}};
}
test('ordinary, four-pad and unrelated server links are unchanged',()=>{
  for(const url of [play,play.replace('duos-','')+'#pairs','https://cricket07.dhaiwat.com/'])
    assert.equal(client(0,url),null);
});
test('four peers agree across reordered samples, replay and a simultaneous handoff',()=>{
  const ps=[0,1,2,3].map(i=>client(i));
  const rows=f=>ps.map(p=>p.row(f));
  ps[2].pass(); // ignored while inactive
  const start=rows(7);
  ps[0].pass(); ps[1].pass();
  const swap=rows(8),after=rows(9);
  for(const p of ps){
    for(const batch of [after,swap,swap])batch.forEach(row=>p.deliver(row));
    assert.equal(p.events.length,0);
    start.forEach(row=>p.deliver(row));
    swap.forEach(row=>p.deliver(row));
    assert.deepEqual(p.events.map(([s,f,b])=>[s,f,b]),[[0,7,1],[1,7,2],[0,8,0],[1,8,0],[0,9,4],[1,9,8]]);
  }
});
