import WebSocket from 'ws';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
const origin = 'https://cricket07.dhaiwat.com';
export async function verify(base) {
  const sockets=[];
  const get=(url, Origin=origin)=>fetch(url,{headers:{Origin},signal:AbortSignal.timeout(12000),redirect:'error'});
  async function player(code,name,host,rejoin=false) {
    const res=await get(base+'_netplay_ticket');
    assert.equal(res.status,200,'Ticket request failed, HTTP '+res.status);
    assert.equal(res.headers.get('access-control-allow-origin'),origin);
    const {ticket}=await res.json();
    const path='netplay/'+code+'?ticket='+encodeURIComponent(ticket)+(host?'&create=1&region=auto':'');
    const ws=new WebSocket(new URL(path,base).href.replace(/^http/,'ws'),{origin,handshakeTimeout:12000});
    sockets.push(ws);
    const messages=[];
    let failure='';
    const send=m=>ws.send(JSON.stringify(m));
    ws.on('error',e=>{failure=e.message});
    ws.on('open',()=>send(rejoin?{t:'rejoin',slot:1,version:'test-v1'}:{t:'hello',name,version:'test-v1'}));
    ws.on('message',m=>messages.push(JSON.parse(m.toString())));
    async function wait(type,predicate=()=>true) {
      for(let i=0;i<750;i++){
        if(failure)throw Error(failure);
        let hit=messages.find(m=>m.t===type&&predicate(m));
        if(hit)return hit;
        if(messages.some(m=>m.t==='error'))throw Error('Room error during '+type);
        await sleep(20);
      }
      throw Error('Timed out waiting for '+type);
    }
    if (rejoin) {
      await wait('rejoined');
      return {wait,send,messages};
    }
    const lobby=await wait('lobby');
    assert.equal(lobby.host,host);
    assert.match(lobby.colo,/ - Friends R2$/);
    return {wait,send,messages,code,close:()=>new Promise(done=>{ws.once('close',done);ws.close()})};
  }
  try {
    assert.equal((await get(new URL('/_netplay_ticket',base))).status,404);
    assert.equal((await get(base+'_netplay_ticket','https://example.invalid')).status,403);
    console.log('PASS  Private path and browser origin checks');
    async function pair(n) {
      const code=randomBytes(5).toString('hex').toUpperCase();
      const a=await player(code,'Host'+n,true);
      const b=await player(code,'Guest'+n,false);
      for(const p of [a,b]){
        const m=await p.wait('lobby',m=>m.players.length===2);
        assert.deepEqual(m.players.map(x=>x.name),['Host'+n,'Guest'+n]);
      }
      return [a,b];
    }
    const rooms=await Promise.all([pair(1),pair(2)]);
    console.log('PASS  Four clients connected across two separate 1v1 lobbies');
    for(const [host] of rooms)host.send({t:'start',delay:6});
    for(const p of rooms.flat())assert.equal((await p.wait('start')).players,2);
    console.log('PASS  Both rooms started');
    for(const [r,ps] of rooms.entries())for(const [i,p] of ps.entries()){
      p.send({t:'in',d:[[i,1,10*r+i+1,0,0,0,0,16667]],h:[]});
    }
    for(const p of rooms.flat())await p.wait('in');
    await sleep(250);
    for(const [r,ps] of rooms.entries())for(const [i,p] of ps.entries()){
      assert.deepEqual(p.messages.filter(m=>m.t==='in').map(m=>m.d[0][2]),[10*r+2-i]);
    }
    console.log('PASS  Controller input reached only the intended opponents in both directions');
    const [a,b]=rooms[0];
    await b.close();
    await sleep(300);
    a.send({t:'in',d:[2,3,4,5,6].map(f=>[0,f,f+20,0,0,0,0,16667]),h:[]});
    a.send({t:'ping',ts:123});
    await a.wait('pong',m=>m.ts===123);
    const back=await player(b.code,'Guest1',false,true);
    const replay=await back.wait('in',m=>m.d.some(row=>row[1]===6));
    assert.deepEqual(replay.d.map(row=>row[2]),[1,22,23,24,25,26]);
    back.send({t:'in',d:[[1,7,27,0,0,0,0,16667]],h:[]});
    await a.wait('in',m=>m.d[0][2]===27);
    console.log('PASS  Guest rejoined, recovered five missed inputs and resumed sending');
  } finally {for(const ws of sockets)ws.terminate()}
}
