/* ================= STONES · app ================= */
(()=>{
/* ---------- state ---------- */
const LS={get(k,d){try{const v=localStorage.getItem('stones4_'+k);if(v==null&&k!=='posts')v=localStorage.getItem('stones3_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('stones4_'+k,JSON.stringify(v))}catch(e){}}};
const S={
  saved:LS.get('saved',[]), result:LS.get('result',null), history:LS.get('history',[]),
  posts:[],myPosts:LS.get('myPosts',[]),myComments:LS.get('myComments',[]),people:{},meKey:'local',
  liked:LS.get('liked',[]), likedC:LS.get('likedC',[]), follows:LS.get('follows',['하늘조각']),
  ratings:LS.get('ratings',{}),
  me:LS.get('me',{nick:'나의스톤',bio:'STONES에서 나만의 취향 조각을 모으는 중.',av:null}),
  notify:LS.get('notify',{rec:true,comm:true,news:false}),tries:LS.get('tries',[]),myChats:LS.get('myChats',[]),easyDone:LS.get('easyDone',[]),
  test:{step:-1,answers:[],loading:false},
  adv:LS.get('adv',30),draw:LS.get('draw',{d:'',n:0,ids:[]}),exTab:'foryou',exSort:'match',exQ:'',commKind:'all',commStone:'all',commSort:'new',mpTab:'show',pfTab:'show',colTab:'all',savedCat:'all'
};
const persist=()=>{['saved','result','history','myPosts','myComments','liked','likedC','follows','ratings','me','notify','tries','adv','draw','myChats','easyDone'].forEach(k=>LS.set(k,S[k]));cloudSave()};
/* ---------- shared records (artifact db): everyone's records stay, no sign-up ---------- */
const SY={db:null,uid:null,ro:false,ready:false,busy:false,again:false,t:0,status:'local'};
const okT=t=>typeof t==='string'&&t in TYPES?t:null;
const str=(s,n)=>typeof s==='string'?s.slice(0,n):'';
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&s.length<180000?s:null;
function okRes(r){if(!r||!okT(r.top)||!Array.isArray(r.order)||!r.pct)return null;const order=r.order.filter(okT);if(order.length!==6)return null;const pct={};TKEYS.forEach(k=>pct[k]=Math.max(0,Math.min(100,+r.pct[k]||0)));return{top:r.top,second:okT(r.second)||order[1],order,pct,answers:[],date:str(r.date,12)}}
const arr=(x,n=500)=>Array.isArray(x)?x.filter(v=>typeof v==='string').slice(-n):[];
function cleanPost(p){if(!p||typeof p!=='object')return null;const kind=['discovery','result','ask'].includes(p.kind)?p.kind:null;if(!kind)return null;
  const o={id:str(p.id,40),kind,cat:p.cat in CATS?p.cat:'hobby',item:p.item in ITEM?p.item:null,title:str(p.title,40),stone:okT(p.stone),surprise:Math.max(1,Math.min(5,+p.surprise||3)),text:str(p.text,600),img:okImg(p.img),ts:+p.ts||0,target:okT(p.target),res:kind==='result'?okRes(p.res):null};
  if(!o.id||(kind==='result'&&!o.res)||(kind==='ask'&&!o.target))return null;if(kind==='discovery'&&!o.item&&!o.title)return null;return o}
function cleanPerson(d){return{nick:str(d.nick,12)||'스톤',bio:str(d.bio,60),av:okT(d.av),result:okRes(d.result),saved:arr(d.saved).filter(i=>i in ITEM),tries:arr(d.tries).filter(i=>i in ITEM),follows:arr(d.follows,300),liked:arr(d.liked),likedC:arr(d.likedC),
  posts:(Array.isArray(d.posts)?d.posts:[]).slice(0,150).map(cleanPost).filter(Boolean),comments:(Array.isArray(d.comments)?d.comments:[]).slice(-300).map(c=>c&&({id:str(c.id,40),post:str(c.post,40),t:str(c.t,200),item:c.item in ITEM?c.item:null,ts:+c.ts||0})).filter(c=>c&&c.id&&c.post),chats:(Array.isArray(d.chats)?d.chats:[]).slice(-200).map(c=>c&&({id:str(c.id,40),room:okT(c.room),t:str(c.t,140),ts:+c.ts||0})).filter(c=>c&&c.id&&c.room&&c.t),ts:+d.ts||0}}
const slim=p=>({id:p.id,kind:p.kind,cat:p.cat,item:p.item||null,title:p.title||'',stone:p.stone||null,surprise:p.surprise||3,text:p.text,img:p.img||null,ts:p.ts,target:p.target||null,res:p.res||null});
function myDoc(){return{nick:S.me.nick,bio:S.me.bio||'',av:S.me.av||null,result:S.result?{...S.result,answers:[]}:null,saved:S.saved,tries:S.tries,follows:S.follows,liked:S.liked.slice(-500),likedC:S.likedC.slice(-500),posts:S.myPosts.slice(0,150).map(slim),comments:S.myComments.slice(-300),chats:S.myChats.slice(-200),ts:Date.now()}}
function cloudSave(){if(!SY.db||!SY.uid||SY.ro)return;clearTimeout(SY.t);SY.t=setTimeout(flush,700)}
async function flush(){
  if(SY.busy){SY.again=true;return}SY.busy=true;
  try{const body=myDoc();let n=JSON.stringify(body).length;
    while(n>240000&&body.posts.some(p=>p.img)){const q=[...body.posts].reverse().find(p=>p.img);q.img=null;n=JSON.stringify(body).length}
    await SY.db.doc('people/'+SY.uid).set(body);if(SY.status!=='live'){SY.status='live';updateStatus()}}
  catch(e){const c=e&&e.code;if(c==='invalid_argument'||c==='not_granted'||c==='revoked'){SY.ro=true;SY.status='readonly';updateStatus()}else if(c==='quota_exceeded')toast('기록 저장 공간이 가득 찼어요. 오래된 기록을 지워주세요.');else if(c==='unavailable'){setTimeout(cloudSave,1500+Math.random()*1500)}}
  SY.busy=false;if(SY.again){SY.again=false;flush()}
}
const followersOf=k=>Object.entries(S.people).filter(([kk,d])=>kk!==S.meKey&&d.follows.includes(k)).length;
function rebuild(){
  const others=Object.entries(S.people).filter(([k])=>k!==S.meKey);
  const cnt=fn=>others.reduce((n,[,d])=>n+(fn(d)?1:0),0);
  const posts=JSON.parse(JSON.stringify(SEED_POSTS));posts.forEach(p=>p.sample=true);
  others.forEach(([k,d])=>d.posts.forEach(p=>posts.push({...p,author:k,likes:0,tries:0,comments:[]})));
  S.myPosts.forEach(p=>posts.push({...p,author:S.meKey,likes:0,tries:0,comments:[]}));
  const byId={};posts.forEach(p=>byId[p.id]=p);
  [...others.flatMap(([k,d])=>d.comments.map(c=>({...c,a:k}))),...S.myComments.map(c=>({...c,a:S.meKey}))].sort((x,y)=>x.ts-y.ts)
    .forEach(c=>{const p=byId[c.post];if(p)p.comments.push({id:c.id,a:c.a,t:c.t,item:c.item||null,likes:0,ts:c.ts})});
  posts.forEach(p=>{p.likes+=cnt(d=>d.liked.includes(p.id));if(p.item)p.tries=(p.tries||0)+cnt(d=>d.tries.includes(p.item));
    p.comments.forEach(c=>{c.likes=(c.likes||0)+cnt(d=>d.likedC.includes(p.id+'_'+c.id))})});
  S.posts=posts;
}
function adopt(d){
  const r=cleanPerson(d),u=(a,b)=>[...new Set([...a,...b])];
  if(r.nick)S.me={nick:r.nick,bio:r.bio||S.me.bio,av:r.av||S.me.av};
  if(r.result)S.result=r.result;
  S.saved=u(r.saved,S.saved);S.tries=u(r.tries,S.tries);S.follows=u(r.follows,S.follows);S.liked=u(r.liked,S.liked);S.likedC=u(r.likedC,S.likedC);
  const ids=new Set(r.posts.map(p=>p.id));S.myPosts=[...S.myPosts.filter(p=>!ids.has(p.id)),...r.posts].sort((a,b)=>b.ts-a.ts);
  const cids=new Set(r.comments.map(c=>c.id));S.myComments=[...r.comments,...S.myComments.filter(c=>!cids.has(c.id))];
  const hids=new Set(r.chats.map(c=>c.id));S.myChats=[...r.chats,...S.myChats.filter(c=>!hids.has(c.id))].sort((x,y)=>x.ts-y.ts);
  ['saved','result','myPosts','myComments','liked','likedC','follows','me','tries','myChats'].forEach(k=>LS.set(k,S[k]));
}
function softRender(){if(window.__sxPhase==='intro'&&location.hash.replace('#','')in{'':1,home:1}){window.__sxPending=true;return}const a=document.activeElement;if(a&&a.closest&&a.closest('#app')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;if($('#modal').classList.contains('open'))return;if(location.hash==='#test')return;rerender()}
const realPeople=()=>Object.keys(S.people);
function statusText(){const n=realPeople().length;return{live:`모두의 기록 연결됨 · ${n}명의 스톤`,readonly:'보기 전용 링크예요 · 내 기록은 이 브라우저에만 남아요',view:'Claude에 로그인하면 내 기록도 모두에게 남아요',slow:'모두의 기록을 불러오는 중…',local:'이 브라우저에만 저장 중'}[SY.status]||''}
function updateStatus(){$$('.sync-pill').forEach(e=>{e.className='sync-pill '+SY.status;e.querySelector('span').textContent=statusText()})}
async function initSync(){
  if(!window.claude||typeof window.claude.use!=='function')return;
  let db=null,user=null;try{[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')])}catch(e){return}
  if(!db)return;SY.db=db;SY.status='slow';updateStatus();
  const tm=setTimeout(()=>{if(!SY.ready){SY.status='slow';updateStatus()}},10000);
  let uid=null;try{uid=user?await user.id():null}catch(e){}
  if(uid){SY.uid=uid;S.meKey='u_'+uid;
    try{const c=await user.can('data.write');if(c===false)SY.ro=true}catch(e){}
    try{const d=await db.doc('people/'+uid).get();if(d.exists)adopt(d.data())}catch(e){}
  }
  db.collection('people').onSnapshot(snap=>{clearTimeout(tm);const ppl={};snap.docs.forEach(d=>{if(d.exists){try{ppl['u_'+d.id]=cleanPerson(d.data())}catch(e){}}});S.people=ppl;SY.ready=true;
      SY.status=!SY.uid?'view':SY.ro?'readonly':'live';rebuild();updateStatus();softRender()},
    ()=>{clearTimeout(tm);SY.status='local';updateStatus()});
  rebuild();softRender();if(SY.uid&&!SY.ro)flush();
}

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
function userOf(k){
  if(k===S.meKey)return{nick:S.me.nick,type:S.me.av||(S.result?S.result.top:'pink'),bio:S.me.bio,followers:followersOf(k),following:S.follows.length,col:S.saved,result:S.result};
  const d=S.people[k];if(d)return{nick:d.nick,type:d.av||(d.result?d.result.top:'aqua'),bio:d.bio,followers:followersOf(k),following:d.follows.length,col:d.saved,result:d.result,real:true};
  const s=SEED_USERS[k];if(s)return{...s,nick:k,followers:s.followers+followersOf(k),sample:true};
  return{nick:'스톤',type:'aqua',bio:'',followers:0,following:0,col:[]};
}
const nameOf=k=>userOf(k).nick;
const avatar=(name,cls='av')=>`<div class="${cls}">${ART.avatar(userOf(name).type)}</div>`;
const artBox=(html,cls='',inner='')=>`<div class="art ${cls}">${html}${inner}</div>`;
const myPosts=()=>S.posts.filter(p=>p.author===S.meKey);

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
const maxSaves=Math.max(...ITEMS.map(i=>i.saves));
function hid(r,t){const v=TKEYS.map(k=>r.pct[k]),mx=Math.max(...v),mn=Math.min(...v);return (mx-r.pct[t])/((mx-mn)||1)}
function novelty(it,r){if(!r)return 1-it.saves/maxSaves;return Math.min(1,(hid(r,it.tags[0])+(it.tags[1]?hid(r,it.tags[1])*.5:0))/1.3)}
function adventure(list,r,a){const mx=Math.max(...ITEMS.map(i=>scoreItem(i,r)))||1;
  return [...list].map(it=>{const sim=r?scoreItem(it,r)/mx:it.saves/maxSaves,gem=1-it.saves/maxSaves;return[it,(1-a)*sim+a*(novelty(it,r)*.82+gem*.18)]}).sort((x,y)=>y[1]-x[1]).map(x=>x[0])}
const novPct=(it,r=S.result)=>Math.round(40+57*novelty(it,r));
function hiddenPool(r){const low=r?r.order.slice(3):TKEYS;return ITEMS.filter(i=>low.includes(i.tags[0]))}
function dailyPick(r){const pool=hiddenPool(r).filter(i=>!S.saved.includes(i.id));const d=new Date(),k=d.getFullYear()*400+d.getMonth()*31+d.getDate();return (pool.length?pool:ITEMS)[k%(pool.length||ITEMS.length)]}
function growth(key){
  const u=userOf(key),r=u.result;if(!r)return null;
  const disc=S.posts.filter(p=>p.author===key&&kindOf(p)==='discovery');
  const raw={};TKEYS.forEach(k=>raw[k]=r.pct[k]);
  disc.forEach(p=>{const st=p.stone||(p.item?ITEM[p.item].tags[0]:null);if(st)raw[st]+=2+(p.surprise||3)*.6});
  const tot=Object.values(raw).reduce((x,y)=>x+y,0),now={},delta={};
  TKEYS.forEach(k=>{now[k]=Math.round(raw[k]/tot*100);delta[k]=now[k]-r.pct[k]});
  const up=TKEYS.filter(k=>delta[k]>0).sort((x,y)=>delta[y]-delta[x]);
  return{base:r.pct,now,delta,up,count:disc.length};
}
function ranked(r,cat){let l=ITEMS.filter(i=>!cat||i.cat===cat);return r?[...l].sort((a,b)=>scoreItem(b,r)-scoreItem(a,r)):[...l].sort((a,b)=>b.saves-a.saves)}

/* ---------- components ---------- */
function card(it,o={}){
  const m=o.nov?null:matchPct(it),nv=o.nov?novPct(it):null;
  return `<article class="card" data-go="item-${it.id}">
    ${artBox(ART.poster(it),'',`<span class="ctag">${CATS[it.cat]}</span>${m?`<span class="match"><span class="dot" style="background:var(--iri)"></span>취향 일치 ${m}%</span>`:nv?`<span class="match nov">✦ 새로움 ${nv}%</span>`:''}${it.saves<900?'<span class="gemtag">숨은 명작</span>':''}`)}
    ${saveBtn(it.id)}
    <h5>${esc(it.t)}</h5><div class="meta">${esc(it.meta)} · ♡ ${fmt(it.saves+(isSaved(it.id)?1:0))}</div>
    <p class="d">${esc(it.d)}</p>
    <div class="reason"><b>${reasonKw(it)}</b><span>${esc(it.why)}</span></div>
  </article>`;
}
const KIND={discovery:'발견 기록',result:'결과 공유',ask:'추천 요청'};
const SURP=['','익숙했어요','조금 새로웠어요','꽤 의외였어요','완전히 새로웠어요','인생 발견'];
const tdot=t=>`<span class="dot" style="background:${TYPES[t].c[0]}"></span>`;
const kindOf=p=>p.kind||'discovery';
const dstr=ts=>{const d=new Date(ts);return `${d.getMonth()+1}월 ${d.getDate()}일`};
function nth(p){const l=S.posts.filter(x=>x.author===p.author&&kindOf(x)==='discovery').sort((a,b)=>a.ts-b.ts);return l.indexOf(p)+1}
const surpMeter=n=>`<span class="surp">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}<em>${SURP[n]}</em></span>`;
const compat=t=>S.result?Math.min(97,Math.round(52+S.result.pct[t]*1.5)):null;
const attachBox=it=>`<div class="attach" data-go="item-${it.id}">${artBox(ART.poster(it))}<div><b>${esc(it.t)}</b><small>${esc(it.meta)}</small></div><span class="go">→</span></div>`;
function collectionOf(name){
  const out=[],seen=new Set();
  S.posts.filter(p=>p.author===name&&kindOf(p)==='discovery').sort((a,b)=>b.ts-a.ts).forEach(p=>{
    const it=p.item&&ITEM[p.item],k=it?it.id:p.id;if(seen.has(k))return;seen.add(k);
    out.push({k,type:p.stone||(it?it.tags[0]:'pink'),title:it?it.t:p.title,cat:it?it.cat:p.cat,go:it?'item-'+it.id:'post-'+p.id,found:true,surprise:p.surprise||3,it,post:p});
  });
  (userOf(name).col||[]).forEach(id=>{const it=ITEM[id];if(!it||seen.has(id))return;seen.add(id);
    out.push({k:id,type:it.tags[0],title:it.t,cat:it.cat,go:'item-'+id,found:false,it})});
  return out;
}
function postCard(p,full=false){
  const it=p.item?ITEM[p.item]:null,u=userOf(p.author),liked=S.liked.includes(p.id),mine=p.author===S.meKey,kind=kindOf(p);
  const go=full?'':`data-go="post-${p.id}"`;
  let mid='';
  if(kind==='discovery'){
    const st=p.stone||(it?it.tags[0]:'pink');
    mid=`<div class="journey">${tdot(u.type)}<span>${TYPES[u.type].name.split(' ')[0]}</span><span class="jarrow">→</span>${tdot(st)}<span><b>${TYPES[st].ko}</b> 조각 발견</span><span class="mute">· ${nth(p)}번째 기록</span></div>
      <p class="txt" ${go}>${esc(p.text)}</p>${p.img?`<div class="pimg"><img src="${p.img}" alt=""></div>`:''}
      ${it?attachBox(it):p.title?`<div class="attach"><div class="art" style="background:transparent">${ART.pebble(st,p.id)}</div><div><b>${esc(p.title)}</b><small>${CATS[p.cat]} · 직접 찾은 조각</small></div></div>`:''}
      <div class="surp-row"><span>의외도</span>${surpMeter(p.surprise||3)}</div>`;
  }else if(kind==='result'){
    const R=p.res,T=TYPES[R.top];
    mid=`<p class="txt" ${go}>${esc(p.text)}</p>
      <div class="rcard" style="background:linear-gradient(120deg,${T.c[1]},#fff 75%)">${artBox(ART.stone(R.top,{bg:false,t2:R.second,t3:R.order[2],big:110}))}
        <div><small>STONE RESULT</small><h4>${T.name}</h4><p>${T.ko}</p><div class="rbars">${R.order.slice(0,3).map(k=>`<div><span>${TYPES[k].ko}</span><i><b style="width:${Math.min(100,R.pct[k]*2.6)}%;background:${TYPES[k].c[0]}"></b></i><em>${R.pct[k]}%</em></div>`).join('')}</div></div></div>
      ${mine?'':S.result?`<p class="compat">내 스톤(${TYPES[S.result.top].name})과의 궁합 <b>${compat(R.top)}%</b></p>`:`<a href="#test" class="pill sm" style="margin-bottom:12px" data-act="fresh">나도 테스트하고 비교하기 ${ARR}</a>`}`;
  }else{
    const T=TYPES[p.target];
    mid=`<div class="askbox" style="background:linear-gradient(120deg,${T.c[1]},#fff 80%)"><span class="tag" style="background:#fff">${tdot(p.target)}${T.name}에게 묻습니다</span><p ${go}>${esc(p.text)}</p><span class="mute" style="font-size:13px">추천 답변 ${p.comments.filter(c=>c.item).length}개 · 조각을 첨부해 답할 수 있어요</span></div>`;
  }
  const tried=it&&S.tries.includes(it.id);
  return `<article class="post k-${kind}">
    <div class="ph"><a href="#user-${encodeURIComponent(p.author)}">${avatar(p.author)}</a>
      <div class="who"><a href="#user-${encodeURIComponent(p.author)}">${esc(nameOf(p.author))}</a><small>${TYPES[u.type].name} · ${ago(p.ts)}${p.sample?' · 샘플':''}</small></div>
      <span class="kind">${KIND[kind]}</span>
      ${mine?`<button class="more-btn" data-act="del-post" data-id="${p.id}">삭제</button>`:(p.author!=='local'?`<button class="follow ${S.follows.includes(p.author)?'on':''}" data-act="follow" data-u="${esc(p.author)}">${S.follows.includes(p.author)?'팔로잉':'팔로우'}</button>`:'')}</div>
    ${mid}
    <div class="pa">
      <button class="${liked?'liked':''}" data-act="like" data-id="${p.id}">${IC.heart}<span>${p.likes+(liked?1:0)}</span></button>
      <button data-go="post-${p.id}">${IC.cmt}<span>${p.comments.length}</span></button>
      ${kind==='discovery'&&it&&!mine?`<button class="try ${tried?'on':''}" data-act="try" data-id="${it.id}">✦ ${tried?'해볼 리스트에 담음':'나도 해볼래'} <span>${(p.tries||0)+(tried?1:0)}</span></button>`:''}
      <button class="sp" data-act="copy" data-text="STONES Discovery Log · ${esc(nameOf(p.author))}: ${esc(p.text.slice(0,40))}…" aria-label="공유">${IC.share}</button>
    </div></article>`;
}

const stage3d=(cfg,fallback,cls='',style='')=>`<div class="stage3d ${cls}" style="${style}" data-3d='${JSON.stringify(cfg)}'><div class="fallback">${fallback}</div></div>`;
const emptyBox=(t,title,body,btn)=>`<div class="empty">${artBox(ART.stone(t,{bg:false,companion:false,big:130}))}<h3 class="h3">${title}</h3>${body?`<p class="body">${body}</p>`:''}${btn||''}</div>`;

/* =================== PAGES =================== */
const shead=(l,i,m)=>`<div class="shead rv"><span>${l}</span><span class="shead-i">${i}</span><span>${m}</span></div>`;
function pHome(){
  const pop=[...ITEMS].sort((a,b)=>b.saves-a.saves).slice(0,7).map(card).join('');
  const kws=['PLAYFUL','취향은 조각이다','IRIDESCENT','내 스톤 찾기','GLOSSY','새로운 취미 발견','OPAL','You are more than what you like'];
  const mq=[...kws,...kws].map((k,i)=>`<span>${k}</span><i class="orb-i" style="background:radial-gradient(circle at 35% 30%,#fff,${Object.values(ART.P)[i%6][0]} 55%,${Object.values(ART.P)[i%6][2]})"></i>`).join('');
  const voices=[...S.posts].sort((a,b)=>b.likes-a.likes).slice(0,3);
  return `
  <section class="sx ${window.__sxDone&&window.__sxPhase!=='intro'?'':'sx-intro'}" id="sx">
    <div class="sx-band">
      <div class="sx-meta"><span>Taste discovery<br>Hobby &amp; culture</span><span>Seoul<br>Korea</span><span class="sx-load">Loading<br><b id="sxPct">0%</b></span></div>
      <h1 class="sx-word" aria-label="STONES">${'STONES'.split('').map((c,i)=>`<span class="sx-l" style="--i:${i}"><span>${c}</span></span>`).join('')}</h1>
    </div>
    <div class="sx-panel">
      <div class="sx-nav">
        <nav><a href="#test" data-act="fresh">Taste Test</a>, <a href="#explore">Explore</a>, <a href="#community">Community</a></nav>
        <div class="sx-right"><span class="sx-clock" id="sxClock"></span><span class="sx-city">Seoul, KR</span><a href="#mypage">My Page</a></div>
      </div>
      <div class="sx-stage"><div class="sx-frame" id="sxFrame">${artBox(ART.abstract('sxbg','pink','lav'),'sx-bg')}${stage3d({mode:'intro'},ART.stone('lav',{bg:false,t2:'peach',t3:'aqua'}),'sx-3d')}</div></div>
      <span class="sx-scroll">[Scroll down]</span>
      <div class="sx-tag"><p>You are more than what you like.<br>당신이 좋아하는 것 너머에 숨겨진 취향을 발견해 보세요.</p><a href="#test" class="sx-cta" data-act="fresh">Discover My Taste <span>→</span></a></div>
    </div>
  </section>

  ${S.result?(()=>{const r=S.result,T=TYPES[r.top],dp=dailyPick(r),g=growth(S.meKey);return `<section class="wrap"><div class="welcome">
    <div class="wl-left">${artBox(ART.stone(r.top,{bg:false,t2:r.second,t3:r.order[2],big:110}))}<div><small>WELCOME BACK</small><h3>${esc(S.me.nick)}님의 ${T.name}</h3><p>${g&&g.count?`지금까지 ${g.count}개의 조각을 발견했어요. ${g.up[0]?`${TYPES[g.up[0]].ko} 조각이 +${g.delta[g.up[0]]}%p 자랐어요.`:''}`:'아직 기록한 발견이 없어요. 오늘 하나 시작해볼까요?'}</p><div class="wl-btns"><button class="pill sm ink" data-act="garden">내 정원 열기</button><a class="pill sm ghost" href="#mypage">내 기록 보기</a></div></div></div>
    <div class="wl-pick" data-go="item-${dp.id}">${artBox(ART.poster(dp))}<div><small>오늘의 숨은 조각 · ${TYPES[dp.tags[0]].ko} ${r.pct[dp.tags[0]]}%</small><b>${esc(dp.t)}</b><span>${esc(dp.why)}</span><button class="pill sm" data-act="draw">✦ 다른 조각 뽑기</button></div></div>
  </div></section>`})():''}
  <section class="ss" id="ss">
    <div class="ss-pin">
      <div class="wrap"><div class="shead ss-head"><span>Selected Stones</span><span class="shead-i"><b id="ssIdx">01</b> / 06</span><span>6 types · 6 feelings</span></div><div class="ss-prog"><i id="ssProg"></i></div></div>
      <div class="ss-title" id="ssTitle"><span class="ss-br">[</span><span class="ss-names">${TKEYS.map((k,i)=>`<span class="ss-name ${i?'':'on'}" data-i="${i}">${TYPES[k].name}</span>`).join('')}</span><span class="ss-br">]</span></div>
      <div class="ss-vis">${TKEYS.map((k,i)=>`<div class="ss-card ${i?'':'on'}" data-i="${i}" data-act="type-modal" data-t="${k}">${artBox(ART.stone(k,{t2:TKEYS[(i+2)%6],t3:TKEYS[(i+4)%6],big:112,bgc:TYPES[k].c[1]}))}<p class="ss-line">${TYPES[k].line}</p></div>`).join('')}</div>
      <div class="ss-foot wrap">${TKEYS.map((k,i)=>`<div class="ss-row ${i?'':'on'}" data-i="${i}"><span>${TYPES[k].ko}</span><button class="ss-btn" data-act="type-modal" data-t="${k}"><em>${TYPES[k].name}</em><b>알아보기 +</b></button><span>${TYPES[k].kw.slice(0,3).map(w=>'#'+w).join(' ')}</span></div>`).join('')}</div>
    </div>
  </section>

  <section class="block wrap">
    ${shead('About Stones','02','Since 2026')}
    <p class="manifesto rv d1">같은 영화를 좋아해도 <em>좋아하는 이유</em>는 모두 달라요. STONES는 그 이유를 읽고, 서로 다른 모양의 <span class="pebble" style="background:radial-gradient(circle at 35% 30%,#fff,#F49ABF 55%,#E0679A)"></span>취향 조각을 찾아 <em>아직 만나지 못한 경험</em>까지 이어드려요.</p>
    <div class="mani-foot rv d2">
      <div><b>8</b><p class="body">감각으로 답하는 질문. 성격 검사처럼 딱딱하지 않아요.</p></div>
      <div><b>6</b><p class="body">취향을 이루는 조각. 유형 하나로 자르지 않고 비율로 봐요.</p></div>
      <div><b>${ITEMS.length}</b><p class="body">영화·음악·전시·오프라인 취미까지, 이유와 함께 추천해요.</p></div>
    </div>
  </section>


  <section class="block wrap">
    ${shead('How It Works','03','3 steps · 3 min')}
    <div class="how">
      <div class="sticky rv"><h2 class="h2" style="margin:0 0 24px">고르고, 발견하고,<br>떠나보세요.</h2><p class="body" style="max-width:400px">테스트부터 추천까지 3분이면 충분해요. 결과는 마이페이지에 남아서 언제든 다시 꺼내볼 수 있어요.</p><a href="#test" class="pill" style="margin-top:34px" data-act="fresh">지금 시작하기 ${ARR}</a></div>
      <div class="how-steps">
        <div class="how-step rv"><div><span class="n">01 · TASTE TEST</span><h4>장면을 고르세요</h4><p class="body">끌리는 장면, 공간, 소리를 고르면 돼요. 정답은 없어요.</p></div>
          <div class="mock"><div class="q">가장 오래 머물고 싶은 공간은?</div><div class="g">${['records','gallery','rooftop','greenhouse'].map((s,i)=>`<div class="art ${i===1?'sel':''}">${ART.scene(s,'m')}</div>`).join('')}</div></div></div>
        <div class="how-step rv"><div><span class="n">02 · MY TASTE</span><h4>스톤을 확인하세요</h4><p class="body">대표 스톤과 키워드, 여섯 조각의 비율을 한눈에 보여드려요.</p></div>
          <div class="mock"><div class="q">Ripple Stone · 고요한 관찰자</div>${[['aqua',31],['lav',22],['peach',16]].map(([t,p])=>`<div class="row"><span>${TYPES[t].ko}</span><span>${p}%</span></div><div class="bar"><i style="width:${p*2.6}%;background:${ART.P[t][0]}"></i></div>`).join('')}</div></div>
        <div class="how-step rv"><div><span class="n">03 · EXPLORE</span><h4>새로운 조각을 만나요</h4><p class="body">‘왜 나에게 추천했는지’와 함께, 평소라면 몰랐을 취미까지.</p></div>
          <div class="mock"><div class="art" style="aspect-ratio:4/3;border-radius:12px">${ART.poster(ITEM.e2)}</div><div class="q" style="margin:10px 0 4px">조용한 방: 미니멀리즘 사진전</div><div class="row"><span class="iri-text" style="font-weight:600">#고요</span><span>취향 일치 96%</span></div></div></div>
      </div>
    </div>
  </section>

  <section class="wrap">
    ${shead('Popular Now','04',ITEMS.length+' pieces')}
    <div class="sec-head rv"><div><h2 class="h2">요즘 많이 저장한 조각들</h2></div><a href="#explore" class="pill sm ghost" data-act="extab" data-tab="all">전체 보기 ${ARR}</a></div>
    <div class="hscroll">${pop}</div>
  </section>

  <section class="block wrap" style="padding-bottom:0">
    ${shead('Stoners Say','05','Discovery Log')}
    <div class="sec-head rv"><div><h2 class="h2">다른 스톤들의 기록</h2></div><a href="#community" class="pill sm ghost">커뮤니티 ${ARR}</a></div>
    <div class="voices">${voices.map((p,i)=>`<div class="voice rv d${i}" data-go="post-${p.id}"><div class="ph">${avatar(p.author)}<div class="who">${esc(nameOf(p.author))}<small>${TYPES[userOf(p.author).type].name}</small></div></div><p>${esc(p.text)}</p><span class="mute" style="font-size:13px">♥ ${p.likes} · 댓글 ${p.comments.length}</span></div>`).join('')}</div>
  </section>

  <section class="wrap" style="margin-top:clamp(100px,12vw,160px)">
    <div class="band rv"><div class="bg"></div><div class="veil"></div>
      <p class="eyebrow" style="color:rgba(255,255,255,.9)">3 minutes · 8 questions</p>
      <h2 class="h2" style="margin:20px 0 40px;max-width:640px">내 스톤은<br>무슨 색일까요?</h2>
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

function radar(r,now){
  const cx=200,cy=200,R=150,ang=i=>-Math.PI/2+i*Math.PI*2/6,pt=(i,v)=>[cx+Math.cos(ang(i))*R*v,cy+Math.sin(ang(i))*R*v];
  const V=now||r.pct,mx=Math.max(...TKEYS.map(k=>Math.max(r.pct[k],V[k])));
  let s=`<svg viewBox="-40 -30 480 460"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F49ABF" stop-opacity=".75"/><stop offset=".5" stop-color="#A99AE8" stop-opacity=".6"/><stop offset="1" stop-color="#54C9DC" stop-opacity=".7"/></linearGradient><filter id="rb"><feGaussianBlur stdDeviation="14"/></filter></defs>`;
  [.25,.5,.75,1].forEach(v=>s+=`<polygon points="${TKEYS.map((_,i)=>pt(i,v).join(',')).join(' ')}" fill="none" stroke="#e2e2e8"/>`);
  TKEYS.forEach((_,i)=>s+=`<line x1="${cx}" y1="${cy}" x2="${pt(i,1)[0]}" y2="${pt(i,1)[1]}" stroke="#e2e2e8"/>`);
  if(now){const bp=TKEYS.map((k,i)=>pt(i,.15+.85*r.pct[k]/mx).join(',')).join(' ');s+=`<polygon points="${bp}" fill="none" stroke="#8a8a92" stroke-width="1.5" stroke-dasharray="5 6"/>`}
  const poly=TKEYS.map((k,i)=>pt(i,.15+.85*V[k]/mx).join(',')).join(' ');
  s+=`<polygon points="${poly}" fill="url(#rg)" filter="url(#rb)" opacity=".7"/><polygon class="poly" points="${poly}" fill="url(#rg)" stroke="#fff" stroke-width="2"/>`;
  TKEYS.forEach((k,i)=>{const [x,y]=pt(i,.15+.85*V[k]/mx),[lx,ly]=pt(i,1.2);
    s+=`<circle cx="${x}" cy="${y}" r="7" fill="${ART.P[k][0]}" stroke="#fff" stroke-width="3"/><text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-family="Inter,'Noto Sans KR'" fill="#3b3b42">${TYPES[k].ko}</text><text x="${lx}" y="${ly+18}" text-anchor="middle" font-size="12" fill="#8a8a92" font-family="Inter">${V[k]}%${now&&now[k]-r.pct[k]>0?` (+${now[k]-r.pct[k]})`:''}</text>`});
  return s+'</svg>';
}
function pResult(){
  const r=S.result;
  if(!r)return `<section class="wrap" style="padding-top:70px">${emptyBox('lav','아직 발견한 스톤이 없어요','취향 테스트를 하면 여기에 내 결과가 생겨요.',`<a href="#test" class="pill" data-act="fresh">테스트 시작하기 ${ARR}</a>`)}</section>`;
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
      <div class="r-actions"><a href="#explore" class="pill ink" data-act="extab" data-tab="foryou">맞춤 추천 보러가기 ${ARR}</a><button class="pill ghost" data-act="draw">✦ 숨은 조각 뽑기</button><button class="pill ghost" data-act="share-card">결과 카드 공유</button><a href="#room-${r.top}" class="pill ghost">${T.name.split(' ')[0]} 라운지 가기</a><button class="pill ghost" data-act="retake">다시 하기</button></div>
    </div>
    <div>${stage3d({mode:'single',types:[r.top,r.second,r.order[2]],drag:true,seed:TKEYS.indexOf(r.top)},ART.stone(r.top,{bg:false,t2:r.second,t3:r.order[2]}))}<p class="drag-hint">DRAG TO ROTATE YOUR STONE</p></div>
  </section>

  <section class="block wrap">
    <div class="compose">
      <div class="radar rv">${(()=>{const g=growth(S.meKey);return radar(r,g&&g.count?g.now:null)})()}</div>
      <div class="rv d1">
        ${(()=>{const g=growth(S.meKey);return g&&g.count?`<div class="grow-note"><b>취향이 자라고 있어요</b><span>테스트 이후 ${g.count}번의 발견으로 ${g.up.slice(0,2).map(k=>`${TYPES[k].ko} +${g.delta[k]}%p`).join(', ')||'조각들이 고르게'} 넓어졌어요. 점선은 처음 테스트한 모양이에요.</span></div>`:`<div class="grow-note"><b>이 지도는 자라요</b><span>새로운 경험을 발견 기록으로 남기면, 기록한 조각만큼 지도가 넓어져요.</span></div>`})()}
        <p class="eyebrow">Taste map</p>
        <h2 class="h2" style="margin:18px 0 36px">나를 이루는<br>여섯 가지 조각</h2>
        ${(()=>{const g=growth(S.meKey),V=g&&g.count?g.now:r.pct;return `<div class="bars">${[...TKEYS].sort((x,y)=>V[y]-V[x]).map(k=>`<div class="brow"><span class="nm"><span class="dot" style="background:${TYPES[k].c[0]}"></span>${TYPES[k].ko}</span><span class="tr"><i data-w="${V[k]}" style="background:linear-gradient(90deg,${TYPES[k].c[1]},${TYPES[k].c[0]})"></i></span><span class="pc">${V[k]}%${V[k]>r.pct[k]?`<em class="up">+${V[k]-r.pct[k]}</em>`:''}</span></div>`).join('')}</div>`})()}
      </div>
    </div>
    <div class="feats">
      <div class="feat rv"><span class="n">01 · 대표 조각</span><h4>${T.trait[0]}</h4><p class="body">${T.trait[1]} ${r.pct[r.top]}%로 가장 큰 조각이에요.</p></div>
      <div class="feat rv d1"><span class="n">02 · 섞여 있는 결</span><h4>${T2.ko}의 결이 ${r.pct[r.second]}% 섞여 있어요</h4><p class="body">${T2.mix}. 그래서 ${T.kw[0]}에만 머무르지 않고 ${T2.kw[0]}·${T2.kw[1]}의 경험에도 쉽게 마음이 열려요.</p></div>
      <div class="feat rv d2"><span class="n">03 · 내가 고른 것</span><h4>‘${esc(a1)}’를 골랐어요</h4><p class="body">‘${esc(a2)}’에 오래 있고 싶고, 쉬는 날엔 ‘${esc(a4)}’를 골랐어요. ${doer?'보는 것보다 직접 해보는 쪽':'직접 하기보다 느끼고 바라보는 쪽'}에 더 가까운 편이에요.</p></div>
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
    const A=S.adv/100,nov=S.adv>=50,list=adventure(ITEMS,r,A),top=list[0],hobbies=adventure(ITEMS.filter(i=>i.cat==='hobby'),r,A).slice(0,4);
    const advLabel=S.adv<25?'익숙한 취향 위주':S.adv<50?'익숙함 + 약간의 새로움':S.adv<75?'새로운 조각 위주':'완전히 낯선 숨은 명작';
    const low=r?[r.order[4],r.order[5]]:['aqua','lime'];
    const disc=adventure(ITEMS.filter(i=>low.includes(i.tags[0])),r,.9).slice(0,4);
    body=`${easySection()}
    <div class="dial-wrap ex-sec"><div class="dial">
        <div class="dial-head"><div><p class="eyebrow">Adventure dial</p><h3 class="h3" style="margin-top:8px">얼마나 낯선 조각을 만나볼까요?</h3></div><span class="dial-v" id="dialV">${advLabel} · ${S.adv}%</span></div>
        <input type="range" min="0" max="100" step="5" value="${S.adv}" data-act-input="adv" aria-label="모험도" style="--v:${S.adv}%">
        <div class="dial-ends"><span>익숙한 취향</span><span>숨은 명작 · 새로운 취미</span></div>
        <p class="dial-sub">알고리즘처럼 비슷한 것만 보여주지 않아요. 다이얼을 오른쪽으로 돌릴수록 ${r?`내 안의 작은 조각(${TYPES[r.order[5]].ko}·${TYPES[r.order[4]].ko})과`:'낯선 취향과'} 덜 알려진 명작 쪽으로 추천이 옮겨가요.</p></div>
      <button class="draw-cta" data-act="draw"><span class="dc-jar">${['pink','lav','aqua'].map((t,i)=>`<i style="--i:${i}">${ART.pebble(r?r.order[5-i]:t,'dc'+i)}</i>`).join('')}</span><b>오늘의 숨은 조각 뽑기</b><small>하루 3번 · 내 취향 밖의 조각을 무작위로</small></button>
    </div>
    <div class="ex-sec"><div class="feature-card rv" data-go="item-${top.id}">
        ${artBox(ART.poster(top))}
        <div class="fc-body">
          <p class="eyebrow">${r?`Top pick for ${TYPES[r.top].name}`:'Most saved this week'}</p>
          <h3 class="h2" style="font-size:clamp(32px,3.4vw,50px)">${esc(top.t)}</h3>
          <p class="body">${esc(top.d)}</p>
          <div class="reason"><b>${nov?`새로움 ${novPct(top)}%`:r?`일치 ${matchPct(top)}%`:'WHY'}</b><span>${esc(top.why)}</span></div>
          <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap"><span class="pill sm ink">자세히 보기 ${ARR}</span>${saveBtn(top.id,'pill sm ghost')}</div>
        </div></div></div>
    <div class="ex-sec"><div class="sec-head rv"><div><p class="eyebrow">For you</p><h3 class="h3" style="margin-top:12px">나에게 맞는 추천</h3></div></div>${[['movie','Movie'],['music','Music'],['exhibit','Exhibition'],['hobby','Hobby']].map(([c,en],ci)=>{const its=list.filter(i=>i.cat===c&&i.id!==top.id).slice(0,4);return its.length?`<div class="fy-cat rv"><div class="fy-head"><span class="fy-n">0${ci+1}</span><b>${CATS[c]}</b><em>${en}</em><span class="fy-line"></span><button class="fy-more" data-act="extab" data-tab="${c}">${CATS[c]} 전체 ${ITEMS.filter(i=>i.cat===c).length} ${ARR}</button></div><div class="grid">${its.map(it=>card(it,{nov})).join('')}</div></div>`:''}).join('')}</div>
    <div class="ex-sec"><div class="sec-head rv"><div><p class="eyebrow">Hobbies</p><h3 class="h3" style="margin-top:12px">이번 주말, 해볼 만한 취미</h3></div><button class="pill sm ghost" data-act="extab" data-tab="hobby">취미 전체 ${ARR}</button></div><div class="grid">${hobbies.map(it=>card(it,{nov})).join('')}</div></div>
    <div class="ex-sec"><div class="disc rv">${artBox(ART.stone(low[0],{bg:false,t2:low[1],big:110}))}
        <p class="eyebrow" style="color:rgba(255,255,255,.7)">New taste discovery</p>
        <h3 class="h2" style="margin:16px 0 14px;font-size:clamp(30px,3.6vw,52px)">평소라면 고르지 않았을,<br>하지만 의외로 잘 맞을 조각</h3>
        <p style="opacity:.75;max-width:520px;line-height:1.75">${r?`내 안에 작게 숨어 있는 ${TYPES[low[0]].ko}(${r.pct[low[0]]}%)·${TYPES[low[1]].ko}(${r.pct[low[1]]}%) 조각을 키워볼 수 있는 경험이에요.`:'익숙한 취향 바깥의 조각들을 골라봤어요.'}</p>
        <div class="grid">${disc.map(it=>card(it,{nov:true})).join('')}</div></div></div>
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
          ${m?`<p class="body" style="color:#2a2a30"><b style="font-weight:600">취향 일치 ${m}%</b>. 내 취향 중 이 부분이랑 닿아 있어요.</p>
            ${it.tags.map(t=>`<div class="mbar"><span style="width:110px">${TYPES[t].ko}</span><span class="tr"><i style="width:${Math.min(100,r.pct[t]*2.6)}%;background:${TYPES[t].c[0]}"></i></span><span class="mute">${r.pct[t]}%</span></div>`).join('')}`:''}
          <p class="body" style="color:#2a2a30;margin-top:14px">${esc(it.why)}</p>
          <div class="kws" style="margin-top:16px">${it.tags.map(t=>TYPES[t].kw.slice(0,2).map(k=>`<span class="tag" style="background:#fff"><span class="dot" style="background:${TYPES[t].c[0]}"></span>#${k}</span>`).join('')).join('')}</div>
          ${m?'':`<a href="#test" class="pill sm" style="margin-top:18px" data-act="fresh">테스트하고 나와 맞는지 확인하기</a>`}
        </div>
        <dl class="dl">${(it.x||[]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}<dt>어울리는 스톤</dt><dd>${it.tags.map(t=>TYPES[t].name).join(', ')}</dd>
          <dt>내 평가</dt><dd><div class="stars">${[1,2,3,4,5].map(n=>`<button class="${n<=my?'on':''}" data-act="rate" data-id="${id}" data-n="${n}" aria-label="${n}점">●</button>`).join('')}<span class="mute" style="font-size:13px;margin-left:8px">${my?`${my}점을 줬어요`:'경험했다면 평가해 주세요'}</span></div></dd></dl>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${saveBtn(id,`pill ${isSaved(id)?'ink':''}`)}
          <button class="pill ghost" data-act="write" data-kind="discovery" data-item="${id}">해봤어요 · 기록하기</button>
          <button class="pill ghost ${S.tries.includes(id)?'saved':''}" data-act="try" data-id="${id}">✦ ${S.tries.includes(id)?'해볼 리스트에 담음':'나도 해볼래'}</button>
          <button class="pill ghost" data-act="copy" data-text="STONES 추천 · ${esc(it.t)} : ${esc(it.why)}">${IC.share}<span>공유</span></button>
        </div>
      </div>
    </div>
    <div class="ex-sec"><div class="sec-head" style="margin-bottom:24px"><h3 class="h3">커뮤니티 후기 ${posts.length}</h3><button class="pill sm ghost" data-act="write" data-kind="discovery" data-item="${id}">기록 쓰기 +</button></div>
      ${posts.length?`<div class="feed" style="max-width:780px">${posts.map(p=>postCard(p)).join('')}</div>`:`<p class="body">아직 후기가 없어요. 첫 번째 기록을 남겨보세요.</p>`}</div>
    <div class="ex-sec"><div class="sec-head" style="margin-bottom:32px"><h3 class="h3">비슷한 결의 조각</h3></div><div class="grid">${related.map(card).join('')}</div></div>
  </section>`;
}

function pCommunity(){
  const kinds=[['all','전체'],['people','모두의 기록'],['discovery','발견 기록'],['result','결과 공유'],['ask','추천 요청'],['following','팔로잉']];
  let list=S.posts.filter(p=>S.commKind==='following'?(S.follows.includes(p.author)||p.author===S.meKey):S.commKind==='people'?!p.sample:(S.commKind==='all'||kindOf(p)===S.commKind));
  const rp=realPeople(),rposts=S.posts.filter(p=>!p.sample),rd=rposts.filter(p=>kindOf(p)==='discovery');
  const dist=TKEYS.map(k=>[k,rp.filter(x=>userOf(x).result&&userOf(x).result.top===k).length]).filter(x=>x[1]);
  if(S.commStone!=='all')list=list.filter(p=>userOf(p.author).type===S.commStone);
  list=[...list].sort((a,b)=>S.commSort==='hot'?(b.likes+b.comments.length*3)-(a.likes+a.comments.length*3):S.commSort==='surp'?(b.surprise||0)-(a.surprise||0):b.ts-a.ts);
  const gems=S.posts.filter(p=>kindOf(p)==='discovery'&&p.item&&(p.surprise||0)>=4).sort((a,b)=>b.surprise-a.surprise||b.likes-a.likes).slice(0,4);
  const myD=S.posts.filter(p=>p.author===S.meKey&&kindOf(p)==='discovery');
  const dq=DAILY_Q[new Date().getDate()%DAILY_Q.length];
  return `<section class="wrap">
    <div class="page-head fade"><div><p class="eyebrow">Community</p><h1 class="display" style="margin-top:20px">Discovery<br>Log.</h1>
      <p class="body" style="max-width:540px;margin-top:22px">알고리즘이 보여주지 않는 숨은 명작과 새로운 취미. 직접 발견한 조각을 기록하면 프로필 컬렉션에 스톤으로 쌓이고, 다른 사람의 발견은 내가 다음에 해볼 거리가 돼요.</p>
      <div class="sync-pill ${SY.status}"><i></i><span>${statusText()}</span></div></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="pill ghost" data-act="write" data-kind="ask">추천 요청하기</button><button class="pill" data-act="write" data-kind="discovery">발견 기록하기 +</button></div></div>
    <div class="lounge"><div class="sec-head" style="margin-bottom:18px"><div><p class="eyebrow">Stone Lounge</p><h3 class="h3" style="margin-top:10px">스톤별 라운지</h3></div><span class="mute" style="font-size:13px">같은 스톤끼리 한마디씩 · 계속 쌓여요</span></div>
      <div class="lg-row">${TKEYS.map(k=>{const m=chatOf(k),last=m[m.length-1];return `<a href="#room-${k}" class="lg" style="--rc:${TYPES[k].c[0]};--rc2:${TYPES[k].c[1]}"><span class="lg-top">${tdot(k)}<b>${TYPES[k].name.split(' ')[0]}</b>${S.result&&S.result.top===k?'<em>내 방</em>':''}<small>${m.length}</small></span><p>${last?esc(last.t):'아직 조용해요'}</p></a>`}).join('')}</div></div>
    <div class="archive"><div><small>STONES ARCHIVE · 모두의 기록</small><p>${rp.length?`지금까지 <b>${rp.length}</b>명의 스톤이 <b>${rd.length}</b>개의 발견과 <b>${rposts.length-rd.length}</b>개의 이야기를 남겼어요.`:rposts.length?`지금은 이 브라우저에 <b>${rposts.length}</b>개의 기록이 남아 있어요.`:'아직 남겨진 기록이 없어요. 첫 번째 발견을 남겨보세요.'}</p></div>
      ${dist.length?`<div class="adist"><div class="stack">${dist.map(([k,n])=>`<i style="flex:${n};background:${TYPES[k].c[0]}" title="${TYPES[k].name} ${n}명"></i>`).join('')}</div><div class="legend">${dist.map(([k,n])=>`<span>${tdot(k)}${TYPES[k].name.split(' ')[0]} ${n}</span>`).join('')}</div></div>`:''}</div>
    ${gems.length?`<div class="gems"><div class="sec-head" style="margin-bottom:22px"><div><p class="eyebrow">Hidden gems</p><h3 class="h3" style="margin-top:10px">이번 주, 가장 의외였던 발견</h3></div><span class="mute" style="font-size:13px">의외도 4 이상 · 자기 스톤 밖에서 찾은 조각</span></div>
      <div class="gem-row">${gems.map(p=>{const it=ITEM[p.item],u=userOf(p.author),st=p.stone||it.tags[0];return `<div class="gem" data-go="post-${p.id}">${artBox(ART.poster(it))}<div class="gem-cap"><span class="sbadge">의외도 ${p.surprise}/5</span><b>${esc(it.t)}</b><small>${esc(nameOf(p.author))} · ${TYPES[u.type].name.split(' ')[0]} → ${TYPES[st].name.split(' ')[0]}</small></div></div>`}).join('')}</div></div>`:''}
    <div class="toolbar"><div class="tabs">${kinds.map(([k,l])=>`<button class="chip ${S.commKind===k?'on':''}" data-act="commkind" data-k="${k}">${l}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><select class="select" data-act-change="commstone"><option value="all">모든 스톤의 기록</option>${TKEYS.map(k=>`<option value="${k}" ${S.commStone===k?'selected':''}>${TYPES[k].name}의 기록</option>`).join('')}</select>
      <select class="select" data-act-change="commsort"><option value="new" ${S.commSort==='new'?'selected':''}>최신순</option><option value="hot" ${S.commSort==='hot'?'selected':''}>공감순</option><option value="surp" ${S.commSort==='surp'?'selected':''}>의외도순</option></select></div></div>
    <div class="comm">
      <div class="feed">
        <div class="composer" data-act="write" data-kind="discovery">${avatar(S.meKey)}<span>${esc(S.me.nick)}님, 요즘 새로 발견한 조각이 있나요?</span><span class="pill sm" style="margin-left:auto">기록하기</span></div>
        ${list.length?list.map(p=>postCard(p)).join(''):`<div class="empty"><p class="body">${S.commKind==='following'?'팔로우한 스톤의 기록이 아직 없어요.':'조건에 맞는 기록이 없어요.'}</p></div>`}
      </div>
      <aside class="side">
        <div class="side-card rec"><h6>나의 발견 기록</h6><p class="rec-n"><b>${myD.length}</b>개의 조각을 발견했어요</p>
          <div class="rec-stones">${myD.length?myD.slice(0,10).map(p=>`<span title="${esc(p.item?ITEM[p.item].t:p.title)}">${ART.pebble(p.stone||'pink',p.id)}</span>`).join(''):`<span class="et mute" style="font-size:13px">첫 기록을 남기면 이곳에 스톤이 생겨요</span>`}</div>
          <p class="mute" style="font-size:13px;line-height:1.6;margin:12px 0 14px">기록할수록 프로필 컬렉션에 스톤이 쌓이고, 취향이 어떻게 넓어지는지 볼 수 있어요.</p>
          <a href="#mypage" class="pill sm" data-act="mp-log">내 기록 보기 ${ARR}</a></div>
        <div class="side-card"><h6>해볼 리스트 ${S.tries.length}</h6>${S.tries.length?S.tries.slice(0,4).map(id=>{const it=ITEM[id];return it?`<div class="trow"><a href="#item-${id}">${artBox(ART.poster(it))}</a><a href="#item-${id}" class="who">${esc(it.t)}<small>${CATS[it.cat]}</small></a><button class="follow" data-act="write" data-kind="discovery" data-item="${id}">해봤어요</button></div>`:''}).join(''):`<p class="mute" style="font-size:13px;line-height:1.6">다른 스톤의 기록에서 ‘나도 해볼래’를 누르면 여기에 모여요.</p>`}</div>
        <div class="side-card" style="background:linear-gradient(140deg,#fdf0f5,#f3f0fd 55%,#ebf8fa)"><h6>오늘의 질문</h6><p style="font-size:18px;font-weight:300;letter-spacing:-.02em;line-height:1.5">${dq}</p><button class="pill sm" style="margin-top:16px" data-act="write" data-kind="discovery" data-prompt="${esc(dq)}">기록으로 답하기</button></div>
        <div class="side-card"><h6>다른 스톤의 서랍</h6>${[...realPeople().filter(k=>k!==S.meKey).sort((a,b)=>S.people[b].ts-S.people[a].ts).slice(0,6),...Object.keys(SEED_USERS)].slice(0,10).map(n=>`<div class="urow"><a href="#user-${encodeURIComponent(n)}">${avatar(n)}</a><a href="#user-${encodeURIComponent(n)}" class="who">${esc(nameOf(n))}<small>${TYPES[userOf(n).type].name} · 조각 ${collectionOf(n).length}${userOf(n).sample?' · 샘플':''}</small></a><button class="follow ${S.follows.includes(n)?'on':''}" data-act="follow" data-u="${esc(n)}">${S.follows.includes(n)?'팔로잉':'팔로우'}</button></div>`).join('')}</div>
      </aside>
    </div></section>`;
}

function pPost(id){
  const p=S.posts.find(x=>x.id===id);if(!p)return pNotFound();
  const ask=kindOf(p)==='ask';
  return `<section class="wrap" style="max-width:860px">
    <a href="#community" class="back" style="margin-bottom:20px">← Discovery Log</a>
    <div class="fade">${postCard(p,true)}</div>
    <h4 style="font-weight:500;margin-top:34px">${ask?'추천 답변':'댓글'} ${p.comments.length}</h4>
    <div class="comments">${p.comments.map(c=>{const k=p.id+'_'+c.id,l=S.likedC.includes(k),ci=c.item&&ITEM[c.item];return `<div class="cmt">${avatar(c.a)}<div class="body2"><a href="#user-${encodeURIComponent(c.a)}"><b>${esc(nameOf(c.a))}</b></a><p>${esc(c.t)}</p>${ci?`<div class="post" style="padding:0;border:0;margin-top:10px">${attachBox(ci)}</div>`:''}<button class="cl ${l?'liked':''}" data-act="like-c" data-k="${k}">♥ ${(c.likes||0)+(l?1:0)}</button>${ci&&c.a!==S.meKey?` <button class="cl" data-act="try" data-id="${ci.id}">✦ ${S.tries.includes(ci.id)?'해볼 리스트에 담음':'나도 해볼래'}</button>`:''}${c.a===S.meKey?` <button class="cl" data-act="del-c" data-p="${p.id}" data-c="${c.id}">삭제</button>`:''}</div></div>`}).join('')||`<p class="mute" style="font-size:14px">${ask?'첫 번째로 조각을 추천해 주세요.':'첫 댓글을 남겨보세요.'}</p>`}</div>
    <form class="cform col" data-form="comment" data-id="${p.id}">
      <input class="field" name="c" placeholder="${ask?'어떤 조각을 추천하고 싶나요?':esc(S.me.nick)+'(으)로 댓글 달기'}" autocomplete="off" maxlength="200">
      <div style="display:flex;gap:10px"><select class="select" name="item" style="flex:1"><option value="">${ask?'추천할 조각 첨부 (선택)':'조각 첨부 (선택)'}</option>${ITEMS.map(i=>`<option value="${i.id}">${esc(i.t)} · ${CATS[i.cat]}</option>`).join('')}</select><button class="pill sm ink" type="submit">등록</button></div>
    </form>
  </section>`;
}

function profilePage(name){
  const me=name===S.meKey,u=userOf(name),T=TYPES[u.type],col=collectionOf(name),nm=nameOf(name);
  const posts=S.posts.filter(p=>p.author===name).sort((a,b)=>b.ts-a.ts),disc=posts.filter(p=>kindOf(p)==='discovery');
  const followers=u.followers+(!me&&S.follows.includes(name)?1:0),following=u.following??40;
  const tk=me?'mpTab':'pfTab',tab=S[tk];
  const tabs=[['show','쇼케이스'],['log','발견 기록'],['col','컬렉션'],...(me?[['liked','좋아요'],['settings','설정']]:[])];
  /* floating collection on the cover */
  const rpz=(u.result?u.result.order.slice(0,3):[]).map((k,i)=>({k:'res'+k,type:k,title:`${me?'나의':nm+'님의'} 스톤 조각 · ${TYPES[k].name} ${u.result.pct[k]}%`,go:'result',found:true,surprise:5-i*1.5,res:true}));
  const flList=[...rpz,...col].slice(0,14);
  const r=ART.rng('fl'+name),slots=[];
  for(let c=0;c<7;c++)slots.push([7+c*13.5,24]);for(let c=0;c<7;c++)slots.push([38+c*9.5,64]);
  const order=[...Array(14).keys()].sort(()=>r()-.5);
  const fl=flList.map((c,i)=>{const [x,y]=slots[order[i]],s=c.found?70+c.surprise*7:46+r()*14;
    return `<button class="fl ${c.found?'found':''} ${c.res?'res':''}" ${c.res&&!me?`data-act="type-modal" data-t="${c.type}"`:`data-go="${c.go}"`} style="left:${(x+r()*5-2.5).toFixed(1)}%;top:${(y+r()*12-6).toFixed(1)}%;--s:${Math.round(s)}px;--d:${(12+r()*8).toFixed(1)}s;--dl:-${(r()*12).toFixed(1)}s;--z:${(.5+r()).toFixed(2)}" aria-label="${esc(c.title)}">${ART.pebble(c.type,c.k)}<span class="fl-tip">${c.found?'발견':'저장'} · ${esc(c.title)}</span></button>`}).join('');
  const used=flList.length,tr=me?S.tries.filter(id=>ITEM[id]&&!col.some(c=>c.k===id)).slice(0,14-used):[];
  const flT=tr.map((id,i)=>{const it=ITEM[id],[x,y]=slots[order[used+i]],s=40+r()*12;return `<button class="fl try" data-go="item-${id}" style="left:${(x+r()*5-2.5).toFixed(1)}%;top:${(y+r()*12-6).toFixed(1)}%;--s:${Math.round(s)}px;--d:${(13+r()*8).toFixed(1)}s;--dl:-${(r()*12).toFixed(1)}s" aria-label="${esc(it.t)}">${ART.pebble(it.tags[0],id)}<span class="fl-tip">해볼 리스트 · ${esc(it.t)}</span></button>`}).join('');
  const covT=[...new Set([u.type,...col.map(c=>c.type),'lav','aqua'])].slice(0,4);
  /* side cards */
  const r0=me&&S.result;
  const side2=me?(r0?`<div class="pf-mini" data-go="result">${artBox(ART.stone(r0.top,{bg:false,t2:r0.second,t3:r0.order[2],big:120}))}<div><small>MY STONE</small><b>${TYPES[r0.top].name}</b><span>${TYPES[r0.top].ko} · ${r0.date}</span></div><span class="go">→</span></div>`
      :`<div class="pf-mini" data-go="test">${artBox(ART.stone('lav',{bg:false,companion:false,big:120}))}<div><small>MY STONE</small><b>아직 스톤이 없어요</b><span>테스트하고 스톤 찾기</span></div><span class="go">→</span></div>`)
    :`<div class="pf-mini" data-act="type-modal" data-t="${u.type}">${artBox(ART.stone(u.type,{bg:false,companion:false,big:120}))}<div><small>${S.result?'나와의 궁합':'THEIR STONE'}</small><b>${S.result?compat(u.type)+'%':T.name}</b><span>${T.name} · ${T.ko}</span></div><span class="go">→</span></div>`;
  let body='';
  if(tab==='show'){
    const tiles=[];
    if(me&&r0)tiles.push(`<div class="bx wide" data-go="result"><div class="bx-in" style="background:linear-gradient(120deg,${TYPES[r0.top].c[1]},#fff 60%,${TYPES[r0.second].c[1]})">${artBox(ART.stone(r0.top,{bg:false,t2:r0.second,t3:r0.order[2]}),'bx-stone')}<div class="bx-res"><small>MY STONE · ${r0.date}</small><h4>${TYPES[r0.top].name}</h4><p>${TYPES[r0.top].ko} with ${TYPES[r0.second].ko}</p><div class="kws" style="margin-top:14px">${TYPES[r0.top].kw.slice(0,3).map(k=>`<span class="tag" style="background:#fff">#${k}</span>`).join('')}</div></div></div></div>`);
    else if(!me)tiles.push(`<div class="bx wide" data-act="type-modal" data-t="${u.type}"><div class="bx-in" style="background:linear-gradient(120deg,${T.c[1]},#fff 70%)">${artBox(ART.stone(u.type,{bg:false}),'bx-stone')}<div class="bx-res"><small>STONE</small><h4>${T.name}</h4><p>${T.ko}</p><p class="body" style="margin-top:10px;font-size:14px">${T.short}</p></div></div></div>`);
    col.slice(0,tiles.length?7:8).forEach((c,i)=>{
      const wide=!tiles.length&&i===0;
      const img=c.post&&c.post.img?`<img src="${c.post.img}" alt="">`:c.it?ART.poster(c.it):ART.pebble(c.type,c.k);
      tiles.push(`<div class="bx ${wide?'wide':''}" data-go="${c.found&&c.post?'post-'+c.post.id:c.go}"><div class="bx-in">${artBox(img)}<div class="bx-cap"><b>${esc(c.title)}</b><span>${CATS[c.cat]} · ${c.found?`의외도 ${c.surprise} · ${dstr(c.post.ts)} 발견`:'저장한 조각'}</span></div>${c.found?`<span class="bx-badge">${tdot(c.type)}발견</span>`:''}</div></div>`)});
    if(me&&tiles.length<5){const have=new Set(col.map(c=>c.k));adventure(ITEMS.filter(i=>!have.has(i.id)),r0||null,.75).slice(0,5-tiles.length).forEach(it=>tiles.push(`<div class="bx ghost" data-go="item-${it.id}"><div class="bx-in">${artBox(ART.poster(it))}<div class="bx-cap"><b>${esc(it.t)}</b><span>다음에 만날 조각 · 새로움 ${novPct(it,r0||null)}%</span></div><span class="bx-badge">✦ 추천</span></div></div>`))}
    body=tiles.length?`<div class="bento">${tiles.join('')}</div>`:emptyBox('pink','아직 쇼케이스가 비어 있어요','조각을 저장하거나 발견을 기록하면 이곳이 채워져요.',`<a href="#explore" class="pill">추천 보러가기 ${ARR}</a>`);
  }else if(tab==='log'){
    const gg=growth(name);
    const base=me?(S.result?[S.result.top,S.result.second]:[u.type]):[u.type];
    const outside=disc.filter(p=>!base.includes(p.stone||(p.item?ITEM[p.item].tags[0]:u.type))).length;
    const rate=disc.length?Math.round(outside/disc.length*100):0;
    const byType=TKEYS.map(k=>[k,col.filter(c=>c.type===k).length]).filter(x=>x[1]);
    const total=byType.reduce((a,b)=>a+b[1],0)||1;
    const groups={};posts.forEach(p=>{const d=new Date(p.ts),k=`${d.getFullYear()}년 ${d.getMonth()+1}월`;(groups[k]=groups[k]||[]).push(p)});
    body=`<div class="growth">
      <div class="g-card"><small>알고리즘 밖 발견률</small><b class="iri-text">${rate}%</b><p>${disc.length}개의 발견 중 ${outside}개가 ${me&&S.result?'내 대표 스톤 두 개':'자기 스톤'} 바깥에서 찾은 조각이에요.</p></div>
      <div class="g-card"><small>발견한 조각</small><b>${disc.length}</b>${gg&&gg.up.length?`<p class="gg">${gg.up.slice(0,2).map(k=>`${tdot(k)}${TYPES[k].name.split(' ')[0]} +${gg.delta[k]}%p`).join(' ')}</p>`:''}<p>평균 의외도 ${disc.length?(disc.reduce((a,p)=>a+(p.surprise||3),0)/disc.length).toFixed(1):'–'} / 5</p></div>
      <div class="g-card wide"><small>컬렉션을 이루는 스톤</small><div class="stack">${byType.map(([k,n])=>`<i style="flex:${n};background:${TYPES[k].c[0]}" title="${TYPES[k].name} ${n}"></i>`).join('')||'<i style="flex:1;background:var(--line)"></i>'}</div><div class="legend">${byType.map(([k,n])=>`<span>${tdot(k)}${TYPES[k].name.split(' ')[0]} ${Math.round(n/total*100)}%</span>`).join('')}</div></div>
    </div>
    ${posts.length?Object.entries(groups).map(([m,ps])=>`<div class="tl-month"><h5>${m} <span>· ${ps.filter(p=>kindOf(p)==='discovery').length}개의 발견</span></h5>
      ${ps.map(p=>{const it=p.item&&ITEM[p.item],k=kindOf(p),st=k==='discovery'?(p.stone||(it?it.tags[0]:'pink')):k==='result'?p.res.top:p.target||u.type;
        return `<div class="tl" data-go="post-${p.id}"><div class="tl-dot">${ART.pebble(st,p.id)}</div><div class="tl-body"><small>${dstr(p.ts)} · ${KIND[k]}${k==='discovery'?` · ${nth(p)}번째 발견 · 의외도 ${p.surprise||3}`:''}</small>
          <b>${k==='discovery'?esc(it?it.t:p.title):k==='result'?`${TYPES[p.res.top].name} 결과 공유`:`${TYPES[p.target].name}에게 추천 요청`}</b><p>${esc(p.text)}</p></div>${it?artBox(ART.poster(it),'tl-art'):p.img?`<div class="art tl-art"><img src="${p.img}" alt="" style="width:100%;height:100%;object-fit:cover"></div>`:''}</div>`}).join('')}</div>`).join('')
      :emptyBox('peach','아직 기록이 없어요',me?'새로운 경험을 해봤다면 발견 기록으로 남겨보세요.':'',me?`<button class="pill" data-act="write" data-kind="discovery">첫 발견 기록하기 +</button>`:'')}`;
  }else if(tab==='col'){
    const cats=[['all',`전체 ${col.length}`],['found',`발견한 조각 ${col.filter(c=>c.found).length}`],['saved',`저장한 조각 ${col.filter(c=>!c.found).length}`],...(me?[['tries',`해볼 리스트 ${S.tries.length}`]]:[])];
    const ct=S.colTab;let list;
    if(ct==='tries')list=S.tries.map(id=>ITEM[id]).filter(Boolean).map(it=>({it,type:it.tags[0],title:it.t,go:'item-'+it.id,try:true}));
    else list=col.filter(c=>ct==='all'||(ct==='found'?c.found:!c.found));
    body=`<div class="tabs" style="margin-bottom:28px">${cats.map(([k,l])=>`<button class="chip ${ct===k?'on':''}" data-act="coltab" data-k="${k}">${l}</button>`).join('')}</div>
      ${list.length?`<div class="grid">${list.map(c=>c.it?card(c.it).replace('</article>',c.try&&me?`<button class="pill sm" data-act="write" data-kind="discovery" data-item="${c.it.id}">해봤어요 · 기록하기</button></article>`:c.found?`<span class="tag" style="align-self:flex-start">${tdot(c.type)}의외도 ${c.surprise}로 발견</span></article>`:'</article>'):`<article class="card" data-go="${c.go}">${artBox(ART.stone(c.type,{companion:false}))}<h5>${esc(c.title)}</h5><div class="meta">${CATS[c.cat]} · 직접 찾은 조각</div></article>`).join('')}</div>`
        :`<p class="body">${ct==='tries'?'커뮤니티에서 ‘나도 해볼래’를 누른 조각이 여기에 모여요.':'아직 조각이 없어요.'}</p>`}`;
  }else if(tab==='liked'){
    const lp=S.posts.filter(p=>S.liked.includes(p.id));
    body=lp.length?`<div class="feed" style="max-width:780px">${lp.map(p=>postCard(p)).join('')}</div>`:emptyBox('pink','공감한 기록이 없어요','',`<a href="#community" class="pill">Discovery Log 둘러보기 ${ARR}</a>`);
  }else body=settingsBody();
  return `<section class="wrap pf">
    <div class="pf-shell fade">
      <div class="pf-cover">${artBox(ART.cover(name,covT))}<div class="floaters">${fl}${flT}</div>
        <span class="cover-label">${esc(nm)}'s STONE COLLECTION · ${col.length}</span></div>
      <div class="pf-body">
        <aside class="pf-side">
          <div class="pf-card"><div class="pf-av">${ART.avatar(u.type)}</div>
            <h1>${esc(nm)}</h1>${u.sample?'<span class="tag" style="margin-top:8px">샘플 스톤</span>':''}<p class="pf-type">${tdot(u.type)}${T.name} · ${T.ko}</p><p class="pf-bio">${esc(u.bio)}</p>
            <div class="pf-stats"><div><b>${followers}</b><span>팔로워</span></div><div><b>${following}</b><span>팔로잉</span></div><div><b>${disc.length}</b><span>발견</span></div></div>
            <div class="pf-icons"><button data-act="copy" data-text="STONES · ${esc(nm)}님의 스톤 컬렉션 (${T.name}) · 조각 ${col.length}개" aria-label="프로필 공유">${IC.share}</button><button data-act="${tk}" data-tab="col" aria-label="컬렉션">${IC.save}</button><button data-act="type-modal" data-t="${u.type}" aria-label="스톤 정보"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><ellipse cx="12" cy="13" rx="8" ry="6.5"/><path d="M8.5 10.5c.8-1 2-1.6 3.2-1.6" stroke-linecap="round"/></svg></button></div>
            ${me?`<button class="pill ink pf-btn" data-act="edit-profile">프로필 편집</button>`:`<button class="pill ${S.follows.includes(name)?'ghost':'ink'} pf-btn" data-act="follow" data-u="${esc(name)}">${S.follows.includes(name)?'팔로잉':'팔로우'}</button>`}
          </div>
          ${side2}
          ${me?`<div class="pf-card small"><h6>해볼 리스트 ${S.tries.length}</h6>${S.tries.length?S.tries.slice(0,3).map(id=>{const it=ITEM[id];return it?`<div class="trow"><a href="#item-${id}">${artBox(ART.poster(it))}</a><a href="#item-${id}" class="who">${esc(it.t)}<small>${CATS[it.cat]}</small></a><button class="follow" data-act="write" data-kind="discovery" data-item="${id}">해봤어요</button></div>`:''}).join(''):`<p class="mute" style="font-size:13px;line-height:1.6;text-align:left">커뮤니티에서 ‘나도 해볼래’를 누르면 여기에 담겨요.</p>`}<button class="pill sm ghost" style="margin-top:12px;width:100%" data-act="write" data-kind="discovery">발견 기록하기 +</button></div>`
            :`<div class="pf-card small"><h6>${esc(nm)}님의 최근 발견</h6>${disc.slice(0,3).map(p=>{const it=p.item&&ITEM[p.item];return it?`<div class="trow"><a href="#post-${p.id}">${artBox(ART.poster(it))}</a><a href="#post-${p.id}" class="who">${esc(it.t)}<small>의외도 ${p.surprise||3} · ${dstr(p.ts)}</small></a></div>`:''}).join('')||'<p class="mute" style="font-size:13px">아직 기록이 없어요.</p>'}</div>`}
        </aside>
        <div class="pf-main">
          <div class="pf-tabs">${tabs.map(([k,l])=>`<button class="${tab===k?'on':''}" data-act="${tk}" data-tab="${k}">${l}</button>`).join('')}</div>
          ${body}
        </div>
      </div>
    </div>
  </section>`;
}
function settingsBody(){
  return `<div class="set-group">
      <h5>프로필</h5>
      <div class="set-row"><div><h6>프로필 편집</h6><p>닉네임, 소개, 프로필 스톤을 바꿀 수 있어요.</p></div><button class="pill sm ghost" data-act="edit-profile">편집</button></div>
      <h5>알림</h5>
      <div class="set-row"><div><h6>새 추천 알림</h6><p>내 스톤에 맞는 새 콘텐츠가 올라오면 알려드려요.</p></div><button class="switch ${S.notify.rec?'on':''}" data-act="notify" data-k="rec" aria-label="새 추천 알림"></button></div>
      <div class="set-row"><div><h6>커뮤니티 알림</h6><p>내 기록에 공감과 댓글이 달리면 알려드려요.</p></div><button class="switch ${S.notify.comm?'on':''}" data-act="notify" data-k="comm" aria-label="커뮤니티 알림"></button></div>
      <div class="set-row"><div><h6>STONES 레터</h6><p>격주로 새로운 취미와 전시 소식을 보내드려요.</p></div><button class="switch ${S.notify.news?'on':''}" data-act="notify" data-k="news" aria-label="레터"></button></div>
      <h5>데이터</h5>
      <div class="set-row"><div><h6>저장 목록 비우기</h6><p>저장한 콘텐츠 ${S.saved.length}개를 모두 삭제해요.</p></div><button class="pill sm ghost" data-act="ask" data-what="saved">비우기</button></div>
      <div class="set-row"><div><h6>취향 결과 초기화</h6><p>현재 결과와 변화 기록을 모두 지워요.</p></div><button class="pill sm ghost" data-act="ask" data-what="result">초기화</button></div>
      <div class="set-row"><div><h6>모든 데이터 초기화</h6><p>저장, 기록, 공감, 팔로우를 처음 상태로 돌려요.</p></div><button class="pill sm ghost" data-act="ask" data-what="all">전체 초기화</button></div>
    </div>`;
}
const pUser=name=>{if(!(name in SEED_USERS)&&!(name in S.people)&&name!==S.meKey){if(SY.db&&!SY.ready)return `<section class="wrap" style="padding-top:70px">${emptyBox('lav','기록을 불러오는 중이에요','','')}</section>`;return pNotFound()}return profilePage(name)};
const pMy=()=>profilePage(S.meKey);



/* =================== EASY · 오늘 바로 따라 하기 =================== */
function easyList(){const r=S.result;if(!r)return [...EASY];const w=t=>r.pct[t]||0;return [...EASY].sort((a,b)=>(w(b.tags[0])+w(b.tags[1])*.5)-(w(a.tags[0])+w(a.tags[1])*.5))}
function easyCard(z){const t=z.tags[0],T=TYPES[t],done=S.easyDone.includes(z.id);
  return `<article class="ez ${done?'done':''}" style="--ec:${T.c[0]};--ec2:${T.c[1]}" data-act="easy" data-id="${z.id}">
    <div class="ez-top"><span class="ez-peb">${ART.pebble(t,'ez'+z.id)}</span><span class="ez-meta">${z.min}분 · ${z.steps.length}단계</span>${done?'<span class="ez-done">✓ 해봤어요</span>':''}</div>
    <h5>${esc(z.t)}</h5><p>${esc(z.d)}</p>
    <ol class="ez-steps">${z.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <span class="ez-go">따라 하기 ${ARR}</span></article>`}
function easySection(){const L=easyList(),r=S.result;
  return `<div class="easy ex-sec first"><div class="sec-head" style="margin-bottom:22px"><div><p class="eyebrow">Start small · 오늘 바로</p><h3 class="h3" style="margin-top:12px">${r?`${TYPES[r.top].name.split(' ')[0]}에게 맞는 `:''}작은 취미, 지금 따라 해봐요</h3></div><span class="mute" style="font-size:13px">준비물 없이 5~20분 · 해봤으면 발견으로 기록돼요</span></div>
    <div class="ez-row">${L.map(easyCard).join('')}</div></div>`}
let EZ={id:null,on:[],end:0,iv:0};
function easyModal(id){const z=EASY.find(x=>x.id===id);if(!z)return;if(EZ.id!==id){EZ={id,on:[],end:0,iv:EZ.iv}}drawEasy()}
function drawEasy(){const z=EASY.find(x=>x.id===EZ.id),t=z.tags[0],T=TYPES[t],n=EZ.on.length,all=n===z.steps.length;
  modal(`<div class="ezm" style="--ec:${T.c[0]};--ec2:${T.c[1]}">
    <div class="ezm-head"><span class="ez-peb big">${ART.pebble(t,'ezm'+z.id)}</span><div><p class="eyebrow">${z.min}분 · ${z.tags.map(k=>TYPES[k].ko).join(' · ')}</p><h3 style="margin:8px 0 4px">${esc(z.t)}</h3><p class="body" style="font-size:14px">${esc(z.d)}</p></div></div>
    <div class="ezm-bar"><i style="width:${n/z.steps.length*100}%"></i></div>
    <div class="ezm-steps">${z.steps.map((s,i)=>`<button class="ezm-step ${EZ.on.includes(i)?'on':''}" data-act="easy-step" data-i="${i}"><span class="ck">${EZ.on.includes(i)?'✓':i+1}</span><span>${esc(s)}</span></button>`).join('')}</div>
    <div class="ezm-timer"><span id="ezClock">${EZ.end?'':fmtT(z.min*60)}</span><button class="pill sm ghost" data-act="easy-timer">${EZ.end?'타이머 멈추기':`${z.min}분 타이머 시작`}</button></div>
    <div class="row"><button class="pill sm ghost" data-act="modal-close">나중에 할게요</button><button class="pill sm ${all?'ink':'ghost'}" data-act="easy-done" ${all?'':'disabled'}>${all?'다 했어요 · 발견으로 기록하기':`${z.steps.length-n}단계 남았어요`}</button></div></div>`);
  tickEasy()}
const fmtT=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function tickEasy(){clearInterval(EZ.iv);if(!EZ.end)return;const f=()=>{const c=$('#ezClock');if(!c||!$('#modal').classList.contains('open')){clearInterval(EZ.iv);return}const s=Math.max(0,Math.round((EZ.end-Date.now())/1000));c.textContent=s?fmtT(s):'시간 다 됐어요!';if(!s){clearInterval(EZ.iv);EZ.end=0;toast('타이머 끝! 어땠는지 기록해볼까요?')}};f();EZ.iv=setInterval(f,1000)}

/* =================== STONE LOUNGE (유형별 단톡방) =================== */
function chatOf(t){
  const seed=(SEED_CHAT[t]||[]).map((c,i)=>({id:'sd'+t+i,seed:true,n:c.n,t:c.t,ts:Date.now()-c.h*3600e3,room:t}));
  const others=Object.entries(S.people).filter(([k])=>k!==S.meKey).flatMap(([k,d])=>d.chats.filter(c=>c.room===t).map(c=>({...c,a:k})));
  const mine=S.myChats.filter(c=>c.room===t).map(c=>({...c,a:S.meKey}));
  return [...seed,...others,...mine].sort((x,y)=>x.ts-y.ts);
}
const roomMembers=t=>Object.entries(S.people).filter(([k,d])=>k!==S.meKey&&d.result&&d.result.top===t).length+(S.result&&S.result.top===t?1:0)+(SEED_CHAT[t]||[]).length;
function msgHTML(c,room){
  const mine=c.a===S.meKey;let nick,type,link='';
  if(c.seed){nick=c.n;type=room}else{const u=userOf(c.a);nick=u.nick;type=(u.result&&u.result.top)||u.type;if(!mine)link=`#user-${encodeURIComponent(c.a)}`}
  const visit=type!==room?`<span class="visit">${tdot(type)}놀러 온 ${TYPES[type].name.split(' ')[0]}</span>`:'';
  const av=`<span class="mav">${ART.avatar(type)}</span>`;
  return `<div class="msg ${mine?'me':''}">${mine?'':(link?`<a href="${link}">${av}</a>`:av)}<div class="mb"><span class="who">${mine?'나':esc(nick)}${visit}<em>${ago(c.ts)}</em></span><p>${esc(c.t)}</p>${mine?`<button class="mdel" data-act="del-chat" data-id="${c.id}">삭제</button>`:''}</div></div>`;
}
function chatForm(t,fromModal){
  const T=TYPES[t];
  if(!S.result)return `<div class="room-lock"><span>취향 테스트를 하면 한마디를 남길 수 있어요.</span><a href="#test" class="pill sm ink" data-act="fresh">테스트하기 ${ARR}</a></div>`;
  const home=S.result.top===t;
  return `<form class="room-form" data-form="chat" data-room="${t}" ${fromModal?'data-after="room"':''}><span class="mav">${ART.avatar(S.result.top)}</span><input name="m" maxlength="140" autocomplete="off" placeholder="${home?`${T.name.split(' ')[0]}들에게 한마디…`:`놀러 온 김에 한마디…`}" required><button class="pill sm ink" type="submit">남기기</button></form>`;
}
function pRoom(t){
  if(!(t in TYPES))t=S.result?S.result.top:'lav';
  const T=TYPES[t],msgs=chatOf(t),home=S.result&&S.result.top===t;
  const link=location.href.split('#')[0]+'#room-'+t;
  return `<section class="wrap room" style="--rc:${T.c[0]};--rc2:${T.c[1]};--rc3:${T.c[2]}">
    <a href="#community" class="back">← Community</a>
    <div class="room-head fade">
      <div class="rh-stone">${artBox(ART.stone(t,{bg:false,companion:false,big:130}))}</div>
      <div class="rh-txt"><p class="eyebrow">Stone Lounge · ${T.ko}</p><h1 class="h2">${T.name} 라운지</h1>
        <p class="body">${home?'내 스톤방이에요. ':''}같은 스톤끼리 한마디씩 남기는 방이에요. 남긴 말은 사라지지 않고 계속 쌓여서, 나중에 들어온 친구들도 모두 볼 수 있어요.</p>
        <div class="room-meta"><span>${tdot(t)}${roomMembers(t)}명의 ${T.name.split(' ')[0]}</span><span>한마디 ${msgs.length}개</span><button class="pill sm ghost" data-act="copy" data-text="${esc(link)}">친구 초대 링크 복사</button></div>
        <div class="sync-pill ${SY.status}"><i></i><span>${statusText()}</span></div></div>
    </div>
    <div class="room-tabs">${TKEYS.map(k=>`<a href="#room-${k}" class="chip ${k===t?'on':''}">${tdot(k)}${TYPES[k].name.split(' ')[0]}${S.result&&S.result.top===k?' · 내 방':''} <span class="n">${chatOf(k).length}</span></a>`).join('')}</div>
    <div class="room-box">
      <div class="chat" id="chat">${msgs.map(c=>msgHTML(c,t)).join('')}</div>
      ${chatForm(t)}
    </div>
  </section>`;
}
function roomModal(t){
  const T=TYPES[t],msgs=chatOf(t).slice(-3);
  modal(`<div class="room-pop" style="--rc:${T.c[0]};--rc2:${T.c[1]}"><div class="rp-head">${artBox(ART.stone(t,{bg:false,companion:false,big:110}))}<div><p class="eyebrow">Stone Lounge</p><h3 style="margin:8px 0 6px">${T.name} 라운지에 들어왔어요</h3><p class="body" style="font-size:14px">나와 같은 스톤 ${roomMembers(t)}명이 모인 방이에요. 첫 한마디를 남겨보세요.</p></div></div>
    <div class="chat mini">${msgs.map(c=>msgHTML(c,t)).join('')}</div>
    ${chatForm(t,true)}
    <div class="row"><button class="pill sm ghost" data-act="modal-close">결과 먼저 볼게요</button><a href="#room-${t}" class="pill sm">라운지 구경하기 ${ARR}</a></div></div>`);
  setTimeout(()=>{const i=$('#sheet .room-form input');i&&i.focus({preventScroll:true})},300);
}

const pNotFound=()=>`<section class="wrap" style="padding-top:70px">${emptyBox('lav','페이지를 찾을 수 없어요','',`<a href="#home" class="pill">홈으로</a>`)}</section>`;

/* =================== ROUTER =================== */
let handles=[],lastRoute='';
function mount3D(){
  $$('[data-3d]:not([data-w])').forEach(el=>{el.dataset.w=1;setTimeout(()=>{if(el.isConnected&&!el.classList.contains('gl-on'))el.classList.add('gl-fail')},4500)});
  if(!window.STONES3D)return;
  $$('[data-3d]:not([data-m])').forEach(el=>{el.dataset.m=1;try{handles.push(STONES3D.mount(el,JSON.parse(el.dataset['3d'])))}catch(e){el.classList.add('gl-fail')}});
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
  else if(h.startsWith('user-'))html=pUser(h.slice(5));else if(h==='room'||h.startsWith('room-'))html=pRoom(h.slice(5));else{html=pNotFound();key='home'}
  $('#app').innerHTML=html;
  const map={item:'explore',post:'community',user:'community',room:'community'};
  $$('nav.main a').forEach(a=>a.classList.toggle('on',a.dataset.r===(map[key]||key)));
  $('footer').style.display=key==='test'?'none':'';document.body.dataset.route=key;
  $('#savedBadge').textContent=S.saved.length||'';$('#savedBadge').style.display=S.saved.length?'':'none';
  requestAnimationFrame(()=>{sxInit();tuneMarquee();zoomBands();$$('.pf-cover').forEach(c=>{const fl=c.querySelector('.floaters');c.onmousemove=e=>{const r=c.getBoundingClientRect();fl.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5).toFixed(3));fl.style.setProperty('--my',((e.clientY-r.top)/r.height-.5).toFixed(3))};c.onmouseleave=()=>{fl.style.setProperty('--mx',0);fl.style.setProperty('--my',0)}});$$('.tr i[data-w]').forEach(i=>i.style.width=Math.min(100,i.dataset.w*2.4)+'%');mount3D();reveal();const ch=$('#app #chat');if(ch)ch.scrollTop=ch.scrollHeight});
  if(h!==lastRoute)window.scrollTo(0,0);
  lastRoute=h;
}
function rerender(){const y=scrollY;lastRoute=decodeURIComponent(location.hash.slice(1))||'home';render();window.scrollTo(0,y)}
const go=h=>{if(location.hash==='#'+h)render();else location.hash=h};
window.addEventListener('hashchange',()=>{closeModal();render()});
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let zTick=0;
function zoomBands(){zTick=0;if(RM.matches)return;const vh=innerHeight;
  $$('.band .bg').forEach(bg=>{const r=bg.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;
    const p=Math.min(1,Math.max(0,(vh-r.top)/(vh+r.height)));bg.style.setProperty('--zoom',(1.04+p*p*.55).toFixed(4))})}
function tuneMarquee(){$$('.marquee .track').forEach(t=>{const half=t.scrollWidth/2;t.style.setProperty('--mqd',Math.max(40,half/34).toFixed(1)+'s')})}
window.addEventListener('scroll',()=>{$('header.top').classList.toggle('scrolled',scrollY>10);sxScroll();ssScroll();if(!zTick)zTick=requestAnimationFrame(zoomBands)},{passive:true});
window.addEventListener('resize',()=>{tuneMarquee();zoomBands()});
document.fonts&&document.fonts.ready.then(tuneMarquee);

/* =================== ACTIONS =================== */
function next(){const T=S.test;if(T.answers[T.step]==null)return;if(T.step<Q.length-1){T.step++;render()}else startLoading()}
function startLoading(){
  const T=S.test;T.loading=true;render();
  const msgs=['선택한 장면들을 모으는 중…','스톤 모양을 잡는 중…','취향 조각을 맞추는 중…'];let i=0;
  const iv=setInterval(()=>{i++;const m=$('#lmsg');if(!m){clearInterval(iv);return}
    if(i<msgs.length){m.style.opacity=0;setTimeout(()=>{m.textContent=msgs[i];m.style.opacity=1},250);$$('.dots i').forEach((d,k)=>d.classList.toggle('on',k<=i))}
    else{clearInterval(iv);S.result=computeResult(T.answers);S.history.push(S.result);if(S.history.length>8)S.history.shift();persist();S.test={step:-1,answers:[],loading:false};S.exTab='foryou';go('result');const top=S.result.top;setTimeout(()=>{if(location.hash==='#result')roomModal(top)},1500)}},1100);
}
function modal(html,wide){const s=$('#sheet');s.className='sheet'+(wide?' wide':'');s.innerHTML=html;$('#modal').classList.add('open')}
function closeModal(){$('#modal').classList.remove('open')}
let draftImg=null;
let W={kind:'discovery',item:'',stone:'',surp:3,target:'aqua',prompt:''};
function writeModal(kind,itemId,prompt){
  draftImg=null;W={kind:kind||'discovery',item:itemId||'',stone:itemId&&ITEM[itemId]?ITEM[itemId].tags[0]:'',surp:3,target:S.result?S.result.order[5]:'aqua',prompt:prompt||''};
  drawWrite();
}
function drawWrite(){
  const k=W.kind,keep=$('#wtext')?$('#wtext').value:'',keepT=$('#sheet [name=title]')?.value||'',keepC=$('#sheet [name=cat]')?.value||'';
  const seg=Object.entries(KIND).map(([kk,l])=>`<button type="button" class="${k===kk?'on':''}" data-act="wkind" data-k="${kk}">${l}</button>`).join('');
  let fields='';
  if(k==='discovery'){
    const opts=['<option value="">목록에서 고르기</option>',...ITEMS.map(i=>`<option value="${i.id}" ${i.id===W.item?'selected':''}>${esc(i.t)} · ${CATS[i.cat]}</option>`),`<option value="__custom" ${W.item==='__custom'?'selected':''}>목록에 없어요 · 직접 입력</option>`].join('');
    const st=W.stone||'pink';
    fields=`<label>무엇을 발견했나요?</label><select class="field" name="item" data-act-change="witem">${opts}</select>
      <div id="customF" style="display:${W.item==='__custom'?'grid':'none'};grid-template-columns:1fr 160px;gap:10px;margin-top:10px"><input class="field" name="title" value="${esc(keepT)}" placeholder="예: 동네 LP 바, 오래된 단편소설" maxlength="40"><select class="field" name="cat">${Object.entries(CATS).map(([kk,v])=>`<option value="${kk}" ${kk===keepC?'selected':''}>${v}</option>`).join('')}</select></div>
      <label>어떤 조각이었나요? <span class="mute">· 컬렉션에 이 색의 스톤으로 쌓여요</span></label>
      <div class="swatches">${TKEYS.map(t=>`<button type="button" class="${t===st?'on':''}" data-act="wstone" data-t="${t}" style="background:radial-gradient(circle at 35% 30%,#fff,${TYPES[t].c[0]} 60%,${TYPES[t].c[2]})" title="${TYPES[t].name}"></button>`).join('')}<span class="mute" style="font-size:13px;margin-left:8px;align-self:center">${TYPES[st].name} · ${TYPES[st].ko}</span></div>
      <label>얼마나 의외였나요?</label><div class="surp-pick">${[1,2,3,4,5].map(n=>`<button type="button" class="${n===W.surp?'on':''}" data-act="wsurp" data-n="${n}"><b>${n}</b><span>${SURP[n]}</span></button>`).join('')}</div>
      <label>기록</label><textarea id="wtext" class="field" name="text" maxlength="600" placeholder="${W.prompt?esc(W.prompt):'어떤 경험이었나요? 평소의 나라면 고르지 않았을 이유, 해보고 달라진 점을 남겨보세요.'}" required>${esc(keep)}</textarea>
      <label>사진 (선택)</label><label class="upload" style="margin:0"><input type="file" accept="image/*" name="img" hidden><span id="upPrev">${draftImg?`<img src="${draftImg}" alt=""> 사진이 첨부됐어요`:'＋ 사진 추가하기'}</span></label>`;
  }else if(k==='result'){
    const r=S.result;
    fields=r?`<div class="rcard" style="margin-top:20px;background:linear-gradient(120deg,${TYPES[r.top].c[1]},#fff 75%)">${artBox(ART.stone(r.top,{bg:false,t2:r.second,t3:r.order[2],big:110}))}<div><small>MY STONE · ${r.date}</small><h4>${TYPES[r.top].name}</h4><p>${TYPES[r.top].ko}</p><div class="rbars">${r.order.slice(0,3).map(t=>`<div><span>${TYPES[t].ko}</span><i><b style="width:${Math.min(100,r.pct[t]*2.6)}%;background:${TYPES[t].c[0]}"></b></i><em>${r.pct[t]}%</em></div>`).join('')}</div></div></div>
      <label>한마디</label><textarea id="wtext" class="field" name="text" maxlength="400" placeholder="결과가 맞았나요? 어떤 조각을 키워보고 싶나요?" required>${esc(keep)}</textarea>`
      :`<div class="empty" style="margin-top:20px;padding:40px 20px"><p class="body">공유할 결과가 아직 없어요.</p><a href="#test" class="pill sm ink" data-act="fresh">테스트하러 가기 ${ARR}</a></div>`;
  }else{
    fields=`<label>어떤 스톤에게 물어볼까요?</label><div class="swatches">${TKEYS.map(t=>`<button type="button" class="${t===W.target?'on':''}" data-act="wtarget" data-t="${t}" style="background:radial-gradient(circle at 35% 30%,#fff,${TYPES[t].c[0]} 60%,${TYPES[t].c[2]})" title="${TYPES[t].name}"></button>`).join('')}<span class="mute" style="font-size:13px;margin-left:8px;align-self:center">${TYPES[W.target].name}에게</span></div>
      <label>질문</label><textarea id="wtext" class="field" name="text" maxlength="400" placeholder="예: 조용한 걸 좋아하는데, 처음 해볼 만한 활동적인 취미가 있을까요?" required>${esc(keep)}</textarea>`;
  }
  modal(`<h3>새 기록</h3><div class="seg">${seg}</div><form data-form="post">${fields}
    <div class="row"><button type="button" class="pill sm ghost" data-act="modal-close">취소</button>${k==='result'&&!S.result?'':`<button type="submit" class="pill sm ink">${k==='discovery'?'기록하고 스톤 받기':k==='result'?'결과 공유하기':'질문 올리기'}</button>`}</div></form>`);
}

function drawState(){const d=new Date().toDateString();if(S.draw.d!==d)S.draw={d,n:0,ids:[]};return S.draw}
function drawModal(reveal){
  const r=S.result,st=drawState(),left=3-st.n,jarT=r?r.order.slice(3).reverse():['lav','aqua','lime'];
  const last=reveal&&st.ids.length?ITEM[st.ids[st.ids.length-1]]:null;
  const res=last?`<div class="draw-res">${artBox(ART.poster(last))}<div><small>${CATS[last.cat]} · 새로움 ${novPct(last)}%${last.saves<900?' · 숨은 명작':''}</small><h4>${esc(last.t)}</h4><p class="body">${r?`내 안에 ${r.pct[last.tags[0]]}%밖에 없는 ${TYPES[last.tags[0]].ko} 조각이에요. `:''}${esc(last.why)}</p>
    <div class="row" style="justify-content:flex-start;margin-top:14px">${saveBtn(last.id,'pill sm ghost')}<button class="pill sm ghost ${S.tries.includes(last.id)?'saved':''}" data-act="try" data-id="${last.id}">✦ ${S.tries.includes(last.id)?'해볼 리스트에 담음':'나도 해볼래'}</button><a class="pill sm ink" href="#item-${last.id}">자세히 보기 ${ARR}</a></div></div></div>`:'';
  modal(`<p class="eyebrow">Stone draw</p><h3 style="margin-top:10px">오늘의 숨은 조각 뽑기</h3>
    <p class="body" style="margin-top:-8px">${r?`내 안에서 제일 작은 조각(${jarT.map(t=>TYPES[t].ko).join(', ')})만 모아 둔 병이에요. 평소라면 안 골랐을 걸 하나 꺼내줘요.`:'아직 테스트 전이라 모든 스톤의 조각이 섞여 있어요.'}</p>
    <div class="jar ${last?'opened':''}" id="jar">${[...jarT,...jarT,...jarT].map((t,i)=>`<i style="--i:${i}">${ART.pebble(t,'j'+i)}</i>`).join('')}</div>${res}
    <div class="row"><span class="mute" style="margin-right:auto;align-self:center;font-size:13px">오늘 남은 뽑기 ${left}/3</span><button class="pill sm ghost" data-act="modal-close">닫기</button>${left>0?`<button class="pill sm ${last?'ghost':'ink'}" data-act="draw-go">${last?'한 번 더 뽑기':'병 흔들어 뽑기'}</button>`:`<span class="pill sm ghost" style="pointer-events:none">내일 다시 뽑을 수 있어요</span>`}</div>`,true);
}
function drawGo(){
  const st=drawState();if(st.n>=3)return;const r=S.result;
  let pool=hiddenPool(r).filter(i=>!st.ids.includes(i.id)&&!S.saved.includes(i.id));if(!pool.length)pool=ITEMS.filter(i=>!st.ids.includes(i.id));
  const w=pool.map(i=>.3+novelty(i,r)),tot=w.reduce((x,y)=>x+y,0);let x=Math.random()*tot,pick=pool[0];for(let k=0;k<pool.length;k++){x-=w[k];if(x<=0){pick=pool[k];break}}
  st.n++;st.ids.push(pick.id);persist();
  const jar=$('#jar');const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(jar&&!rm){jar.classList.remove('opened');jar.classList.add('shake');setTimeout(()=>drawModal(true),950)}else drawModal(true);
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
  const text=`나의 스톤은 ${T.name} (${T.ko}) · ${T.kw.slice(0,3).map(k=>'#'+k).join(' ')} · STONES에서 너의 스톤도 찾아봐!`;
  modal(`<div class="share-card">${artBox(ART.stone(r.top,{t2:r.second,t3:r.order[2],big:120,bgc:T.c[1]}))}<div class="sc-in"><span style="font-size:12px;letter-spacing:.16em">STONES · ${r.date}</span><span class="en">${T.name.split(' ')[0]}<br>Stone</span><b style="margin-top:12px;font-size:16px">${T.ko}</b><span style="font-size:13px;margin-top:6px;color:#3b3b42">${T.kw.slice(0,3).map(k=>'#'+k).join(' ')}</span></div></div>
    <p class="body" style="text-align:center;margin-top:18px;font-size:14px">카드를 캡처하거나, 아래 버튼으로 소개 문구를 복사해 공유해 보세요.</p>
    <div class="row" style="justify-content:center"><button class="pill sm ghost" data-act="modal-close">닫기</button><button class="pill sm ghost" data-act="copy" data-text="${esc(text)}">문구 복사하기</button><button class="pill sm ink" data-act="write" data-kind="result">Discovery Log에 공유</button></div>`);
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
  const us=[...realPeople(),...Object.keys(SEED_USERS)].filter(n=>nameOf(n).toLowerCase().includes(q)).slice(0,6);
  if(!it.length&&!ps.length&&!us.length)return `<p class="body">‘${esc(q)}’에 맞는 결과가 없어요.</p>`;
  return it.map(i=>`<a href="#item-${i.id}" data-act="sclose">${artBox(ART.poster(i))}<span><b style="font-weight:500">${esc(i.t)}</b><small>${CATS[i.cat]} · ${esc(i.meta)}</small></span></a>`).join('')
    +ps.map(p=>`<a href="#post-${p.id}" data-act="sclose">${avatar(p.author)}<span><b style="font-weight:500">${esc(p.text.slice(0,36))}…</b><small>커뮤니티 · ${esc(nameOf(p.author))}</small></span></a>`).join('')
    +us.map(n=>`<a href="#user-${encodeURIComponent(n)}" data-act="sclose">${avatar(n)}<span><b style="font-weight:500">${esc(nameOf(n))}</b><small>스톤 · ${TYPES[userOf(n).type].name}</small></span></a>`).join('');
}

document.addEventListener('click',e=>{
  const sameA=e.target.closest('a[href^="#"]');if(sameA&&sameA.getAttribute('href')!=='#'&&sameA.getAttribute('href')===location.hash){closeModal();$('#sov').classList.remove('open');$('#mnav').classList.remove('open');setTimeout(()=>rerender(),0)}
  const el=e.target.closest('[data-act]');
  if(el){const a=el.dataset.act;
    switch(a){
      case 'garden':e.preventDefault();$('#mnav').classList.remove('open');$('.fab-dot')?.remove();window.GARDEN&&GARDEN.open();return;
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
        persist();rerender();if($('#jar'))drawModal(true);const nb=$(`[data-act=save][data-id="${id}"]`);nb?.classList.add('pop');return}
      case 'like':{e.stopPropagation();const id=el.dataset.id;
        if(S.liked.includes(id))S.liked=S.liked.filter(x=>x!==id);else S.liked.push(id);persist();
        const p=S.posts.find(x=>x.id===id),on=S.liked.includes(id);
        $$(`[data-act=like][data-id="${id}"]`).forEach(b=>{b.classList.toggle('liked',on);b.querySelector('span').textContent=p.likes+(on?1:0)});return}
      case 'easy':easyModal(el.dataset.id);return;
      case 'easy-step':{const i=+el.dataset.i;EZ.on=EZ.on.includes(i)?EZ.on.filter(x=>x!==i):[...EZ.on,i];drawEasy();return}
      case 'easy-timer':{const z=EASY.find(x=>x.id===EZ.id);EZ.end=EZ.end?0:Date.now()+z.min*60000;drawEasy();return}
      case 'easy-done':{const z=EASY.find(x=>x.id===EZ.id);if(!S.easyDone.includes(z.id))S.easyDone.push(z.id);persist();EZ.end=0;clearInterval(EZ.iv);
        writeModal('discovery','',`‘${z.t}’ 해보니 어땠나요?`);W.item='__custom';W.stone=z.tags[0];W.stoneSet=true;drawWrite();const ti=$('#sheet [name=title]'),ca=$('#sheet [name=cat]');if(ti)ti.value=z.t;if(ca)ca.value='hobby';rerender();return}
      case 'del-chat':{S.myChats=S.myChats.filter(c=>c.id!==el.dataset.id);persist();rerender();toast('한마디를 지웠어요');return}
      case 'like-c':{const k=el.dataset.k;if(S.likedC.includes(k))S.likedC=S.likedC.filter(x=>x!==k);else S.likedC.push(k);persist();rerender();return}
      case 'del-c':{S.myComments=S.myComments.filter(c=>c.id!==el.dataset.c);persist();rebuild();rerender();toast('댓글을 삭제했어요');return}
      case 'del-post':modal(`<h3>이 글을 삭제할까요?</h3><p class="body">삭제한 글은 되돌릴 수 없어요.</p><div class="row"><button class="pill sm ghost" data-act="modal-close">취소</button><button class="pill sm ink" data-act="confirm" data-what="post" data-id="${el.dataset.id}">삭제</button></div>`);return;
      case 'follow':{e.stopPropagation();const u=el.dataset.u;if(S.follows.includes(u)){S.follows=S.follows.filter(x=>x!==u);toast(`${nameOf(u)}님 팔로우를 취소했어요`)}else{S.follows.push(u);toast(`${nameOf(u)}님을 팔로우해요`)}persist();rerender();return}
      case 'extab':S.exTab=el.dataset.tab;S.exQ='';if(location.hash!=='#explore'){e.preventDefault();go('explore')}else rerender();return;
      case 'cat':S.exTab=el.dataset.cat;S.exQ='';if(location.hash==='#explore'){e.preventDefault();render()}return;
      case 'commcat':case 'commkind':S.commKind=el.dataset.k||el.dataset.cat;rerender();return;
      case 'mpTab':case 'mptab':S.mpTab=el.dataset.tab;if(location.hash!=='#mypage'&&!location.hash.startsWith('#user-')){go('mypage');return}rerender();return;
      case 'pfTab':S.pfTab=el.dataset.tab;rerender();return;
      case 'coltab':S.colTab=el.dataset.k;rerender();return;
      case 'mp-log':S.mpTab='log';return;
      case 'try':{e.stopPropagation();const id=el.dataset.id;if(S.tries.includes(id)){S.tries=S.tries.filter(x=>x!==id);toast('해볼 리스트에서 뺐어요')}else{S.tries.unshift(id);toast(`‘${ITEM[id].t}’ 해볼 리스트에 담았어요 · 해보면 기록으로 남겨주세요`)}persist();rerender();if($('#jar'))drawModal(true);return}
      case 'wkind':W.kind=el.dataset.k;drawWrite();return;
      case 'wstone':W.stone=el.dataset.t;W.stoneSet=true;drawWrite();return;
      case 'wtarget':W.target=el.dataset.t;drawWrite();return;
      case 'wsurp':W.surp=+el.dataset.n;$$('.surp-pick button').forEach(b=>b.classList.toggle('on',+b.dataset.n===W.surp));return;
      case 'savedcat':S.savedCat=el.dataset.cat;rerender();return;
      case 'mysaved':S.mpTab='col';S.colTab='saved';return;
      case 'write':e.stopPropagation();writeModal(el.dataset.kind,el.dataset.item,el.dataset.prompt);return;
      case 'modal-close':closeModal();return;
      case 'modal-close-nav':closeModal();return;
      case 'type-modal':typeModal(el.dataset.t);return;
      case 'share-card':shareCard();return;
      case 'draw':e.stopPropagation();drawModal(false);return;
      case 'draw-go':drawGo();return;
      case 'edit-profile':profileModal();return;
      case 'pick-av':$$('.swatches button').forEach(b=>b.classList.toggle('on',b===el));$('[name=av]').value=el.dataset.t;return;
      case 'copy':e.stopPropagation();copyText(el.dataset.text);return;
      case 'rate':{const id=el.dataset.id,n=+el.dataset.n;S.ratings[id]=S.ratings[id]===n?0:n;persist();rerender();toast(S.ratings[id]?`${n}점으로 평가했어요 · 다음 추천에 반영돼요`:'평가를 지웠어요');return}
      case 'notify':{const k=el.dataset.k;S.notify[k]=!S.notify[k];persist();el.classList.toggle('on',S.notify[k]);toast(S.notify[k]?'알림을 켰어요':'알림을 껐어요');return}
      case 'ask':{const w=el.dataset.what,t={saved:'저장 목록을 비울까요?',result:'취향 결과를 초기화할까요?',all:'모든 데이터를 초기화할까요?'}[w];modal(`<h3>${t}</h3><p class="body">이 작업은 되돌릴 수 없어요.</p><div class="row"><button class="pill sm ghost" data-act="modal-close">취소</button><button class="pill sm ink" data-act="confirm" data-what="${w}">확인</button></div>`);return}
      case 'confirm':{const w=el.dataset.what;
        if(w==='saved'){S.saved=[];toast('저장 목록을 비웠어요')}
        else if(w==='result'){S.result=null;S.history=[];toast('취향 결과를 초기화했어요')}
        else if(w==='post'){S.myPosts=S.myPosts.filter(p=>p.id!==el.dataset.id);rebuild();toast('글을 삭제했어요');if(location.hash.startsWith('#post-')){persist();closeModal();go('community');return}}
        else if(w==='all'){S.saved=[];S.result=null;S.history=[];S.myPosts=[];S.myComments=[];S.liked=[];S.likedC=[];S.follows=['하늘조각'];S.ratings={};S.tries=[];toast('처음 상태로 돌아갔어요')}
        persist();rebuild();closeModal();rerender();return}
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
  if(t.dataset.actInput==='adv'){persist();rerender();const n=$('[data-act-input=adv]');n&&n.focus({preventScroll:true});return}
  if(t.dataset.actChange==='exsort'){S.exSort=t.value;rerender()}
  if(t.dataset.actChange==='commsort'){S.commSort=t.value;rerender()}
  if(t.dataset.actChange==='commstone'){S.commStone=t.value;rerender()}
  if(t.dataset.actChange==='witem'){W.item=t.value;if(ITEM[t.value]&&!W.stoneSet)W.stone=ITEM[t.value].tags[0];drawWrite()}
  if(t.name==='img'&&t.files&&t.files[0]){
    const f=t.files[0];const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,900/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);draftImg=c.toDataURL('image/jpeg',.8);$('#upPrev').innerHTML=`<img src="${draftImg}" alt=""> 사진이 첨부됐어요 · 다시 누르면 바꿀 수 있어요`};im.src=rd.result};rd.readAsDataURL(f)}
});
let advT=0;
document.addEventListener('input',e=>{
  if(e.target.dataset&&e.target.dataset.actInput==='adv'){const v=+e.target.value;S.adv=v;e.target.style.setProperty('--v',v+'%');
    const lb=v<25?'익숙한 취향 위주':v<50?'익숙함 + 약간의 새로움':v<75?'새로운 조각 위주':'완전히 낯선 숨은 명작';const o=$('#dialV');if(o)o.textContent=lb+' · '+v+'%';
    return}if(e.target.id==='sinput')$('#sres').innerHTML=searchRes(e.target.value)});
document.addEventListener('submit',e=>{
  const f=e.target;e.preventDefault();const k=f.dataset.form;
  if(k==='chat'){const v=f.m.value.trim();if(!v)return;const room=f.dataset.room;S.myChats.push({id:'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),room,t:v.slice(0,140),ts:Date.now()});if(S.myChats.length>200)S.myChats.shift();persist();toast(`${TYPES[room].name.split(' ')[0]} 라운지에 한마디를 남겼어요`);if(f.dataset.after){closeModal();go('room-'+room)}else{rerender();const i=$('#app .room-form input');i&&i.focus({preventScroll:true})}return}
  if(k==='comment'){const v=f.c.value.trim(),ci=f.item?f.item.value:'';if(!v&&!ci)return;S.myComments.push({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),post:f.dataset.id,t:v||'이 조각을 추천해요',item:ci||null,ts:Date.now()});persist();rebuild();rerender();toast(ci?'조각을 추천했어요':'댓글을 남겼어요')}
  if(k==='post'){const v=(f.text?f.text.value:'').trim();if(!v)return;const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const base={id,ts:Date.now(),text:v};
    if(W.kind==='discovery'){const iv=f.item.value;if(!iv){toast('무엇을 발견했는지 골라주세요');return}
      let post;if(iv==='__custom'){const t=f.title.value.trim();if(!t){toast('발견한 조각의 이름을 적어주세요');return}post={...base,kind:'discovery',cat:f.cat.value,title:t,item:null}}
      else post={...base,kind:'discovery',cat:ITEM[iv].cat,item:iv};
      post.stone=W.stone||(post.item?ITEM[post.item].tags[0]:'pink');post.surprise=W.surp;post.img=draftImg;
      if(post.item)S.tries=S.tries.filter(x=>x!==post.item);
      S.myPosts.unshift(post);rebuild();const n=S.myPosts.filter(p=>kindOf(p)==='discovery').length;
      try{persist()}catch(err){}closeModal();toast(`${n}번째 발견을 기록했어요 · 컬렉션에 ${TYPES[post.stone].name.split(' ')[0]} 스톤이 생겼어요`)}
    else if(W.kind==='result'){if(!S.result)return;S.myPosts.unshift({...base,kind:'result',cat:'hobby',res:{...S.result,answers:[]}});rebuild();persist();closeModal();toast('결과를 Discovery Log에 공유했어요')}
    else{S.myPosts.unshift({...base,kind:'ask',cat:'hobby',target:W.target});rebuild();persist();closeModal();toast(`${TYPES[W.target].name}들에게 질문을 올렸어요`)}
    S.commKind='all';go('post-'+id)}
  if(k==='profile'){const n=f.nick.value.trim();if(!n)return;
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
/* ---------- STONES hero (intro · wordmark interaction · scroll) ---------- */
function sxFit(){const w=$('.sx-word');if(!w)return;w.style.fontSize='100px';const box=w.parentElement.clientWidth;let need=0;w.querySelectorAll('.sx-l').forEach(l=>need+=l.getBoundingClientRect().width);w.style.fontSize=Math.floor(100*box/(need||1)*.94)+'px';const sx=$('#sx'),b=$('.sx-band');if(sx&&b&&!sx.classList.contains('sx-intro')){const cs=getComputedStyle(b);sx.style.setProperty('--bandH',Math.round(w.offsetHeight+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom))+'px')}}
function sxClock(){const c=$('#sxClock');if(!c)return;try{c.textContent=new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'}).replace(':',' ')}catch(e){}}
function sxScroll(){const sx=$('#sx');if(!sx)return;const h=sx.offsetHeight,p=Math.min(1,Math.max(0,scrollY/(h*.7)));
  const f=$('#sxFrame');if(f)f.style.setProperty('--p',p.toFixed(3));
  $$('.sx-l').forEach((l,i)=>l.style.setProperty('--sy',(-p*(14+((i*37)%5)*7)).toFixed(1)+'px'));
  document.body.classList.toggle('past-hero',scrollY>h-90)}
let ssCur=0;
function ssScroll(){
  const ss=$('#ss');if(!ss)return;const r=ss.getBoundingClientRect(),tot=ss.offsetHeight-innerHeight;
  const p=Math.min(1,Math.max(0,-r.top/(tot||1))),f=p*6,idx=Math.min(5,Math.floor(f)),lp=Math.min(1,f-idx);
  const pr=$('#ssProg');if(pr)pr.style.width=(p*100).toFixed(1)+'%';
  const t=$('#ssTitle');if(t)t.style.setProperty('--gap',(1.5+Math.sin(lp*Math.PI)*4.5).toFixed(2)+'vw');
  ss.style.setProperty('--lp',lp.toFixed(3));
  if(idx!==ssCur){const dir=idx>ssCur?1:-1;ssCur=idx;
    $$('#ss [data-i]').forEach(el=>{const i=+el.dataset.i;el.classList.toggle('on',i===idx);el.classList.toggle('out',i!==idx&&(dir>0?i<idx:i>idx));if(i===idx)el.style.zIndex=++ssZ});
    const k=TKEYS[idx];ss.style.setProperty('--tint',TYPES[k].c[1]);ss.style.setProperty('--tint2',TYPES[k].c[0]);
    const n=$('#ssIdx');if(n)n.textContent=String(idx+1).padStart(2,'0')}
}
let ssZ=10;
function sxInit(){
  ssCur=0;ssScroll();
  const sx=$('#sx');if(!sx){document.body.classList.remove('past-hero');return}
  sxFit();sxClock();clearInterval(window.__sxClk);window.__sxClk=setInterval(sxClock,20000);
  const word=$('.sx-word');
  word.onpointermove=e=>{$$('.sx-l').forEach(l=>{const r=l.getBoundingClientRect(),d=Math.abs(e.clientX-(r.left+r.width/2));l.style.setProperty('--lift',(-Math.max(0,1-d/(r.width*1.4))*9).toFixed(2)+'%')})};
  word.onpointerleave=()=>$$('.sx-l').forEach(l=>l.style.setProperty('--lift','0%'));
  sxScroll();
  if(window.__sxDone)return;window.__sxDone=true;window.__sxPhase='intro';
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,dur=rm?10:1900;let t0;
  (window.__splashP||Promise.resolve()).then(()=>{t0=performance.now();requestAnimationFrame(tick)});
  function tick(t){const k=Math.max(0,Math.min(1,(t-t0)/dur)),v=Math.round((1-Math.pow(1-k,2))*100);const pct=$('#sxPct');if(pct)pct.textContent=v+'%';
    if(k<1)requestAnimationFrame(tick);else setTimeout(()=>{window.__sxPhase='done';const el=$('#sx');if(el){el.classList.remove('sx-intro');el.classList.add('sx-reveal');requestAnimationFrame(sxFit);setTimeout(()=>{const e2=$('#sx');e2&&e2.classList.remove('sx-reveal')},1600)}if(window.__sxPending){window.__sxPending=false;setTimeout(()=>softRender(),1700)}},rm?0:260)}
}
addEventListener('resize',()=>sxFit());
if(document.fonts){document.fonts.load("800 100px 'Unbounded'").then(()=>sxFit()).catch(()=>{});document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>sxFit());document.fonts.ready.then(()=>sxFit())}
window.STONES_APP={state:()=>S,collection:n=>collectionOf(n===S.me.nick?S.meKey:n)};
rebuild();
render();
initSync();
})();
