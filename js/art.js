/* ================= STONES · generative art =================
   Every illustration on the site is drawn here as SVG:
   jelly/opal stones, blurred colour meshes, small scenes and posters. */
window.ART=(()=>{
  const P={pink:['#F49ABF','#FCD6E5','#E0679A'],lav:['#A99AE8','#E2DBFA','#7B69D6'],aqua:['#54C9DC','#CBF0F5','#2A9DB3'],
    lime:['#9DCB72','#E1F1CF','#6DA343'],peach:['#F5A47E','#FCDCCB','#E07A4E'],yellow:['#F5D98A','#FCF0CC','#E5B946'],
    white:['#F4F6F8','#FFFFFF','#D9DEE4']};
  let uid=0;
  const rng=seed=>{let a=typeof seed==='string'?[...seed].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261):seed;
    return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
  const f=n=>Math.round(n*10)/10;

  /* noise texture for grain */
  try{const c=document.createElement('canvas');c.width=c.height=140;const x=c.getContext('2d');const d=x.createImageData(140,140);
    for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}
    x.putImageData(d,0,0);document.documentElement.style.setProperty('--noise',`url(${c.toDataURL()})`)}catch(e){}

  function open(w,h,id,extra=''){
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>
      <filter id="b${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(w/9)}"/></filter>
      <filter id="m${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
      <filter id="s${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
      <filter id="t${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>${extra}</defs>`;
  }
  /* soft colour mesh background */
  function mesh(id,w,h,cols,bg,r,count=4){
    let s=`<rect width="${w}" height="${h}" fill="${bg}"/>`;
    for(let i=0;i<count;i++){const c=cols[i%cols.length];
      s+=`<circle cx="${f(r()*w)}" cy="${f(r()*h)}" r="${f(w*(.28+r()*.3))}" fill="${c}" opacity="${f(.55+r()*.4)}" filter="url(#b${id})"/>`}
    return s;
  }
  /* glossy jelly pebble */
  function jelly(id,cx,cy,rad,t,o={}){
    const c=Array.isArray(t)?t:P[t];const g='j'+(++uid);
    const sx=o.sx||1,sy=o.sy||1,rot=o.rot||0;
    const big=rad>34;
    return `<defs>
      <radialGradient id="${g}" cx="44%" cy="40%" r="68%" fx="34%" fy="28%"><stop offset="0" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>
      <radialGradient id="${g}r" cx="50%" cy="50%" r="50%"><stop offset=".72" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></radialGradient>
      <linearGradient id="${g}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F49ABF" stop-opacity=".0"/><stop offset=".45" stop-color="#A99AE8" stop-opacity=".28"/><stop offset=".7" stop-color="#54C9DC" stop-opacity=".22"/><stop offset="1" stop-color="#9DCB72" stop-opacity="0"/></linearGradient></defs>
      ${o.shadow===false?'':`<ellipse cx="${cx}" cy="${f(cy+rad*sy*.98)}" rx="${f(rad*sx*.78)}" ry="${f(rad*.15)}" fill="${c[2]}" opacity=".3" filter="url(#m${id})"/>`}
      <g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sx} ${sy})">
        <circle r="${rad}" fill="url(#${g})"/>
        <circle r="${rad}" fill="url(#${g}o)" style="mix-blend-mode:screen"/>
        <circle r="${rad}" fill="url(#${g}r)"/>
        <ellipse cx="${f(rad*.22)}" cy="${f(rad*.48)}" rx="${f(rad*.46)}" ry="${f(rad*.2)}" fill="${c[1]}" opacity=".55" ${big?`filter="url(#s${id})"`:''}/>
        <ellipse cx="${f(-rad*.34)}" cy="${f(-rad*.42)}" rx="${f(rad*.3)}" ry="${f(rad*.15)}" fill="#fff" opacity=".88" transform="rotate(-32 ${f(-rad*.34)} ${f(-rad*.42)})" ${big?`filter="url(#t${id})"`:''}/>
        <circle cx="${f(-rad*.42)}" cy="${f(-rad*.5)}" r="${f(Math.max(1.5,rad*.05))}" fill="#fff"/>
      </g>`;
  }
  const txt=(x,y,s,size=11,fill='#141416',extra='')=>`<text x="${x}" y="${y}" font-family="Inter,'Noto Sans KR',sans-serif" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
  const vinyl=(id,cx,cy,r,t)=>{let s=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#18181c"/>`;
    for(let k=r*.95;k>r*.38;k-=r*.06)s+=`<circle cx="${cx}" cy="${cy}" r="${f(k)}" fill="none" stroke="#2c2c33" stroke-width="1"/>`;
    s+=`<path d="M${f(cx-r*.7)} ${f(cy-r*.5)} A${r} ${r} 0 0 1 ${f(cx+r*.2)} ${f(cy-r*.85)}" stroke="#fff" stroke-opacity=".12" stroke-width="${f(r*.12)}" fill="none"/>`;
    return s+jelly(id,cx,cy,r*.34,t,{shadow:false})+`<circle cx="${cx}" cy="${cy}" r="${f(r*.04)}" fill="#18181c"/>`};

  /* ---------- test scenes (400x400) ---------- */
  const SC={
    sunset(id,r){return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCD6E5"/><stop offset=".6" stop-color="#F8B8A0"/><stop offset="1" stop-color="#F5A47E"/></linearGradient><linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd6e3"/><stop offset="1" stop-color="#4fb3c9"/></linearGradient></defs>
      <rect width="400" height="400" fill="url(#g${id})"/>${jelly(id,200,205,74,'peach',{shadow:false})}
      <rect y="250" width="400" height="150" fill="url(#w${id})"/>
      ${[...Array(9)].map((_,i)=>`<rect x="${f(150+r()*40-i*4)}" y="${262+i*14}" width="${f(100-i*6+r()*20)}" height="3" rx="1.5" fill="#FCE3D3" opacity="${f(.85-i*.07)}"/>`).join('')}
      <circle cx="80" cy="90" r="90" fill="#fff" opacity=".35" filter="url(#b${id})"/>`},
    neon(id,r){let s=`<rect width="400" height="400" fill="#241d3a"/>`+mesh(id,400,400,['#7B69D6','#E0679A','#2A9DB3'],'transparent',r,3);
      [['#F49ABF',150],['#A99AE8',112],['#54C9DC',76],['#F5D98A',44]].forEach(([c,k])=>{s+=`<circle cx="200" cy="200" r="${k}" fill="none" stroke="${c}" stroke-width="10" opacity=".7" filter="url(#m${id})"/><circle cx="200" cy="200" r="${k}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"/>`});
      for(let i=0;i<30;i++)s+=`<circle cx="${f(r()*400)}" cy="${f(r()*400)}" r="${f(r()*1.6+.4)}" fill="#fff" opacity="${f(r()*.8)}"/>`;return s},
    rain(id,r,frame){let s=`<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7eef2"/><stop offset="1" stop-color="#8fcfdc"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>`;
      for(let i=0;i<9;i++)s+=`<circle cx="${f(r()*400)}" cy="${f(r()*400)}" r="${f(20+r()*40)}" fill="${['#fff','#A99AE8','#54C9DC'][i%3]}" opacity=".45" filter="url(#m${id})"/>`;
      for(let i=0;i<70;i++){const x=r()*420,y=r()*400,l=30+r()*70;s+=`<line x1="${f(x)}" y1="${f(y)}" x2="${f(x-l*.12)}" y2="${f(y+l)}" stroke="#fff" stroke-width="${f(1+r()*1.2)}" stroke-linecap="round" opacity="${f(.35+r()*.5)}"/>`}
      for(let i=0;i<10;i++){const x=r()*400,y=r()*400;s+=jelly(id,f(x),f(y),f(4+r()*7),'white',{shadow:false})}
      if(frame)s+=`<rect x="18" y="18" width="364" height="364" fill="none" stroke="#fff" stroke-width="14" opacity=".9"/><line x1="200" y1="18" x2="200" y2="382" stroke="#fff" stroke-width="10" opacity=".9"/><line x1="18" y1="200" x2="382" y2="200" stroke="#fff" stroke-width="10" opacity=".9"/>`;
      return s},
    forest(id,r){let s=`<rect width="400" height="400" fill="#eef6e3"/><circle cx="300" cy="80" r="110" fill="#F5D98A" opacity=".8" filter="url(#b${id})"/>`;
      const cols=['#c6e3a6','#9DCB72','#7fb556','#5f9a3d'];cols.forEach((c,i)=>{const y=170+i*55;s+=`<path d="M0 ${y} C 80 ${y-50-r()*30}, 160 ${y+10}, 240 ${y-30} S 360 ${y-60}, 400 ${y-20} V400 H0z" fill="${c}"/>`});
      for(let i=0;i<14;i++)s+=`<ellipse cx="${f(r()*400)}" cy="${f(120+r()*260)}" rx="${f(6+r()*10)}" ry="${f(3+r()*4)}" fill="#F5D98A" opacity=".5" filter="url(#t${id})"/>`;
      return s+jelly(id,120,250,30,'lime')},
    records(id,r){return `<rect width="400" height="400" fill="#FCE4D6"/><circle cx="60" cy="60" r="120" fill="#F5D98A" opacity=".6" filter="url(#b${id})"/>
      <rect x="40" y="250" width="320" height="10" rx="5" fill="#E07A4E" opacity=".35"/>${vinyl(id,120,190,78,'pink')}${vinyl(id,250,170,90,'peach')}
      <rect x="250" y="150" width="120" height="110" rx="6" fill="#F5A47E" opacity=".92"/>${jelly(id,310,205,28,'yellow',{shadow:false})}`},
    gallery(id,r){let s=`<rect width="400" height="400" fill="#f6f6f8"/><rect y="300" width="400" height="100" fill="#ececf0"/><ellipse cx="200" cy="300" rx="260" ry="12" fill="#000" opacity=".05" filter="url(#m${id})"/>`;
      [[50,110,90,120,'aqua'],[170,80,140,170,'lav'],[335,120,46,70,'pink']].forEach(([x,y,w,h,t],i)=>{s+=`<rect x="${x+4}" y="${y+6}" width="${w}" height="${h}" fill="#000" opacity=".08" filter="url(#s${id})"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><rect x="${x+8}" y="${y+8}" width="${w-16}" height="${h-16}" fill="${P[t][1]}"/><circle cx="${x+w/2}" cy="${y+h/2}" r="${Math.min(w,h)/3.2}" fill="${P[t][0]}" opacity=".9" filter="url(#t${id})"/>`});
      return s+`<rect x="185" y="300" width="30" height="6" rx="3" fill="#d4d4da"/>`},
    rooftop(id,r){let s=`<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCF0CC"/><stop offset=".7" stop-color="#F7B6C9"/><stop offset="1" stop-color="#e58ab0"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>`;
      let x=0;while(x<400){const w=30+r()*50,h=60+r()*130;s+=`<rect x="${f(x)}" y="${f(400-h)}" width="${f(w)}" height="${f(h)}" fill="#5b4a8a" opacity="${f(.55+r()*.3)}"/>`;x+=w+4}
      s+=`<path d="M-10 70 Q 200 180 410 60" fill="none" stroke="#3b3355" stroke-width="1.5" opacity=".6"/>`;
      for(let i=0;i<13;i++){const t=i/12,px=-10+420*t,py=(1-t)*(1-t)*70+2*(1-t)*t*180+t*t*60;s+=`<circle cx="${f(px)}" cy="${f(py+8)}" r="9" fill="#F5D98A" opacity=".7" filter="url(#s${id})"/><circle cx="${f(px)}" cy="${f(py+8)}" r="3.6" fill="#fff8dc"/>`}
      return s},
    greenhouse(id,r){let s=`<rect width="400" height="400" fill="#eef7e6"/>${mesh(id,400,400,['#9DCB72','#F49ABF','#F5D98A'],'transparent',r,3)}`;
      for(let i=0;i<18;i++){const x=r()*400,y=180+r()*220;s+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(14+r()*20)}" ry="${f(6+r()*8)}" fill="${['#6DA343','#9DCB72','#7fb556'][i%3]}" transform="rotate(${f(r()*180)} ${f(x)} ${f(y)})" opacity=".9"/>`}
      s+=`<path d="M40 400 V190 Q200 20 360 190 V400" fill="none" stroke="#fff" stroke-width="6"/><path d="M120 400 V170 M200 400 V105 M280 400 V170 M40 270 H360" stroke="#fff" stroke-width="3" opacity=".9"/>`;
      return s+jelly(id,150,300,22,'pink')+jelly(id,262,280,16,'pink')+jelly(id,210,335,12,'yellow')},
    dream(id,r){let s=mesh(id,400,400,['#A99AE8','#54C9DC','#F49ABF','#E2DBFA'],'#efeafb',r,5);
      [[130,150,56,'lav'],[275,110,34,'aqua'],[285,270,64,'pink'],[95,300,24,'yellow'],[200,55,14,'aqua']].forEach(([x,y,k,t],i)=>s+=jelly(id,x,y,k,t,{sy:.92,rot:i*20}));return s},
    love(id,r){return mesh(id,400,400,['#F49ABF','#F5A47E','#FCD6E5'],'#fde9f0',r,4)+jelly(id,165,205,70,'pink',{sy:.94})+jelly(id,250,215,54,'peach',{sy:.94,rot:20})+jelly(id,300,120,10,'white',{shadow:false})+jelly(id,95,110,7,'white',{shadow:false})},
    mystery(id,r){let s=`<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14262e"/><stop offset="1" stop-color="#244753"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>`;
      for(let i=0;i<5;i++)s+=`<ellipse cx="${f(r()*400)}" cy="${f(220+r()*180)}" rx="${f(120+r()*80)}" ry="40" fill="#CBF0F5" opacity=".14" filter="url(#b${id})"/>`;
      s+=`<line x1="270" y1="0" x2="270" y2="170" stroke="#CBF0F5" stroke-width="1" opacity=".5"/><circle cx="270" cy="200" r="60" fill="#54C9DC" opacity=".35" filter="url(#b${id})"/>`;
      return s+jelly(id,270,200,26,'aqua',{shadow:false})},
    road(id,r){return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCF0CC"/><stop offset="1" stop-color="#F8C8A8"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>
      ${jelly(id,290,120,46,'yellow',{shadow:false})}<path d="M0 230 Q120 200 200 215 T400 205 V400 H0z" fill="#9DCB72"/><path d="M175 222 L225 222 L330 400 L70 400z" fill="#8a7fb8"/>
      ${[0,1,2,3].map(i=>`<rect x="${f(197-i*3)}" y="${232+i*40+i*i*6}" width="${f(6+i*3)}" height="${14+i*8}" rx="2" fill="#FCF0CC"/>`).join('')}`},
    clay(id,r){return `<rect width="400" height="400" fill="#FCE6D8"/><circle cx="320" cy="60" r="120" fill="#F5D98A" opacity=".5" filter="url(#b${id})"/>
      <ellipse cx="200" cy="320" rx="150" ry="32" fill="#E07A4E" opacity=".25"/><ellipse cx="200" cy="312" rx="150" ry="30" fill="#e9d4c6"/>
      <defs><linearGradient id="c${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E07A4E"/><stop offset=".45" stop-color="#F8C3A6"/><stop offset="1" stop-color="#d9693d"/></linearGradient></defs>
      <path d="M135 150 Q130 270 160 300 Q200 318 240 300 Q270 270 265 150 Q200 168 135 150z" fill="url(#c${id})"/><ellipse cx="200" cy="150" rx="65" ry="14" fill="#c85f36"/><ellipse cx="200" cy="148" rx="58" ry="10" fill="#9d4523"/>
      <path d="M158 190 Q200 200 242 190" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>`},
    run(id,r){let s=`<rect width="400" height="400" fill="#eaf5df"/>${mesh(id,400,400,['#9DCB72','#F5D98A'],'transparent',r,2)}`;
      for(let i=0;i<16;i++){const y=60+r()*290;s+=`<rect x="${f(r()*120)}" y="${f(y)}" width="${f(80+r()*170)}" height="${f(2+r()*3)}" rx="2" fill="#fff" opacity="${f(.5+r()*.5)}"/>`}
      [0,1,2].forEach(i=>s+=`<circle cx="${230-i*36}" cy="200" r="${46-i*6}" fill="#9DCB72" opacity="${.25-i*.07}" filter="url(#s${id})"/>`);
      return s+jelly(id,270,200,48,'lime')},
    media(id,r){let s=`<rect width="400" height="400" fill="#1d1830"/>`;
      [['#A99AE8',60],['#54C9DC',200],['#F49ABF',330]].forEach(([c,x])=>s+=`<polygon points="${x},0 ${x-70},400 ${x+70},400" fill="${c}" opacity=".3" filter="url(#m${id})"/>`);
      s+=`<rect y="320" width="400" height="80" fill="#2a2342"/>`;
      for(let i=0;i<40;i++)s+=`<circle cx="${f(r()*400)}" cy="${f(r()*320)}" r="${f(r()*2+.5)}" fill="#fff" opacity="${f(r()*.9)}"/>`;
      return s+jelly(id,200,230,40,'lav',{shadow:false})+`<ellipse cx="200" cy="340" rx="60" ry="8" fill="#A99AE8" opacity=".5" filter="url(#s${id})"/>`},
    board(id,r){let s=`<rect width="400" height="400" fill="#FCF3D8"/>`;
      for(let i=0;i<9;i++)for(let j=0;j<9;j++)if((i+j)%2)s+=`<rect x="${i*46-6}" y="${j*46-6}" width="46" height="46" fill="#F5D98A" opacity=".35"/>`;
      [[110,150,'pink',-12],[250,130,'aqua',14],[190,270,'yellow',6]].forEach(([x,y,t,rot])=>{const g='d'+(++uid);s+=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P[t][1]}"/><stop offset="1" stop-color="${P[t][2]}"/></linearGradient></defs><g transform="rotate(${rot} ${x} ${y})"><rect x="${x-48}" y="${y-44}" width="96" height="96" rx="24" fill="${P[t][2]}" opacity=".3" filter="url(#m${id})"/><rect x="${x-46}" y="${y-48}" width="92" height="92" rx="24" fill="url(#${g})"/><ellipse cx="${x-18}" cy="${y-30}" rx="18" ry="8" fill="#fff" opacity=".7" filter="url(#t${id})"/>${[[-20,-20],[20,20],[0,0]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b-2}" r="7" fill="#fff" opacity=".9"/>`).join('')}</g>`});
      return s},
    palette(id,r,a,b){const A=P[a],B=P[b];return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${A[1]}"/><stop offset="1" stop-color="${B[1]}"/></linearGradient></defs>
      <rect width="400" height="400" fill="url(#g${id})"/><path d="M0 0 H400 L0 400z" fill="${A[0]}" opacity=".55" filter="url(#m${id})"/><circle cx="330" cy="330" r="160" fill="${B[0]}" opacity=".5" filter="url(#b${id})"/>
      ${jelly(id,165,180,66,a)}${jelly(id,262,248,44,b)}`},
    lofi(id,r){return SC.rain(id,r,true)},
    synth(id,r){let s=mesh(id,400,400,['#A99AE8','#F49ABF','#54C9DC'],'#eeeafa',r,4);
      const g='sy'+(++uid);s+=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F49ABF"/><stop offset=".5" stop-color="#A99AE8"/><stop offset="1" stop-color="#54C9DC"/></linearGradient></defs>`;
      for(let k=0;k<7;k++){let d=`M0 ${200}`;for(let x=0;x<=400;x+=10)d+=` L${x} ${f(200+Math.sin(x/40+k*.6)*(30+k*12)*Math.sin(x/400*Math.PI))}`;s+=`<path d="${d}" fill="none" stroke="url(#${g})" stroke-width="${3-k*.3}" opacity="${f(1-k*.12)}"/>`}
      return s},
    jazz(id,r){return `<rect width="400" height="400" fill="#FCE1D1"/>${mesh(id,400,400,['#F5A47E','#F5D98A'],'transparent',r,2)}${vinyl(id,190,210,130,'peach')}
      <path d="M350 40 L355 50 L300 230" stroke="#c9c9cf" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="352" cy="46" r="16" fill="#d8d8dc"/><rect x="288" y="224" width="22" height="12" rx="3" fill="#9a9aa2" transform="rotate(20 299 230)"/>`},
    bass(id,r){let s=`<rect width="400" height="400" fill="#FDF4D9"/>${mesh(id,400,400,['#F5D98A','#F49ABF','#9DCB72'],'transparent',r,3)}`;
      for(let i=0;i<11;i++){const h=50+Math.abs(Math.sin(i*1.3+r()))*230,x=22+i*33,t=['yellow','pink','lime','aqua'][i%4],g='bb'+(++uid);s+=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${P[t][1]}"/><stop offset="1" stop-color="${P[t][2]}"/></linearGradient></defs><rect x="${x}" y="${f(340-h)}" width="24" height="${f(h)}" rx="12" fill="url(#${g})"/><rect x="${x+5}" y="${f(348-h)}" width="5" height="${f(h*.5)}" rx="2.5" fill="#fff" opacity=".6"/>`}
      return s},
    film(id,r){let s=`<rect width="400" height="400" fill="#FCE4D6"/><g transform="rotate(-8 200 200)"><rect x="-40" y="120" width="480" height="160" fill="#1c1a1e"/>`;
      for(let i=0;i<24;i++)s+=`<rect x="${-36+i*20}" y="128" width="10" height="12" rx="2" fill="#FCE4D6"/><rect x="${-36+i*20}" y="260" width="10" height="12" rx="2" fill="#FCE4D6"/>`;
      ['pink','peach','yellow','aqua'].forEach((t,i)=>{const x=-10+i*112;s+=`<rect x="${x}" y="150" width="100" height="100" fill="${P[t][1]}"/><circle cx="${x+50}" cy="200" r="30" fill="${P[t][0]}" filter="url(#s${id})"/>`});
      return s+`</g>`},
    sketch(id,r){let s=`<rect width="400" height="400" fill="#fbf8f4"/>`;for(let i=0;i<14;i++)s+=`<line x1="0" y1="${30+i*28}" x2="400" y2="${30+i*28}" stroke="#A99AE8" stroke-opacity=".18"/>`;
      ['#F49ABF','#A99AE8','#F5A47E'].forEach((c,k)=>{let d=`M${60+k*20} ${120+k*70}`;for(let i=0;i<9;i++)d+=` q ${f(20+r()*20)} ${f(-40+r()*80)} ${f(30+r()*10)} ${f(-10+r()*20)}`;s+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="${5-k}" stroke-linecap="round" opacity=".85"/>`});
      return s+jelly(id,300,300,34,'pink')+`<rect x="40" y="320" width="170" height="10" rx="5" fill="#F5D98A" transform="rotate(-20 125 325)"/>`},
    trail(id,r){return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f4f6"/><stop offset="1" stop-color="#f2f8ea"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>
      <polygon points="-20,320 120,120 240,320" fill="#9ed6df"/><polygon points="120,330 270,90 420,330" fill="#7fc3cf"/><polygon points="270,90 300,140 285,150 262,130 240,142" fill="#fff" opacity=".9"/>
      <path d="M0 300 Q200 250 400 300 V400 H0z" fill="#9DCB72"/><path d="M40 400 Q160 340 200 310 T330 260" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>${jelly(id,330,255,16,'lime')}`},
    playlist(id,r){let s=mesh(id,400,400,['#A99AE8','#F5D98A','#F49ABF'],'#f4efe6',r,4);
      for(let i=0;i<5;i++){const y=70+i*58,t=['lav','yellow','pink','aqua','lime'][i];s+=`<rect x="50" y="${y}" width="300" height="44" rx="22" fill="#fff" opacity=".7"/>${jelly(id,74,y+22,15,t,{shadow:false})}<rect x="100" y="${y+15}" width="${f(120+r()*90)}" height="6" rx="3" fill="#141416" opacity=".55"/><rect x="100" y="${y+26}" width="${f(60+r()*40)}" height="5" rx="2.5" fill="#141416" opacity=".22"/>`}
      return s},
    word(id,r,t,w){return mesh(id,400,400,[P[t][0],P[t][1],'#fff'],P[t][1],r,4)+jelly(id,300,110,38,t)+jelly(id,90,320,18,t)+`<text x="200" y="232" text-anchor="middle" font-family="'Noto Sans KR',Inter,sans-serif" font-weight="300" font-size="92" fill="#141416" letter-spacing="-4">${w}</text>`}
  };
  function scene(key,seed){
    const id=++uid,r=rng(key+seed);const [k,a,b]=key.split(':');
    return open(400,400,id)+SC[k](id,r,a,b)+'</svg>';
  }

  /* ---------- posters for content (400x500) ---------- */
  function poster(it){
    const id=++uid,r=rng(it.id),[t1,t2]=[it.tags[0],it.tags[1]||it.tags[0]],A=P[t1],B=P[t2];
    const n=it.id.toUpperCase();let s=open(400,500,id);
    if(it.cat==='movie'){
      s+=mesh(id,400,500,[A[0],B[0],A[1]],A[1],r,5);
      s+=jelly(id,f(170+r()*60),f(210+r()*30),f(92+r()*20),t1,{sx:1.08,sy:.9,rot:f(r()*40-20)});
      s+=jelly(id,f(80+r()*240),f(90+r()*40),f(22+r()*14),t2,{rot:30});
      s+=`<rect width="400" height="34" fill="#141416" opacity=".9"/><rect y="466" width="400" height="34" fill="#141416" opacity=".9"/>`;
      s+=txt(20,488,'FILM · '+(it.x&&it.x[1]?it.x[1][1]:''),10,'#fff','letter-spacing="2"')+txt(380,488,'● REC',10,'#F49ABF','text-anchor="end" letter-spacing="2"');
    }else if(it.cat==='music'){
      s+=mesh(id,400,500,[A[0],B[0]],B[1],r,4);
      s+=vinyl(id,250,230,128,t2);
      s+=`<rect x="40" y="110" width="240" height="240" fill="${A[0]}"/>`;
      s+=`<rect x="40" y="110" width="240" height="240" fill="${A[1]}" opacity=".4"/>`+jelly(id,160,225,62,t1,{shadow:false});
      s+=txt(56,138,'SIDE A',10,'#141416','letter-spacing="2" opacity=".7"')+txt(56,336,`${it.x?it.x[1][1].split(' ')[0]:''} TRACKS`,10,'#141416','letter-spacing="2" opacity=".7"');
      s+=txt(40,430,'STONES MIXTAPE',10,'#141416','letter-spacing="3" opacity=".6"')+`<rect x="40" y="444" width="${f(120+r()*120)}" height="3" rx="1.5" fill="#141416" opacity=".5"/>`;
    }else if(it.cat==='exhibit'){
      s+=`<rect width="400" height="500" fill="#f5f4f2"/>`;
      s+=`<rect x="44" y="44" width="312" height="312" fill="${A[1]}"/>`;
      const cid='cp'+id;s+=`<defs><clipPath id="${cid}"><rect x="44" y="44" width="312" height="312"/></clipPath></defs><g clip-path="url(#${cid})">${mesh(id,400,400,[A[0],B[0],B[1]],'transparent',r,4)}${jelly(id,f(170+r()*60),f(190+r()*20),f(70+r()*20),t2,{sy:.88,rot:f(r()*30)})}</g>`;
      s+=txt(44,400,'EXHIBITION',11,'#141416','letter-spacing="3"')+txt(356,400,n,11,'#141416','text-anchor="end" letter-spacing="2"');
      s+=`<text x="44" y="458" font-family="Inter,sans-serif" font-weight="200" font-size="46" fill="#141416" letter-spacing="-2">Vol.${String(parseInt(it.id.slice(1))).padStart(2,'0')}</text>`;
      s+=`<circle cx="346" cy="446" r="10" fill="${A[0]}"/><circle cx="324" cy="446" r="10" fill="${B[0]}"/>`;
    }else{
      s+=mesh(id,400,500,[A[0],B[0],'#fff'],A[1],r,5);
      s+=`<ellipse cx="200" cy="430" rx="150" ry="18" fill="${A[2]}" opacity=".18" filter="url(#m${id})"/>`;
      s+=jelly(id,200,360,f(84+r()*10),t1,{sx:1.25,sy:.72,rot:f(r()*10-5)});
      s+=jelly(id,f(190+r()*20),250,f(58+r()*8),t2,{sx:1.2,sy:.78,rot:f(r()*16-8)});
      s+=jelly(id,f(200+r()*20),165,f(32+r()*8),t1,{sx:1.15,sy:.82,rot:f(r()*20-10)});
      s+=`<rect x="24" y="24" width="${f(96)}" height="26" rx="13" fill="#fff" opacity=".85"/>`+txt(40,41,'ONE · DAY',10,'#141416','letter-spacing="2"');
      s+=txt(376,41,n,10,'#141416','text-anchor="end" letter-spacing="2" opacity=".6"');
    }
    return s+'</svg>';
  }

  /* ---------- type stone (square) ---------- */
  function stone(t,o={}){
    const id=++uid,r=rng(t+(o.seed||'')),c=P[t];let s=open(400,400,id);
    if(o.bg!==false)s+=mesh(id,400,400,[c[0],c[1],'#fff'],o.bgc||'#fafafb',r,4);
    s+=jelly(id,200,205,o.big||118,t,{sx:1.12,sy:.9,rot:o.rot??-12});
    if(o.companion!==false){s+=jelly(id,322,96,26,o.t2||t,{rot:20});s+=jelly(id,86,318,16,o.t3||o.t2||t)}
    return s+'</svg>';
  }
  function avatar(t){const id=++uid;return open(100,100,id)+`<rect width="100" height="100" fill="${P[t][1]}"/>`+jelly(id,50,52,34,t,{shadow:false,sx:1.05,sy:.95})+'</svg>'}
  function hero(){ /* static fallback for the 3D stage */
    const id=++uid,r=rng('hero');let s=open(600,600,id);
    [[330,300,150,'pink',-10],[170,170,72,'aqua',20],[150,420,90,'lime',-20],[480,470,58,'yellow',10],[490,150,66,'lav',30],[300,520,40,'peach',0]].forEach(([x,y,k,t,rot])=>s+=jelly(id,x,y,k,t,{sx:1.12,sy:.88,rot}));
    return s+'</svg>';
  }
  function abstract(seed,t1='lav',t2='aqua'){const id=++uid,r=rng(seed);return open(400,400,id)+mesh(id,400,400,[P[t1][0],P[t2][0],P[t1][1]],P[t2][1],r,5)+'</svg>'}
  function pebble(t,seed=''){const id=++uid,r=rng(t+seed);return open(100,100,id)+jelly(id,50,46,32,t,{sx:f(1+r()*.22),sy:f(.82+r()*.12),rot:f(r()*70-35)})+'</svg>'}
  function cover(seed,ts){
    const id=++uid,r=rng('cv'+seed),W=1200,H=380;let s=open(W,H,id)+mesh(id,W,H,ts.map(t=>P[t][0]),P[ts[0]][1],r,6);
    for(let i=0;i<6;i++){const t1=ts[i%ts.length],t2=ts[(i+1)%ts.length],g='cg'+(++uid),y0=40+r()*(H-80),amp=70+r()*120,sw=f(46+r()*90);
      const d=`M-120 ${f(y0)} C ${f(180+r()*200)} ${f(y0-amp)}, ${f(480+r()*200)} ${f(y0+amp)}, ${f(780+r()*120)} ${f(y0-amp*.4)} S ${f(1140)} ${f(y0+amp*.7)}, 1360 ${f(y0-amp*.2)}`;
      s+=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${P[t1][2]}"/><stop offset=".45" stop-color="${P[t1][0]}"/><stop offset=".8" stop-color="${P[t2][0]}"/><stop offset="1" stop-color="${P[t2][1]}"/></linearGradient></defs>
        <path d="${d}" stroke="${P[t1][2]}" stroke-opacity=".28" stroke-width="${sw}" fill="none" transform="translate(0 20)" filter="url(#m${id})"/>
        <path d="${d}" stroke="url(#${g})" stroke-width="${sw}" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="#fff" stroke-opacity=".6" stroke-width="${f(sw*.1)}" fill="none" stroke-linecap="round" transform="translate(0 -${f(sw*.27)})" filter="url(#t${id})"/>`}
    return s+'</svg>';
  }
  return{P,scene,poster,stone,avatar,hero,abstract,jelly,pebble,cover,rng};
})();
