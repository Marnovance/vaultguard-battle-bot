// Vaultguard: original objective allocation, reverse distance fields and safe fire control.
// No model calls, network requests, filesystem access, opponent code or hidden state.
const Q=65536,TAU=Math.PI*2;
let R,M,S,fields=[],intent={},stuck={},objectives=[];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=(dx,dy)=>(Math.round(Math.atan2(dy,dx)*4096/TAU)+4096)&4095;
const diff=(a,b)=>((b-a+6144)&4095)-2048;
const cell=(x,y)=>Math.floor(y/Q)*M.width+Math.floor(x/Q);
function open(x,y){return x>=0&&y>=0&&x<M.width&&y<M.height&&(R.terrainSpeed[M.terrain[y*M.width+x]]||0)>0;}
function field(goal){
 const n=M.width*M.height,d=new Int16Array(n);d.fill(30000);const queue=new Int32Array(n);let head=0,tail=0;
 const gx=Math.floor(goal.x/Q),gy=Math.floor(goal.y/Q),rad=Math.max(0,Math.floor(goal.radius/Q)-1);
 for(let y=gy-rad;y<=gy+rad;y++)for(let x=gx-rad;x<=gx+rad;x++)if(open(x,y)&&Math.hypot(x+.5-goal.x/Q,y+.5-goal.y/Q)<=Math.max(.6,goal.radius/Q-1)){
  const i=y*M.width+x;if(d[i]===0)continue;d[i]=0;queue[tail++]=i;
 }
 if(!tail&&open(gx,gy)){const i=gy*M.width+gx;d[i]=0;queue[tail++]=i;}
 while(head<tail){const i=queue[head++],x=i%M.width,y=(i/M.width)|0,next=d[i]+1;
  for(const [nx,ny]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(open(nx,ny)){const j=ny*M.width+nx;if(d[j]>next){d[j]=next;queue[tail++]=j;}}
 }
 return d;
}
function clear(ax,ay,bx,by){
 const distance=Math.hypot(bx-ax,by-ay),steps=Math.max(1,Math.ceil(distance/Q*2));
 for(let k=1;k<=steps;k++){const x=Math.floor((ax+(bx-ax)*k/steps)/Q),y=Math.floor((ay+(by-ay)*k/steps)/Q);if(!open(x,y))return false;}
 return true;
}
function choose(u,o,assigned){
 const ci=cell(u.x,u.y);let best=0,score=-Infinity;
 for(let k=0;k<o.objectives.length;k++){
  const g=o.objectives[k],travel=fields[k]?.[ci]??30000;if(travel>=30000)continue;
  const inside=Math.hypot(u.x-g.x,u.y-g.y)<g.radius-Q/2;
  let weight=g.weight*(u.kind==='apc'?2:1);
  if(inside&&g.state==='held'&&g.owner===S)weight*=1.6;
  const congestion=1+assigned[k]*(u.kind==='mbt'?0.55:1.4);
  const value=weight/(8+travel/(R.units[u.kind].maxSpeed/Q*R.tickHz))*1/congestion;
  if(value>score){score=value;best=k;}
 }
 return best;
}
function nextPoint(u,k){
 const f=fields[k],cx=Math.floor(u.x/Q),cy=Math.floor(u.y/Q);if(!f)return null;
 let x=cx,y=cy;
 // Descend several cells for a stable waypoint, never cutting building corners.
 for(let step=0;step<5;step++){
  let bx=x,by=y,bd=f[y*M.width+x];
  for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const nx=x+dx,ny=y+dy;if(!open(nx,ny)||(dx&&dy&&(!open(x+dx,y)||!open(x,y+dy))))continue;
   const nd=f[ny*M.width+nx];if(nd<bd&&clear(u.x,u.y,(nx+.5)*Q,(ny+.5)*Q)){bx=nx;by=ny;bd=nd;}
  }
  if(bx===x&&by===y)break;x=bx;y=by;
 }
 return [(x+.5)*Q,(y+.5)*Q];
}
function safeLine(u,e,units){
 const dx=e.x-u.x,dy=e.y-u.y,len=dx*dx+dy*dy;
 if(!len)return true;
 for(const v of units){if(v.id===u.id||!v.alive||R.units[v.kind].air)continue;
  const t=((v.x-u.x)*dx+(v.y-u.y)*dy)/len;
  if(t>.03&&t<.97&&Math.hypot(v.x-u.x-dx*t,v.y-u.y-dy*t)<R.units[v.kind].radius+Q*.25)return false;
 }
 const sx=Math.floor(u.x/Q),sy=Math.floor(u.y/Q),tx=Math.floor(e.x/Q),ty=Math.floor(e.y/Q);
 const startH=(M.heights[sy*M.width+sx]||0)+R.units[u.kind].eyeHeight,endH=(M.heights[ty*M.width+tx]||0)+2;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Q*1.5));let forest=0,last=-1;
 for(let k=1;k<steps;k++){
  const t=k/steps,x=Math.floor((u.x+dx*t)/Q),y=Math.floor((u.y+dy*t)/Q),i=y*M.width+x;
  if(i===last)continue;last=i;const terrain=M.terrain[i];
  if(terrain===6||terrain===8||(M.heights[i]||0)>startH+(endH-startH)*t+3)return false;
  if(terrain===1&&++forest>=(R.forestStopsShellsAfter||4))return false;
 }
 return true;
}
globalThis.controller={
 draft(h){return ['mbt','mbt','scout','scout'];},
 hello(h){R=h.rules;M=h.map;S=h.side;objectives=h.objectives;fields=objectives.map(field);intent={};stuck={};},
 tick(o){
  if(!o.canMove)return {units:[]};
  const orders=[],alive=o.units.filter(u=>u.alive),assigned=objectives.map(()=>0);
  // Capturing APCs get the first assignment; tanks cover the remaining useful position.
  const ranked=[...alive].sort((a,b)=>(a.kind==='apc'?0:a.kind==='scout'?1:2)-(b.kind==='apc'?0:b.kind==='scout'?1:2)||a.id-b.id);
  for(const u of ranked){
   const spec=R.units[u.kind],order={id:u.id,throttle:0,steer:0};
   if(!intent[u.id]||o.tick%50===0)intent[u.id]={goal:choose(u,o,assigned)};
   const k=intent[u.id].goal;assigned[k]=(assigned[k]||0)+1;const g=o.objectives[k];
   let target=null,best=-Infinity,range=0;
   for(const e of o.contacts){
    if(R.units[e.kind]?.air&&!spec.gun.antiAir)continue;
    const d=Math.hypot(e.x-u.x,e.y-u.y);if(d>spec.gun.maxRange||!safeLine(u,e,alive))continue;
    const score=(1.5-(e.hpFrac||Q)/Q)*100/(2+d/Q)+(e.kind==='artillery'?1:0);
    if(score>best){best=score;target=e;range=d;}
   }
   const inside=g&&Math.hypot(u.x-g.x,u.y-g.y)<Math.max(Q,g.radius-Q);
   let moving=o.canMove&&!inside;
   if(target&&u.kind==='mbt'&&range<spec.gun.maxRange*.95)moving=false;
   // Move away from imminent artillery impact even when holding an objective.
   const danger=(o.incoming||[]).find(p=>Math.hypot(p.x-u.x,p.y-u.y)<3.5*Q);
   let point=moving?nextPoint(u,k):null;
   if(danger){moving=o.canMove;point=[u.x+(u.x-danger.x)*2,u.y+(u.y-danger.y)*2];}
   if(moving&&point){
    let want=angle(point[0]-u.x,point[1]-u.y);
    for(const offset of [0,256,-256,512,-512,1024,-1024]){
     const candidate=(want+offset)&4095,rad=candidate*TAU/4096;
     if(clear(u.x,u.y,u.x+Math.cos(rad)*Q*1.2,u.y+Math.sin(rad)*Q*1.2)){want=candidate;break;}
    }
    const err=diff(u.heading,want);order.steer=Math.round(clamp(err/spec.turnRate,-1,1)*Q);
    order.throttle=Math.abs(err)>700?0:Math.abs(err)>350?Math.round(Q*.3):Q;
    if(u.blocked)stuck[u.id]=Math.max(stuck[u.id]||0,o.tick+10);
    if((stuck[u.id]||0)>o.tick){order.throttle=-Math.round(Q*.6);order.steer=(u.id%2?1:-1)*Q;}
   }
   if(target){
    const lead=spec.gun.shellSpeed?Math.min(12,range/spec.gun.shellSpeed):0,rad=target.heading*TAU/4096;
    const ax=Math.round(target.x+Math.cos(rad)*target.speed*lead),ay=Math.round(target.y+Math.sin(rad)*target.speed*lead);
    order.aimAt=[ax,ay];
    if(u.reload===0&&u.ammo!==0&&Math.abs(diff(u.turret,angle(ax-u.x,ay-u.y)))<=spec.gun.aimTolerance)order.fire=true;
   }
   orders.push(order);
  }
  return {units:orders};
 }
};
