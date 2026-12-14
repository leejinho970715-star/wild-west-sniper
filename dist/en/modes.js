const W=960, H=540;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const ready=img=>img.complete&&img.naturalWidth;
function art(ctx,img){
  ctx.fillStyle='#171420';
  ctx.fillRect(0,0,W,H);
  if(ready(img))ctx.drawImage(img,0,0,W,H);
}
function polygon(ctx,color,points){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.closePath();ctx.fill();
}
function text(ctx,value,x,y,color='#fff1cf'){
  ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText(value,x,y);
}
function racePoint(lane,z){
  const p=1-z;
  return {x:480+lane*(22+124*p*p), y:230+270*p*p, size:18+72*p*p};
}
function raceMove(state,dir){
  state.lane=clamp(state.lane+dir,-1,1);
}
const race={
  help:'Use arrow keys or A/D to change lanes. On touchscreens use the arrows or swipe. Avoid cars and barriers to go as far as you can.',
  hint:'← → Change lanes · Dodge obstacles',
  controls:[['left','Left'],['right','Right']],
  keys:{ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right'},
  reset:()=>({lane:0,x:0,t:0,spawn:.7,distance:0,score:0,objects:[],ended:false}),
  hud:s=>[['Distance',s.score+' m'],['Speed',Math.floor(125+s.t*3)+' km/h']],
  input(s,action,point){
    if(action==='left'||action==='right')raceMove(s,action==='left'?-1:1);
    if(action==='swipe'&&Math.abs(point.dx)>23)raceMove(s,Math.sign(point.dx));
    if(action==='tap')raceMove(s,point.x<W/2?-1:1);
  },
  update(s,dt,notice){
    s.t+=dt;
    s.x+=(s.lane-s.x)*Math.min(1,dt*13);
    s.distance+=dt*(52+Math.min(80,s.t*1.8));
    s.score=Math.floor(s.distance);
    s.spawn-=dt;
    if(s.spawn<=0){
      const open=Math.floor(Math.random()*3)-1;
      const lanes=[-1,0,1].filter(lane=>lane!==open);
      const count=s.t>16&&Math.random()<.47?2:1;
      if(count===1&&Math.random()<.5)lanes.reverse();
      for(const lane of lanes.slice(0,count))s.objects.push({lane,z:1,kind:Math.random()<.5?'car':'barrier'});
      s.spawn=Math.max(.53,1.26-s.t*.015);
    }
    const speed=Math.min(.81,.42+s.t*.012);
    for(const object of s.objects){
      const old=object.z;
      object.z-=dt*speed;
      if(object.z<.13&&old>=-.02&&Math.abs(s.x-object.lane)<.48){
        notice('Crash!', 'mushroom');s.ended=true;
      }
    }
    s.objects=s.objects.filter(object=>object.z>-.18);
  },
  draw(ctx,s,img){
    art(ctx,img);
    polygon(ctx,'#181b32db',[[442,224],[518,224],[776,540],[184,540]]);
    for(const side of [-1,1]){
      polygon(ctx,side===-1?'#45eafa':'#fb6da8',[[480+side*37,224],[480+side*40,224],[480+side*303,540],[480+side*293,540]]);
      for(let i=0;i<13;i++){
        const z=(i/13-(s.distance*.0014)%1+1)%1;
        const near=racePoint(side*.5,z),far=racePoint(side*.5,Math.min(1,z+.042));
        polygon(ctx,'#c5dafa7a',[[far.x-1,far.y],[far.x+1,far.y],[near.x+3,near.y],[near.x-3,near.y]]);
      }
    }
    for(const obstacle of [...s.objects].sort((a,b)=>b.z-a.z)){
      const p=racePoint(obstacle.lane,obstacle.z);
      const width=p.size*.91;
      ctx.fillStyle=obstacle.kind==='car'?'#de4275':'#ffc16f';
      ctx.fillRect(p.x-width/2,p.y-width*.40,width,width*.40);
      ctx.fillStyle='#1d152c';
      ctx.fillRect(p.x-width*.38,p.y-width*.30,width*.76,width*.105);
      ctx.fillStyle='#ffe5aa';
      ctx.fillRect(p.x-width*.40,p.y-width*.16,width*.17,Math.max(2,width*.07));
      ctx.fillRect(p.x+width*.24,p.y-width*.16,width*.17,Math.max(2,width*.07));
    }
    const player=racePoint(s.x,.04);
    ctx.shadowBlur=14;ctx.shadowColor='#24ffea';
    polygon(ctx,'#63f7ee',[[player.x-48,511],[player.x-43,477],[player.x-24,464],[player.x+24,464],[player.x+43,477],[player.x+48,511]]);
    ctx.shadowBlur=0;
    ctx.fillStyle='#131e44';ctx.fillRect(player.x-27,474,54,15);
    ctx.fillStyle='#fc6b90';ctx.fillRect(player.x-39,497,23,5);ctx.fillRect(player.x+16,497,23,5);
    ctx.fillStyle='#073644';ctx.fillRect(player.x-35,508,70,7);
  },
};

const spots=[[.18,.47],[.29,.65],[.37,.48],[.47,.67],[.54,.41],[.65,.59],[.74,.51],[.81,.65],[.68,.38],[.39,.37],[.57,.58],[.22,.61],[.78,.42],[.60,.69],[.43,.52],[.34,.57],[.72,.67]];
function challenge(stage){
  const slots=spots.map(([x,y])=>({x:x*W,y:y*H,tagged:false,fade:.56+Math.random()*.19}));
  const active=[];
  while(active.length<stage+2)active.push(...slots.splice(Math.floor(Math.random()*slots.length),1));
  return active;
}
function westernAim(s,action,point){
  if(point&&action==='hover'){s.x=clamp(point.x,0,W);s.y=clamp(point.y,0,H);}
  if(point&&action==='drag'&&s.zoom){s.x=clamp(s.x+point.dx,0,W);s.y=clamp(s.y+point.dy,0,H);}
  const move={panL:[-13,0],panR:[13,0],panU:[0,-13],panD:[0,13]}[action];
  if(move){s.x=clamp(s.x+move[0],0,W);s.y=clamp(s.y+move[1],0,H);}
}
const western={
  prop:'clockwork.png',
  help:'Find the clockwork outlaws hiding in the scenery. Z  or Zoom opens the scope. Scan with mouse, arrows or touch drag. Click, press Space or tap Tag to mark a target. Time running out ends the game.',
  hint:'Z Zoom · Click or SPACE to tag · Drag to scan',
  controls:[['zoom','Zoom'],['tag','Tag']],
  keys:{KeyZ:'zoom',Space:'tag',ArrowLeft:'panL',ArrowRight:'panR',ArrowUp:'panU',ArrowDown:'panD'},
  reset:()=>({stage:1,time:35,between:0,targets:challenge(1),x:480,y:270,zoom:0,score:0,ended:false,won:false}),
  hud:s=>[['Stage',s.stage+' / 5'],['Time left',Math.ceil(s.time)+'s'],['Targets left',s.targets.filter(t=>!t.tagged).length],['Score',s.score]],
  input(s,action,point,notice){
    westernAim(s,action,point);
    if(action==='zoom'){s.zoom=s.zoom?0:3.35;return;}
    if(s.between||!['tap','tag'].includes(action))return;
    if(!s.zoom){ if(point){s.x=clamp(point.x,0,W);s.y=clamp(point.y,0,H);} s.zoom=3.35; return; }
    if(point&&Math.hypot(point.x-s.x,point.y-s.y)>158){
      s.x=clamp(point.x,0,W);s.y=clamp(point.y,0,H);return;
    }
    const x=point?s.x+(point.x-s.x)/s.zoom:s.x;
    const y=point?s.y+(point.y-s.y)/s.zoom:s.y;
    const target=s.targets.find(t=>!t.tagged&&Math.hypot(x-t.x,y-t.y)<14);
    if(!target){s.time=Math.max(0,s.time-2);notice('Miss · −2s','empty');return;}
    target.tagged=true;s.score+=100;notice('+100','gold');
    if(s.targets.every(t=>t.tagged)){
      s.score+=Math.floor(s.time)*5;
      if(s.stage===5){s.won=true;s.ended=true;}
      else {s.between=1.05;s.zoom=0;notice('Next stage','gold');}
    }
  },
  update(s,dt){
    if(s.between>0){
      s.between-=dt;
      if(s.between<=0){s.stage++;s.targets=challenge(s.stage);s.time=35+(s.stage-1)*4;s.between=0;}
    }else{s.time=Math.max(0,s.time-dt);if(!s.time)s.ended=true;}
  },
  draw(ctx,s,img,prop){
    const drawScene=()=>{
      art(ctx,img);
      for(const t of s.targets){
        if(t.tagged)continue;
        ctx.globalAlpha=t.fade;
        if(ready(prop))ctx.drawImage(prop,t.x-14,t.y-18,28,35);
        else{ctx.fillStyle='#a46b43';ctx.fillRect(t.x-8,t.y-12,16,24);}
        ctx.globalAlpha=1;
      }
    };
    drawScene();
    if(!s.zoom)return;
    const radius=158;
    ctx.fillStyle='#1a1021ba';ctx.fillRect(0,0,W,H);
    ctx.save();ctx.beginPath();ctx.arc(s.x,s.y,radius,0,Math.PI*2);ctx.clip();
    ctx.translate(s.x,s.y);ctx.scale(s.zoom,s.zoom);ctx.translate(-s.x,-s.y);
    drawScene();ctx.restore();
    ctx.strokeStyle='#ffdf9f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,radius,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(s.x-30,s.y);ctx.lineTo(s.x+30,s.y);
    ctx.moveTo(s.x,s.y-30);ctx.lineTo(s.x,s.y+30);ctx.stroke();
  },
};

function bounce(s,point,notice){
  if(point&&Math.hypot(point.x-s.x,point.y-s.y)>s.r+14)return;
  s.vy=-Math.min(495,354+s.score*3.4);
  if(point)s.vx=clamp(s.vx+(s.x-point.x)*4.6,-390,390);
  s.score++;s.glow=.23;
  notice('',s.score%10===0?'gold':'hedgehog');
}
const dribble={
  help:'Click or tap the golden ball to bounce it. PC players can also use Space. On mobile, Bounce works too. Touching the magma once ends the game.',
  hint:'Click or tap the golden ball · SPACE',
  controls:[['bounce','Bounce']],
  keys:{Space:'bounce'},
  reset:()=>({x:480,y:141,vx:122,vy:27,r:32,score:0,glow:0,t:0,ended:false}),
  hud:s=>[['Bounces',s.score],['Time',Math.floor(s.t)+'s']],
  input(s,action,point,notice){if(action==='tap'||action==='bounce')bounce(s,action==='tap'?point:null,notice);},
  update(s,dt,notice){
    s.t+=dt;s.glow=Math.max(0,s.glow-dt);
    s.vy+=dt*Math.min(1040,585+s.score*17);
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.x<s.r||s.x>W-s.r){s.x=clamp(s.x,s.r,W-s.r);s.vx*=-1;}
    if(s.y<s.r){s.y=s.r;s.vy=Math.max(22,Math.abs(s.vy)*.36);}
    if(s.y+s.r>=467){s.ended=true;notice('The ball hit the magma!','mushroom');}
  },
  draw(ctx,s,img,_,reduced){
    art(ctx,img);
    ctx.fillStyle='#ff551e21';ctx.fillRect(0,467,W,73);
    ctx.strokeStyle='#ffe57bbf';ctx.lineWidth=2;
    ctx.beginPath();
    for(let x=0;x<=W;x+=12){const y=467+(reduced?0:Math.sin(x*.038+s.t*6)*3);if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();
    if(s.ended)return;
    const halo=ctx.createRadialGradient(s.x,s.y,5,s.x,s.y,60);
    halo.addColorStop(0,'#ffe79199');halo.addColorStop(1,'#ff9c3300');
    ctx.fillStyle=halo;ctx.fillRect(s.x-60,s.y-60,120,120);
    const gold=ctx.createRadialGradient(s.x-11,s.y-13,2,s.x+4,s.y+4,s.r);
    gold.addColorStop(0,'#fffdd2');gold.addColorStop(.42,'#ffdb5a');gold.addColorStop(.79,'#dd8b12');gold.addColorStop(1,'#9e430a');
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
    if(s.glow>0&&!reduced)text(ctx,'+1',s.x,s.y-46);
  },
};

export const modes={race,western,dribble};
