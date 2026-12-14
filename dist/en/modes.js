const W=960, H=540;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const ready=img=>img?.complete&&img.naturalWidth;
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
function racePoint(s,lane,z){
  const depth=clamp(1/(1+z*.072),.04,1.16);
  const horizon=257+s.air*14-s.pace*9;
  const curve=Math.sin((s.distance+z)*.008)*92*(1-depth);
  return {x:W/2+curve+(lane-s.x*.32)*154*depth,y:horizon+267*depth,size:151*depth};
}
function raceMove(state,dir){
  state.lane=clamp(state.lane+dir,-1,1);
}
function raceSprite(ctx,image,x,y,width,color,ratio){
  const height=width*(ready(image)?image.naturalHeight/image.naturalWidth:ratio);
  if(ready(image))ctx.drawImage(image,x-width/2,y-height,width,height);
  else{
    ctx.fillStyle=color;ctx.fillRect(x-width/2,y-height,width,height);
    ctx.fillStyle='#fff1c6';ctx.fillRect(x-width*.42,y-height*.42,width*.18,height*.18);ctx.fillRect(x+width*.24,y-height*.42,width*.18,height*.18);
  }
}
const race={
  portraitWidth:500,
  sprites:{player:'racer.png',car:'traffic.png',barrier:'barricade.png'},
  help:'The car moves forward automatically. Use the arrows or on-screen buttons to steer. Hold Up or Boost to fire the boosters. Press Space, tap Jump, or swipe up to jump over cars and barricades.',
  hint:'← → Change lanes · ↑ Boost · SPACE Jump',
  touchHint:'Steer left or right · Hold Boost · Tap Jump or swipe up',
  controls:[['left','Left'],['right','Right'],['boost','Boost'],['jump','Jump']],
  keys:{ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',ArrowUp:'boost',KeyW:'boost',Space:'jump'},
  reset:()=>({lane:0,x:0,t:0,spawn:.6,distance:0,score:0,speed:125,pace:0,boost:false,boostPulse:0,air:0,jump:0,objects:[],ended:false}),
  hud:s=>[['Distance',s.score+' m'],['Speed',Math.floor(s.speed)+' km/h']],
  input(s,action,point,notice){
    if(action==='left'||action==='right')raceMove(s,action==='left'?-1:1);
    if(action==='swipe'&&Math.abs(point.dx)>Math.max(23,Math.abs(point.dy)))raceMove(s,Math.sign(point.dx));
    if(action==='tap')raceMove(s,point.x<W/2?-1:1);
    if(action==='boost')s.boost=true;
    if(action==='boostUp')s.boost=false;
    if(action==='boostPulse')s.boostPulse=.55;
    if(!s.jump&&(action==='jump'||(action==='swipe'&&point.dy<-30&&Math.abs(point.dy)>=Math.abs(point.dx)))){
      s.jump=.001;
      notice('','hedgehog');
    }
  },
  update(s,dt,notice){
    s.t+=dt;
    s.x+=(s.lane-s.x)*Math.min(1,dt*13);
    s.boostPulse=Math.max(0,s.boostPulse-dt);
    s.pace+=((s.boost||s.boostPulse>0?1:0)-s.pace)*Math.min(1,dt*4.5);
    s.speed=125+Math.min(115,s.t*2.25)+s.pace*105;
    s.distance+=dt*s.speed/3.6;
    s.score=Math.floor(s.distance);
    if(s.jump){
      const step=s.jump+dt;
      s.jump=step<.90?step:0;
      s.air=s.jump?Math.sin(Math.PI*s.jump/.90):0;
    }
    s.spawn-=dt*(1+s.pace*.26);
    if(s.spawn<=0){
      const open=Math.floor(Math.random()*3)-1;
      const lanes=[-1,0,1].filter(lane=>lane!==open);
      const count=s.t>16&&Math.random()<.47?2:1;
      if(count===1&&Math.random()<.5)lanes.reverse();
      for(const lane of lanes.slice(0,count))s.objects.push({lane,z:125,kind:Math.random()<.48?'car':'barrier'});
      s.spawn=Math.max(.8,1.75-s.t*.016);
    }
    for(const object of s.objects){
      object.z-=dt*(s.speed/3.6-(object.kind==='car'?10:0));
      if(object.z<=9&&object.z>=-2&&Math.abs(s.x-object.lane)<.52&&s.air<(object.kind==='car'?.58:.38)){
        notice('Crash!', 'mushroom');s.ended=true;
        break;
      }
    }
    s.objects=s.objects.filter(object=>object.z>-7);
  },
  draw(ctx,s,img,_,reduced,sprites={}){
    ctx.save();
    const sway=reduced?0:Math.sin(s.distance*.008)*9;
    ctx.translate(W/2+sway-s.x*14,H*.49+s.air*15);
    ctx.scale(1.11+s.pace*.065,1.11+s.pace*.065);
    ctx.translate(-W/2,-H*.49);
    art(ctx,img);
    ctx.restore();
    const edge=(side,z)=>racePoint(s,side*1.58,z);
    const segments=[600,300,160,126,96,73,54,40,28,19,11,5,0,-4];
    const outline=segments.map(z=>edge(-1,z)).concat(segments.slice().reverse().map(z=>edge(1,z)));
    polygon(ctx,'#101629af',outline.map(({x,y})=>[x,y]));
    for(const side of [-1,1]){
      const neon=side<0?'#53fff1':'#fc67b9';
      ctx.beginPath();ctx.strokeStyle=neon;ctx.lineWidth=2;
      segments.forEach((z,i)=>{const p=edge(side,z);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.stroke();
      for(let i=17;i>=0;i--){
        const z=i*9-s.distance%9;
        if(z<-4)continue;
        const near=racePoint(s,side*.5,z),far=racePoint(s,side*.5,z+3.6);
        polygon(ctx,'#c4d8ffbe',[[far.x-1,far.y],[far.x+1,far.y],[near.x+3,near.y],[near.x-3,near.y]]);
        const mark=racePoint(s,side*1.63,z),tip=racePoint(s,side*1.63,z+1.1+s.pace*1.3);
        polygon(ctx,neon,[[tip.x-2,tip.y],[tip.x+2,tip.y],[mark.x+5,mark.y],[mark.x-5,mark.y]]);
        if(i%3===0){
          const post=racePoint(s,side*1.84,z),height=post.size*.45;
          ctx.fillStyle='#30223c';ctx.fillRect(post.x-post.size*.023,post.y-height,post.size*.046,height);
          ctx.fillStyle=neon;ctx.fillRect(post.x-post.size*.04,post.y-height,post.size*.08,Math.max(2,post.size*.06));
        }
      }
    }
    const drawObstacle=obstacle=>{
      const p=racePoint(s,obstacle.lane,obstacle.z);
      raceSprite(ctx,sprites[obstacle.kind],p.x,p.y,p.size*.86,obstacle.kind==='car'?'#f85b36':'#ffac42',.40);
    };
    const far=s.objects.filter(o=>o.z>=0).sort((a,b)=>b.z-a.z);
    for(const o of far)drawObstacle(o);
    const player=racePoint(s,s.x,1.4+s.pace*2.2);
    const width=player.size*(1.12-s.pace*.06);
    const y=player.y-16-s.air*100+(reduced?0:Math.sin(s.distance*.75)*1.6);
    ctx.fillStyle='#0706129c';ctx.beginPath();ctx.ellipse(player.x,player.y-9,width*(.48-s.air*.12),width*.11,0,0,2*Math.PI);ctx.fill();
    ctx.save();ctx.translate(player.x,y);
    ctx.rotate(reduced?0:(s.lane-s.x)*.13);
    raceSprite(ctx,sprites.player,0,0,width,'#61e6f0',.46);
    if(s.pace>.12){
      for(const side of [-1,1]){
        const x=side*width*.23, tail=19+s.pace*43+(reduced?0:Math.sin(s.t*75+side)*8);
        const top=-width*.061;
        const glow=ctx.createLinearGradient(x,top,x,top+tail);glow.addColorStop(0,'#fff6bd');glow.addColorStop(.32,'#48efff');glow.addColorStop(1,'#6e37ec00');
        ctx.shadowBlur=16;ctx.shadowColor='#50caff';
        polygon(ctx,glow,[[x-11,top],[x+11,top],[x+5,top+tail*.54],[x,top+tail],[x-5,top+tail*.54]]);
        ctx.shadowBlur=0;
      }
    }
    ctx.restore();
    for(const o of s.objects)if(o.z<0)drawObstacle(o);
  },
};

const spots=[[.18,.47],[.29,.65],[.37,.48],[.47,.67],[.54,.41],[.65,.59],[.74,.51],[.81,.65],[.68,.38],[.39,.37],[.57,.58],[.22,.61],[.78,.42],[.60,.69],[.43,.52],[.34,.57],[.72,.67]];
function challenge(stage){
  const slots=spots.map(([x,y])=>({x:x*W,y:y*H,tagged:false,fade:.56+Math.random()*.19}));
  const active=[];
  while(active.length<stage+2)active.push(...slots.splice(Math.floor(Math.random()*slots.length),1));
  return active;
}
function westernView(s){
  const {w,h}=s.view??{w:W,h:H};
  const scale=Math.max(w/W,h/H)*(s.zoom||1);
  const x=clamp(s.x-w/(2*scale),0,W-w/scale);
  const y=clamp(s.y-h/(2*scale),0,H-h/scale);
  return {w,h,scale,x,y};
}
function westernWorld(s,point){
  const {x,y,scale}=westernView(s);
  return {x:x+point.x/scale,y:y+point.y/scale};
}
function westernAim(s,action,point){
  if(point&&action==='hover'&&s.zoom){
    const {w,h}=westernView(s);
    s.x=clamp(point.x/w*W,0,W);
    s.y=clamp(point.y/h*H,0,H);
  }
  if(point&&action==='drag'){
    const {scale}=westernView(s);
    s.x=clamp(s.x-point.dx/scale*(s.zoom?1.7:1),0,W);
    s.y=clamp(s.y-point.dy/scale*(s.zoom?1.7:1),0,H);
  }
  const move={panL:[-13,0],panR:[13,0],panU:[0,-13],panD:[0,13]}[action];
  if(move){s.x=clamp(s.x+move[0],0,W);s.y=clamp(s.y+move[1],0,H);}
}
const western={
  fitViewport:true,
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
    if(action==='hint'){
      const target=s.targets.find(entry=>!entry.tagged);
      if(!s.hintUsed&&target){
        s.hintUsed=true;
        s.hint={x:target.x+18,y:target.y-12,until:performance.now()+1000};
        const {x,y,w,h,scale}=westernView(s);
        if(target.x<x+24/scale||target.x>x+(w-24)/scale||target.y<y+24/scale||target.y>y+(h-24)/scale){
          s.x=clamp(target.x+(target.x<W/2?1:-1)*w/(scale*5),0,W);
          s.y=clamp(target.y+(target.y<H/2?1:-1)*h/(scale*8),0,H);
        }
        notice('','ui');
      }
      return;
    }
    if(action==='zoom'){
      if(!s.zoom&&point)Object.assign(s,westernWorld(s,point));
      s.zoom=s.zoom?0:2.65;
      return;
    }
    if(s.between||!['tap','tag'].includes(action))return;
    if(!s.zoom){
      if(point)Object.assign(s,westernWorld(s,point));
      s.zoom=2.65;
      return;
    }
    const {x,y}=point?westernWorld(s,point):s;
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
    const view=westernView(s);
    ctx.save();
    ctx.scale(view.scale,view.scale);
    ctx.translate(-view.x,-view.y);
    art(ctx,img);
    for(const t of s.targets){
      if(t.tagged)continue;
      ctx.globalAlpha=t.fade;
      if(ready(prop))ctx.drawImage(prop,t.x-14,t.y-18,28,35);
      else{ctx.fillStyle='#a46b43';ctx.fillRect(t.x-8,t.y-12,16,24);}
      ctx.globalAlpha=1;
    }
    ctx.restore();
    if(s.zoom){
      const x=(s.x-view.x)*view.scale,y=(s.y-view.y)*view.scale;
      ctx.strokeStyle='#ffdf9f';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);
      ctx.moveTo(x-36,y);ctx.lineTo(x-5,y);ctx.moveTo(x+5,y);ctx.lineTo(x+36,y);
      ctx.moveTo(x,y-36);ctx.lineTo(x,y-5);ctx.moveTo(x,y+5);ctx.lineTo(x,y+36);ctx.stroke();
    }
    if(s.hint&&performance.now()<s.hint.until){
      const x=clamp((s.hint.x-view.x)*view.scale,28,view.w-28);
      const y=clamp((s.hint.y-view.y)*view.scale,28,view.h-28);
      ctx.save();
      ctx.strokeStyle='#ff343c';ctx.shadowColor='#ff2020';ctx.shadowBlur=9;ctx.lineWidth=6;
      ctx.beginPath();ctx.arc(x,y,Math.min(58,43*view.scale),0,Math.PI*2);ctx.stroke();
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
const lavaFloor=478;
const ventHalfWidth=16;
function loadDribbleLevel(s,level){
  const pads=platformLayouts[level-1].map(([x,w,y])=>({x,w,y,baseX:x,baseY:y,dx:0,dy:0}));
  const vents=[];
  for(let i=1;i<pads.length;i++){
    if(i%2!==level%2&&level<4)continue;
    const next=pads[i],previous=pads[i-1];
    vents.push({x:(previous.x+previous.w+next.x)/2,top:next.y-16-level*4,offset:i*1.37,warning:false,height:0});
  }
  const r=26;
  return Object.assign(s,{level,pads,vents,levelTime:0,r,x:76,y:pads[0].y-r,vy:0,left:false,right:false,pulse:0,direction:0,ground:0,visited:0,airJump:true,camera:0,transition:0,glow:0});
}
function animateDribble(s,dt){
  s.levelTime+=dt;
  for(let i=1;i<s.pads.length-1;i++){
    const pad=s.pads[i],phase=s.levelTime*(1.35+s.level*.14)+i*.8;
    const x=i%3===1||s.level>=4?pad.baseX+Math.sin(phase)*(8+s.level*3):pad.baseX;
    const y=i%3!==1||s.level>=3?pad.baseY+Math.sin(phase*.84)*(9+s.level*3):pad.baseY;
    pad.dx=x-pad.x;pad.dy=y-pad.y;
    pad.x=x;pad.y=y;
  }
  for(const vent of s.vents){
    const cycle=5.7-s.level*.33;
    const start=.75,hold=.51+s.level*.085,rise=.38,fall=.38;
    const age=(s.levelTime+vent.offset+cycle-.8)%cycle;
    vent.warning=age<start;
    if(age<start||age>=start+rise+hold+fall)vent.height=0;
    else vent.height=(lavaFloor-vent.top)*Math.min(1,(age-start)/rise,(start+rise+hold+fall-age)/fall);
  }
}
function hitsVent(s){
  return s.vents.some(vent=>{
    if(vent.height<1)return false;
    const x=clamp(s.x,vent.x-ventHalfWidth,vent.x+ventHalfWidth);
    const y=clamp(s.y,lavaFloor-vent.height,lavaFloor);
    return Math.hypot(s.x-x,s.y-y)<=s.r;
  });
}
function drawVent(ctx,vent,time,reduced){
  const {x,height,warning}=vent;
  if(warning){
    ctx.save();
    ctx.globalAlpha=reduced?.9:.58+Math.sin(time*22)*.35;
    ctx.fillStyle='#ffdf4f';ctx.beginPath();ctx.ellipse(x,lavaFloor,ventHalfWidth+8,5,0,0,2*Math.PI);ctx.fill();
    ctx.strokeStyle='#ffb22b';ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(x,vent.top);ctx.lineTo(x,lavaFloor-4);ctx.stroke();
    ctx.setLineDash([]);ctx.fillStyle='#fff19a';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText('!',x,vent.top-7);
    ctx.restore();
  }
  if(height<1)return;
  const top=lavaFloor-height;
  const fill=ctx.createLinearGradient(x-ventHalfWidth,top,x+ventHalfWidth,top);
  fill.addColorStop(0,'#ff5a16');fill.addColorStop(.45,'#ffec8b');fill.addColorStop(.65,'#ffbc34');fill.addColorStop(1,'#ff5314');
  ctx.save();ctx.shadowBlur=reduced?0:15;ctx.shadowColor='#ff7518';ctx.fillStyle=fill;
  ctx.fillRect(x-ventHalfWidth,top,ventHalfWidth*2,height);
  ctx.fillStyle='#fff3a8';ctx.fillRect(x-ventHalfWidth,top,ventHalfWidth*2,Math.min(4,height));
  ctx.restore();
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
  help:'Hold the arrow keys or move buttons to roll. Press Space, tap the ball, or tap Bounce to jump. You can bounce again once in midair. Time your moves around the moving platforms. Yellow warnings signal a lava eruption. Touching lava ends the run. Land by the final flag to advance.',
  hint:'← → Move · SPACE Bounce · Bounce again once in midair',
  touchHint:'Move left or right · Tap the ball or Bounce · Watch for lava warnings',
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
    animateDribble(s,dt);
    s.pulse=Math.max(0,s.pulse-dt);
    const direction=Number(s.right)-Number(s.left)||(s.pulse?s.direction:0);
    const end=s.pads.at(-1);
    const previous=s.y+s.r;
    const oldX=s.x;
    const carry=s.ground===null?0:s.pads[s.ground].dx;
    s.x=clamp(s.x+carry+direction*247*dt,s.r,end.x+end.w+32);
    if(s.ground!==null){
      const pad=s.pads[s.ground];
      s.y=pad.y-s.r;
      if(s.x<pad.x||s.x>pad.x+pad.w)s.ground=null;
    }
    let landed=-1;
    if(s.ground===null){
      s.vy+=800*dt;
      s.y+=s.vy*dt;
      if(s.y<s.r){s.y=s.r;s.vy=Math.max(0,s.vy);}
      for(const [i,pad] of s.pads.entries()){
        const before=(pad.y-pad.dy)-previous,after=s.y+s.r-pad.y;
        if(before<0||after<0||before+after<=0)continue;
        const at=before/(before+after);
        const x=oldX+(s.x-oldX)*at,left=pad.x-pad.dx*(1-at);
        if(x>=left&&x<=left+pad.w&&s.x>=pad.x&&s.x<=pad.x+pad.w){landed=i;break;}
      }
      if(landed!==-1){s.ground=landed;s.y=s.pads[landed].y-s.r;s.vy=0;s.airJump=true;}
    }
    s.camera=dribbleCamera(s);
    if(s.y+s.r>=lavaFloor||hitsVent(s)){s.ended=true;notice('The ball hit the magma!','mushroom');return;}
    if(landed>s.visited){s.score+=100;s.visited=landed;notice('+100','gold');}
    if(landed===s.pads.length-1){
      s.score+=500;
      if(s.level===platformLayouts.length){s.won=true;s.ended=true;}
      else{s.transition=.85;notice('Next stage','gold');}
    }
  },
  draw(ctx,s,img,prop,reduced){
    art(ctx,img);
    ctx.fillStyle='#ff551e32';ctx.fillRect(0,lavaFloor,W,H-lavaFloor);
    ctx.strokeStyle='#ffe57bbf';ctx.lineWidth=3;
    ctx.beginPath();
    for(let x=0;x<=W;x+=12){const y=lavaFloor+(reduced?0:Math.sin(x*.038+s.t*6)*3);if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();
    const viewLeft=s.bounds?.[0]??0;
    s.camera=dribbleCamera(s);
    ctx.save();ctx.translate(viewLeft-s.camera,0);
    for(const vent of s.vents)drawVent(ctx,vent,s.levelTime,reduced);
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
