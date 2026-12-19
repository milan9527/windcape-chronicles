'use strict';
// Simulate interrupted HTTP responses and competing browser sessions.
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const source = fs.readFileSync(__dirname + '/../frontend/save.js','utf8');
async function test(scenario) {
  let record={revision:0,state:null}, failures=0, writes=0, reads=0, delayed;
  const context = {
    document:{body:{classList:{remove(){}}},addEventListener(){}},window:{addEventListener(){}},
    AbortController,setTimeout,clearTimeout,setInterval(){},performance,
    starCards:{load(){}},gameAudio:{enter(){}},frame(){},account:{failed(){failures++}},
    $:()=>({}),notify(){},trial:false,streetReturn:null,P:{x:0,z:0},
    hp:[1],idx:0,stage:5,coins:0,fruit:0,purchases:[],chests:[],foes:[],bestMs:0,festival:0,
    async fetch(url, options){
      if(options.method==='PUT'){
        const {revision,state}=JSON.parse(options.body);
        writes++;
        if(writes===1){
          if(scenario==='offline') throw Error('offline');
          if(scenario==='late'){delayed=state;throw Error('timeout')}
          record={revision:1,state:Object.fromEntries(Object.entries(state).reverse())};
          if(scenario==='other') record.state.coins=500;
          if(scenario==='advanced') record.revision++;
          throw Error('response lost');
        }
        if(delayed){record={revision:1,state:delayed};delayed=null}
        if(revision!==record.revision)return {ok:false,status:409};
        record={revision:revision+1,state};
      }else if(++reads===2 && scenario==='offline')throw Error('network');
      return {ok:true,json:async()=>record};
    }
  };
  vm.runInNewContext(source+'\nglobalThis.api=progress;',context);
  await new Promise(setImmediate);
  context.festival=1;
  const first=context.api.save();
  context.festival=2;
  const flushed=await context.api.flush();
  await first;
  await new Promise(setImmediate);
  const conflict=['other','advanced'].includes(scenario);
  assert.equal(flushed,!conflict);
  assert.equal(failures,+conflict);
  assert.equal(record.state.festival,conflict?1:2);
  if(conflict)assert.equal(writes,1);
  console.log(scenario,'passed');
}
(async()=>{for(const scenario of ['lost','offline','late','other','advanced'])await test(scenario)})();
