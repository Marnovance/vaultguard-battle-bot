import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {runMatch,RULES_S3_CURRENT,makeHouseBot,verifyReplay} from './arena-sim.mjs';
const own=fs.readFileSync('vaultguard.js','utf8'),starter=fs.readFileSync('starter-urban.js','utf8');
function fresh(text){const g={};new Function('globalThis',text)(g);const c=g.controller;return {draft:h=>c.draft?.(h),hello:h=>c.hello(h),tick:o=>{try{const r=c.tick(o);return {...r,tick:o.tick};}catch(e){errors++;throw e;}}};}
let errors=0,refused=0;const games=[];
for(let s=31;s<=50;s++)for(const side of [0,1]){
 const seed=(s*2654435761)>>>0,me=fresh(own),other=fresh(starter);
 let localRefused=0;
 const r=runMatch(seed,side===0?me:other,side===0?other:me,{rules:RULES_S3_CURRENT,onTick:(_,ev)=>{localRefused+=ev.filter(e=>e.kind==='refused'&&e.side===side).length;}});
 const won=r.final.winner===side,draw=r.final.winner===null;
 if(s===31){const check=verifyReplay(r.replay,{rules:RULES_S3_CURRENT});if(check===false||check?.ok===false)throw Error('Replay verification failed');}
 refused+=localRefused;games.push({seed,side,result:won?'win':draw?'draw':'loss',refused:localRefused});
}
const wins=games.filter(g=>g.result==='win').length,draws=games.filter(g=>g.result==='draw').length;
const report={checkedAt:new Date().toISOString(),sourceSha256:createHash('sha256').update(own).digest('hex'),rules:RULES_S3_CURRENT.version,opponent:'actual public urban starter source, not a similarly named house style',seedRange:[31,50],games:games.length,wins,draws,losses:games.length-wins-draws,winRate:wins/games.length,refusedOrders:refused,replayChecks:2,errors,scope:'Local holdout benchmark, not a live ladder rank or qualification',details:games};
fs.writeFileSync('Validation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,details:undefined}));
if(report.winRate<.55||refused>0||errors>0)process.exitCode=1;
