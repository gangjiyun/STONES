/* ================= STONES · Stone Garden (spin-off) =================
   A dream-like space for each stone. Canvas 2D scenes + tiny Web Audio pads.
   Motion is kept slow; prefers-reduced-motion shows a still frame. */
window.GARDEN=(()=>{
  const G={
    pink:{en:'Bloom Garden',word:'설렘',line:'작은 장면에도 마음이 먼저 피어나는 곳.\n지는 해와 흩날리는 꽃잎 사이에서, 오래 품고 싶은 감정을 만나요.',feel:['다정함','여운','봄밤'],hint:'화면을 눌러 꽃을 피워보세요'},
    lav:{en:'Haze Garden',word:'몽롱',line:'꿈과 현실의 경계가 흐려지는 새벽 세 시.\n떠다니는 조각들 사이로 아직 이름 없는 상상이 흘러가요.',feel:['상상','부유','새벽'],hint:'화면을 눌러 꿈 방울을 띄워보세요',dark:true},
    aqua:{en:'Ripple Garden',word:'고요',line:'물결 하나가 번져 나가는 만큼의 시간.\n아무것도 하지 않아도 괜찮은, 깊고 조용한 수면이에요.',feel:['여백','깊이','숨'],hint:'수면을 눌러 물결을 만들어보세요'},
    lime:{en:'Sprout Garden',word:'자유',line:'바람 부는 쪽으로 걸어가도 괜찮은 들판.\n계획 없이 나선 발걸음이 가장 멀리 데려다줘요.',feel:['바람','움직임','즉흥'],hint:'화면을 눌러 바람을 일으켜보세요'},
    peach:{en:'Glow Garden',word:'그리움',line:'오래된 것들이 따뜻하게 빛나는 늦은 오후.\n창으로 드는 빛 속에 시간이 천천히 쌓여요.',feel:['온기','기록','레트로'],hint:'화면을 눌러 빛 먼지를 날려보세요'},
    yellow:{en:'Spark Garden',word:'두근',line:'웃음이 리듬처럼 통통 튀어 오르는 놀이터.\n함께라서 더 커지는 즐거움이 여기 있어요.',feel:['리듬','유머','함께'],hint:'화면을 눌러 젤리를 튕겨보세요'}
  };
  const P=()=>ART.P;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const TAU=Math.PI*2;
  let el,cv,ctx,W=0,H=0,dpr=1,raf=0,type=null,isOpen=false,reduce=false,lastT=0,now=0;
  let parts=[],fx=[],stones=[],stars=[],grass=[],clouds=[],wind=0,beat=0,autoR=0;
  let mode='visit',mix=[],ov=[];
  const NOUN={pink:'설렘',lav:'몽롱함',aqua:'고요',lime:'자유',peach:'그리움',yellow:'두근거림'};
  const ADJ={pink:'설레는',lav:'몽롱한',aqua:'고요한',lime:'자유로운',peach:'그리운',yellow:'두근거리는'};
  const MIXL={pink:'조금 더 다정하게 물들어요',lav:'어딘가 꿈결처럼 흐려져요',aqua:'한 박자 느리게 고요해져요',lime:'바람이 통하는 쪽으로 열려 있어요',peach:'오래된 온기가 배어 있어요',yellow:'가끔 웃음처럼 통통 튀어요'};
  const mouse={x:-999,y:-999,px:.5,py:.5,tx:.5,ty:.5};

  /* ---------- DOM ---------- */
  function build(){
    el=document.createElement('div');el.className='garden';el.setAttribute('aria-hidden','true');el.setAttribute('role','dialog');el.setAttribute('aria-label','스톤 정원');
    el.innerHTML=`<canvas></canvas><div class="g-vig"></div>
      <div class="g-top"><div><span class="g-eye">STONE GARDEN</span><b class="g-en"></b></div>
        <div class="g-top-r"><button class="g-btn" data-g="sound">소리 켜기</button><button class="g-x" data-g="close" aria-label="정원 닫기">×</button></div></div>
      <div class="g-copy"><span class="g-mine"></span><h2 class="g-word"></h2><p class="g-line"></p><div class="g-feel"></div></div>
      <div class="g-hint"></div><div class="g-tip"></div>
      <div class="g-switch"><button data-g="type" data-t="mine" class="g-mine-btn" aria-label="나의 정원"><i class="mix"></i><span>My</span></button>${TKEYS.map(k=>`<button data-g="type" data-t="${k}" aria-label="${TYPES[k].name} 정원"><i style="background:radial-gradient(circle at 34% 30%,#fff,${TYPES[k].c[0]} 58%,${TYPES[k].c[2]})"></i><span>${TYPES[k].name.split(' ')[0]}</span></button>`).join('')}</div>
      <div class="g-choose"><div><p class="g-eye">STONE GARDEN</p><h3>어떤 스톤의 정원을<br>걸어볼까요?</h3><p>취향 테스트를 하면 나만의 정원이 열려요. 지금은 마음에 드는 정원을 먼저 둘러보세요.</p>
        <div class="g-pick">${TKEYS.map(k=>`<button data-g="type" data-t="${k}"><i style="background:radial-gradient(circle at 34% 30%,#fff,${TYPES[k].c[0]} 58%,${TYPES[k].c[2]})"></i><b>${G[k].word}</b><small>${TYPES[k].name}</small></button>`).join('')}</div>
        <a href="#test" class="g-test" data-g="test">테스트하고 내 정원 찾기 →</a></div></div>`;
    document.body.appendChild(el);
    cv=el.querySelector('canvas');ctx=cv.getContext('2d');
    el.addEventListener('click',onClick);
    cv.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.tx=e.clientX/W;mouse.ty=e.clientY/H;hoverCheck()});
    cv.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-999;mouse.tx=mouse.ty=.5;hoverCheck()});
    addEventListener('resize',()=>{if(isOpen){size();setup(false)}});
    document.addEventListener('keydown',e=>{if(isOpen&&e.key==='Escape')close()});
    document.addEventListener('visibilitychange',()=>{if(isOpen&&!document.hidden&&!raf&&!reduce)loop(performance.now())});
  }
  function size(){dpr=Math.min(devicePixelRatio||1,1.6);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}

  /* ---------- open / switch ---------- */
  function open(t){
    if(!el)build();
    reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const app=window.STONES_APP,r=app.state().result;
    isOpen=true;el.classList.add('open');el.setAttribute('aria-hidden','false');document.body.classList.add('g-lock');
    size();
    const mb=el.querySelector('.g-mine-btn');mb.style.display=r?'':'none';
    if(r)mb.querySelector('i').style.background=`conic-gradient(from 200deg,${r.order.slice(0,3).map((k,i)=>TYPES[k].c[0]+' '+[0,r.pct[r.order[0]],r.pct[r.order[0]]+r.pct[r.order[1]]][i]/(r.pct[r.order[0]]+r.pct[r.order[1]]+r.pct[r.order[2]])*100+'%').join(',')},${TYPES[r.order[0]].c[0]})`;
    const pick=t||(r?'mine':null);
    el.classList.toggle('choosing',!pick);
    switchTo(pick||'lav',true);
    if(!reduce&&!raf){lastT=performance.now();loop(lastT)}
  }
  function close(){
    if(!isOpen)return;isOpen=false;el.classList.remove('open');el.setAttribute('aria-hidden','true');document.body.classList.remove('g-lock');
    stopSound();cancelAnimationFrame(raf);raf=0;
    document.querySelector('.garden-fab')?.focus();
  }
  function switchTo(t,first){
    const app=window.STONES_APP,r=app.state().result;
    const apply=()=>{
      if(t==='mine'&&r){mode='mine';type=r.order[0];mix=r.order.slice(0,3).map(k=>({k,w:r.pct[k]/r.pct[r.order[0]],p:r.pct[k]}))}else{mode='visit';type=t==='mine'?'lav':t;mix=[]}
      el.dataset.t=type;const g=G[type];
      if(mode==='mine'){const [a,b,c]=mix;
        el.querySelector('.g-en').textContent=`My Garden · ${TYPES[a.k].name.split(' ')[0]} × ${TYPES[b.k].name.split(' ')[0]} × ${TYPES[c.k].name.split(' ')[0]}`;
        el.querySelector('.g-word').textContent=`${ADJ[b.k]} ${NOUN[a.k]}`;
        el.querySelector('.g-line').textContent=`${g.line.split('\n')[0]}\n${TYPES[b.k].ko}의 결이 ${b.p}% 스며 있어 ${MIXL[b.k]}. ${TYPES[c.k].ko}의 조각(${c.p}%)도 곳곳에 숨어 있어요.`;
        el.querySelector('.g-feel').innerHTML=mix.map(m=>`<span><i class="gdot" style="background:${TYPES[m.k].c[0]}"></i>${G[m.k].word} ${m.p}%</span>`).join('');
        el.querySelector('.g-mine').textContent=`나의 정원 · 내 스톤 조각 세 개가 섞인 세계`;
      }else{
        el.querySelector('.g-en').textContent=g.en;el.querySelector('.g-word').textContent=g.word;el.querySelector('.g-line').textContent=g.line;
        el.querySelector('.g-feel').innerHTML=[...new Set([...g.feel,TYPES[type].kw[0]])].map(f=>`<span>#${f}</span>`).join('');
        el.querySelector('.g-mine').textContent=r?`${TYPES[type].name} · 내 안의 ${r.pct[type]}% 조각`:TYPES[type].name+' · '+TYPES[type].ko;
      }
      const h=el.querySelector('.g-hint');h.textContent=mode==='mine'?`화면을 눌러보세요 · ${mix.map(m=>G[m.k].word).join(' · ')}이 함께 반응해요`:g.hint;h.classList.remove('gone');clearTimeout(h._t);h._t=setTimeout(()=>h.classList.add('gone'),4200);
      el.querySelectorAll('.g-switch button').forEach(b=>b.classList.toggle('on',b.dataset.t===(mode==='mine'?'mine':type)));
      setup(true);if(soundOn)startSound();
      if(reduce)frame(performance.now());
      el.classList.remove('fading');
    };
    if(first)apply();else{el.classList.add('fading');setTimeout(apply,380)}
  }

  /* ---------- scene setup ---------- */
  function sc(){return Math.max(.62,Math.min(W,H)/820)}
  function groundY(x){
    const mx=(mouse.px-.5);
    switch(type){
      case 'pink':return H*.765+Math.sin(x/W*Math.PI*3.2+2)*H*.028+mx*18;
      case 'lime':return H*.72+Math.sin(x/W*Math.PI*2.4+1)*H*.03+mx*14;
      case 'aqua':return H*.6;
      case 'peach':return H*.8;
      case 'yellow':return H*.86;
      default:return H*.6;
    }
  }
  function setup(full){
    const app=window.STONES_APP,S=app.state(),col=app.collection(S.me.nick);
    const s=sc();
    /* my pieces of this world: everything I collected; fall back to the stone's own pieces */
    let list=col.slice(0,9).map(c=>({t:c.type,title:c.title,go:c.go,found:c.found}));
    if(S.result)S.result.order.slice(0,3).reverse().forEach((k,i)=>list.unshift({t:k,title:`나의 스톤 조각 · ${TYPES[k].name} ${S.result.pct[k]}%`,go:'result',big:i===2,mid:i<2}));
    if(list.length<4)ITEMS.filter(i=>i.tags.includes(type)).slice(0,5-list.length).forEach(i=>list.push({t:i.tags[0],title:i.t,go:'item-'+i.id,ghost:true}));
    list=list.slice(0,12);
    const n=list.length;
    stones=list.map((o,i)=>{
      const r=(o.big?42:o.mid?32:o.found?28:22)*s*rnd(.9,1.12);
      const x=W<700?W*(.06+.88*((i+.5)/n))+rnd(-8,8):W*(.36+.6*((i+.5)/n))+rnd(-18,18);
      const st={...o,x,y:0,r,ph:rnd(0,TAU),sx:rnd(1.05,1.22),sy:rnd(.8,.9),rot:rnd(-.3,.3),vx:rnd(-80,80),vy:0,sq:1};
      if(type==='lav'){st.by=H*rnd(.22,.66);st.y=st.by}
      else if(type==='yellow'){st.y=H*rnd(.2,.6);st.vy=rnd(-200,0)}
      else{st.dz=Math.random();st.r=r*(.72+st.dz*.55);st.off=type==='aqua'?8+st.dz*(H-groundY(0))*.5:st.dz*H*.075;st.y=groundY(x)+st.off-st.r*st.sy*.82}
      return st;
    });
    if(type!=='lav'&&type!=='yellow')stones.sort((a,b)=>a.dz-b.dz);
    if(!full)return;
    parts=[];fx=[];stars=[];grass=[];clouds=[];wind=0;beat=0;autoR=0;
    const A=W*H/1e6;
    if(type==='pink'){
      for(let i=0;i<Math.round(70*A+20);i++)parts.push(petal(true));
      for(let i=0;i<14;i++)parts.push({k:'bokeh',x:rnd(0,W),y:rnd(0,H*.8),r:rnd(20,70)*s,vy:-rnd(3,9),a:rnd(.08,.22)});
    }else if(type==='lav'){
      for(let i=0;i<Math.round(260*A+60);i++)stars.push({x:rnd(0,W),y:rnd(0,H*.85),r:rnd(.4,1.6),ph:rnd(0,TAU),sp:rnd(.4,1.4)});
      for(let i=0;i<7;i++)parts.push({k:'fog',x:rnd(-W*.2,W),y:rnd(H*.45,H*.95),rx:rnd(W*.25,W*.5),ry:rnd(40,90)*s,vx:rnd(4,10)*(Math.random()<.5?-1:1),a:rnd(.05,.1)});
      for(let i=0;i<5;i++)fx.push(bubble(rnd(0,W),rnd(H*.3,H)));
    }else if(type==='aqua'){
      for(let i=0;i<Math.round(90*A+30);i++)parts.push({k:'shim',x:rnd(0,W),y:rnd(H*.61,H),w:rnd(16,70),ph:rnd(0,TAU),v:rnd(2,6)});
    }else if(type==='lime'){
      const step=Math.max(4,W/260);for(let x=-10;x<W+10;x+=step)grass.push({x:x+rnd(-2,2),h:rnd(.07,.16)*H,w:rnd(1.6,3.2),c:['#7fb556','#9DCB72','#6DA343','#b5d98e'][Math.floor(rnd(0,4))],ph:rnd(0,TAU)});
      for(let i=0;i<6;i++)clouds.push({x:rnd(-100,W),y:rnd(H*.08,H*.38),s:rnd(.6,1.3)*s,v:rnd(5,12)});
      for(let i=0;i<Math.round(26*A+10);i++)parts.push(seed());
    }else if(type==='peach'){
      for(let i=0;i<Math.round(150*A+40);i++)parts.push({k:'mote',x:rnd(0,W),y:rnd(0,H*.8),r:rnd(.6,2.2),vx:rnd(-4,4),vy:rnd(-4,4),ph:rnd(0,TAU)});
    }
    ov=mode==='mine'?mix.slice(1).filter(m=>m.k!==type).map(m=>initOv(m.k,m.w)):[];
    if(type==='yellow'){
      const extra=Math.max(0,7-stones.length);
      for(let i=0;i<extra;i++)stones.push({t:TKEYS[i%6],title:'',x:rnd(W*.4,W*.95),y:H*rnd(.2,.5),r:rnd(16,26)*s,vx:rnd(-90,90),vy:rnd(-200,0),sx:1.1,sy:.9,rot:0,sq:1,deco:true});
    }
  }
  const petal=(init)=>({k:'petal',x:rnd(-20,W+20),y:init?rnd(-H,H):rnd(-60,-10),s:rnd(5,11)*sc(),rot:rnd(0,TAU),vr:rnd(-.6,.6),vy:rnd(14,30),sw:rnd(10,26),ph:rnd(0,TAU),c:Math.random()<.7?'#F7B6C9':'#fff'});
  const seed=()=>({k:Math.random()<.55?'leaf':'fluff',x:rnd(-40,W),y:rnd(H*.15,H*.85),vx:0,ph:rnd(0,TAU),rot:rnd(0,TAU),s:rnd(4,8)*sc(),c:['#9DCB72','#F5D98A','#c6e3a6'][Math.floor(rnd(0,3))]});
  const bubble=(x,y)=>({k:'bubble',x,y,r:rnd(10,26)*sc(),vy:-rnd(14,26),ph:rnd(0,TAU),t0:now,life:rnd(9,14)});

  /* ---------- drawing helpers ---------- */
  function sky(stops){const g=ctx.createLinearGradient(0,0,0,H);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(mode==='mine')mix.slice(1).forEach((m,i)=>glow(i?W*.12:W*.88,H*(i?.34:.12),Math.max(W,H)*.5,TYPES[m.k].c[0],(type==='lav'?.22:.32)*m.w))}
  function glow(x,y,r,c,a=1){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1}
  function hill(fy,color){ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+20;x+=20)ctx.lineTo(x,fy(x));ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=color;ctx.fill()}
  function jelly(x,y,r,t,o={}){
    const c=P()[t],sx=(o.sx||1.12)*(o.sqx||1),sy=(o.sy||.88)*(o.sqy||1);
    ctx.save();ctx.globalAlpha=o.a??1;ctx.translate(x,y);ctx.rotate(o.rot||0);ctx.scale(sx,sy);
    let g=ctx.createRadialGradient(-r*.32,-r*.36,r*.05,0,0,r);g.addColorStop(0,c[1]);g.addColorStop(.6,c[0]);g.addColorStop(1,c[2]);
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle=g;ctx.fill();
    g=ctx.createLinearGradient(-r,-r,r,r);g.addColorStop(.25,'rgba(244,154,191,0)');g.addColorStop(.48,'rgba(169,154,232,.28)');g.addColorStop(.66,'rgba(84,201,220,.22)');g.addColorStop(.85,'rgba(157,203,114,0)');ctx.fillStyle=g;ctx.fill();
    g=ctx.createRadialGradient(0,0,r*.72,0,0,r);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,.55)');ctx.fillStyle=g;ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.32)';ctx.beginPath();ctx.ellipse(r*.2,r*.5,r*.44,r*.17,0,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.88)';ctx.beginPath();ctx.ellipse(-r*.34,-r*.42,r*.3,r*.13,-.55,0,TAU);ctx.fill();
    ctx.beginPath();ctx.arc(-r*.46,-r*.5,Math.max(1.2,r*.05),0,TAU);ctx.fill();
    ctx.restore();
  }
  function shadow(x,y,r,a=.18,c='60,30,80'){ctx.save();ctx.translate(x,y);ctx.scale(1,.22);const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.restore()}
  function drawStones(dt,t){
    stones.forEach(s=>{
      if(type==='lav'){s.y=s.by+Math.sin(t*.45+s.ph)*14;glow(s.x,s.y,s.r*3,TYPES[s.t].c[0],.35)}
      else if(type==='aqua'){s.y=groundY(s.x)+s.off-s.r*.38+Math.sin(t*.7+s.ph)*2.2}
      else if(type!=='yellow'){const gy=groundY(s.x)+s.off;s.y=gy-s.r*s.sy*.82;shadow(s.x,gy+2,s.r*1.3)}
      if(type==='aqua'){const base=groundY(0)+s.off;ctx.save();ctx.beginPath();ctx.rect(0,0,W,base);ctx.clip();jelly(s.x,s.y,s.r,s.t,{sx:s.sx,sy:s.sy,rot:s.rot});ctx.restore();
        jelly(s.x,base+(base-s.y)*.5+3,s.r,s.t,{sx:s.sx,sy:-s.sy*.6,rot:-s.rot,a:.26});
        ctx.globalAlpha=.5;ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(s.x,base,s.r*s.sx*.95,s.r*.16,0,0,TAU);ctx.stroke();ctx.globalAlpha=1}
      else jelly(s.x,s.y,s.r,s.t,{sx:s.sx,sy:s.sy,rot:s.rot,sqx:1/s.sq,sqy:s.sq,a:s.ghost?.75:1});
      if(hover===s){ctx.save();ctx.strokeStyle=G[type].dark?'rgba(255,255,255,.8)':'rgba(20,20,24,.5)';ctx.setLineDash([3,5]);ctx.beginPath();ctx.ellipse(s.x,s.y,s.r*s.sx+8,s.r*s.sy+8,s.rot,0,TAU);ctx.stroke();ctx.restore()}
    });
  }

  /* ---------- scenes ---------- */
  const SCENE={
    pink(dt,t){
      const mx=mouse.px-.5;
      sky(['#fde6ee','#f9c8da','#f7b9a6','#f5a98f']);
      glow(W*.7-mx*30,H*.56,H*.6,'rgba(255,226,205,.95)');
      jelly(W*.7-mx*30,H*.6,Math.min(W,H)*.12,'peach',{sx:1,sy:1,a:.55});
      parts.filter(p=>p.k==='bokeh').forEach(p=>{p.y+=p.vy*dt;if(p.y<-p.r)p.y=H*.85;glow(p.x-mx*20,p.y,p.r,'rgba(255,255,255,.9)',p.a)});
      hill(x=>H*.7+Math.sin(x/W*Math.PI*2.2+.4)*H*.035+mx*8,'#f8cbd9');
      hill(x=>groundY(x)+4,'#f3abc4');
      drawStones(dt,t);
      hill(x=>H*.86+Math.sin(x/W*Math.PI*2.6+4)*H*.02+mx*28,'#ec90b3');
      fx.forEach(f=>{const a=now-f.t0;const sc=Math.min(1,a/1.4),al=a<5?1:Math.max(0,1-(a-5)/2);ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=al;
        for(let i=0;i<6;i++){ctx.rotate(TAU/6);ctx.fillStyle=f.c;ctx.beginPath();ctx.ellipse(0,-f.r*sc*.55,f.r*sc*.32,f.r*sc*.55,0,0,TAU);ctx.fill()}
        ctx.fillStyle='#F5D98A';ctx.beginPath();ctx.arc(0,0,f.r*.2*sc,0,TAU);ctx.fill();ctx.restore()});
      fx=fx.filter(f=>now-f.t0<7);
      parts.filter(p=>p.k==='petal').forEach(p=>{p.y+=p.vy*dt;p.x+=Math.sin(t*.8+p.ph)*p.sw*dt+wind*60*dt;p.rot+=p.vr*dt;
        if(p.y>H+20||p.x>W+40){Object.assign(p,petal(false))}
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=.85;ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.s,p.s*.55,0,0,TAU);ctx.fill();ctx.restore()});
      wind*=Math.pow(.4,dt);
    },
    lav(dt,t){
      const mx=mouse.px-.5,my=mouse.py-.5;
      sky(['#17132e','#2b2452','#54479a','#9c8ad8']);
      stars.forEach(s=>{ctx.globalAlpha=.35+.65*Math.abs(Math.sin(t*s.sp+s.ph));ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x-mx*12,s.y-my*8,s.r,0,TAU);ctx.fill()});ctx.globalAlpha=1;
      [['rgba(169,154,232,',.0],['rgba(84,201,220,',1.7],['rgba(244,154,191,',3.4]].forEach(([c,o],i)=>{
        ctx.beginPath();const base=H*(.28+i*.08);for(let x=0;x<=W;x+=16){const y=base+Math.sin(x/W*Math.PI*2+t*.08+o)*H*.06+Math.sin(x/W*Math.PI*5+t*.05+o)*H*.02;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}
        for(let x=W;x>=0;x-=16){const y=base+H*.12+Math.sin(x/W*Math.PI*2+t*.08+o+.6)*H*.05;ctx.lineTo(x,y)}ctx.closePath();
        const g=ctx.createLinearGradient(0,base,0,base+H*.18);g.addColorStop(0,c+'0)');g.addColorStop(.5,c+'.22)');g.addColorStop(1,c+'0)');ctx.fillStyle=g;ctx.fill()});
      glow(W*.78-mx*20,H*.18,90*sc(),'rgba(255,255,255,.9)',.7);ctx.fillStyle='#f4f0ff';ctx.beginPath();ctx.arc(W*.78-mx*20,H*.18,22*sc(),0,TAU);ctx.fill();
      parts.forEach(p=>{p.x+=p.vx*dt;if(p.x>W+p.rx)p.x=-p.rx;if(p.x<-p.rx)p.x=W+p.rx;ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,p.ry/p.rx);glow(0,0,p.rx,'rgba(226,219,250,1)',p.a);ctx.restore()});
      drawStones(dt,t);
      fx.forEach(b=>{const a=now-b.t0;b.y+=b.vy*dt;const x=b.x+Math.sin(a*.9+b.ph)*10,al=Math.min(1,a/1.2)*Math.max(0,1-a/b.life);ctx.save();ctx.globalAlpha=al;
        const g=ctx.createLinearGradient(x-b.r,b.y-b.r,x+b.r,b.y+b.r);g.addColorStop(0,'#F49ABF');g.addColorStop(.5,'#A99AE8');g.addColorStop(1,'#54C9DC');
        ctx.strokeStyle=g;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,b.y,b.r,0,TAU);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.08)';ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.ellipse(x-b.r*.35,b.y-b.r*.4,b.r*.22,b.r*.1,-.6,0,TAU);ctx.fill();ctx.restore()});
      fx=fx.filter(b=>now-b.t0<b.life&&b.y>-60);
      if(Math.random()<dt*.35)fx.push(bubble(rnd(W*.3,W),H+30));
    },
    aqua(dt,t){
      const mx=mouse.px-.5,hz=groundY(0);
      sky(['#f6fcfd','#e3f6f9','#c8edf3']);
      glow(W*.74-mx*16,H*.2,150*sc(),'rgba(255,255,255,1)',.9);ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(W*.74-mx*16,H*.2,30*sc(),0,TAU);ctx.fill();
      ctx.fillStyle='rgba(120,180,195,.18)';ctx.fillRect(0,hz-H*.05,W,H*.05);
      const g=ctx.createLinearGradient(0,hz,0,H);g.addColorStop(0,'#bfe8ef');g.addColorStop(.5,'#86cfdc');g.addColorStop(1,'#4fafc4');ctx.fillStyle=g;ctx.fillRect(0,hz,W,H-hz);
      for(let i=0;i<14;i++){const y=hz+8+i*i*2.6;ctx.globalAlpha=.5*(1-i/14);ctx.fillStyle='#fff';const w=(40-i*1.6)*sc()*(1+Math.sin(t*.9+i)*.25);ctx.fillRect(W*.74-mx*16-w/2+Math.sin(t*.6+i*1.3)*4,y,w,1.5)}ctx.globalAlpha=1;
      parts.forEach(p=>{p.x+=p.v*dt;if(p.x>W+80)p.x=-80;ctx.globalAlpha=.25+.25*Math.sin(t*.8+p.ph);ctx.fillStyle='#fff';ctx.fillRect(p.x,p.y,p.w*(.5+(p.y-hz)/(H-hz)),1.2)});ctx.globalAlpha=1;
      fx.forEach(f=>{const a=now-f.t0;for(let k=0;k<3;k++){const aa=a-k*.55;if(aa<0)continue;const rx=aa*48*sc()+6;ctx.globalAlpha=Math.max(0,.75*(1-aa/4.5));ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(f.x,f.y,rx,rx*.24,0,0,TAU);ctx.stroke()}});ctx.globalAlpha=1;
      fx=fx.filter(f=>now-f.t0<6);
      autoR-=dt;if(autoR<0){autoR=rnd(2.2,3.6);const s=stones[Math.floor(rnd(0,stones.length))];fx.push({x:s?s.x:rnd(0,W),y:s?hz+s.off:rnd(hz+20,H),t0:now})}
      drawStones(dt,t);
    },
    lime(dt,t){
      const mx=mouse.px-.5;
      sky(['#e6f3fb','#eef7f2','#f6f9e6']);
      glow(W*.82,H*.14,200*sc(),'rgba(255,246,205,1)',.9);
      clouds.forEach(c=>{c.x+=(c.v+wind*40)*dt;if(c.x>W+200)c.x=-220;[[0,0,60],[50,-14,46],[95,4,52],[40,14,50]].forEach(([dx,dy,r])=>glow(c.x+dx*c.s-mx*14,c.y+dy*c.s,r*c.s*1.5,'rgba(255,255,255,1)',.85))});
      hill(x=>H*.64+Math.sin(x/W*Math.PI*1.8+.3)*H*.04+mx*6,'#d6ecbf');
      hill(x=>groundY(x)+4,'#bfe09c');
      drawStones(dt,t);
      const sway=t*1.1,wd=.25+wind*1.6;
      grass.forEach(b=>{const bx=b.x+mx*24,by=H+4,tip=Math.sin(sway+b.x*.012+b.ph*.3)*b.h*.18*wd+b.h*.12*wd;
        ctx.strokeStyle=b.c;ctx.lineWidth=b.w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+tip*.3,by-b.h*.55,bx+tip,by-b.h);ctx.stroke()});
      parts.forEach(p=>{p.vx+=((18+wind*260)-p.vx)*Math.min(1,dt*1.5);p.x+=p.vx*dt;p.y+=Math.sin(t*1.3+p.ph)*12*dt-(p.k==='fluff'?4:0)*dt;p.rot+=dt*(.6+wind*3);
        if(p.x>W+40){Object.assign(p,seed(),{x:-30})}if(p.y<-20)p.y=H*.8;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
        if(p.k==='leaf'){ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.s*1.5,p.s*.6,0,0,TAU);ctx.fill()}
        else{ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=.8;for(let i=0;i<7;i++){const a=i/7*TAU;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*p.s,Math.sin(a)*p.s);ctx.stroke()}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,1.4,0,TAU);ctx.fill()}
        ctx.restore()});
      wind*=Math.pow(.35,dt);
    },
    peach(dt,t){
      const mx=mouse.px-.5,fl=groundY(0);
      sky(['#fff3e6','#fde0cb','#f7c3a4']);
      const wx=W*.08-mx*12,wy=H*.08,ww=W*.34,wh=H*.5;
      ctx.fillStyle='rgba(255,250,240,.75)';ctx.fillRect(wx,wy,ww,wh);
      ctx.fillStyle='rgba(224,122,78,.22)';ctx.fillRect(wx+ww/2-3,wy,6,wh);ctx.fillRect(wx,wy+wh/2-3,ww,6);ctx.lineWidth=10;ctx.strokeStyle='rgba(224,122,78,.25)';ctx.strokeRect(wx,wy,ww,wh);
      const br=.75+.25*Math.sin(t*.25);
      [[0,.55],[.5,.35]].forEach(([o,a])=>{ctx.save();ctx.globalAlpha=a*br;const g=ctx.createLinearGradient(wx,wy,wx+W*.6,fl);g.addColorStop(0,'rgba(255,246,228,1)');g.addColorStop(1,'rgba(255,246,228,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(wx+ww*o,wy);ctx.lineTo(wx+ww*(o+.5),wy);ctx.lineTo(wx+ww*(o+.5)+W*.42,fl);ctx.lineTo(wx+ww*o+W*.26,fl);ctx.closePath();ctx.fill();ctx.restore()});
      const g=ctx.createLinearGradient(0,fl,0,H);g.addColorStop(0,'#eaa983');g.addColorStop(1,'#cf7f5b');ctx.fillStyle=g;ctx.fillRect(0,fl,W,H-fl);
      ctx.fillStyle='rgba(255,240,220,.35)';ctx.fillRect(0,fl,W,2);
      const vx=W*.24,vy=fl+(H-fl)*.42,vr=Math.min(W,H)*.12;ctx.save();ctx.translate(vx,vy);ctx.scale(1,.32);ctx.fillStyle='#231d1f';ctx.beginPath();ctx.arc(0,0,vr,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.07)';for(let k=vr*.9;k>vr*.4;k-=vr*.08){ctx.beginPath();ctx.arc(0,0,k,0,TAU);ctx.stroke()}
      ctx.rotate(t*.35);ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=vr*.08;ctx.beginPath();ctx.arc(0,0,vr*.7,-.4,.4);ctx.stroke();ctx.restore();
      jelly(vx,vy,vr*.28,'peach',{sx:1,sy:.32});
      drawStones(dt,t);
      parts.forEach(p=>{p.vx+=rnd(-6,6)*dt;p.vy+=rnd(-6,6)*dt;p.vx*=.99;p.vy*=.99;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0)p.x=W;if(p.x>W)p.x=0;if(p.y<0)p.y=fl;if(p.y>fl)p.y=0;
        ctx.globalAlpha=.35+.45*Math.abs(Math.sin(t*.7+p.ph));ctx.fillStyle='#fff6e6';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()});ctx.globalAlpha=1;
      fx.forEach(f=>{const a=now-f.t0;glow(f.x,f.y,40+a*90,'rgba(255,236,205,1)',Math.max(0,.7-a/3))});fx=fx.filter(f=>now-f.t0<3);
    },
    yellow(dt,t){
      const fl=groundY(0),cx=W*.62,cy=H*.52;
      sky(['#fffbe9','#fff0c2','#ffe0b8','#ffd2e0']);
      beat+=dt;if(beat>1.4){beat=0;fx.push({k:'ring',t0:now,c:['#F49ABF','#54C9DC','#9DCB72','#A99AE8'][Math.floor(rnd(0,4))]})}
      fx.filter(f=>f.k==='ring').forEach(f=>{const a=now-f.t0;ctx.globalAlpha=Math.max(0,.3*(1-a/4));ctx.strokeStyle=f.c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,a*170*sc()+20,0,TAU);ctx.stroke()});ctx.globalAlpha=1;
      ctx.fillStyle='rgba(229,185,70,.18)';ctx.fillRect(0,fl,W,H-fl);ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(0,fl,W,2);
      const g=900*sc();
      stones.forEach(s=>{s.vy+=g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
        const rr=s.r*s.sy;if(s.y+rr>fl){s.y=fl-rr;s.vy=-Math.max(Math.abs(s.vy)*.8,rnd(380,560)*sc());s.sq=.72}
        if(s.x<s.r){s.x=s.r;s.vx=Math.abs(s.vx)}if(s.x>W-s.r){s.x=W-s.r;s.vx=-Math.abs(s.vx)}
        const dx=s.x-mouse.x,dy=s.y-mouse.y,d=Math.hypot(dx,dy);if(d<130&&d>1){s.vx+=dx/d*260*dt;s.vy+=dy/d*160*dt}
        s.vx*=Math.pow(.92,dt);if(Math.abs(s.vx)<20)s.vx+=rnd(-30,30)*dt;
        s.sq+=(1-s.sq)*Math.min(1,dt*9);
        shadow(s.x,fl+2,s.r*1.2*(1-Math.min(.6,(fl-s.y)/H)),.22,'150,100,20')});
      drawStones(dt,t);
      fx.filter(f=>f.k==='conf').forEach(f=>{f.vy+=260*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.fillStyle=f.c;ctx.globalAlpha=Math.max(0,1-(now-f.t0)/3);ctx.fillRect(-4,-2,8,4);ctx.restore()});
      fx=fx.filter(f=>(f.k==='ring'&&now-f.t0<4)||(f.k==='conf'&&now-f.t0<3));
    }
  };
  function frame(ts){
    now=ts/1000;const dt=Math.min(.05,(ts-lastT)/1000||0);lastT=ts;
    mouse.px+=(mouse.tx-mouse.px)*Math.min(1,dt*2);mouse.py+=(mouse.ty-mouse.py)*Math.min(1,dt*2);
    ctx.clearRect(0,0,W,H);SCENE[type](reduce?0:dt,reduce?0:now);ov.forEach(o=>OV[o.k](o,reduce?0:dt,reduce?0:now));
  }
  function loop(ts){if(!isOpen||document.hidden){raf=0;return}raf=requestAnimationFrame(loop);frame(ts)}

  /* ---------- mixed-stone overlays (my garden = top 3 stones blended) ---------- */
  const floorY=x=>type==='lav'?H*.9:groundY(x);
  function initOv(k,w){
    const A=W*H/1e6,o={k,w,p:[],fx:[],tm:0};
    if(k==='pink')for(let i=0;i<Math.round((45*A+14)*w);i++)o.p.push(petal(true));
    if(k==='lav'){for(let i=0;i<Math.round((110*A+30)*w);i++)o.p.push({x:rnd(0,W),y:rnd(0,H*.55),r:rnd(.5,1.5),ph:rnd(0,TAU),sp:rnd(.4,1.2)});for(let i=0;i<3;i++)o.fx.push(bubble(rnd(W*.3,W),rnd(H*.4,H)))}
    if(k==='lime')for(let i=0;i<Math.round((20*A+8)*w);i++)o.p.push(seed());
    if(k==='peach')for(let i=0;i<Math.round((90*A+24)*w);i++)o.p.push({x:rnd(0,W),y:rnd(0,H),r:rnd(.6,2),vx:rnd(-4,4),vy:rnd(-4,4),ph:rnd(0,TAU)});
    if(k==='yellow')for(let i=0;i<Math.max(2,Math.round(4*w));i++)o.p.push({t:TKEYS[Math.floor(rnd(0,6))],x:rnd(W*.35,W*.95),y:H*rnd(.3,.6),r:rnd(10,16)*sc(),vx:rnd(-60,60),vy:0,sq:1});
    return o;
  }
  const OV={
    pink(o,dt,t){o.p.forEach(p=>{p.y+=p.vy*dt;p.x+=Math.sin(t*.8+p.ph)*p.sw*dt+wind*50*dt;p.rot+=p.vr*dt;if(p.y>H+20||p.x>W+40)Object.assign(p,petal(false));
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=.8;ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.s,p.s*.55,0,0,TAU);ctx.fill();ctx.restore()});
      o.fx.forEach(f=>{const a=now-f.t0,s=Math.min(1,a/1.4);ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=a<4?1:Math.max(0,1-(a-4)/2);for(let i=0;i<6;i++){ctx.rotate(TAU/6);ctx.fillStyle=f.c;ctx.beginPath();ctx.ellipse(0,-f.r*s*.55,f.r*s*.32,f.r*s*.55,0,0,TAU);ctx.fill()}ctx.fillStyle='#F5D98A';ctx.beginPath();ctx.arc(0,0,f.r*.2*s,0,TAU);ctx.fill();ctx.restore()});
      o.fx=o.fx.filter(f=>now-f.t0<6)},
    lav(o,dt,t){const dark=type==='lav';o.p.forEach(s=>{ctx.globalAlpha=(dark?.6:.45)*o.w*Math.abs(Math.sin(t*s.sp+s.ph));ctx.fillStyle=dark?'#fff':'#A99AE8';ctx.beginPath();ctx.arc(s.x,s.y,s.r*(dark?1:1.3),0,TAU);ctx.fill()});ctx.globalAlpha=1;
      o.fx.forEach(b=>{const a=now-b.t0;b.y+=b.vy*dt;const x=b.x+Math.sin(a*.9+b.ph)*10,al=Math.min(1,a/1.2)*Math.max(0,1-a/b.life);ctx.save();ctx.globalAlpha=al;const g=ctx.createLinearGradient(x-b.r,b.y-b.r,x+b.r,b.y+b.r);g.addColorStop(0,'#F49ABF');g.addColorStop(.5,'#A99AE8');g.addColorStop(1,'#54C9DC');ctx.strokeStyle=g;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,b.y,b.r,0,TAU);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.12)';ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.ellipse(x-b.r*.35,b.y-b.r*.4,b.r*.22,b.r*.1,-.6,0,TAU);ctx.fill();ctx.restore()});
      o.fx=o.fx.filter(b=>now-b.t0<b.life&&b.y>-60);if(Math.random()<dt*.3*o.w)o.fx.push(bubble(rnd(W*.25,W),H+30))},
    aqua(o,dt,t){o.tm-=dt;if(o.tm<0){o.tm=rnd(2.4,4)/o.w;const s=stones[Math.floor(rnd(0,stones.length))];if(s)o.fx.push({x:s.x,y:s.y+s.r*s.sy*.8,t0:now})}
      glow(W*.5,floorY(W*.5)+20,W*.5,'rgba(203,240,245,1)',.25*o.w);
      o.fx.forEach(f=>{const a=now-f.t0;for(let k=0;k<3;k++){const aa=a-k*.6;if(aa<0)continue;const rx=aa*38*sc()+6;ctx.globalAlpha=Math.max(0,.7*(1-aa/4.5));ctx.strokeStyle=type==='lav'?'#CBF0F5':'#fff';ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(f.x,f.y,rx,rx*.24,0,0,TAU);ctx.stroke()}});ctx.globalAlpha=1;o.fx=o.fx.filter(f=>now-f.t0<6)},
    lime(o,dt,t){o.p.forEach(p=>{p.vx+=((16+wind*240)-p.vx)*Math.min(1,dt*1.5);p.x+=p.vx*dt;p.y+=Math.sin(t*1.3+p.ph)*12*dt;p.rot+=dt*(.6+wind*3);if(p.x>W+40)Object.assign(p,seed(),{x:-30});
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);if(p.k==='leaf'){ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.s*1.5,p.s*.6,0,0,TAU);ctx.fill()}else{ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=.8;for(let i=0;i<7;i++){const a=i/7*TAU;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*p.s,Math.sin(a)*p.s);ctx.stroke()}}ctx.restore()});
      if(type!=='pink')wind*=Math.pow(.4,dt)},
    peach(o,dt,t){ctx.save();ctx.globalAlpha=.22*o.w*(.75+.25*Math.sin(t*.25));const g=ctx.createLinearGradient(0,0,W*.6,H);g.addColorStop(0,'rgba(255,240,215,1)');g.addColorStop(1,'rgba(255,240,215,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(W*.05,0);ctx.lineTo(W*.3,0);ctx.lineTo(W*.75,H);ctx.lineTo(W*.4,H);ctx.closePath();ctx.fill();ctx.restore();
      o.p.forEach(p=>{p.vx+=rnd(-6,6)*dt;p.vy+=rnd(-6,6)*dt;p.vx*=.99;p.vy*=.99;p.x=(p.x+p.vx*dt+W)%W;p.y=(p.y+p.vy*dt+H)%H;ctx.globalAlpha=(.3+.45*Math.abs(Math.sin(t*.7+p.ph)))*Math.min(1,o.w+.3);ctx.fillStyle=type==='lav'?'#ffe9d6':'#fff3e0';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()});ctx.globalAlpha=1;
      o.fx.forEach(f=>{const a=now-f.t0;glow(f.x,f.y,40+a*80,'rgba(255,230,200,1)',Math.max(0,.6-a/3))});o.fx=o.fx.filter(f=>now-f.t0<3)},
    yellow(o,dt,t){const gr=800*sc();o.p.forEach(s=>{const fy=floorY(s.x);s.vy+=gr*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.y+s.r*.9>fy){s.y=fy-s.r*.9;s.vy=-rnd(300,430)*sc();s.sq=.72}if(s.x<s.r||s.x>W-s.r)s.vx*=-1;s.sq+=(1-s.sq)*Math.min(1,dt*9);
        shadow(s.x,fy+2,s.r*1.1,.16);jelly(s.x,s.y,s.r,s.t,{sqx:1/s.sq,sqy:s.sq})});
      o.fx.forEach(f=>{f.vy+=240*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.fillStyle=f.c;ctx.globalAlpha=Math.max(0,1-(now-f.t0)/3);ctx.fillRect(-4,-2,8,4);ctx.restore()});o.fx=o.fx.filter(f=>now-f.t0<3);
      if(Math.random()<dt*.5*o.w){const x=rnd(W*.3,W),y=rnd(H*.1,H*.6);for(let i=0;i<3;i++){const a=t*2+i;ctx.globalAlpha=.6;ctx.fillStyle='#F5D98A';ctx.beginPath();ctx.arc(x,y,2,0,TAU);ctx.fill()}ctx.globalAlpha=1}}
  };
  const OVC={
    pink(o,x,y){o.fx.push({x:x+rnd(-40,40),y:y+rnd(-30,30),t0:now,r:rnd(14,24)*sc(),c:['#F49ABF','#fff','#FCD6E5'][Math.floor(rnd(0,3))]});for(let i=0;i<5;i++)o.p.push(Object.assign(petal(false),{x,y}));if(o.p.length>120)o.p.splice(0,5)},
    lav(o,x,y){for(let i=0;i<2;i++)o.fx.push(bubble(x+rnd(-24,24),y+rnd(-10,10)))},
    aqua(o,x,y){o.fx.push({x,y,t0:now})},
    lime(o,x,y){wind=Math.max(wind,.8);for(let i=0;i<6;i++)o.p.push(Object.assign(seed(),{x:x+rnd(-20,20),y:y+rnd(-20,20)}));if(o.p.length>120)o.p.splice(0,6)},
    peach(o,x,y){o.fx.push({x,y,t0:now});for(let i=0;i<10;i++)o.p.push({x,y,r:rnd(.8,2.2),vx:rnd(-40,40),vy:rnd(-40,40),ph:rnd(0,TAU)});if(o.p.length>300)o.p.splice(0,10)},
    yellow(o,x,y){if(o.p.length<10)o.p.push({t:TKEYS[Math.floor(rnd(0,6))],x,y,r:rnd(10,16)*sc(),vx:rnd(-120,120),vy:-rnd(250,400),sq:1});for(let i=0;i<14;i++)o.fx.push({x,y,vx:rnd(-200,200),vy:-rnd(100,340),rot:rnd(0,TAU),vr:rnd(-6,6),c:['#F49ABF','#54C9DC','#9DCB72','#A99AE8','#F5A47E'][i%5],t0:now})}
  };

  /* ---------- interaction ---------- */
  let hover=null;
  function hit(x,y){return stones.find(s=>!s.deco&&s.title&&Math.hypot((x-s.x)/(s.sx||1),(y-s.y)/(s.sy||1))<s.r+6)}
  function hoverCheck(){
    hover=hit(mouse.x,mouse.y)||null;const tip=el.querySelector('.g-tip');
    if(hover){tip.textContent=(hover.found?'발견한 조각 · ':hover.go==='result'?'':hover.ghost?'이 정원의 조각 · ':'저장한 조각 · ')+hover.title;tip.style.left=mouse.x+'px';tip.style.top=(mouse.y-18)+'px';tip.classList.add('on');cv.style.cursor='pointer'}
    else{tip.classList.remove('on');cv.style.cursor='crosshair'}
    if(reduce)frame(performance.now());
  }
  function onClick(e){
    const b=e.target.closest('[data-g]');
    if(b){const g=b.dataset.g;
      if(g==='close')close();
      else if(g==='type'){el.classList.remove('choosing');if(b.dataset.t!==type||el.classList.contains('fading'))switchTo(b.dataset.t);else switchTo(b.dataset.t,true)}
      else if(g==='sound'){soundOn?stopSound():startSound()}
      else if(g==='test'){close()}
      return}
    if(e.target!==cv)return;
    const x=e.clientX,y=e.clientY,s=hit(x,y);
    if(s){close();location.hash=s.go;return}
    chime();
    ov.forEach(o=>OVC[o.k](o,x,y));
    if(type==='pink'){fx.push({x,y,t0:now,r:rnd(18,30)*sc(),c:['#F49ABF','#fff','#FCD6E5','#F5A47E'][Math.floor(rnd(0,4))]});wind=.8;for(let i=0;i<8;i++){const p=petal(false);p.x=x;p.y=y;p.vy=rnd(10,40);parts.push(p)}if(parts.length>260)parts.splice(14,8)}
    else if(type==='lav'){for(let i=0;i<4;i++)fx.push(bubble(x+rnd(-20,20),y+rnd(-10,10)))}
    else if(type==='aqua'){fx.push({x,y:Math.max(y,groundY(0)+4),t0:now})}
    else if(type==='lime'){wind=1;for(let i=0;i<10;i++)parts.push(Object.assign(seed(),{x:x+rnd(-30,30),y:y+rnd(-30,30)}));if(parts.length>200)parts.splice(0,10)}
    else if(type==='peach'){fx.push({x,y,t0:now});for(let i=0;i<16;i++)parts.push({k:'mote',x,y,r:rnd(.8,2.4),vx:rnd(-40,40),vy:rnd(-40,40),ph:rnd(0,TAU)});if(parts.length>400)parts.splice(0,16)}
    else if(type==='yellow'){if(stones.length<22)stones.push({t:TKEYS[Math.floor(rnd(0,6))],title:'',x,y,r:rnd(14,24)*sc(),vx:rnd(-160,160),vy:-rnd(300,500),sx:1.1,sy:.9,rot:0,sq:1,deco:true});for(let i=0;i<24;i++)fx.push({k:'conf',x,y,vx:rnd(-220,220),vy:-rnd(120,380),rot:rnd(0,TAU),vr:rnd(-6,6),c:['#F49ABF','#54C9DC','#9DCB72','#A99AE8','#F5A47E'][i%5],t0:now})}
    if(reduce)frame(performance.now());
  }

  /* ---------- sound ---------- */
  const SND={pink:{w:'sine',ch:[349.2,440,523.3,659.3],sc:[523.3,587.3,659.3,784,880],lp:2400},
    lav:{w:'triangle',ch:[293.7,370,440,554.4],sc:[587.3,740,880,1108.7,1318.5],lp:1600,det:9},
    aqua:{w:'sine',ch:[261.6,392,523.3],sc:[523.3,587.3,659.3,784,880,1046.5],lp:2000},
    lime:{w:'triangle',ch:[392,587.3,784],sc:[784,880,987.8,1174.7,1318.5],lp:2600},
    peach:{w:'sawtooth',ch:[220,277.2,329.6,415.3],sc:[440,554.4,659.3,830.6],lp:650},
    yellow:{w:'triangle',ch:[523.3,659.3,784],sc:[1046.5,1174.7,1318.5,1568,1760],lp:3000}};
  let ac=null,master=null,voices=[],chTimer=0,soundOn=false;
  function startSound(){
    try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){return}
    stopVoices();soundOn=true;el.querySelector('[data-g=sound]').textContent='소리 끄기';
    const cfg=SND[type];master=ac.createGain();master.gain.value=0;master.connect(ac.destination);master.gain.linearRampToValueAtTime(.16,ac.currentTime+2.5);
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cfg.lp;lp.connect(master);
    cfg.ch.forEach((f,i)=>{[0,1].forEach(j=>{const o=ac.createOscillator(),g=ac.createGain();o.type=cfg.w;o.frequency.value=f*(type==='peach'?.5:1);o.detune.value=(j?1:-1)*(cfg.det||4);g.gain.value=.045/cfg.ch.length*2;
      const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07+i*.03;lg.gain.value=.012;lfo.connect(lg);lg.connect(g.gain);lfo.start();
      o.connect(g);g.connect(lp);o.start();voices.push(o,lfo)})});
    clearInterval(chTimer);chTimer=setInterval(()=>{if(Math.random()<.7)chime(.5)},type==='yellow'?700:2600);
  }
  function chime(v=1){
    if(!soundOn||!ac)return;const ck=mode==='mine'&&Math.random()<.45?mix[1+Math.floor(Math.random()*2)].k:type,cfg=SND[ck],f=cfg.sc[Math.floor(Math.random()*cfg.sc.length)];
    const o=ac.createOscillator(),g=ac.createGain();o.type=type==='yellow'?'triangle':'sine';o.frequency.value=f;g.gain.value=0;
    const t=ac.currentTime;g.gain.linearRampToValueAtTime(.06*v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+(type==='yellow'?.6:2.6));
    o.connect(g);g.connect(master||ac.destination);o.start(t);o.stop(t+3);
  }
  function stopVoices(){clearInterval(chTimer);if(master&&ac){const m=master,v=voices;m.gain.cancelScheduledValues(ac.currentTime);m.gain.setValueAtTime(m.gain.value,ac.currentTime);m.gain.linearRampToValueAtTime(0,ac.currentTime+.6);setTimeout(()=>{v.forEach(o=>{try{o.stop()}catch(e){}});m.disconnect()},700)}voices=[];master=null}
  function stopSound(){stopVoices();soundOn=false;el&&(el.querySelector('[data-g=sound]').textContent='소리 켜기')}

  return{open,close,get isOpen(){return isOpen}};
})();
