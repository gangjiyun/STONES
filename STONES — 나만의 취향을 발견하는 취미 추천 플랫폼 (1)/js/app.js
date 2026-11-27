/* ================= STONES · app ================= */
(()=>{
/* ---------- state ---------- */
const LS={get(k,d){try{const v=localStorage.getItem('stones2_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('stones2_'+k,JSON.stringify(v))}catch(e){}}};
const S={
  saved:LS.get('saved',[]), result:LS.get('result',null), history:LS.get('history',[]),
  posts:LS.get('posts',null)||JSON.parse(JSON.stringify(SEED_POSTS)),
  liked:LS.get('liked',[]), likedC:LS.get('likedC',[]), follows:LS.get('follows',['하늘조각']),
  ratings:LS.get('ratings',{}),
  me:LS.get('me',{nick:'나의스톤',bio:'STONES에서 나만의 취향 조각을 모으는 중.',av:null}),
  notify:LS.get('notify',{rec:true,comm:true,news:false}),
  test:{step:-1,answers:[],loading:false},
  exTab:'foryou',exSort:'match',exQ:'',commCat:'all',commSort:'new',mpTab:'taste',savedCat:'all'
};
const persist=()=>['saved','result','history','posts','liked','likedC','follows','ratings','me','notify'].forEach(k=>LS.set(k,S[k]));

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ARR='<span class="arr">→</span>';
const IC={
  save:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" stroke-linejoin="round"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" stroke-linejoin="round"/></svg>',
  cmt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4.5 5.5h15v10h-9l-4.5 3.5v-3.5h-1.5z" stroke-linejoin="round"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 15V4m0 0l-4 4m4-4l4 4M5 13v6h14v-6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const ago=ts=>{const m=(Date.now()-ts)/6e4;if(m<1)return'방금';if(m<60)return Math.floor(m)+'분 전';if(m<1440)return Math.floor(m/60)+'시간 전';return Math.floor(m/1440)+'일 전'};
const fmt=n=>n>=1000?(n/1000).toFixed(1)+'k':n;
function toast(msg){const t=$('#toast');t.querySelector('span').textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2300)}
const isSaved=id=>S.saved.includes(id);
const saveBtn=(id,cls='icon-btn')=>`<button class="${cls} ${isSaved(id)?'saved':''}" data-act="save" data-id="${id}" aria-label="저장">${IC.save}${cls.includes('pill')?`<span>${isSaved(id)?'저장됨':'저장하기'}</span>`:''}</button>`;
const userOf=name=>name===S.me.nick?{type:S.me.av||(S.result?S.result.top:'pink'),bio:S.me.bio,followers:S.follows.length*3+12}:(SEED_USERS[name]||{type:'aqua',bio:'',followers:0});
const avatar=(name,cls='av')=>`<div class="${cls}">${ART.avatar(userOf(name).type)}</div>`;
const artBox=(html,cls='',inner='')=>`<div class="art ${cls}">${html}${inner}</div>`;
const myPosts=()=>S.posts.filter(p=>p.author===S.me.nick);

/* ---------- scoring ---------- */
function computeResult(answers){
  const sc=Object.fromEntries(TKEYS.map(k=>[k,1]));
  answers.forEach((a,i)=>{const w=Q[i].o[a].w;for(const k in w)sc[k]+=w[k]});
  const tot=Object.values(sc).reduce((a,b)=>a+b,0),pct={};
  TKEYS.forEach(k=>pct[k]=Math.round(sc[k]/tot*100));
  const order=[...TKEYS].sort((a,b)=>sc[b]-sc[a]);
  const d=new Date();
  return{top:order[0],second:order[1],order,pct,answers:[...answers],date:`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`};
}
const scoreItem=(it,r)=>r?(r.pct[it.tags[0]]||0)+(it.tags[1]?(r.pct[it.tags[1]]||0)*.6:0):0;
function matchPct(it,r=S.result){
  if(!r)return null;const sc=ITEMS.map(i=>scoreItem(i,r)),mx=Math.max(...sc),mn=Math.min(...sc);
  return Math.round(58+39*(scoreItem(it,r)-mn)/((mx-mn)||1));
}
const reasonKw=(it,r=S.result)=>'#'+TYPES[r?(r.order.find(k=>it.tags.includes(k))):it.tags[0]].kw[0];
function ranked(r,cat){let l=ITEMS.filter(i=>!cat||i.cat===cat);return r?[...l].sort((a,b)=>scoreItem(b,r)-scoreItem(a,r)):[...l].sort((a,b)=>b.saves-a.saves)}

/* ---------- components ---------- */
function card(it){
  const m=matchPct(it);
  return `<article class="card" data-go="item-${it.id}">
    ${artBox(ART.poster(it),'',`<span class="ctag">${CATS[it.cat]}</span>${m?`<span class="match"><span class="dot" style="background:var(--iri)"></span>취향 일치 ${m}%</span>`:''}`)}
    ${saveBtn(it.id)}
    <h5>${esc(it.t)}</h5><div class="meta">${esc(it.meta)} · ♡ ${fmt(it.saves+(isSaved(it.id)?1:0))}</div>
    <p class="d">${esc(it.d)}</p>
    <div class="reason"><b>${reasonKw(it)}</b><span>${esc(it.why)}</span></div>
  </article>`;
}
function postCard(p,full=false){
  const it=p.item?ITEM[p.item]:null,u=userOf(p.author),liked=S.liked.includes(p.id),mine=p.author===S.me.nick;
  return `<article class="post">
    <div class="ph"><a href="#user-${encodeURIComponent(p.author)}">${avatar(p.author)}</a>
      <div class="who"><a href="#user-${encodeURIComponent(p.author)}">${esc(p.author)}</a><small>${TYPES[u.type].name} · ${CATS[p.cat]} · ${ago(p.ts)}</small></div>
      ${mine?`<button class="more-btn" data-act="del-post" data-id="${p.id}">삭제</button>`:(p.author in SEED_USERS?`<button class="follow ${S.follows.includes(p.author)?'on':''}" style="margin-left:auto" data-act="follow" data-u="${esc(p.author)}">${S.follows.includes(p.author)?'팔로잉':'팔로우'}</button>`:'')}</div>
    <p class="txt" ${full?'':`data-go="post-${p.id}"`}>${esc(p.text)}</p>
    ${p.img?`<div class="pimg"><img src="${p.img}" alt=""></div>`:''}
    ${it?`<div class="attach" data-go="item-${it.id}">${artBox(ART.poster(it))}<div><b>${esc(it.t)}</b><small>${esc(it.meta)}</small></div></div>`:''}
    <div class="pa">
      <button class="${liked?'liked':''}" data-act="like" data-id="${p.id}">${IC.heart}<span>${p.likes+(liked?1:0)}</span></button>
      <button data-go="post-${p.id}">${IC.cmt}<span>${p.comments.length}</span></button>
      <button class="sp" data-act="copy" data-text="STONES 커뮤니티 · ${esc(p.author)}: ${esc(p.text.slice(0,40))}…">${IC.share}</button>
    </div></article>`;
}
const stage3d=(cfg,fallback,cls='',style='')=>`<div class="stage3d ${cls}" style="${style}" data-3d='${JSON.stringify(cfg)}'><div class="fallback">${fallback}</div></div>`;
const emptyBox=(t,title,body,btn)=>`<div class="empty">${artBox(ART.stone(t,{bg:false,companion:false,big:130}))}<h3 class="h3">${title}</h3>${body?`<p class="body">${body}</p>`:''}${btn||''}</div>`;

/* =================== PAGES =================== */
function pHome(){
  const pop=[...ITEMS].sort((a,b)=>b.saves-a.saves).slice(0,7).map(card).join('');
  const kws=['PLAYFUL','취향은 조각이다','IRIDESCENT','당신만의 스톤','GLOSSY','새로운 취미 발견','OPAL','You are more than what you like'];
  const mq=[...kws,...kws].map((k,i)=>`<span>${k}</span><i class="orb-i" style="background:radial-gradient(circle at 35% 30%,#fff,${Object.values(ART.P)[i%6][0]} 55%,${Object.values(ART.P)[i%6][2]})"></i>`).join('');
  const voices=[...S.posts].sort((a,b)=>b.likes-a.likes).slice(0,3);
  return `
  <section class="wrap hero">
    ${stage3d({mode:'hero'},ART.hero(),'hero-3d')}
    <div class="copy fade">
      <h1 class="display">You are more<br>than what you like.</h1>
      <p class="sub">당신이 좋아하는 것 너머에 숨겨진 취향을 발견해 보세요.</p>
    </div>
    <div class="cta-row fade">
      <p class="note">8개의 감각적인 질문으로 당신만의 취향 스톤을 찾고, 생각지 못한 취미까지 추천받아요.</p>
      <a href="#test" class="pill" data-act="fresh">Discover My Taste</a>
    </div>
    <div class="scroll-hint">SCROLL ↓</div>
  </section>

  <div class="marquee"><div class="track">${mq}</div></div>

  <section class="block wrap">
    <p class="eyebrow rv">About STONES</p>
    <p class="manifesto rv d1" style="margin-top:34px">같은 영화를 좋아해도 <em>좋아하는 이유</em>는 모두 달라요. STONES는 그 이유를 읽고, 서로 다른 모양의 <span class="pebble" style="background:radial-gradient(circle at 35% 30%,#fff,#F49ABF 55%,#E0679A)"></span>취향 조각을 찾아 <em>아직 만나지 못한 경험</em>까지 이어드려요.</p>
    <div class="mani-foot rv d2">
      <div><b>8</b><p class="body">감각으로 답하는 질문. 성격 검사처럼 딱딱하지 않아요.</p></div>
      <div><b>6</b><p class="body">당신을 이루는 취향 조각. 하나의 유형이 아니라 비율로 봐요.</p></div>
      <div><b>${ITEMS.length}</b><p class="body">영화·음악·전시·오프라인 취미까지, 이유와 함께 추천해요.</p></div>
    </div>
  </section>

  <section class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Six Stones</p><h2 class="h2" style="margin-top:18px">당신은 어떤 스톤일까요?</h2></div><p class="body" style="max-width:360px">각각의 스톤은 사람마다 다른 취향의 조각을 상징해요. 대부분의 사람은 두세 개의 조각이 섞여 있어요.</p></div>
    <div class="stone-gallery">${TKEYS.map((k,i)=>{const T=TYPES[k];return `<div class="sg rv d${i%3}" data-act="type-modal" data-t="${k}" style="background:linear-gradient(160deg,${T.c[1]},#fff 70%)">
      <span class="idx">0${i+1}</span>${artBox(ART.stone(k,{bg:false,big:96,t2:TKEYS[(i+2)%6],t3:TKEYS[(i+4)%6]}))}
      <div class="info"><h4>${T.name}</h4><p>${T.ko} · ${T.kw.slice(0,3).map(w=>'#'+w).join(' ')}</p><p class="more">${T.line}</p></div></div>`}).join('')}</div>
  </section>

  <section class="block wrap">
    <div class="how">
      <div class="sticky rv"><p class="eyebrow">How it works</p><h2 class="h2" style="margin:18px 0 24px">고르고, 발견하고,<br>떠나보세요.</h2><p class="body" style="max-width:400px">테스트부터 추천까지 3분이면 충분해요. 결과는 마이페이지에 남아서 언제든 다시 꺼내볼 수 있어요.</p><a href="#test" class="pill" style="margin-top:34px" data-act="fresh">지금 시작하기 ${ARR}</a></div>
      <div class="how-steps">
        <div class="how-step rv"><div><span class="n">01 — TASTE TEST</span><h4>장면을 고르세요</h4><p class="body">끌리는 장면, 공간, 소리를 고르면 돼요. 정답은 없어요.</p></div>
          <div class="mock"><div class="q">가장 오래 머물고 싶은 공간은?</div><div class="g">${['records','gallery','rooftop','greenhouse'].map((s,i)=>`<div class="art ${i===1?'sel':''}">${ART.scene(s,'m')}</div>`).join('')}</div></div></div>
        <div class="how-step rv"><div><span class="n">02 — MY TASTE</span><h4>스톤을 확인하세요</h4><p class="body">대표 스톤과 키워드, 여섯 조각의 비율을 한눈에 보여드려요.</p></div>
          <div class="mock"><div class="q">Ripple Stone · 고요한 관찰자</div>${[['aqua',31],['lav',22],['peach',16]].map(([t,p])=>`<div class="row"><span>${TYPES[t].ko}</span><span>${p}%</span></div><div class="bar"><i style="width:${p*2.6}%;background:${ART.P[t][0]}"></i></div>`).join('')}</div></div>
        <div class="how-step rv"><div><span class="n">03 — EXPLORE</span><h4>새로운 조각을 만나요</h4><p class="body">‘왜 나에게 추천했는지’와 함께, 평소라면 몰랐을 취미까지.</p></div>
          <div class="mock"><div class="art" style="aspect-ratio:4/3;border-radius:12px">${ART.poster(ITEM.e2)}</div><div class="q" style="margin:10px 0 4px">조용한 방: 미니멀리즘 사진전</div><div class="row"><span class="iri-text" style="font-weight:600">#고요</span><span>취향 일치 96%</span></div></div></div>
      </div>
    </div>
  </section>

  <section class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Popular now</p><h2 class="h2" style="margin-top:18px">요즘 많이 저장한 조각들</h2></div><a href="#explore" class="pill sm ghost" data-act="extab" data-tab="all">전체 보기 ${ARR}</a></div>
    <div class="hscroll">${pop}</div>
  </section>

  <section class="block wrap" style="padding-bottom:0">
    <div class="sec-head rv"><div><p class="eyebrow">Stoners say</p><h2 class="h2" style="margin-top:18px">다른 스톤들의 기록</h2></div><a href="#community" class="pill sm ghost">커뮤니티 ${ARR}</a></div>
    <div class="voices">${voices.map((p,i)=>`<div class="voice rv d${i}" data-go="post-${p.id}"><div class="ph">${avatar(p.author)}<div class="who">${esc(p.author)}<small>${TYPES[userOf(p.author).type].name}</small></div></div><p>${esc(p.text)}</p><span class="mute" style="font-size:13px">♥ ${p.likes} · 댓글 ${p.comments.length}</span></div>`).join('')}</div>
  </section>

  <section class="wrap" style="margin-top:clamp(100px,12vw,160px)">
    <div class="band rv"><div class="bg"></div><div class="veil"></div>
      <p class="eyebrow" style="color:rgba(255,255,255,.9)">3 minutes · 8 questions</p>
      <h2 class="h2" style="margin:20px 0 40px;max-width:640px">당신의 스톤은<br>어떤 빛을 띠고 있을까요?</h2>
      <a href="#test" class="pill white" data-act="fresh">테스트 시작하기 ${ARR}</a>
    </div>
  </section>`;
}

function pTest(){
  const T=S.test;
  if(T.loading)return `<section class="wrap test-shell"><div class="loading"><div class="photo-blob swirl"></div><p class="msg" id="lmsg">선택한 장면들을 모으는 중…</p><div class="dots"><i class="on"></i><i></i><i></i></div></div></section>`;
  if(T.step<0)return `<section class="wrap test-shell"><div class="test-intro fade">
      <div>
        <p class="eyebrow">Taste Test</p>
        <h1 class="display" style="margin-top:24px">Find your<br>stone.</h1>
        <p class="sub" style="margin-top:26px">정답은 없어요. 가장 먼저 마음이 가는 쪽을 골라주세요.</p>
        <div class="meta-row"><div><b>8</b>개의 질문</div><div><b>3</b>분 소요</div><div><b>6</b>가지 스톤</div></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="pill" data-act="test-begin">시작하기 ${ARR}</button>${S.result?`<a href="#result" class="pill ghost">이전 결과 보기</a>`:''}</div>
      </div>
      ${stage3d({mode:'intro'},ART.stone('lav',{bg:false,t2:'peach',t3:'aqua'}))}
    </div></section>`;
  const q=Q[T.step],sel=T.answers[T.step],n=Q.length;
  return `<section class="wrap test-shell">
    <div class="progress"><button class="back" style="margin:0" data-act="test-exit">✕ 나가기</button><div class="bar"><i style="width:${(T.step+(sel!=null?1:0))/n*100}%"></i></div><span class="count">${String(T.step+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}</span></div>
    <p class="qnum">QUESTION ${String(T.step+1).padStart(2,'0')}</p>
    <h2 class="qtitle">${esc(q.q)}</h2>
    <div class="opts">${q.o.map((o,i)=>`<button class="opt ${sel===i?'sel':''}" data-act="pick" data-i="${i}"><span class="letter">${'ABCD'[i]}</span>${artBox(ART.scene(o.s,T.step))}<span class="lbl"><span>${esc(o.t)}</span><span class="ck"></span></span></button>`).join('')}</div>
    <div class="test-nav">
      <button class="pill sm ghost" data-act="test-prev" ${T.step===0?'disabled':''}>← 이전</button>
      <span class="kbd">키보드 1–4로 고르고 Enter로 넘어가요</span>
      <button class="pill sm ${T.step===n-1?'ink':''}" data-act="test-next" ${sel==null?'disabled':''}>${T.step===n-1?'결과 보기':'다음'} ${ARR}</button>
    </div></section>`;
}

function radar(r){
  const cx=200,cy=200,R=150,ang=i=>-Math.PI/2+i*Math.PI*2/6,pt=(i,v)=>[cx+Math.cos(ang(i))*R*v,cy+Math.sin(ang(i))*R*v];
  const mx=Math.max(...TKEYS.map(k=>r.pct[k]));
  let s=`<svg viewBox="-40 -30 480 460"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F49ABF" stop-opacity=".75"/><stop offset=".5" stop-color="#A99AE8" stop-opacity=".6"/><stop offset="1" stop-color="#54C9DC" stop-opacity=".7"/></linearGradient><filter id="rb"><feGaussianBlur stdDeviation="14"/></filter></defs>`;
  [.25,.5,.75,1].forEach(v=>s+=`<polygon points="${TKEYS.map((_,i)=>pt(i,v).join(',')).join(' ')}" fill="none" stroke="#e2e2e8"/>`);
  TKEYS.forEach((_,i)=>s+=`<line x1="${cx}" y1="${cy}" x2="${pt(i,1)[0]}" y2="${pt(i,1)[1]}" stroke="#e2e2e8"/>`);
  const poly=TKEYS.map((k,i)=>pt(i,.15+.85*r.pct[k]/mx).join(',')).join(' ');
  s+=`<polygon points="${poly}" fill="url(#rg)" filter="url(#rb)" opacity=".7"/><polygon class="poly" points="${poly}" fill="url(#rg)" stroke="#fff" stroke-width="2"/>`;
  TKEYS.forEach((k,i)=>{const [x,y]=pt(i,.15+.85*r.pct[k]/mx),[lx,ly]=pt(i,1.2);
    s+=`<circle cx="${x}" cy="${y}" r="7" fill="${ART.P[k][0]}" stroke="#fff" stroke-width="3"/><text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-family="Inter,'Noto Sans KR'" fill="#3b3b42">${TYPES[k].ko}</text><text x="${lx}" y="${ly+18}" text-anchor="middle" font-size="12" fill="#8a8a92" font-family="Inter">${r.pct[k]}%</text>`});
  return s+'</svg>';
}
function pResult(){
  const r=S.result;
  if(!r)return `<section class="wrap" style="padding-top:70px">${emptyBox('lav','아직 발견한 스톤이 없어요','취향 테스트를 하면 이곳에 당신만의 결과가 생겨요.',`<a href="#test" class="pill" data-act="fresh">테스트 시작하기 ${ARR}</a>`)}</section>`;
  const T=TYPES[r.top],T2=TYPES[r.second],low=r.order[5],TL=TYPES[low];
  const grad=`linear-gradient(100deg,${T.c[0]},${T2.c[0]})`;
  const a1=Q[0].o[r.answers[0]].t,a2=Q[1].o[r.answers[1]].t,a4=Q[3].o[r.answers[3]].t;
  const doer=r.pct.lime+r.pct.peach+r.pct.yellow>50;
  return `
  <section class="wrap r-hero" style="--grad:${grad}">
    <div class="fade">
      <p class="eyebrow">Your stone · ${r.date}</p>
      <h1 class="type-en" style="margin-top:22px">${T.name.split(' ')[0]}<br>Stone</h1>
      <p class="type-ko"><span class="dot" style="width:12px;height:12px;background:${T.c[0]}"></span>${T.ko} <span class="with">with ${T2.ko} ${r.pct[r.second]}%</span></p>
      <p class="r-line">${T.line}</p>
      <div class="kws">${[...T.kw.slice(0,3),T2.kw[0],T2.kw[1]].map(k=>`<span class="kw">#${k}</span>`).join('')}</div>
      <div class="r-actions"><a href="#explore" class="pill ink" data-act="extab" data-tab="foryou">맞춤 추천 보러가기 ${ARR}</a><button class="pill ghost" data-act="share-card">결과 카드 공유</button><button class="pill ghost" data-act="retake">다시 하기</button></div>
    </div>
    <div>${stage3d({mode:'single',types:[r.top,r.second,r.order[2]],drag:true,seed:TKEYS.indexOf(r.top)},ART.stone(r.top,{bg:false,t2:r.second,t3:r.order[2]}))}<p class="drag-hint">DRAG TO ROTATE YOUR STONE</p></div>
  </section>

  <section class="block wrap">
    <div class="compose">
      <div class="radar rv">${radar(r)}</div>
      <div class="rv d1">
        <p class="eyebrow">Taste map</p>
        <h2 class="h2" style="margin:18px 0 36px">당신을 이루는<br>여섯 개의 조각</h2>
        <div class="bars">${r.order.map(k=>`<div class="brow"><span class="nm"><span class="dot" style="background:${TYPES[k].c[0]}"></span>${TYPES[k].ko}</span><span class="tr"><i data-w="${r.pct[k]}" style="background:linear-gradient(90deg,${TYPES[k].c[1]},${TYPES[k].c[0]})"></i></span><span class="pc">${r.pct[k]}%</span></div>`).join('')}</div>
      </div>
    </div>
    <div class="feats">
      <div class="feat rv"><span class="n">01 · 대표 조각</span><h4>${T.trait[0]}</h4><p class="body">${T.trait[1]} ${r.pct[r.top]}%로 가장 큰 조각이에요.</p></div>
      <div class="feat rv d1"><span class="n">02 · 섞여 있는 결</span><h4>${T2.ko}의 결이 ${r.pct[r.second]}% 섞여 있어요</h4><p class="body">${T2.mix}. 그래서 ${T.kw[0]}에만 머무르지 않고 ${T2.kw[0]}·${T2.kw[1]}의 경험에도 쉽게 마음이 열려요.</p></div>
      <div class="feat rv d2"><span class="n">03 · 당신의 선택</span><h4>‘${esc(a1)}’를 골랐어요</h4><p class="body">‘${esc(a2)}’에 오래 머물고, 쉬는 날엔 ‘${esc(a4)}’를 고른 당신은 ${doer?'보는 것보다 직접 겪어보는 쪽':'직접 하기보다 느끼고 바라보는 쪽'}으로 기울어 있어요.</p></div>
    </div>
    <div class="pair">
      <div class="pair-card rv" data-act="type-modal" data-t="${r.second}">${artBox(ART.stone(r.second,{bg:false,companion:false,big:140}))}<div><small>Best match</small><h5>${T2.name}</h5><p class="body">취향이 잘 통하는 스톤. 함께 전시를 보면 대화가 끊이지 않을 거예요.</p></div></div>
      <div class="pair-card rv d1" data-act="type-modal" data-t="${low}">${artBox(ART.stone(low,{bg:false,companion:false,big:140}))}<div><small>Hidden piece · ${r.pct[low]}%</small><h5>${TL.name}</h5><p class="body">가장 작은 조각이지만, 키워보면 의외의 즐거움을 줄 스톤이에요.</p></div></div>
    </div>
  </section>

  <section class="wrap">
    <div class="sec-head rv" style="margin-bottom:40px"><div><p class="eyebrow">For your stone</p><h2 class="h2" style="margin-top:18px">지금 바로 닿을 조각들</h2></div><a href="#explore" class="pill sm" data-act="extab" data-tab="foryou">맞춤 추천 전체 보기 ${ARR}</a></div>
    <div class="grid">${ranked(r).slice(0,4).map(card).join('')}</div>
  </section>`;
}

function pExplore(){
  const r=S.result,tab=S.exTab,q=S.exQ.trim().toLowerCase();
  const cnt=c=>ITEMS.filter(i=>!c||i.cat===c).length;
  const tabs=[['foryou','For You'],['all','전체',cnt()],['movie','영화',cnt('movie')],['music','음악',cnt('music')],['exhibit','전시',cnt('exhibit')],['hobby','오프라인 취미',cnt('hobby')]];
  let body='';
  if(tab==='foryou'&&!q){
    const list=ranked(r),top=list[0],hobbies=ranked(r,'hobby').slice(0,4);
    const low=r?[r.order[4],r.order[5]]:['aqua','lime'];
    const disc=ITEMS.filter(i=>low.includes(i.tags[0])).slice(0,4);
    body=`
    <div class="ex-sec first"><div class="feature-card rv" data-go="item-${top.id}">
        ${artBox(ART.poster(top))}
        <div class="fc-body">
          <p class="eyebrow">${r?`Top pick for ${TYPES[r.top].name}`:'Most saved this week'}</p>
          <h3 class="h2" style="font-size:clamp(32px,3.4vw,50px)">${esc(top.t)}</h3>
          <p class="body">${esc(top.d)}</p>
          <div class="reason"><b>${r?`일치 ${matchPct(top)}%`:'WHY'}</b><span>${esc(top.why)}</span></div>
          <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap"><span class="pill sm ink">자세히 보기 ${ARR}</span>${saveBtn(top.id,'pill sm ghost')}</div>
        </div></div></div>
    <div class="ex-sec"><div class="sec-head rv"><div><p class="eyebrow">For you</p><h3 class="h3" style="margin-top:12px">나에게 맞는 추천</h3></div></div><div class="grid">${list.slice(1,9).map(card).join('')}</div></div>
    <div class="ex-sec"><div class="sec-head rv"><div><p class="eyebrow">Hobbies</p><h3 class="h3" style="margin-top:12px">이번 주말, 해볼 만한 취미</h3></div><button class="pill sm ghost" data-act="extab" data-tab="hobby">취미 전체 ${ARR}</button></div><div class="grid">${hobbies.map(card).join('')}</div></div>
    <div class="ex-sec"><div class="disc rv">${artBox(ART.stone(low[0],{bg:false,t2:low[1],big:110}))}
        <p class="eyebrow" style="color:rgba(255,255,255,.7)">New taste discovery</p>
        <h3 class="h2" style="margin:16px 0 14px;font-size:clamp(30px,3.6vw,52px)">평소라면 고르지 않았을,<br>하지만 의외로 잘 맞을 조각</h3>
        <p style="opacity:.75;max-width:520px;line-height:1.75">${r?`당신 안에 작게 숨어 있는 ${TYPES[low[0]].ko}(${r.pct[low[0]]}%)·${TYPES[low[1]].ko}(${r.pct[low[1]]}%) 조각을 키워볼 수 있는 경험이에요.`:'익숙한 취향 바깥의 조각들을 골라봤어요.'}</p>
        <div class="grid">${disc.map(card).join('')}</div></div></div>
    <div class="ex-sec"><div class="sec-head rv"><div><p class="eyebrow">By stone</p><h3 class="h3" style="margin-top:12px">다른 스톤들은 이걸 좋아해요</h3></div></div>
      <div class="tabs" style="margin-bottom:26px">${TKEYS.map(k=>`<button class="chip" data-act="type-modal" data-t="${k}"><span class="dot" style="background:${TYPES[k].c[0]}"></span>${TYPES[k].name}</button>`).join('')}</div></div>`;
  }else{
    let list=ranked(r,(tab==='all'||tab==='foryou')?null:tab);
    if(q)list=list.filter(i=>(i.t+i.meta+i.d+i.why+i.tags.map(t=>TYPES[t].kw.join('')).join('')).toLowerCase().includes(q));
    if(S.exSort==='pop')list.sort((a,b)=>b.saves-a.saves);else if(S.exSort==='name')list.sort((a,b)=>a.t.localeCompare(b.t,'ko'));
    body=`<p class="result-count">${q?`‘${esc(S.exQ)}’ 검색 결과 `:''}${list.length}개의 조각</p>${list.length?`<div class="grid">${list.map(card).join('')}</div>`:emptyBox('aqua','찾는 조각이 없어요','다른 키워드로 검색해 보세요. 예: 몽환, 도자기, 재즈','')}`;
  }
  return `<section class="wrap">
    <div class="page-head fade"><div><p class="eyebrow">Explore</p><h1 class="display" style="margin-top:20px">${r?`Made for<br>${TYPES[r.top].name}.`:'Explore<br>new stones.'}</h1></div>
      <form class="search" data-form="exsearch">${IC.search}<input name="q" value="${esc(S.exQ)}" placeholder="영화, 취미, 키워드 검색" autocomplete="off"></form></div>
    ${r?'':`<div class="notice"><span>아직 취향 테스트를 하지 않았어요. 지금은 인기순으로 보여드리고 있어요.</span><a href="#test" class="pill sm ink" data-act="fresh">취향 테스트 하기 ${ARR}</a></div>`}
    <div class="toolbar"><div class="tabs">${tabs.map(([k,l,n])=>`<button class="chip ${tab===k&&!q?'on':''}" data-act="extab" data-tab="${k}">${l}${n?` <span class="n">${n}</span>`:''}</button>`).join('')}</div>
      ${tab!=='foryou'||q?`<select class="select" data-act-change="exsort"><option value="match" ${S.exSort==='match'?'selected':''}>${r?'취향 일치순':'추천순'}</option><option value="pop" ${S.exSort==='pop'?'selected':''}>인기순</option><option value="name" ${S.exSort==='name'?'selected':''}>이름순</option></select>`:''}</div>
    ${body}
  </section>`;
}

function pItem(id){
  const it=ITEM[id];if(!it)return pNotFound();
  const r=S.result,m=matchPct(it);
  const related=ITEMS.filter(i=>i.id!==id&&i.tags.some(t=>it.tags.includes(t))).sort((a,b)=>scoreItem(b,r)-scoreItem(a,r)).slice(0,4);
  const posts=S.posts.filter(p=>p.item===id),my=S.ratings[id]||0;
  return `<section class="wrap">
    <a href="#explore" class="back">← 추천으로 돌아가기</a>
    <div class="detail fade">
      ${artBox(ART.poster(it),'',`<span class="ctag" style="position:absolute;left:18px;top:18px;z-index:3;font-size:12px;background:rgba(255,255,255,.88);padding:7px 12px;border-radius:99px;font-weight:500">${CATS[it.cat]}</span>`)}
      <div style="display:flex;flex-direction:column;gap:26px">
        <div><p class="eyebrow">${CATS[it.cat]} · ♡ ${fmt(it.saves+(isSaved(id)?1:0))}</p><h1 class="h2" style="margin-top:16px">${esc(it.t)}</h1><p class="mute" style="margin-top:12px;font-size:14px">${esc(it.meta)}</p></div>
        <p class="body" style="font-size:17px">${esc(it.d)}</p>
        <div class="why-box"><h6>Why this for you</h6>
          ${m?`<p class="body" style="color:#2a2a30"><b style="font-weight:600">취향 일치 ${m}%</b> — 이 조각은 당신의 이런 결과 연결돼요.</p>
            ${it.tags.map(t=>`<div class="mbar"><span style="width:110px">${TYPES[t].ko}</span><span class="tr"><i style="width:${Math.min(100,r.pct[t]*2.6)}%;background:${TYPES[t].c[0]}"></i></span><span class="mute">${r.pct[t]}%</span></div>`).join('')}`:''}
          <p class="body" style="color:#2a2a30;margin-top:14px">${esc(it.why)}</p>
          <div class="kws" style="margin-top:16px">${it.tags.map(t=>TYPES[t].kw.slice(0,2).map(k=>`<span class="tag" style="background:#fff"><span class="dot" style="background:${TYPES[t].c[0]}"></span>#${k}</span>`).join('')).join('')}</div>
          ${m?'':`<a href="#test" class="pill sm" style="margin-top:18px" data-act="fresh">테스트하고 나와 맞는지 확인하기</a>`}
        </div>
        <dl class="dl">${(it.x||[]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}<dt>어울리는 스톤</dt><dd>${it.tags.map(t=>TYPES[t].name).join(', ')}</dd>
          <dt>내 평가</dt><dd><div class="stars">${[1,2,3,4,5].map(n=>`<button class="${n<=my?'on':''}" data-act="rate" data-id="${id}" data-n="${n}" aria-label="${n}점">●</button>`).join('')}<span class="mute" style="font-size:13px;margin-left:8px">${my?`${my}점을 줬어요`:'경험했다면 평가해 주세요'}</span></div></dd></dl>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${saveBtn(id,`pill ${isSaved(id)?'ink':''}`)}
          <button class="pill ghost" data-act="write" data-item="${id}">후기 남기기</button>
          <button class="pill ghost" data-act="copy" data-text="STONES 추천 · ${esc(it.t)} — ${esc(it.why)}">${IC.share}<span>공유</span></button>
        </div>
      </div>
    </div>
    <div class="ex-sec"><div class="sec-head" style="margin-bottom:24px"><h3 class="h3">커뮤니티 후기 ${posts.length}</h3><button class="pill sm ghost" data-act="write" data-item="${id}">후기 쓰기 +</button></div>
      ${posts.length?`<div class="feed" style="max-width:780px">${posts.map(p=>postCard(p)).join('')}</div>`:`<p class="body">아직 후기가 없어요. 첫 번째 기록을 남겨보세요.</p>`}</div>
    <div class="ex-sec"><div class="sec-head" style="margin-bottom:32px"><h3 class="h3">비슷한 결의 조각</h3></div><div class="grid">${related.map(card).join('')}</div></div>
  </section>`;
}

function pCommunity(){
  const cats=[['all','전체'],['following','팔로잉'],['movie','영화'],['music','음악'],['exhibit','전시'],['hobby','취미']];
  let list=S.posts.filter(p=>S.commCat==='all'||(S.commCat==='following'?S.follows.includes(p.author)||p.author===S.me.nick:p.cat===S.commCat));
  list=[...list].sort((a,b)=>S.commSort==='hot'?(b.likes+b.comments.length*3)-(a.likes+a.comments.length*3):b.ts-a.ts);
  const hot=[...S.posts].sort((a,b)=>b.likes-a.likes).slice(0,4),dq=DAILY_Q[new Date().getDate()%DAILY_Q.length];
  return `<section class="wrap">
    <div class="page-head fade"><div><p class="eyebrow">Community</p><h1 class="display" style="margin-top:20px">Stones,<br>together.</h1></div><button class="pill" data-act="write">새 글 쓰기 +</button></div>
    <div class="toolbar"><div class="tabs">${cats.map(([k,l])=>`<button class="chip ${S.commCat===k?'on':''}" data-act="commcat" data-cat="${k}">${l}</button>`).join('')}</div>
      <select class="select" data-act-change="commsort"><option value="new" ${S.commSort==='new'?'selected':''}>최신순</option><option value="hot" ${S.commSort==='hot'?'selected':''}>인기순</option></select></div>
    <div class="comm">
      <div class="feed">
        <div class="composer" data-act="write">${avatar(S.me.nick)}<span>${esc(S.me.nick)}님, 오늘 발견한 조각을 기록해 보세요.</span></div>
        ${list.length?list.map(p=>postCard(p)).join(''):`<div class="empty"><p class="body">${S.commCat==='following'?'팔로우한 스톤의 글이 아직 없어요.':'아직 이 카테고리에 글이 없어요.'}</p></div>`}
      </div>
      <aside class="side">
        <div class="side-card" style="background:linear-gradient(140deg,#fdf0f5,#f3f0fd 55%,#ebf8fa)"><h6>오늘의 질문</h6><p style="font-size:18px;font-weight:300;letter-spacing:-.02em;line-height:1.5">${dq}</p><button class="pill sm" style="margin-top:16px" data-act="write" data-prompt="${esc(dq)}">답하기</button></div>
        <div class="side-card"><h6>Stoners</h6>${Object.keys(SEED_USERS).map(n=>`<div class="urow"><a href="#user-${encodeURIComponent(n)}">${avatar(n)}</a><a href="#user-${encodeURIComponent(n)}" class="who">${n}<small>${TYPES[SEED_USERS[n].type].name}</small></a><button class="follow ${S.follows.includes(n)?'on':''}" data-act="follow" data-u="${n}">${S.follows.includes(n)?'팔로잉':'팔로우'}</button></div>`).join('')}</div>
        <div class="side-card"><h6>Most liked</h6>${hot.map(p=>`<a href="#post-${p.id}" style="display:block;padding:11px 0;font-size:14px;line-height:1.55;border-bottom:1px solid var(--line)">${esc(p.text.slice(0,40))}…<small class="mute" style="display:block;margin-top:4px">${esc(p.author)} · ♥ ${p.likes+(S.liked.includes(p.id)?1:0)}</small></a>`).join('')}</div>
      </aside>
    </div></section>`;
}

function pPost(id){
  const p=S.posts.find(x=>x.id===id);if(!p)return pNotFound();
  return `<section class="wrap" style="max-width:840px">
    <a href="#community" class="back" style="margin-bottom:20px">← 커뮤니티</a>
    <div class="fade">${postCard(p,true)}</div>
    <h4 style="font-weight:500;margin-top:34px">댓글 ${p.comments.length}</h4>
    <div class="comments">${p.comments.map(c=>{const k=p.id+'_'+c.id,l=S.likedC.includes(k);return `<div class="cmt">${avatar(c.a)}<div class="body2"><b>${esc(c.a)}</b><p>${esc(c.t)}</p><button class="cl ${l?'liked':''}" data-act="like-c" data-k="${k}">♥ ${(c.likes||0)+(l?1:0)}</button>${c.a===S.me.nick?` <button class="cl" data-act="del-c" data-p="${p.id}" data-c="${c.id}">삭제</button>`:''}</div></div>`}).join('')||'<p class="mute" style="font-size:14px">첫 댓글을 남겨보세요.</p>'}</div>
    <form class="cform" data-form="comment" data-id="${p.id}"><input class="field" name="c" placeholder="${esc(S.me.nick)}(으)로 댓글 달기" autocomplete="off" maxlength="200"><button class="pill sm ink" type="submit">등록</button></form>
  </section>`;
}

function pUser(name){
  if(name===S.me.nick){S.mpTab='posts';return pMy()}
  const u=userOf(name),T=TYPES[u.type],posts=S.posts.filter(p=>p.author===name),f=S.follows.includes(name);
  const picks=ranked({pct:Object.fromEntries(TKEYS.map(k=>[k,k===u.type?40:10])),order:[u.type]}).slice(0,4);
  return `<section class="wrap">
    <a href="#community" class="back">← 커뮤니티</a>
    <div class="profile-head fade">${avatar(name)}<div style="flex:1"><p class="eyebrow">${T.name} · ${T.ko}</p><h1 class="h2" style="margin:12px 0 10px">${esc(name)}</h1><p class="body">${esc(u.bio)}</p>
      <div class="stats"><span><b>${posts.length}</b>게시글</span><span><b>${u.followers+(f?1:0)}</b>팔로워</span></div>
      <div class="kws" style="margin-top:16px">${T.kw.map(k=>`<span class="tag"><span class="dot" style="background:${T.c[0]}"></span>#${k}</span>`).join('')}</div></div>
      <button class="pill ${f?'ink':''}" data-act="follow" data-u="${esc(name)}">${f?'팔로잉':'팔로우'}</button></div>
    <div class="sec-head" style="margin-bottom:24px"><h3 class="h3">게시글 ${posts.length}</h3></div>
    <div class="feed" style="max-width:780px">${posts.map(p=>postCard(p)).join('')||'<div class="empty"><p class="body">아직 작성한 글이 없어요.</p></div>'}</div>
    <div class="ex-sec"><div class="sec-head" style="margin-bottom:30px"><h3 class="h3">${esc(name)}님의 스톤이 좋아하는 조각</h3></div><div class="grid">${picks.map(card).join('')}</div></div>
  </section>`;
}

function pMy(){
  const r=S.result,tab=S.mpTab,mine=myPosts(),likedPosts=S.posts.filter(p=>S.liked.includes(p.id));
  const tabs=[['taste','나의 취향'],['saved',`저장한 콘텐츠 ${S.saved.length}`],['posts',`작성한 게시글 ${mine.length}`],['liked',`좋아요 ${likedPosts.length}`],['settings','설정']];
  let body='';
  if(tab==='taste'){
    body=r?`<div class="mini-result">${artBox(ART.stone(r.top,{bg:false,t2:r.second,t3:r.order[2]}))}<div>
      <p class="eyebrow">${r.date}</p><h2 class="h2" style="margin:14px 0 8px">${TYPES[r.top].name}</h2><p class="sub">${TYPES[r.top].ko}</p>
      <div class="bars" style="margin-top:26px;max-width:540px">${r.order.slice(0,3).map(k=>`<div class="brow"><span class="nm"><span class="dot" style="background:${TYPES[k].c[0]}"></span>${TYPES[k].ko}</span><span class="tr"><i data-w="${r.pct[k]}" style="background:${TYPES[k].c[0]}"></i></span><span class="pc">${r.pct[k]}%</span></div>`).join('')}</div>
      <div class="r-actions" style="margin-top:28px"><a href="#result" class="pill sm ink">결과 자세히 보기 ${ARR}</a><button class="pill sm ghost" data-act="share-card">결과 카드</button><button class="pill sm ghost" data-act="retake">다시 테스트</button></div></div></div>
      ${S.history.length>1?`<div class="history"><h4 class="h3" style="margin-bottom:12px">취향 변화 기록</h4>${S.history.slice().reverse().map((h,i)=>`<div class="hrow">${artBox(ART.avatar(h.top))}<span><b style="font-weight:500">${TYPES[h.top].name}</b> <span class="mute">· ${TYPES[h.top].ko}</span></span><span class="mute hd">${TYPES[h.second].ko} ${h.pct[h.second]}%</span><span class="mute">${h.date}${i===0?' · 현재':''}</span></div>`).join('')}</div>`:''}`
      :emptyBox('pink','아직 취향 결과가 없어요','테스트를 하면 이곳에 결과와 변화 기록이 쌓여요.',`<a href="#test" class="pill" data-act="fresh">테스트 시작하기 ${ARR}</a>`);
  }else if(tab==='saved'){
    const cats=[['all','전체'],...Object.entries(CATS)];
    const list=S.saved.map(id=>ITEM[id]).filter(Boolean).filter(i=>S.savedCat==='all'||i.cat===S.savedCat);
    body=S.saved.length?`<div class="tabs" style="margin-bottom:28px">${cats.map(([k,l])=>`<button class="chip ${S.savedCat===k?'on':''}" data-act="savedcat" data-cat="${k}">${l}</button>`).join('')}</div>${list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<p class="body">이 카테고리에 저장한 조각이 없어요.</p>`}`
      :emptyBox('aqua','저장한 콘텐츠가 없어요','마음에 드는 추천 카드의 북마크를 눌러보세요.',`<a href="#explore" class="pill">추천 보러가기 ${ARR}</a>`);
  }else if(tab==='posts'){
    body=mine.length?`<div class="feed" style="max-width:780px">${mine.map(p=>postCard(p)).join('')}</div>`:emptyBox('peach','아직 작성한 글이 없어요','',`<button class="pill" data-act="write">첫 글 쓰기 +</button>`);
  }else if(tab==='liked'){
    body=likedPosts.length?`<div class="feed" style="max-width:780px">${likedPosts.map(p=>postCard(p)).join('')}</div>`:emptyBox('pink','좋아요한 글이 없어요','',`<a href="#community" class="pill">커뮤니티 둘러보기 ${ARR}</a>`);
  }else{
    body=`<div class="set-group">
      <h5>프로필</h5>
      <div class="set-row"><div><h6>프로필 편집</h6><p>닉네임, 소개, 프로필 스톤을 바꿀 수 있어요.</p></div><button class="pill sm ghost" data-act="edit-profile">편집</button></div>
      <h5>알림</h5>
      <div class="set-row"><div><h6>새 추천 알림</h6><p>내 스톤에 맞는 새 콘텐츠가 올라오면 알려드려요.</p></div><button class="switch ${S.notify.rec?'on':''}" data-act="notify" data-k="rec" aria-label="새 추천 알림"></button></div>
      <div class="set-row"><div><h6>커뮤니티 알림</h6><p>내 글에 좋아요와 댓글이 달리면 알려드려요.</p></div><button class="switch ${S.notify.comm?'on':''}" data-act="notify" data-k="comm" aria-label="커뮤니티 알림"></button></div>
      <div class="set-row"><div><h6>STONES 레터</h6><p>격주로 새로운 취미와 전시 소식을 보내드려요.</p></div><button class="switch ${S.notify.news?'on':''}" data-act="notify" data-k="news" aria-label="레터"></button></div>
      <h5>데이터</h5>
      <div class="set-row"><div><h6>저장 목록 비우기</h6><p>저장한 콘텐츠 ${S.saved.length}개를 모두 삭제해요.</p></div><button class="pill sm ghost" data-act="ask" data-what="saved">비우기</button></div>
      <div class="set-row"><div><h6>취향 결과 초기화</h6><p>현재 결과와 변화 기록을 모두 지워요.</p></div><button class="pill sm ghost" data-act="ask" data-what="result">초기화</button></div>
      <div class="set-row"><div><h6>모든 데이터 초기화</h6><p>저장, 게시글, 좋아요, 팔로우를 처음 상태로 돌려요.</p></div><button class="pill sm ghost" data-act="ask" data-what="all">전체 초기화</button></div>
    </div>`;
  }
  return `<section class="wrap">
    <div class="mp-card fade">${avatar(S.me.nick)}<div><p class="eyebrow">My Page</p><h1 class="h2" style="margin:10px 0 6px">${esc(S.me.nick)}</h1><p class="body">${esc(S.me.bio)}</p>
      <div class="stats"><span><b>${r?TYPES[r.top].name:'—'}</b></span><span><b>${S.saved.length}</b>저장</span><span><b>${mine.length}</b>게시글</span><span><b>${S.follows.length}</b>팔로잉</span></div></div>
      <button class="pill sm ghost" data-act="edit-profile">프로필 편집</button></div>
    <div class="mp-tabs">${tabs.map(([k,l])=>`<button class="${tab===k?'on':''}" data-act="mptab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${body}
  </section>`;
}
const pNotFound=()=>`<section class="wrap" style="padding-top:70px">${emptyBox('lav','페이지를 찾을 수 없어요','',`<a href="#home" class="pill">홈으로</a>`)}</section>`;

/* =================== ROUTER =================== */
let handles=[],lastRoute='';
function mount3D(){
  if(!window.STONES3D)return;
  $$('[data-3d]:not([data-m])').forEach(el=>{el.dataset.m=1;try{handles.push(STONES3D.mount(el,JSON.parse(el.dataset['3d'])))}catch(e){}});
}
window.addEventListener('stones3d-ready',mount3D);
let rvObs;
function reveal(){
  rvObs?.disconnect();
  rvObs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvObs.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  $$('.rv:not(.in)').forEach(el=>rvObs.observe(el));
}
function render(){
  const h=decodeURIComponent(location.hash.slice(1))||'home';
  handles.forEach(x=>x.destroy());handles=[];
  let html,key=h.split('-')[0];
  if(h==='home')html=pHome();else if(h==='test')html=pTest();else if(h==='result')html=pResult();
  else if(h==='explore')html=pExplore();else if(h==='community')html=pCommunity();else if(h==='mypage')html=pMy();
  else if(h.startsWith('item-'))html=pItem(h.slice(5));else if(h.startsWith('post-'))html=pPost(h.slice(5));
  else if(h.startsWith('user-'))html=pUser(h.slice(5));else{html=pNotFound();key='home'}
  $('#app').innerHTML=html;
  const map={item:'explore',post:'community',user:'community'};
  $$('nav.main a').forEach(a=>a.classList.toggle('on',a.dataset.r===(map[key]||key)));
  $('footer').style.display=key==='test'?'none':'';
  $('#savedBadge').textContent=S.saved.length||'';$('#savedBadge').style.display=S.saved.length?'':'none';
  requestAnimationFrame(()=>{tuneMarquee();zoomBands();$$('.tr i[data-w]').forEach(i=>i.style.width=Math.min(100,i.dataset.w*2.4)+'%');mount3D();reveal()});
  if(h!==lastRoute)window.scrollTo(0,0);
  lastRoute=h;
}
function rerender(){const y=scrollY;lastRoute=decodeURIComponent(location.hash.slice(1))||'home';render();window.scrollTo(0,y)}
const go=h=>{if(location.hash==='#'+h)render();else location.hash=h};
window.addEventListener('hashchange',render);
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let zTick=0;
function zoomBands(){zTick=0;if(RM.matches)return;const vh=innerHeight;
  $$('.band .bg').forEach(bg=>{const r=bg.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;
    const p=Math.min(1,Math.max(0,(vh-r.top)/(vh+r.height)));bg.style.setProperty('--zoom',(1.04+p*p*.55).toFixed(4))})}
function tuneMarquee(){$$('.marquee .track').forEach(t=>{const half=t.scrollWidth/2;t.style.setProperty('--mqd',Math.max(40,half/34).toFixed(1)+'s')})}
window.addEventListener('scroll',()=>{$('header.top').classList.toggle('scrolled',scrollY>10);if(!zTick)zTick=requestAnimationFrame(zoomBands)},{passive:true});
window.addEventListener('resize',()=>{tuneMarquee();zoomBands()});
document.fonts&&document.fonts.ready.then(tuneMarquee);

/* =================== ACTIONS =================== */
function next(){const T=S.test;if(T.answers[T.step]==null)return;if(T.step<Q.length-1){T.step++;render()}else startLoading()}
function startLoading(){
  const T=S.test;T.loading=true;render();
  const msgs=['선택한 장면들을 모으는 중…','당신만의 스톤을 빚는 중…','취향 조각을 맞추는 중…'];let i=0;
  const iv=setInterval(()=>{i++;const m=$('#lmsg');if(!m){clearInterval(iv);return}
    if(i<msgs.length){m.style.opacity=0;setTimeout(()=>{m.textContent=msgs[i];m.style.opacity=1},250);$$('.dots i').forEach((d,k)=>d.classList.toggle('on',k<=i))}
    else{clearInterval(iv);S.result=computeResult(T.answers);S.history.push(S.result);if(S.history.length>8)S.history.shift();persist();S.test={step:-1,answers:[],loading:false};S.exTab='foryou';go('result')}},1100);
}
function modal(html,wide){const s=$('#sheet');s.className='sheet'+(wide?' wide':'');s.innerHTML=html;$('#modal').classList.add('open')}
function closeModal(){$('#modal').classList.remove('open')}
let draftImg=null;
function writeModal(itemId,prompt){
  draftImg=null;
  const opts=['<option value="">연결하지 않음</option>',...ITEMS.map(i=>`<option value="${i.id}" ${i.id===itemId?'selected':''}>${esc(i.t)} · ${CATS[i.cat]}</option>`)].join('');
  const cat=itemId?ITEM[itemId].cat:'hobby';
  modal(`<h3>새 글 쓰기</h3><form data-form="post">
    <label>카테고리</label><select class="field" name="cat">${Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${k===cat?'selected':''}>${v}</option>`).join('')}</select>
    <label>연결할 콘텐츠</label><select class="field" name="item">${opts}</select>
    <label>내용</label><textarea class="field" name="text" maxlength="600" placeholder="${prompt?esc(prompt):'어떤 경험이었나요? 당신의 스톤에 어떤 조각이 더해졌는지 들려주세요.'}" required></textarea>
    <label>사진 (선택)</label><label class="upload" style="margin:0"><input type="file" accept="image/*" name="img" hidden><span id="upPrev">＋ 사진 추가하기</span></label>
    <div class="row"><button type="button" class="pill sm ghost" data-act="modal-close">취소</button><button type="submit" class="pill sm ink">게시하기</button></div></form>`);
}
function typeModal(t){
  const T=TYPES[t],picks=ITEMS.filter(i=>i.tags[0]===t).slice(0,3);
  modal(`<div style="display:grid;grid-template-columns:160px 1fr;gap:26px;align-items:center">${artBox(ART.stone(t,{bg:false,companion:false,big:140}),'','')}<div><p class="eyebrow">${T.ko}</p><h3 style="margin:10px 0 8px">${T.name}</h3><div class="kws" style="margin-top:0">${T.kw.map(k=>`<span class="tag"><span class="dot" style="background:${T.c[0]}"></span>#${k}</span>`).join('')}</div></div></div>
    <p class="body" style="margin:24px 0">${T.line}</p>
    <p class="eyebrow plain" style="margin-bottom:14px">${T.name}가 좋아하는 조각</p>
    <div class="feed" style="gap:8px">${picks.map(i=>`<a class="post attach" href="#item-${i.id}" style="border:0;margin:0" data-act="modal-close-nav">${artBox(ART.poster(i))}<div><b>${esc(i.t)}</b><small>${esc(i.meta)}</small></div></a>`).join('')}</div>
    <div class="row"><button class="pill sm ghost" data-act="modal-close">닫기</button>${S.result?.top===t?'':`<a href="#test" class="pill sm ink" data-act="fresh">나도 테스트하기</a>`}</div>`,true);
  $('#sheet .art').style.cssText='aspect-ratio:1;background:transparent';
}
function shareCard(){
  const r=S.result,T=TYPES[r.top];
  const text=`나의 스톤은 ${T.name} (${T.ko}) — ${T.kw.slice(0,3).map(k=>'#'+k).join(' ')} · STONES에서 당신의 스톤도 찾아보세요.`;
  modal(`<div class="share-card">${artBox(ART.stone(r.top,{t2:r.second,t3:r.order[2],big:120,bgc:T.c[1]}))}<div class="sc-in"><span style="font-size:12px;letter-spacing:.16em">STONES · ${r.date}</span><span class="en">${T.name.split(' ')[0]}<br>Stone</span><b style="margin-top:12px;font-size:16px">${T.ko}</b><span style="font-size:13px;margin-top:6px;color:#3b3b42">${T.kw.slice(0,3).map(k=>'#'+k).join(' ')}</span></div></div>
    <p class="body" style="text-align:center;margin-top:18px;font-size:14px">카드를 캡처하거나, 아래 버튼으로 소개 문구를 복사해 공유해 보세요.</p>
    <div class="row" style="justify-content:center"><button class="pill sm ghost" data-act="modal-close">닫기</button><button class="pill sm ink" data-act="copy" data-text="${esc(text)}">문구 복사하기</button></div>`);
}
function profileModal(){
  const cur=S.me.av||(S.result?S.result.top:'pink');
  modal(`<h3>프로필 편집</h3><form data-form="profile">
    <label>닉네임</label><input class="field" name="nick" value="${esc(S.me.nick)}" maxlength="12" required>
    <label>소개</label><input class="field" name="bio" value="${esc(S.me.bio)}" maxlength="60">
    <label>프로필 스톤</label><div class="swatches">${TKEYS.map(k=>`<button type="button" class="${k===cur?'on':''}" data-act="pick-av" data-t="${k}" style="background:radial-gradient(circle at 35% 30%,#fff,${TYPES[k].c[0]} 60%,${TYPES[k].c[2]})" aria-label="${TYPES[k].name}"></button>`).join('')}</div><input type="hidden" name="av" value="${cur}">
    <div class="row"><button type="button" class="pill sm ghost" data-act="modal-close">취소</button><button type="submit" class="pill sm ink">저장</button></div></form>`);
}
function copyText(t){try{navigator.clipboard.writeText(t).then(()=>toast('클립보드에 복사했어요'),()=>toast('복사하지 못했어요. 길게 눌러 직접 복사해 주세요'))}catch(e){toast('복사하지 못했어요')}}
function searchOpen(){$('#sov').classList.add('open');const i=$('#sov input');i.value='';$('#sres').innerHTML=searchRes('');setTimeout(()=>i.focus(),50)}
function searchRes(q){
  q=q.trim().toLowerCase();
  if(!q)return `<p class="mute" style="font-size:14px">추천 검색어 · ${['몽환','도자기','필름','재즈','러닝','전시'].map(k=>`<button class="chip" style="margin:4px" data-act="sq" data-q="${k}">${k}</button>`).join('')}</p>`;
  const it=ITEMS.filter(i=>(i.t+i.meta+i.d+i.tags.map(t=>TYPES[t].kw.join('')).join('')).toLowerCase().includes(q)).slice(0,8);
  const ps=S.posts.filter(p=>p.text.toLowerCase().includes(q)).slice(0,4);
  const us=Object.keys(SEED_USERS).filter(n=>n.includes(q));
  if(!it.length&&!ps.length&&!us.length)return `<p class="body">‘${esc(q)}’에 맞는 결과가 없어요.</p>`;
  return it.map(i=>`<a href="#item-${i.id}" data-act="sclose">${artBox(ART.poster(i))}<span><b style="font-weight:500">${esc(i.t)}</b><small>${CATS[i.cat]} · ${esc(i.meta)}</small></span></a>`).join('')
    +ps.map(p=>`<a href="#post-${p.id}" data-act="sclose">${avatar(p.author)}<span><b style="font-weight:500">${esc(p.text.slice(0,36))}…</b><small>커뮤니티 · ${esc(p.author)}</small></span></a>`).join('')
    +us.map(n=>`<a href="#user-${encodeURIComponent(n)}" data-act="sclose">${avatar(n)}<span><b style="font-weight:500">${n}</b><small>스톤 · ${TYPES[SEED_USERS[n].type].name}</small></span></a>`).join('');
}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(el){const a=el.dataset.act;
    switch(a){
      case 'menu':$('#mnav').classList.add('open');return;
      case 'menu-close':$('#mnav').classList.remove('open');return;
      case 'search':searchOpen();return;
      case 'sclose':$('#sov').classList.remove('open');return;
      case 'sq':$('#sov input').value=el.dataset.q;$('#sres').innerHTML=searchRes(el.dataset.q);return;
      case 'fresh':S.test={step:-1,answers:[],loading:false};$('#modal').classList.remove('open');return;
      case 'retake':S.test={step:-1,answers:[],loading:false};go('test');return;
      case 'test-begin':S.test.step=0;render();return;
      case 'test-exit':S.test={step:-1,answers:[],loading:false};go('home');return;
      case 'pick':{const T=S.test,i=+el.dataset.i;T.answers[T.step]=i;
        $$('.opt').forEach((o,k)=>o.classList.toggle('sel',k===i));$('.bar i').style.width=(T.step+1)/Q.length*100+'%';
        const nx=$('[data-act=test-next]');nx.removeAttribute('disabled');
        clearTimeout(S._adv);const st=T.step;S._adv=setTimeout(()=>{if(S.test.step===st&&location.hash==='#test')next()},560);return}
      case 'test-next':clearTimeout(S._adv);next();return;
      case 'test-prev':clearTimeout(S._adv);if(S.test.step>0){S.test.step--;render()}return;
      case 'save':{e.stopPropagation();e.preventDefault();const id=el.dataset.id;
        if(isSaved(id)){S.saved=S.saved.filter(x=>x!==id);toast('저장을 취소했어요')}else{S.saved.push(id);toast(`‘${ITEM[id].t}’ 저장 완료 · 마이페이지에서 볼 수 있어요`)}
        persist();rerender();const nb=$(`[data-act=save][data-id="${id}"]`);nb?.classList.add('pop');return}
      case 'like':{e.stopPropagation();const id=el.dataset.id;
        if(S.liked.includes(id))S.liked=S.liked.filter(x=>x!==id);else S.liked.push(id);persist();
        const p=S.posts.find(x=>x.id===id),on=S.liked.includes(id);
        $$(`[data-act=like][data-id="${id}"]`).forEach(b=>{b.classList.toggle('liked',on);b.querySelector('span').textContent=p.likes+(on?1:0)});return}
      case 'like-c':{const k=el.dataset.k;if(S.likedC.includes(k))S.likedC=S.likedC.filter(x=>x!==k);else S.likedC.push(k);persist();rerender();return}
      case 'del-c':{const p=S.posts.find(x=>x.id===el.dataset.p);p.comments=p.comments.filter(c=>c.id!==el.dataset.c);persist();rerender();toast('댓글을 삭제했어요');return}
      case 'del-post':modal(`<h3>이 글을 삭제할까요?</h3><p class="body">삭제한 글은 되돌릴 수 없어요.</p><div class="row"><button class="pill sm ghost" data-act="modal-close">취소</button><button class="pill sm ink" data-act="confirm" data-what="post" data-id="${el.dataset.id}">삭제</button></div>`);return;
      case 'follow':{e.stopPropagation();const u=el.dataset.u;if(S.follows.includes(u)){S.follows=S.follows.filter(x=>x!==u);toast(`${u}님 팔로우를 취소했어요`)}else{S.follows.push(u);toast(`${u}님을 팔로우해요`)}persist();rerender();return}
      case 'extab':S.exTab=el.dataset.tab;S.exQ='';if(location.hash!=='#explore'){e.preventDefault();go('explore')}else rerender();return;
      case 'cat':S.exTab=el.dataset.cat;S.exQ='';if(location.hash==='#explore'){e.preventDefault();render()}return;
      case 'commcat':S.commCat=el.dataset.cat;rerender();return;
      case 'mptab':S.mpTab=el.dataset.tab;rerender();return;
      case 'savedcat':S.savedCat=el.dataset.cat;rerender();return;
      case 'mysaved':S.mpTab='saved';S.savedCat='all';return;
      case 'write':writeModal(el.dataset.item,el.dataset.prompt);return;
      case 'modal-close':closeModal();return;
      case 'modal-close-nav':closeModal();return;
      case 'type-modal':typeModal(el.dataset.t);return;
      case 'share-card':shareCard();return;
      case 'edit-profile':profileModal();return;
      case 'pick-av':$$('.swatches button').forEach(b=>b.classList.toggle('on',b===el));$('[name=av]').value=el.dataset.t;return;
      case 'copy':e.stopPropagation();copyText(el.dataset.text);return;
      case 'rate':{const id=el.dataset.id,n=+el.dataset.n;S.ratings[id]=S.ratings[id]===n?0:n;persist();rerender();toast(S.ratings[id]?`${n}점으로 평가했어요 · 다음 추천에 반영돼요`:'평가를 지웠어요');return}
      case 'notify':{const k=el.dataset.k;S.notify[k]=!S.notify[k];persist();el.classList.toggle('on',S.notify[k]);toast(S.notify[k]?'알림을 켰어요':'알림을 껐어요');return}
      case 'ask':{const w=el.dataset.what,t={saved:'저장 목록을 비울까요?',result:'취향 결과를 초기화할까요?',all:'모든 데이터를 초기화할까요?'}[w];modal(`<h3>${t}</h3><p class="body">이 작업은 되돌릴 수 없어요.</p><div class="row"><button class="pill sm ghost" data-act="modal-close">취소</button><button class="pill sm ink" data-act="confirm" data-what="${w}">확인</button></div>`);return}
      case 'confirm':{const w=el.dataset.what;
        if(w==='saved'){S.saved=[];toast('저장 목록을 비웠어요')}
        else if(w==='result'){S.result=null;S.history=[];toast('취향 결과를 초기화했어요')}
        else if(w==='post'){S.posts=S.posts.filter(p=>p.id!==el.dataset.id);toast('글을 삭제했어요');if(location.hash.startsWith('#post-')){persist();closeModal();go('community');return}}
        else if(w==='all'){S.saved=[];S.result=null;S.history=[];S.posts=JSON.parse(JSON.stringify(SEED_POSTS));S.liked=[];S.likedC=[];S.follows=['하늘조각'];S.ratings={};toast('처음 상태로 돌아갔어요')}
        persist();closeModal();rerender();return}
    }
  }
  const g=e.target.closest('[data-go]');
  if(g&&!e.target.closest('a[href]')&&!e.target.closest('button[data-act]'))go(g.dataset.go);
  if(e.target.closest('.mnav a'))$('#mnav').classList.remove('open');
  if(e.target.closest('#modal a[href]'))closeModal();
  if(e.target.id==='modal')closeModal();
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.actChange==='exsort'){S.exSort=t.value;rerender()}
  if(t.dataset.actChange==='commsort'){S.commSort=t.value;rerender()}
  if(t.name==='img'&&t.files&&t.files[0]){
    const f=t.files[0];const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,900/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);draftImg=c.toDataURL('image/jpeg',.8);$('#upPrev').innerHTML=`<img src="${draftImg}" alt=""> 사진이 첨부됐어요 · 다시 누르면 바꿀 수 있어요`};im.src=rd.result};rd.readAsDataURL(f)}
});
document.addEventListener('input',e=>{if(e.target.id==='sinput')$('#sres').innerHTML=searchRes(e.target.value)});
document.addEventListener('submit',e=>{
  const f=e.target;e.preventDefault();const k=f.dataset.form;
  if(k==='comment'){const v=f.c.value.trim();if(!v)return;const p=S.posts.find(x=>x.id===f.dataset.id);p.comments.push({id:'u'+Date.now(),a:S.me.nick,t:v,likes:0});persist();rerender();toast('댓글을 남겼어요')}
  if(k==='post'){const v=f.text.value.trim();if(!v)return;const id='u'+Date.now();
    S.posts.unshift({id,author:S.me.nick,cat:f.cat.value,item:f.item.value||null,ts:Date.now(),likes:0,text:v,comments:[],img:draftImg});
    try{persist()}catch(err){}closeModal();S.commCat='all';toast('게시글을 올렸어요');go('post-'+id)}
  if(k==='profile'){const n=f.nick.value.trim();if(!n)return;const old=S.me.nick;
    S.posts.forEach(p=>{if(p.author===old)p.author=n;p.comments.forEach(c=>{if(c.a===old)c.a=n})});
    S.me={nick:n,bio:f.bio.value.trim(),av:f.av.value};persist();closeModal();rerender();toast('프로필을 저장했어요')}
  if(k==='exsearch'){S.exQ=f.q.value;rerender()}
  if(k==='news'){const v=f.email.value.trim();if(!/^\S+@\S+\.\S+$/.test(v)){toast('이메일 형식을 확인해 주세요');return}S.notify.news=true;persist();f.reset();toast('STONES 레터 구독 완료 · 마이페이지 설정에서 바꿀 수 있어요')}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeModal();$('#mnav').classList.remove('open');$('#sov').classList.remove('open')}
  if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();searchOpen()}
  if(location.hash==='#test'&&S.test.step>=0&&!S.test.loading&&!$('#modal').classList.contains('open')){
    const n='1234'.indexOf(e.key);if(n>=0){$$('.opt')[n]?.click()}
    if(e.key==='Enter'&&S.test.answers[S.test.step]!=null){clearTimeout(S._adv);next()}
    if(e.key==='ArrowLeft'&&S.test.step>0){clearTimeout(S._adv);S.test.step--;render()}
  }
});
render();
})();
