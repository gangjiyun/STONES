/* ================= STONES · 3D iridescent stones (three.js) ================= */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const PAL={pink:0xF49ABF,lav:0xA99AE8,aqua:0x54C9DC,lime:0x9DCB72,peach:0xF5A47E,yellow:0xF5D98A};
const LAYOUT={
  hero:[[.55,.2,0,1.4,'pink'],[-1.75,1.2,-1,.8,'aqua'],[-1.55,-1.3,.4,.95,'lime'],[1.95,-1.65,-.4,.58,'yellow'],[-.2,-2.05,1,.48,'peach'],[1.9,1.85,-1.6,.7,'lav']],
  intro:[[0,.2,0,1.45,'lav'],[1.85,-1.55,.4,.62,'peach'],[-1.75,1.5,-.6,.52,'aqua'],[-1.65,-1.6,.5,.42,'lime']],
};
function n3(x,y,z,s){return Math.sin(x*1.7+s)*Math.sin(y*2.1+s*1.3)*Math.sin(z*1.3+s*.7)}
function pebble(seed){
  const g=new THREE.SphereGeometry(1,112,80),p=g.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
    const n=.09*n3(v.x*1.4,v.y*1.4,v.z*1.4,seed)+.035*n3(v.x*3.1,v.y*3.3,v.z*2.9,seed*1.7);
    v.multiplyScalar(1+n);p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g;
}
let ENV=null;
function envMap(renderer){
  const scene=new THREE.Scene(),geo=new THREE.SphereGeometry(10,64,32),pos=geo.attributes.position,cols=[];
  const ring=[0xF49ABF,0xA99AE8,0x54C9DC,0x9DCB72,0xF5D98A,0xF5A47E].map(h=>new THREE.Color(h));
  const W=new THREE.Color(1,1,1),c=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)/10,y=pos.getY(i)/10,z=pos.getZ(i)/10;
    const a=(Math.atan2(z,x)/(Math.PI*2)+.5)*ring.length,k=Math.floor(a)%ring.length,t=a-Math.floor(a);
    c.copy(ring[k]).lerp(ring[(k+1)%ring.length],t);
    c.lerp(W,Math.max(0,y)*.5+.05);cols.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  scene.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const box=(x,y,z,w,h,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);scene.add(m)};
  box(-2,7,5,7,3,7);box(-7,1,3,2,6,3.5);box(6,-2,5,3,2,2.5);box(3,4,-6,4,4,2);
  const pm=new THREE.PMREMGenerator(renderer),tex=pm.fromScene(scene,.02).texture;pm.dispose();
  return tex;
}

function mount(el,cfg={}){
  const canvas=document.createElement('canvas');el.prepend(canvas);
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}
  catch(e){canvas.remove();return{destroy(){}}}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  scene.environment=envMap(renderer);
  const cam=new THREE.PerspectiveCamera(32,1,.1,100);cam.position.set(0,0,cfg.mode==='single'?7.4:9);
  const key=new THREE.DirectionalLight(0xffffff,1.4);key.position.set(-3,5,6);scene.add(key);
  const rim=new THREE.DirectionalLight(0xbfe8ff,1.0);rim.position.set(4,-2,-3);scene.add(rim);

  let list;
  if(cfg.mode==='single'){const t=cfg.types||['pink','lav','aqua'];list=[[0,0,0,1.65,t[0]],[1.7,1.45,-1,.46,t[1]],[-1.7,-1.45,.2,.36,t[2]]]}
  else list=LAYOUT[cfg.mode||'hero'];
  const group=new THREE.Group();scene.add(group);
  const items=list.map(([x,y,z,s,t],i)=>{
    const col=new THREE.Color(PAL[t]);
    const mat=new THREE.MeshPhysicalMaterial({color:col,roughness:.14,metalness:.02,clearcoat:1,clearcoatRoughness:.06,
      iridescence:1,iridescenceIOR:1.38,iridescenceThicknessRange:[140,720],sheen:.8,sheenRoughness:.35,sheenColor:new THREE.Color(0xffffff),
      emissive:col.clone().multiplyScalar(.2),envMapIntensity:1.35});
    const m=new THREE.Mesh(pebble(i*1.9+(cfg.seed||0)+1),mat);
    m.position.set(x,y,z);m.scale.set(s*1.14,s*.86,s);m.rotation.set(Math.random()*3,Math.random()*3,Math.random());
    m.userData={base:new THREE.Vector3(x,y,z),ph:Math.random()*6,sp:.15+Math.random()*.2,sc:m.scale.clone()};
    group.add(m);return m;
  });

  let w=1,h=1;
  const resize=()=>{w=el.clientWidth||1;h=el.clientHeight||1;renderer.setSize(w,h,false);cam.aspect=w/h;
    const tf=Math.tan(THREE.MathUtils.degToRad(cam.fov/2)),asp=w/h;
    if(cfg.mode==='hero'){cam.position.z=Math.max(3.25/tf,3.85/(tf*asp));group.position.x=0}
    else if(cfg.mode==='single'){cam.position.z=Math.max(2.6/tf,2.9/(tf*asp))}
    else{cam.position.z=Math.max(2.9/tf,3.1/(tf*asp))}
    cam.updateProjectionMatrix()};
  const ro=new ResizeObserver(resize);ro.observe(el);resize();

  // interaction
  const mouse={x:0,y:0,tx:0,ty:0};let drag=null,vel={x:0,y:0},spin={x:0,y:0};
  const onMove=e=>{const r=el.getBoundingClientRect();mouse.tx=((e.clientX-r.left)/r.width-.5)*2;mouse.ty=((e.clientY-r.top)/r.height-.5)*2;
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;vel.x=dy*.006;vel.y=dx*.006;spin.x+=vel.x;spin.y+=vel.y;drag={x:e.clientX,y:e.clientY}}};
  const onDown=e=>{if(!cfg.drag)return;drag={x:e.clientX,y:e.clientY};el.setPointerCapture?.(e.pointerId)};
  const onUp=()=>{drag=null};
  window.addEventListener('pointermove',onMove,{passive:true});el.addEventListener('pointerdown',onDown);window.addEventListener('pointerup',onUp);

  let visible=true,raf=0,t0=performance.now();
  const io=new IntersectionObserver(([en])=>{visible=en.isIntersecting;if(visible&&!raf)loop()});io.observe(el);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(){
    if(reduce){renderer.render(scene,cam);raf=0;return}
    if(!visible||document.hidden){raf=0;return}
    raf=requestAnimationFrame(loop);
    const t=(performance.now()-t0)/1000;
    mouse.x+=(mouse.tx-mouse.x)*.05;mouse.y+=(mouse.ty-mouse.y)*.05;
    if(!drag){vel.x*=.94;vel.y*=.94;spin.x+=vel.x;spin.y+=vel.y}
    group.rotation.y=mouse.x*.28;group.rotation.x=mouse.y*.18;
    items.forEach((m,i)=>{const u=m.userData;
      const k=reduce?1:Math.min(1,Math.max(0,(t-.15-i*.12)/1.5)),e=1-Math.pow(1-k,3);m.scale.copy(u.sc).multiplyScalar(.55+.45*e);
      m.position.y=u.base.y+Math.sin(t*.8+u.ph)*.12-(1-e)*.35;m.position.x=u.base.x+Math.cos(t*.5+u.ph)*.05;
      m.rotation.y+=.004*u.sp*10*.3;m.rotation.x+=.002*u.sp*10*.3;
      if(i===0&&cfg.drag){m.rotation.x+=vel.x;m.rotation.y+=vel.y}});
    renderer.render(scene,cam);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&!raf)loop()});
  renderer.render(scene,cam);loop();
  requestAnimationFrame(()=>el.classList.add('gl-on'));

  return{destroy(){cancelAnimationFrame(raf);raf=0;visible=false;io.disconnect();ro.disconnect();
    window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);
    items.forEach(m=>{m.geometry.dispose();m.material.dispose()});scene.environment?.dispose();
    renderer.dispose();try{renderer.forceContextLoss()}catch(e){}canvas.remove()}};
}
window.STONES3D={mount};
window.dispatchEvent(new Event('stones3d-ready'));
