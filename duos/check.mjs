import WebSocket from 'ws';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
const origin = 'https://cricket07.dhaiwat.com';
export async function verify(base) {
  const sockets=[];
  const get=(url, Origin=origin)=>fetch(url,{headers:{Origin},signal:AbortSignal.timeout(12000),redirect:'error'});
  async function player(code,name,host=false,rejoin=false) {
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
    if(name==='overflow'){
      assert.match((await wait('error')).msg,/room is full/i);
      return;
    }
    const lobby=await wait('lobby');
    assert.equal(lobby.host,host);
    assert.match(lobby.colo,/ - Friends 2v2$/);
    return {wait,send,messages,code,close:()=>new Promise(done=>{ws.once('close',done);ws.close()})};
  }
  try {
    assert.equal((await get(new URL('/_netplay_ticket',base))).status,404);
    assert.equal((await get(base+'_netplay_ticket','https://example.invalid')).status,403);
    console.log('PASS  Private path and browser origin checks');
    const code=randomBytes(5).toString('hex').toUpperCase();
    const a=await player(code,'Captain',true);
    const c=await player(code,'[A] Partner');
    a.send({t:'start',delay:6});
    await a.wait('error',m=>/settle|two players/.test(m.msg));
    assert(!a.messages.some(m=>m.t==='start'));
    // Only the intentional early-start error is consumed here.
    a.messages.splice(a.messages.findIndex(m=>m.t==='error'),1);
    const b=await player(code,'[B] Opponent');
    const d=await player(code,'[B] Mate');
    const clients=[a,b,c,d];
    for (const [i,p] of clients.entries()) {
      const l=await p.wait('lobby',m=>m.players.length===4);
      assert.equal(l.you,i);
      assert.deepEqual(l.players.map(x=>x.team),['A','B','A','B']);
      assert.deepEqual(l.players.map(x=>x.name),['[A] Captain','[B] Opponent','[A] Partner','[B] Mate']);
    }
    await player(code,'overflow');
    console.log('PASS  Two teams of two, no early start or fifth player');
    a.send({t:'start',delay:6});
    for(const [i,p] of clients.entries()) {
      const m=await p.wait('start');
      assert.deepEqual([m.players,m.you,m.delay],[4,i,6]);
    }
    const sendFrame=(p,i,f)=>p.send({t:'in',d:[[i,f,1+i,0,0,0,0,16667]],h:[]});
    for(const [i,p] of clients.entries())sendFrame(p,i,1);
    for(const [i,p] of clients.entries()) {
      for(let j=0;j<4;j++)if(i!==j)await p.wait('in',m=>m.d[0][0]===j && m.d[0][2]===j+1);
      assert(!p.messages.some(m=>m.t==='in' && m.d[0][0]===i));
    }
    console.log('PASS  Four distinct controllers, all 12 input paths');
    await b.close();
    await sleep(300);
    for(const [i,p] of clients.entries())if(i!==1){
      sendFrame(p,i,2);
      p.send({t:'ping',ts:123});
      await p.wait('pong',m=>m.ts===123);
    }
    const back=await player(code,'Opponent',false,true);
    for(const i of [0,2,3])await back.wait('in',m=>m.d.some(row=>row[0]===i && row[1]===2));
    sendFrame(back,1,3);
    for(const p of [a,c,d])await p.wait('in',m=>m.d.some(row=>row[0]===1&&row[1]===3));
    console.log('PASS  Rejoined and recovered inputs from all three peers');
  } finally {for(const ws of sockets)ws.terminate()}
}
