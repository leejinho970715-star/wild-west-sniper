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
function racePoint(lane,z){
  const p=1-z;
  return {x:480+lane*(22+124*p*p), y:230+270*p*p, size:18+72*p*p};
}
function raceMove(state,dir){
  state.lane=clamp(state.lane+dir,-1,1);
}
const race={
  portraitWidth:500,
  help:'The car moves forward automatically. Use the arrow keys or A/D to change lanes. Hold Up to accelerate. On mobile, tap the arrows or swipe to steer and hold Boost to accelerate.',
  hint:'← → Change lanes · ↑ Hold to boost',
  touchHint:'Steer left or right · Hold Boost to accelerate',
  controls:[['left','Left'],['right','Right'],['boost','Boost']],
  keys:{ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',ArrowUp:'boost',KeyW:'boost'},
  reset:()=>({lane:0,x:0,t:0,spawn:.7,distance:0,score:0,pace:0,boost:false,boostPulse:0,objects:[],ended:false}),
  hud:s=>[['Distance',s.score+' m'],['Speed',Math.floor(125+Math.min(125,s.t*3)+s.pace*77)+' km/h']],
  input(s,action,point){
    if(action==='left'||action==='right')raceMove(s,action==='left'?-1:1);
    if(action==='swipe'&&Math.abs(point.dx)>23)raceMove(s,Math.sign(point.dx));
    if(action==='tap')raceMove(s,point.x<W/2?-1:1);
    if(action==='boost')s.boost=true;
    if(action==='boostUp')s.boost=false;
    if(action==='boostPulse')s.boostPulse=.55;
  },
  update(s,dt,notice){
    s.t+=dt;
    s.x+=(s.lane-s.x)*Math.min(1,dt*13);
    s.boostPulse=Math.max(0,s.boostPulse-dt);
    s.pace+=((s.boost||s.boostPulse>0?1:0)-s.pace)*Math.min(1,dt*4.5);
    const multiplier=1+s.pace*.6;
    s.distance+=dt*(52+Math.min(80,s.t*1.8))*multiplier;
    s.score=Math.floor(s.distance);
    s.spawn-=dt*(1+s.pace*.26);
    if(s.spawn<=0){
      const open=Math.floor(Math.random()*3)-1;
      const lanes=[-1,0,1].filter(lane=>lane!==open);
      const count=s.t>16&&Math.random()<.47?2:1;
      if(count===1&&Math.random()<.5)lanes.reverse();
      for(const lane of lanes.slice(0,count))s.objects.push({lane,z:1,kind:Math.random()<.5?'car':'barrier'});
      s.spawn=Math.max(.53,1.26-s.t*.015);
    }
    const speed=Math.min(.81,.42+s.t*.012)*multiplier;
    for(const object of s.objects){
      const old=object.z;
      object.z-=dt*speed;
      if(object.z<.13&&old>=-.02&&Math.abs(s.x-object.lane)<.48){
        notice('Crash!', 'mushroom');s.ended=true;
      }
    }
    s.objects=s.objects.filter(object=>object.z>-.18);
  },
  draw(ctx,s,img,_,reduced){
    ctx.save();
    const push=reduced?0:s.pace*.085;
    ctx.translate(W/2,H*.42);
    ctx.scale(1+push,1+push);
    ctx.translate(-W/2,-H*.42);
    art(ctx,img);
    ctx.restore();
    polygon(ctx,'#181b32db',[[442,224],[518,224],[776,540],[184,540]]);
    for(const side of [-1,1]){
      polygon(ctx,side===-1?'#45eafa':'#fb6da8',[[480+side*37,224],[480+side*40,224],[480+side*303,540],[480+side*293,540]]);
      for(let i=0;i<13;i++){
        const z=(i/13-(s.distance*.0026)%1+1)%1;
        const near=racePoint(side*.5,z),far=racePoint(side*.5,Math.min(1,z+.042));
        polygon(ctx,'#c5dafa7a',[[far.x-1,far.y],[far.x+1,far.y],[near.x+3,near.y],[near.x-3,near.y]]);
      }
      for(let i=0;i<9;i++){
        const z=(i/9-(s.distance*.0026)%1+1)%1;
        const near=racePoint(side*1.86,z),far=racePoint(side*1.86,Math.min(1,z+.024+s.pace*.05));
        polygon(ctx,side===-1?'#6af7f4d0':'#ff81bed0',[[far.x-2,far.y],[far.x+2,far.y],[near.x+4,near.y],[near.x-4,near.y]]);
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
  const [left,right]=s.bounds??[0,W];
  if(point&&action==='hover'){s.x=clamp(point.x,left,right);s.y=clamp(point.y,0,H);}
  if(point&&action==='drag'&&s.zoom){s.x=clamp(s.x+point.dx,left,right);s.y=clamp(s.y+point.dy,0,H);}
  const move={panL:[-13,0],panR:[13,0],panU:[0,-13],panD:[0,13]}[action];
  if(move){s.x=clamp(s.x+move[0],left,right);s.y=clamp(s.y+move[1],0,H);}
}
const western={
  portraitWidth:700,
  prop:'clockwork.png',
  help:'Find the clockwork outlaws hiding in the scenery. Z  or Zoom opens the scope. Search with the mouse, arrow keys, or touch drag. Click, press Space, or tap Tag to mark a target. H  or Hint marks a target’s vicinity for one second, once per run. Time running out ends the game.',
  hint:'Z Zoom · Click or SPACE to tag · Drag to scan',
  touchHint:'Tap Zoom, drag to search, then tap Tag.',
  controls:[['zoom','Zoom'],['tag','Tag'],['hint','Hint']],
  keys:{KeyZ:'zoom',KeyH:'hint',Space:'tag',ArrowLeft:'panL',ArrowRight:'panR',ArrowUp:'panU',ArrowDown:'panD'},
  reset:()=>({stage:1,time:35,between:0,targets:challenge(1),x:480,y:270,zoom:0,score:0,hintUsed:false,hint:null,ended:false,won:false}),
  hud:s=>[['Stage',s.stage+' / 5'],['Time left',Math.ceil(s.time)+'s'],['Targets left',s.targets.filter(t=>!t.tagged).length],['Score',s.score]],
  input(s,action,point,notice){
    westernAim(s,action,point);
    const [left,right]=s.bounds??[0,W];
    if(action==='hint'){
      const target=s.targets.find(entry=>!entry.tagged);
      if(!s.hintUsed&&target){
        s.hintUsed=true;
        s.hint={x:target.x+18,y:target.y-12,until:performance.now()+1000};
        notice('','ui');
      }
      return;
    }
    if(action==='zoom'){s.zoom=s.zoom?0:3.35;return;}
    if(s.between||!['tap','tag'].includes(action))return;
    if(!s.zoom){ if(point){s.x=clamp(point.x,left,right);s.y=clamp(point.y,0,H);} s.zoom=3.35; return; }
    if(point&&Math.hypot(point.x-s.x,point.y-s.y)>158){
      s.x=clamp(point.x,left,right);s.y=clamp(point.y,0,H);return;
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
    if(s.zoom){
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
    }
    if(s.hint&&performance.now()<s.hint.until){
      ctx.save();
      ctx.strokeStyle='#ff343c';ctx.shadowColor='#ff2020';ctx.shadowBlur=9;ctx.lineWidth=6;
      ctx.beginPath();ctx.arc(s.hint.x,s.hint.y,45,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
  },
};

const platformLayouts=[
  [[0,172,420],[213,150,389],[414,143,353],[613,145,318],[816,155,280]],
  [[0,166,418],[220,135,375],[416,126,326],[609,126,285],[815,127,248],[1011,150,216]],
  [[0,158,422],[218,116,391],[403,113,343],[592,110,306],[783,106,265],[986,112,221],[1180,148,185]],
  [[0,155,420],[232,105,384],[414,109,336],[617,101,293],[810,96,250],[1010,102,208],[1195,97,165],[1385,146,142]],
  [[0,149,425],[222,102,380],[421,96,331],[616,100,287],[819,87,239],[1015,90,203],[1215,88,166],[1410,85,124],[1600,141,102]],
];
function loadDribbleLevel(s,level){
  const pads=platformLayouts[level-1].map(([x,w,y])=>({x,w,y}));
  const r=26;
  return Object.assign(s,{level,pads,r,x:76,y:pads[0].y-r,vy:0,left:false,right:false,pulse:0,direction:0,ground:0,visited:0,airJump:true,camera:0,transition:0,glow:0});
}
function dribbleCamera(s){
  const [left,right]=s.bounds??[0,W];
  const view=right-left;
  const end=s.pads.at(-1);
  return clamp(s.x-view*.26,0,Math.max(0,end.x+end.w+62-view));
}
function bounce(s,point,notice){
  const viewLeft=s.bounds?.[0]??0;
  if(point&&Math.hypot(point.x-viewLeft+s.camera-s.x,point.y-s.y)>s.r+(point.touch?28:14))return;
  if(s.ground===null&&!s.airJump)return;
  if(s.ground===null)s.airJump=false;
  s.ground=null;
  s.vy=-390;
  s.glow=.23;
  notice('','hedgehog');
}
const dribble={
  portraitWidth:540,
  prop:'platform.png',
  help:'Hold an arrow key or move button to roll. Press Space, tap the ball, or press Bounce to jump. You can bounce again once in midair. Climb the platforms and land by the finish flag to advance. Touching magma ends the run.',
  hint:'← → Move · SPACE Bounce · Bounce again once in midair',
  touchHint:'Hold the arrows to move and tap Bounce to climb the platforms.',
  controls:[['moveLeft','Left'],['bounce','Bounce'],['moveRight','Right']],
  keys:{ArrowLeft:'moveLeft',ArrowRight:'moveRight',KeyA:'moveLeft',KeyD:'moveRight',Space:'bounce',ArrowUp:'bounce'},
  reset:()=>loadDribbleLevel({score:0,t:0,ended:false,won:false},1),
  hud:s=>[['Stage',s.level+' / 5'],['Score',s.score]],
  input(s,action,point,notice){
    if(action==='moveLeftUp')s.left=false;
    if(action==='moveRightUp')s.right=false;
    if(s.transition)return;
    if(action==='moveLeft')s.left=true;
    if(action==='moveRight')s.right=true;
    if(action==='moveLeftPulse'||action==='moveRightPulse'){s.direction=action==='moveLeftPulse'?-1:1;s.pulse=.18;}
    if(action==='tap'||action==='bounce')bounce(s,action==='tap'?point:null,notice);
  },
  update(s,dt,notice){
    s.t+=dt;s.glow=Math.max(0,s.glow-dt);
    if(s.transition){
      s.transition=Math.max(0,s.transition-dt);
      if(!s.transition){
        const {left,right}=s;
        loadDribbleLevel(s,s.level+1);
        Object.assign(s,{left,right});
      }
      return;
    }
    s.pulse=Math.max(0,s.pulse-dt);
    const direction=Number(s.right)-Number(s.left)||(s.pulse?s.direction:0);
    const end=s.pads.at(-1);
    s.x=clamp(s.x+direction*247*dt,s.r,end.x+end.w+32);
    if(s.ground!==null){
      const pad=s.pads[s.ground];
      if(s.x<pad.x||s.x>pad.x+pad.w)s.ground=null;
    }
    if(s.ground===null){
      const previous=s.y+s.r;
      s.vy+=800*dt;
      s.y+=s.vy*dt;
      if(s.y<s.r){s.y=s.r;s.vy=Math.max(0,s.vy);}
      const index=s.pads.findIndex(pad=>s.vy>=0&&s.x>=pad.x&&s.x<=pad.x+pad.w&&previous<=pad.y&&s.y+s.r>=pad.y);
      if(index!==-1){
        s.ground=index;s.y=s.pads[index].y-s.r;s.vy=0;s.airJump=true;
        if(index>s.visited){s.score+=100;s.visited=index;notice('+100','gold');}
        if(index===s.pads.length-1){
          s.score+=500;
          if(s.level===platformLayouts.length){s.won=true;s.ended=true;}
          else{s.transition=.85;notice('Next stage','gold');}
        }
      }
    }
    s.camera=dribbleCamera(s);
    if(s.y+s.r>=478){s.ended=true;notice('The ball hit the magma!','mushroom');}
  },
  draw(ctx,s,img,prop,reduced){
    art(ctx,img);
    ctx.fillStyle='#ff551e32';ctx.fillRect(0,478,W,62);
    ctx.strokeStyle='#ffe57bbf';ctx.lineWidth=3;
    ctx.beginPath();
    for(let x=0;x<=W;x+=12){const y=478+(reduced?0:Math.sin(x*.038+s.t*6)*3);if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();
    const viewLeft=s.bounds?.[0]??0;
    s.camera=dribbleCamera(s);
    ctx.save();ctx.translate(viewLeft-s.camera,0);
    for(const pad of s.pads){
      if(ready(prop))ctx.drawImage(prop,pad.x-2,pad.y,pad.w+4,Math.min(36,pad.w*.34));
      else {ctx.fillStyle='#412827';ctx.fillRect(pad.x,pad.y,pad.w,28);}
      ctx.fillStyle='#ffcb6b';ctx.fillRect(pad.x,pad.y,pad.w,2);
    }
    const goal=s.pads.at(-1);
    const flag=goal.x+goal.w*.66;
    ctx.fillStyle='#ffe0a0';ctx.fillRect(flag,goal.y-53,4,53);
    polygon(ctx,'#6ffad5',[[flag+4,goal.y-53],[flag+44,goal.y-46],[flag+4,goal.y-28]]);
    if(s.ended&&!s.won){ctx.restore();return;}
    const halo=ctx.createRadialGradient(s.x,s.y,5,s.x,s.y,60);
    halo.addColorStop(0,'#ffe79199');halo.addColorStop(1,'#ff9c3300');
    ctx.fillStyle=halo;ctx.fillRect(s.x-60,s.y-60,120,120);
    const gold=ctx.createRadialGradient(s.x-11,s.y-13,2,s.x+4,s.y+4,s.r);
    gold.addColorStop(0,'#fffdd2');gold.addColorStop(.42,'#ffdb5a');gold.addColorStop(.79,'#dd8b12');gold.addColorStop(1,'#9e430a');
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
    if(s.glow>0&&!reduced){ctx.strokeStyle='#fff19a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,s.r+6,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  },
};

export const modes={race,western,dribble};
