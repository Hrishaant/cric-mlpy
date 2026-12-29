// Opt-in shared team pads. No network or storage access. Uses the open
// RcNetplay interface on the Duos link only. Original controls stay available
// by dropping the #pairs fragment before entering a room.
(() => {
  'use strict';
  const url = new URL(location.href);
  if (url.hash !== '#pairs' ||
      !/^https:\/\/cricket07-duos-[a-f0-9]{12}\.[a-z0-9-]+\.workers\.dev\/[a-f0-9]{48}\/$/.test(url.searchParams.get('netplay'))) return;
  const api = window.RcNetplay;
  const note = document.createElement('p');
  note.className = 'small';
  document.getElementById('np-name')?.after(note);
  if (!api?.connect || !api.gameEnv) {
    note.textContent = 'Shared controls unavailable on this page. Do not start a pairs match.';
    return;
  }
  note.textContent = 'Pairs enabled · All four players need this helper. T passes your team control.';
  const PASS = 1 << 21;
  const MASK = 0x1ffff | (1 << 20); // controller and pause
  const env = api.gameEnv, connect = api.connect;
  // Four network seats. Two game controllers. The unexposed local slot
  // supplies a neutral per-frame tick, never an independently applied pad.
  api.gameEnv = s => ({...env(s), RC_NP_PLAYERS:'3', RC_NP_SLOT:'2', RC_PADS:'2'});
  api.connect = opts => {
    let seat, delay, names;
    const client = connect({...opts, version:'pairs-v1/'+opts.version,
      onLobby(l) {
        names = l.players.map(p => p.name);
        opts.onLobby?.(l);
      },
      onStart(s) {
        if (s.players !== 4) {
          opts.onError?.('Pairs requires exactly four players.');
          return;
        }
        seat=s.you; delay=s.delay;
        opts.onStart?.(s);
      }
    });
    const attach = client.attach;
    client.attach = (game, pollMs) => {
      // Hold the frame until all four seats have supplied a sample. In
      // particular, a late WebRTC duplicate must never toggle a handoff twice.
      let next=delay+1, queued=false, presses=0, outgoing;
      let pad=[0,0,0,0,0];
      const pending=new Map(), owners=[0,1];
      const ownTeam=seat%2;
      const bar=document.createElement('div');
      bar.style.cssText='position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:50;background:#09151ef0;color:white;border-radius:8px;padding:6px 12px;font:600 13px system-ui;text-align:center;pointer-events:none;max-width:96%;width:max-content';
      (document.getElementById('stage') || document.body).append(bar);
      function show() {
        const active=owners[ownTeam]===seat;
        bar.textContent=owners.map(i=>names[i]).join('  •  ')+'  |  '+(active?'Your turn · T to pass':'Partner in control');
        bar.style.color=active?'#88f7c0':'#f4f6fb';
      }
      show();
      window.addEventListener('keydown', e => {
        if(e.code==='KeyT' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
            owners[ownTeam]===seat && !e.target?.closest?.('input,textarea,[contenteditable=true]')){
          queued=true;
          e.preventDefault();
        }
      });
      // Polling is still handled by the page. Sample into our network seat
      // first, including brief taps, and leave the local clock slot neutral.
      game._input_gamepad = (index,connected,b,x,y,u,v) => {
        if(index!==0) return;
        pad=connected?[b&MASK,x,y,u,v]:[0,0,0,0,0];
        presses|=pad[0];
      };
      function receive(s,f,...data) {
        if(!Number.isInteger(s)||s<0||s>=4||!Number.isInteger(f)||f<next||f-next>=512) return;
        if(!pending.has(f))pending.set(f, new Map());
        const samples=pending.get(f);
        if(!samples.has(s))samples.set(s,data);
        while(pending.get(next)?.size===4){
          const group=pending.get(next);
          pending.delete(next);
          const frame=next++;
          let changed=false;
          for(let side=0;side<2;side++){
            const sample=group.get(owners[side]);
            const pass=!!(sample[0]&PASS);
            if(pass){owners[side]^=2;changed=true}
            const [buttons,x,y,u,v]=pass?[0,0,0,0,0]:sample;
            game._netplay_remote_input(side,frame,buttons&MASK,x,y,u,v,side===0?16667:0);
          }
          if(changed)show();
        }
      }
      const shim={
        set rcNetplayPump(fn){game.rcNetplayPump=fn},
        _netplay_pop(){
          if(!game._netplay_pop())return 0;
          outgoing=Array.from({length:10},(_,i)=>game._netplay_msg(i));
          outgoing[1]=seat;
          if(outgoing[0]===1){
            const data=[...pad];
            data[0]|=presses|(queued?PASS:0);
            queued=false;presses=0;
            outgoing.splice(3,6,...data,16667);
            receive(seat,outgoing[2],...data,16667);
          }
          return 1;
        },
        _netplay_msg(i){return outgoing[i]},
        _netplay_remote_input:receive,
        _netplay_remote_hash(...args){game._netplay_remote_hash(...args)},
        _netplay_player_left(){
          bar.textContent='A player left. Restart with all four players.';
          bar.style.color='#ffc28c';
        }
      };
      attach(shim,pollMs);
    };
    return client;
  };
})();
