// Coopération : la visée d'un ami (et d'un adversaire virtuel) se voit en direct sur l'autre téléphone.
import assert from 'node:assert/strict'; import { chromium, player, sleep, uniq, log } from './e2e-lib.mjs';
const b=await chromium.launch(),A=await player(b,uniq('Ada')),B=await player(b,uniq('Bob')); await A.signup(); 
await A.state(()=>__ppl.net.ask('create',{mode:'duo',bo:1})); await A.wait(()=>!!__ppl.S.room); const code=await A.state(()=>__ppl.S.room.code); await B.signup('#s='+code); await sleep(500); if(!(await B.state(()=>!!__ppl.S.room))) await B.state((c)=>__ppl.net.ask('join',{code:c}),code); await B.wait(()=>!!__ppl.S.room); await B.state(()=>__ppl.net.ask('ready',{on:true})); await sleep(400); await A.state(()=>__ppl.net.ask('start')); 
await Promise.all([A,B].map(p=>p.wait(()=>!!__ppl.game.m))); await Promise.all([A.ready(),B.ready()]); let bot=0,ami=0; const t=Date.now();
while(Date.now()-t<45000&&(!ami||!bot)){
 if(!bot&&await A.state(()=>{const G=__ppl.game;return !!G.bot&&G.gauging&&G.tick()>G.bot.from+110})){bot=1;await A.shot('70-visee-adverse');log('visée adversaire vue')}
 for(const [p,q,n] of [[A,B,'A'],[B,A,'B']]) if(await p.state(()=>__ppl.game.canShoot())){ if(ami){await p.playTurn();continue;} const s=await p.state(()=>{const G=__ppl.game,b=G.m.balls[G.me];return[b.x,b.y]}); await p.drag(140,-560,async()=>{await sleep(700); const own=await p.state(()=>{const G=__ppl.game;return [G.aim.dx*G.aim.p,G.aim.dy*G.aim.p]}), far=await q.state(()=>{const f=__ppl.game.far;return f&&[f.x,f.y,f.s]}); log('visée de',n,own,'vue par l’autre',far,'jauge',await q.state(()=>document.querySelector('.force')?.textContent)); await p.shot('71-ma-visee'); await q.shot('72-visee-ami'); assert.ok(far && Math.hypot(far[0] - own[0], far[1] - own[1]) < 0.02, 'visée de l’ami'); ami=1;}); }
 await sleep(60);
}
log({bot,ami},A.errors,B.errors,'desync',await A.state(()=>window.__desync??0)); assert.ok(bot && ami); assert.deepEqual([...A.errors, ...B.errors], []); await b.close();
