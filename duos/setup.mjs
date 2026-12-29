import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,rmSync,mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {verify} from './check.mjs';

const random=()=>randomBytes(24).toString('hex');
const config='.friends-duos.json';
const state=existsSync(config)?JSON.parse(readFileSync(config,'utf8')):{name:'cricket07-duos-'+random().slice(0,12),GROUP_KEY:random(),NETPLAY_SECRET:random()};
const save=()=>writeFileSync(config,JSON.stringify(state),{mode:0o600});
function deploy(){
  const dir=mkdtempSync(join(tmpdir(),'cricket07-duos-'));
  const file=join(dir,'secrets.json');
  const output=join(dir,'result.jsonl');
  try {
    const {GROUP_KEY,NETPLAY_SECRET,name}=state;
    if(!/^cricket07-duos-[a-f0-9]{12}$/.test(name))throw Error('Invalid Worker name');
    writeFileSync(file,JSON.stringify({GROUP_KEY,NETPLAY_SECRET}),{mode:0o600});
    save();
    console.log('Publishing '+name+' to Cloudflare. Sign in if prompted. Use your free account.');
    const proc=spawnSync(process.execPath,[resolve('../node_modules/wrangler/bin/wrangler.js'),'deploy','--name',name,'--secrets-file',file],{
      stdio:'inherit',env:{...process.env,WRANGLER_OUTPUT_FILE_PATH:output,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}
    });
    if(proc.status!==0)throw Error('Deployment did not complete. See the Cloudflare message above.');
    const deployments=readFileSync(output,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
    const target=JSON.stringify(deployments.findLast(x=>x.type==='deploy')?.targets||[]).match(new RegExp(name+'[.][a-z0-9-]+[.]workers[.]dev','i'));
    if(!target)throw Error('Cloudflare did not report a workers.dev URL. Check workers.dev in your dashboard and run setup again.');
    state.url='https://'+target[0]+'/';
    save();
  } finally {rmSync(dir,{recursive:true,force:true})}
}
async function main(){
  if(!state.url)deploy();
  const base=state.url+state.GROUP_KEY+'/';
  if(!/^https:\/\/cricket07-duos-[a-f0-9]{12}\.[a-z0-9-]+\.workers\.dev\/[a-f0-9]{48}\/$/.test(base))throw Error('Unexpected server address.');
  console.log('Testing one four-player room. New server addresses can take a minute to work.');
  for(let n=0;n<5;n++){
    try{await verify(base);break}
    catch(e){if(n===4)throw e;console.log('Waiting for server...');await sleep(6500)}
  }
  const game='https://cricket07.dhaiwat.com/?netplay='+base;
  writeFileSync('Four-Pads-Link.txt',game+'\r\n');
  const pairs=game+'#pairs';
  writeFileSync('Duos-Link.txt',pairs+'\r\n');
  writeFileSync('Play Duos.url','[InternetShortcut]\r\nURL='+pairs+'\r\n');
  console.log('\nServer test passed. Duos-Link.txt contains your private group link.\n'+pairs);
  console.log('\nOpen it in Chrome or Edge. All four players must load duos\\lobby as an unpacked Chrome extension and refresh the page, create a room and look for "Friends 2v2" beside the server location.\nIf missing, the public game may not be using your server. Share only the link, never this folder.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
