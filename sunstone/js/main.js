/* =====================================================================
   main.js — 걷기 · 시점 · 대화 · 사진 · 이야기 진행 · 저장
   ===================================================================== */
import * as T from 'three';
import {materials,clamp,lerp,TAU,U} from './build.js';
import {World} from './world.js';
import {PLACES} from './places.js';
import {person,foodMesh} from './people.js';
import {bust} from './anime.js';
import {CAST,HERO_F,HERO_M} from './cast.js';
import {PRO,CH,RIO,END,HI,FORT} from './story.js';
import * as M from './mini.js';
import * as A from './audio.js';

const $=i=>document.getElementById(i),sfx=A.sfx,wait=ms=>new Promise(r=>setTimeout(r,ms));
const touch=('ontouchstart' in window)||matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('tc');
const PL=Object.fromEntries(PLACES.map(p=>[p.id,p]));
/* ---------- 저장 ---------- */
const KEY='five_v1',DEF=()=>({v:1,hero:'f',name:'하늘',cur:'',pro:0,end:0,p:{},ph:[],n:0});let S=DEF(),had=false;
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.pro){S=Object.assign(DEF(),s);had=true;}}catch(e){}
const pd=id=>S.p[id]||(S.p[id]={st:0,mini:{},eat:{},cat:{},spot:{},rest:0,old:'',now:'',in:0});
function save(){for(let k=0;k<8;k++){try{localStorage.setItem(KEY,JSON.stringify(S));return;}catch(e){if(!S.ph.length)return;S.ph.splice(0,Math.max(1,S.ph.length>>2));}}}
const doneN=()=>PLACES.filter(p=>pd(p.id).st>=CH[p.id].steps.length).length;

/* ---------- 세계 ---------- */
let W;try{W=new World($('g'),materials(),touch);}catch(e){$('title').querySelector('p').textContent='이 브라우저에서는 3D를 그릴 수 없어요. 최신 크롬이나 사파리로 열어 주세요.';$('tG').disabled=true;throw e;}
const look=()=>S.hero==='m'?HERO_M:HERO_F;
const H={x:0,y:0,z:0,vx:0,vz:0,vy:0,ry:0,gr:true,m:null},C={yaw:0,pit:.2,d:6.2,cd:6.2,x:0,y:0,z:0};
let mode='title',P=null,rio=null,acts=[],near=null,gst=0,held=null,busy=false,sit=null,filt=0;
function heroMesh(){if(H.m)W.scene.remove(H.m.g);H.m=person(W.mats,look());W.scene.add(H.m.g);H.m.g.visible=mode!=='title';}
const cast=k=>k==='me'?look():CAST[k],nm=k=>k==='me'?S.name:CAST[k].name;
const jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c%28?a:b);};const fix=s=>s.replaceAll('{me}',S.name);

/* ---------- 화면 도우미 ---------- */
function toast(s){const d=document.createElement('div');d.className='cd';d.textContent=s;$('toast').appendChild(d);setTimeout(()=>d.remove(),3150);}
let sayT=0;const mut=(s,t=3.6)=>{$('say').textContent=s;$('say').classList.remove('hide');sayT=t;};
const fade=async(on,h='')=>{if(on&&h)$('fade').firstElementChild.innerHTML=h;else if(on)$('fade').firstElementChild.innerHTML='';$('fade').classList.toggle('on',on);await wait(480);};
const hud=v=>{$('hud').classList.toggle('hide',!v);$('mk').classList.toggle('hide',!v);};
function pop(h){return new Promise(r=>{$('pb').innerHTML=h;$('pop').classList.remove('hide');$('pb').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{sfx('tap');$('pop').classList.add('hide');r(b.dataset.r);});});}

/* ---------- 대화(일러스트) ---------- */
const BC={};const bimg=(k,ex)=>{const q=(k==='me'?'me'+S.hero:k)+ex;if(BC[q])return BC[q];const c=document.createElement('canvas');c.width=640;c.height=800;bust(c.getContext('2d'),640,800,cast(k),ex);return BC[q]=c;};
let V=null;
function vn(lines,room){return new Promise(done=>{const pm=mode;$('vn').classList.toggle('room',room===1);$('vn').classList.toggle('yard',room===2);mode='vn';hud(false);$('vn').classList.remove('hide');for(const s of['vl','vr']){$(s).className='no';$(s).width=640;$(s).height=800;}const h=Math.min(innerHeight*.86,innerWidth*(innerWidth<700?1.12:.62));for(const s of['vl','vr']){$(s).style.height=h+'px';$(s).style.width=h*.8+'px';$(s).style.bottom=innerWidth<700?'110px':'60px';}
  V={L:lines,i:-1,n:0,t:'',side:{},done:()=>{V=null;$('vn').classList.add('hide');mode=pm;if(pm==='play')hud(true);done();}};next();});}
function next(){if(!V)return;if(V.i>=0&&V.n<V.t.length){V.n=V.t.length;put();return;}V.i++;if(V.i>=V.L.length){V.done();return;}const[k,ex,t]=V.L[V.i];V.t=fix(t);V.n=0;V.k=k;V.ex=ex||'open';const b=$('vb'),pe=k!=='n'&&k!=='d';b.className='cd'+(k==='n'?' n':k==='d'?' d':k==='me'?'':' r');b.innerHTML=(pe?`<em>${nm(k)}</em>`:'')+'<span></span>';
  if(pe){const s=k==='me'?'vl':'vr',o=s==='vl'?'vr':'vl';V.side[s]=k;dr(s,k,V.ex);$(s).className='';if(V.side[o])$(o).className='off';}else for(const s of['vl','vr'])if(V.side[s])$(s).className='off';sfx(k==='d'?'page':'tap');}
const dr=(s,k,ex)=>{const c=$(s).getContext('2d');c.clearRect(0,0,640,800);if(s==='vr'){c.save();c.translate(640,0);c.scale(-1,1);c.drawImage(bimg(k,ex),0,0);c.restore();}else c.drawImage(bimg(k,ex),0,0);};
const put=()=>{const s=$('vb').querySelector('span');if(s)s.innerHTML=V.t.slice(0,V.n|0)+(V.n>=V.t.length?'<u>▼</u>':'');};
function updVN(dt){if(!V)return;if(V.n<V.t.length){const a=V.n|0;V.n=Math.min(V.t.length,V.n+dt*34);if((V.n|0)!==a){put();if((V.n|0)%3===0)sfx('blip');}}
  if(V.k!=='n'&&V.k!=='d'){const s=V.k==='me'?'vl':'vr',m=V.n<V.t.length&&Math.sin(performance.now()*.017)>0&&['open','happy','shy','sad','angry'].includes(V.ex);const e=m?(V.ex==='happy'||V.ex==='shy'?V.ex:'talk'):V.ex;if(V.sh!==s+e+V.k){V.sh=s+e+V.k;dr(s,V.k,e);}}}
$('vb').onclick=()=>next();$('vn').addEventListener('pointerdown',e=>{if(e.target===$('vn'))next();});$('sk').onclick=e=>{e.stopPropagation();if(V)V.done();};

/* ---------- 이동 입력 ---------- */
const K={},J={on:0,id:-1,sx:0,sy:0,x:0,y:0},D={on:0,id:-1,x:0,y:0};let jump=false,pinch=0;const pt=new Map();
addEventListener('keydown',e=>{A.init();if(e.target.tagName==='INPUT')return;if(M.active())return;K[e.code]=1;if(e.repeat)return;if(mode==='vn'){if(['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();next();}return;}if(mode==='photo'){if(e.code==='Escape'||e.code==='KeyC')endPhoto(null);if(e.code==='Space'||e.code==='Enter'){e.preventDefault();shoot();}return;}
  if(mode==='eat'){if(['Space','Enter','KeyE'].includes(e.code))bite();return;}if(mode!=='play')return;if(e.code==='Space'){e.preventDefault();jump=true;}if(e.code==='KeyE'||e.code==='Enter')act();if(e.code==='KeyC')photo();if(e.code==='KeyQ')book();});
addEventListener('keyup',e=>{K[e.code]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;});
$('g').addEventListener('pointerdown',e=>{A.init();if(mode==='eat'){bite();return;}if(mode!=='play'&&mode!=='photo')return;pt.set(e.pointerId,[e.clientX,e.clientY]);if(touch&&mode==='play'&&e.clientX<innerWidth*.48&&!J.on){J.on=1;J.id=e.pointerId;J.sx=e.clientX;J.sy=e.clientY;J.x=J.y=0;const j=$('joy');j.style.left=J.sx+'px';j.style.top=J.sy+'px';j.classList.remove('hide');j.firstElementChild.style.transform='';}else if(!D.on){D.on=1;D.id=e.pointerId;D.x=e.clientX;D.y=e.clientY;}});
addEventListener('pointermove',e=>{if(pt.has(e.pointerId))pt.set(e.pointerId,[e.clientX,e.clientY]);if(J.on&&e.pointerId===J.id){let x=e.clientX-J.sx,y=e.clientY-J.sy;const d=Math.hypot(x,y)||1,m=Math.min(d,46);J.x=x/d*m/46;J.y=y/d*m/46;$('joy').firstElementChild.style.transform=`translate(${J.x*40}px,${J.y*40}px)`;}
  if(mode==='photo'&&pt.size===2){const q=[...pt.values()],d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);if(pinch)zoom(pinch/d);pinch=d;return;}
  if(D.on&&e.pointerId===D.id){const s=.0052*(touch?1.15:1)*(mode==='photo'?.7:1);C.yaw-=(e.clientX-D.x)*s;C.pit=clamp(C.pit+(e.clientY-D.y)*s*.8,mode==='photo'?-.75:-.5,1.15);D.x=e.clientX;D.y=e.clientY;C.man=2.5;}});
const pu=e=>{pt.delete(e.pointerId);pinch=0;if(e.pointerId===J.id){J.on=0;J.id=-1;J.x=J.y=0;$('joy').classList.add('hide');}if(e.pointerId===D.id){D.on=0;D.id=-1;}};addEventListener('pointerup',pu);addEventListener('pointercancel',pu);
const zoom=k=>{if(mode==='photo'){if(PH.self)C.d=clamp(C.d*k,1.5,11);else PH.fov=clamp(PH.fov*k,16,68);}else C.d=clamp(C.d*k,3,11);};$('g').addEventListener('wheel',e=>{e.preventDefault();zoom(1+e.deltaY*.001);},{passive:false});addEventListener('contextmenu',e=>e.preventDefault());
$('jb').onpointerdown=e=>{e.preventDefault();jump=true;};$('cb').onclick=()=>photo();$('act').onclick=()=>act();$('bC').onclick=()=>photo();$('bB').onclick=()=>book();$('goal').onclick=()=>book();$('bM').onclick=()=>{if(mode==='play'){sfx('page');map();}};$('bS').onclick=()=>{A.init();$('bS').textContent=A.mute()?'🔇':'🔊';};$('bS').textContent=A.isMuted()?'🔇':'🔊';

/* ---------- 여행지 도착 ---------- */
const MUS={paris:'river',kyoto:'river',santorini:'sea',giza:'wind',newyork:'city'};
async function travel(id){mode='load';hud(false);P=PL[id];A.music('');sfx('whoosh');await fade(true,`<div class="pl">${P.flag}</div>${P.country} · ${P.name}<small>창밖으로 낯선 풍경이 가까워진다…</small>`);$('map').classList.add('hide');$('title').classList.add('hide');await wait(120);
  S.cur=id;W.load(P);heroMesh();const st=P.start;Object.assign(H,{x:st.x,z:st.z,y:W.y(st.x,st.z),ry:st.ry,vx:0,vz:0,vy:0,gr:true});C.yaw=st.ry-Math.PI;C.pit=.2;C.d=C.cd=6.2;const D0=pd(id);W.time=D0.st>=CH[id].steps.length?11:st.t+D0.st*1.7;
  rio=null;build();save();A.music(id);A.ambient(MUS[id]);
  // 날아 들어오는 장면
  mode='fly';H.m.g.visible=true;const c0=camAt();const top=new T.Vector3(st.x+(id==='newyork'?0:16),id==='newyork'?20:26,st.z+(id==='santorini'?34:26)),lk=new T.Vector3(0,id==='newyork'?14:9,-18);const t0=performance.now(),dur=first(id)?5200:3200;$('pn').innerHTML=`${P.en}<small>${P.flag} ${P.country}, ${P.name}</small>`;fade(false);setTimeout(()=>$('pn').classList.add('on'),500);
  await new Promise(r=>{fly=()=>{const k=clamp((performance.now()-t0)/dur,0,1),e=k*k*(3-2*k),a=1-Math.pow(1-e,1.4);W.cam.position.lerpVectors(top,c0.p,a);W.cam.lookAt(new T.Vector3().lerpVectors(lk,c0.l,a));if(k>=1){fly=null;r();}};});$('pn').classList.remove('on');mode='play';hud(true);
  if(!D0.in){D0.in=1;save();H.m.st='yay';setTimeout(()=>{if(H.m.st==='yay')H.m.st='idle';},1500);mut(HI[id],4.5);await wait(900);if(mode==='play')await vn([['d','',CH[id].diary],['me','open',['할머니는 이 풍경을 보셨겠지. 좋아, 첫 단서부터 찾아보자.','이번엔 어떤 사람들을 만나게 될까?','일기장 속 그 자리, 꼭 찾아야지.','한 장 한 장 채워지고 있어.','마지막까지, 가 보자.'][Math.min(4,doneN())]]]);}goal();}
const first=id=>!pd(id).in;let fly=null;
function rioShow(){if(rio)return;const r=CH[P.id].rio;const ys=P.id==='santorini'?16:undefined;const h=W.ground(r[0],r[1],ys!==undefined?ys+.3:W.y(r[0],r[1])+.4).g;rio=W.npc('rio',r[0],r[1],r[2],{y:h});rio.base='idle';build();}
/* 상호작용 목록 */
function build(){acts=[];const D0=pd(P.id),ch=CH[P.id],step=ch.steps[D0.st];if(step&&step.k==='rio')rioShow();
  for(const id in W.npcs){const n=W.npcs[id],isG=step&&((step.k==='npc'&&step.id===id)||(step.k==='rio'&&id==='rio'));const mi=Object.keys(W.minis).find(k=>{const q=W.minis[k];return Math.hypot(q[0]-n.x,q[1]-n.z)<.5;});acts.push({x:n.x,z:n.z,y:n.g.position.y,r:1.9,ic:isG?'❗':mi&&D0.mini[mi]!==undefined?'🎮':'💬',g:isG,lb:nm(id)+'에게 말 걸기',fn:()=>talk(id,mi,isG)});}
  if(step&&step.k==='act'&&W.shrine)acts.push({x:W.shrine.x,z:W.shrine.z,y:W.y(W.shrine.x,W.shrine.z),r:2.4,ic:'❗',g:1,lb:'나무패 살펴보기',fn:()=>runStep(step)});else if(W.shrine&&D0.st>2)acts.push({x:W.shrine.x,z:W.shrine.z,y:W.y(W.shrine.x,W.shrine.z),r:2.2,ic:'🎋',lb:'운세 뽑기',fn:()=>fortune()});
  if(step&&step.k==='photo'){const g=ch.shot.g;acts.push({x:g[0],z:g[1],y:P.id==='santorini'?16:W.y(g[0],g[1]),r:2.6,ic:'📷',g:1,lb:'할머니와 같은 사진 찍기',fn:()=>photo(step)});}
  const f=W.food;acts.push({x:f.x,z:f.z,y:W.y(f.x,f.z),r:1.9,ic:'🍴',lb:f.title,fn:shop});const r=W.rest;acts.push({x:r.x,z:r.z,y:r.y||W.y(r.x,r.z),r:1.7,ic:'🪑',lb:'벤치에 앉기',fn:rest});
  W.cats.forEach(c=>acts.push({x:c.x,z:c.z,y:c.y,r:1.4,ic:'🐱',cat:c,lb:'고양이 쓰다듬기',fn:()=>pet(c)}));mkBuild();}
function goal(){const D0=pd(P.id),s=CH[P.id].steps[D0.st];$('goal').innerHTML=s?`<i>${D0.st+1}</i><span><small>${P.name} · 할머니의 일기장</small>${s.goal}</span>`:`<i>✓</i><span><small>${P.name}의 이야기 완성</small>자유롭게 돌아다니거나 다음 도시로 떠나기 🧳</span>`;}
/* 떠 있는 표시 */
let mks=[];function mkBuild(){$('mk').innerHTML='';mks=acts.map(a=>{const d=document.createElement('div');d.className='mk'+(a.g?' g':'');d.innerHTML=`<b>${a.ic}</b>`+(a.g?'<span></span>':'');$('mk').appendChild(d);return{a,d,s:d.querySelector('span')};});}
const _v=new T.Vector3();function mkUpd(){for(const m of mks){const a=m.a,d=Math.hypot(a.x-H.x,a.z-H.z);if(!a.g&&(d>(a.cat?7:15)||Math.abs(a.y-H.y)>3.4||(a.cat&&pd(P.id).cat[a.cat.i]))){m.d.style.display='none';continue;}_v.set(a.x,a.y+(a.cat?1.1:2.15),a.z).project(W.cam);const bh=_v.z>1;let x=(_v.x*.5+.5)*innerWidth,y=(-_v.y*.5+.5)*innerHeight;let ed=false;if(a.g){if(bh){x=innerWidth-x;y=innerHeight*.8;}const X=clamp(x,40,innerWidth-88),Y=clamp(y,130,innerHeight-(touch?230:90));ed=bh||X!==x||Y!==y;x=X;y=Y;m.s.textContent=(d|0)+'m';}else if(bh||x<-40||x>innerWidth+40){m.d.style.display='none';continue;}m.d.style.display='';m.d.classList.toggle('e',ed);const s=a.g?1:clamp(1.15-d/26,.62,1);m.d.style.transform=`translate(${x|0}px,${y|0}px) scale(${s.toFixed(2)})`;}}
function act(){if(mode!=='play'||!near||busy)return;const a=near;sfx('open');face(a.x,a.z);if(a.lb.endsWith('말 걸기'))talkCam();a.fn();}
/* 대화할 때 벽에 가리지 않는 방향으로 카메라를 돌린다 */
function talkCam(){const y=H.y+1.5;let best=C.yaw,bs=-1;for(const o of[2.3,-2.3,1.8,-1.8,2.8,-2.8,1.2,-1.2,3.14,.7,-.7,0]){const a=H.ry+o,sx=Math.sin(a),sz=Math.cos(a);let f=0;for(let d=.5;d<=6;d+=.5){let hit=false;for(const q of[-1.1*d/5,0,1.1*d/5])if(W.inside(H.x+sx*d+sz*q,y+d*.16,H.z+sz*d-sx*q)){hit=true;break;}if(hit)break;f=d;}const s=Math.min(f,5.5);if(s>bs+.01){bs=s;best=a;}}C.yaw=best;C.pit=.14;C.d=clamp(bs,2.6,5.2);C.man=3;}
const face=(x,z)=>{H.ry=Math.atan2(x-H.x,z-H.z);};
/* 이야기 단계 실행 */
const G={vn,mini:async id=>{hud(false);const pm=mode;mode='mini';const r=await M.play(id);mode=pm;const D0=pd(P.id);D0.mini[id]=Math.max(D0.mini[id]||0,r.s);if(r.art)D0.art=1;save();A.music(P.id);hud(true);return r;},eat:id=>{const D0=pd(P.id);if(!D0.eat[id]){D0.eat[id]=1;toast('🍴 '+jo(W.food.list.find(f=>f[0]===id)[1],'을','를')+' 맛봤다');}},fortune:()=>fortune()};
async function runStep(s){if(busy)return;busy=true;await s.run(G);busy=false;adv();}
function adv(){const D0=pd(P.id);D0.st++;W.time=Math.min(20.6,W.time+1.5);sfx('star');save();const s=CH[P.id].steps[D0.st];if(s&&s.k==='photo')W.time=clamp(W.time,16.2,17.4);if(s&&s.k==='rio')W.time=18.6;build();goal();if(s)toast('📔 '+s.goal);}
const SMALL={camille:['오늘 빵은 겉이 아주 바삭해요!','비 오는 날엔 버터를 조금 더 넣어요. 비밀이에요.'],jules:['그림은 말이야, 틀린 선이 제일 재미있다네.'],kotone:['연못의 금빛 누각, 해 질 때 보면 꿈 같아요.'],genzo:['…둥. …딱. 좋은 하루일세.'],elena:['고양이 이름이요? 다 「대장」이에요.'],nikos:['바다는 매일 다르고, 매일 똑같지.'],amir:['번개가 손님 좋대요!'],layla:['돌은 거짓말을 안 해요. 가끔 침묵할 뿐.'],joe:['머스터드 더? 언제든지!'],mia:['한 판 더? 난 언제나 준비됐어.'],rio:['다음 사진 자리, 어디일 것 같아?','오늘 하늘, 네 할머니가 본 색이랑 같을까?']};
async function talk(id,mi,isG){const D0=pd(P.id),s=CH[P.id].steps[D0.st];const n=W.npcs[id];
  if(isG&&s.k==='rio'){busy=true;const k=doneN();await vn(RIO[Math.min(k,4)]);D0.st++;busy=false;W.time=20.4;sfx('fan');save();build();goal();await page();if(doneN()>=5&&!S.end)await ending();return;}
  if(isG)return runStep(s);const L=SMALL[id]||['안녕하세요!'];const hi=[id,'happy',(Math.random()<.5&&id!=='rio'?P.hello[0]+' ('+P.hello[1]+')! ':'')+L[Math.random()*L.length|0]];await vn([hi]);
  if(mi&&D0.mini[mi]!==undefined){const r=await pop(`<h2>${M.MINIS[mi]}</h2><p>최고 기록 ${'★'.repeat(D0.mini[mi])}${'☆'.repeat(3-D0.mini[mi])}</p><div class="row"><button class="bt" data-r="1">다시 하기</button><button class="bt w" data-r="0">그만두기</button></div>`);if(r==='1'){busy=true;await G.mini(mi);busy=false;}}else if(mi&&s&&CH[P.id].steps.some(q=>q.id===id))mut('이야기를 먼저 따라가 보자.');}
async function page(){const D0=pd(P.id);const n=doneN();await pop(`<h2>${P.name} 페이지 완성!</h2><div class="two"><div class="pol"><img src="${D0.old}">1968년</div><div class="pol"><img src="${D0.now}">지금</div></div><p>${n<5?`할머니의 다섯 장 중 <b>${n}장</b>을 채웠어요.`:'다섯 장을 모두 채웠어요!'}</p><button class="bt" data-r="1">${n<5?'계속':'집으로'}</button>`);if(n<5)toast('🧳 가방을 눌러 다음 도시로 떠날 수 있어요');}
async function ending(){hud(false);A.music('memory');await fade(true,'집으로 돌아가는 길<small>사진 다섯 장이 가방 안에서 반짝인다</small>');await wait(1500);mode='end';await fade(false);S.end=1;save();await vn(END,2);await fade(true);await wait(200);mode='book';$('book').classList.remove('hide');bookR('diary',true);fade(false);sfx('fan');}
/* 운세 */
async function fortune(){const f=FORT[Math.random()*FORT.length|0];sfx('bell');await wait(500);await pop(`<h2>🎋 ${f[0]}</h2><p style="font-family:var(--w);font-weight:700;font-size:23px">${f[1]}</p><button class="bt" data-r="1">나무에 묶어 두기</button>`);}
/* 먹기 */
async function shop(){const f=W.food,D0=pd(P.id);const r=await pop(`<h2>${f.title}</h2><p>무엇을 먹어 볼까?</p>${f.list.map((q,i)=>`<button class="cd li" style="width:100%;background:#fff" data-r="${i}"><i>🍴</i>${q[1]}${D0.eat[q[0]]?'<span>먹어 봄</span>':''}</button>`).join('')}<button class="bt w s" data-r="x">다음에</button>`);if(r==='x')return;eat(f.list[+r]);}
let E=null;function eat(q){mode='eat';$('mk').classList.add('hide');$('rb').classList.add('hide');$('goal').classList.add('hide');H.m.st='hold';const m=foodMesh(W.mats,q[0],.74);H.m.hold.add(m);m.position.set(-.05,-.02,.1);m.rotation.x=1.2;E={q,m,n:0,yaw:H.ry};C.sv=[C.yaw,C.pit,C.d];C.yaw=H.ry+.35;C.pit=.06;C.d=1.75;mut(touch?'화면을 눌러 한 입!':'클릭해서 한 입!',99);}
async function bite(){if(!E||E.lk)return;E.n++;E.lk=1;H.m.st='eat';sfx('bite');E.m.scale.multiplyScalar(.74);await wait(520);if(!E)return;E.lk=0;H.m.st='hold';mut(['냠…!','우와, 이 맛은…','…다 먹었다!'][Math.min(2,E.n-1)],99);if(E.n>=3){const e=E;E=null;H.m.hold.remove(e.m);H.m.st='yay';sfx('heart');const D0=pd(P.id),nw=!D0.eat[e.q[0]];D0.eat[e.q[0]]=1;save();mut(e.q[3],4.6);await wait(1500);H.m.st='idle';[C.yaw,C.pit,C.d]=C.sv;mode='play';$('mk').classList.remove('hide');$('rb').classList.remove('hide');$('goal').classList.remove('hide');if(nw)toast('🍴 '+e.q[1]+' — 여행 수첩에 기록했다');}}
/* 고양이 */
async function pet(c){busy=true;face(c.x,c.z);H.m.st='pet';c.happy=3;sfx('meow');for(let i=0;i<5;i++)setTimeout(()=>heart(c),i*260);await wait(1700);H.m.st='idle';busy=false;const D0=pd(P.id);if(!D0.cat[c.i]){D0.cat[c.i]=1;save();toast(`🐱 고양이 친구 ${Object.keys(D0.cat).length}/${W.cats.length}`);sfx('ok');}}
function heart(c){const d=document.createElement('div');d.textContent='💛';_v.set(c.x,c.y+1,c.z).project(W.cam);d.style.cssText=`position:fixed;z-index:9;font-size:26px;left:${(_v.x*.5+.5)*innerWidth+(Math.random()-.5)*50}px;top:${(-_v.y*.5+.5)*innerHeight}px;transition:all .9s;pointer-events:none`;document.body.appendChild(d);requestAnimationFrame(()=>{d.style.transform='translateY(-60px)';d.style.opacity=0;});setTimeout(()=>d.remove(),950);}
/* 쉬기: 시간 고르기 */
async function rest(){const r0=W.rest;busy=true;const p=[H.x,H.z];H.m.st='sit';H.x=r0.x;H.z=r0.z;H.y=r0.y||W.y(r0.x,r0.z);H.vx=H.vz=0;H.ry=P.id==='paris'?-Math.PI/2:P.id==='newyork'||P.id==='santorini'&&0?0:P.id==='kyoto'?Math.PI:P.id==='newyork'?0:P.id==='giza'?Math.PI:0;C.yaw=H.ry+Math.PI-.4;C.pit=.16;mut(r0.text,6);const D0=pd(P.id);if(!D0.rest){D0.rest=1;save();}await wait(1300);
  const r=await pop('<h2>잠깐 쉬어 가기</h2><p>눈을 감았다 뜨면, 몇 시쯤일까?</p><div class="row"><button class="bt w s" data-r="8.6">🌤 아침</button><button class="bt w s" data-r="12.5">☀️ 한낮</button><button class="bt w s" data-r="18">🌇 노을</button><button class="bt w s" data-r="20.8">🌙 밤</button></div><p></p><button class="bt s" data-r="x">그냥 일어나기</button>');
  if(r!=='x'){await fade(true);W.time=+r;await wait(200);await fade(false);await wait(900);}H.m.st='idle';H.x=p[0];H.z=p[1];busy=false;}

/* ---------- 사진 ---------- */
const PH={self:1,fov:46,pose:0,f:0,step:null,res:null};const POSE=['peace','wave','yay','heart','shy','think','idle'],POSN=['브이','손 흔들기','만세','하트','수줍게','생각','그냥'],FIL=['원본','필름','흑백','선명'];
function photo(step){if(mode!=='play'||busy)return;const s=CH[P.id].steps[pd(P.id).st];PH.step=s&&s.k==='photo'?s:null;mode='photo';hud(false);$('ph').classList.remove('hide');C.sv=[C.yaw,C.pit,C.d];PH.self=1;PH.fov=46;sfx('open');
  PH.vf=46;if(step){const g=CH[P.id].shot;const c=g.c;PH.vf=g.fov||46;H.x=g.g[0];H.z=g.g[1];H.y=W.ground(H.x,H.z,P.id==='santorini'?16.4:W.y(H.x,H.z)+.4).g;const dx=c[0]-H.x,dz=c[2]-H.z;C.yaw=Math.atan2(dx,dz)+.12;C.d=clamp(Math.hypot(dx,dz)*.8,3,9);H.vx=H.vz=0;frame_();const tn=Math.tan(pf()*Math.PI/360),hh=tn*C.d*PH.r[3]/innerHeight,off=tn*C.d*(1-2*(PH.r[1]+PH.r[3]/2)/innerHeight);C.pit=clamp(.04-((g.cut||.55)+hh-off-photoY(C.d))/(C.d*1.6),-.7,.2);}
  else{C.yaw=H.ry;C.pit=.06;C.d=3.4;}frame_();const D0=pd(P.id);if(PH.step){if(!D0.old)D0.old=oldShot();$('ref').innerHTML=`<img src="${D0.old}">1968년, 할머니`;$('ref').classList.remove('hide');}else $('ref').classList.add('hide');
  $('pt').textContent=PH.step?'일기장 사진처럼 '+jo(W.spots[PH.step.spot].name,'이','가')+' 나오게!':'드래그로 방향, '+(touch?'두 손가락':'휠')+'로 거리 조절';pBtn();}
const pf=()=>2*Math.atan(Math.tan((PH.vf||46)*Math.PI/360)*.72*innerHeight/PH.r[3])*180/Math.PI;
const photoY=d=>lerp(1.32,1.75,clamp((d-1.5)/7,0,1))+clamp((d-1.5)*.12,0,.6)*.75;
function frame_(){const w=Math.min(innerWidth*.94,innerHeight*.72*4/3),h=w*.75,f=$('fr').style;PH.r=[(innerWidth-w)/2,(innerHeight-h)/2-(innerHeight>innerWidth?20:34),w,h];f.left=PH.r[0]+'px';f.top=PH.r[1]+'px';f.width=w+'px';f.height=h+'px';}
const pBtn=()=>{$('pM').textContent=PH.self?'👤 함께':'🏞 풍경';$('pP').textContent=POSN[PH.pose];$('pP').style.visibility=PH.self?'':'hidden';$('pF').textContent=FIL[PH.f];};
$('pX').onclick=()=>endPhoto();$('pM').onclick=()=>{sfx('tap');PH.self^=1;C.yaw+=Math.PI;pBtn();};$('pP').onclick=()=>{sfx('tap');PH.pose=(PH.pose+1)%POSE.length;pBtn();};$('pF').onclick=()=>{sfx('tap');PH.f=(PH.f+1)%4;pBtn();};$('sh').onclick=()=>shoot();
function endPhoto(){$('ph').classList.add('hide');filt=0;H.m.st='idle';H.m.g.visible=true;W.cam.fov=46;W.cam.updateProjectionMatrix();[C.yaw,C.pit,C.d]=C.sv;mode='play';hud(true);}
function grab(rc,w=480){const c=document.createElement('canvas');c.width=w;c.height=w*.75;const g=$('g'),k=g.width/innerWidth;c.getContext('2d').drawImage(g,rc[0]*k,rc[1]*k,rc[2]*k,rc[3]*k,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8);}
/* 1968년 사진: 같은 자리에 할머니를 세우고 옛날 사진처럼 찍는다 */
function oldShot(){const s=CH[P.id].shot,g=person(W.mats,CAST.gran),y=W.ground(s.g[0],s.g[1],P.id==='santorini'?16.4:W.y(s.g[0],s.g[1])+.4).g;g.g.position.set(s.g[0],y,s.g[1]);const c=W.cam,sv=[c.position.clone(),c.quaternion.clone(),c.fov];g.g.rotation.y=Math.atan2(s.c[0]-s.g[0],s.c[2]-s.g[1]);g.st='wave';for(let i=0;i<30;i++)g.anim(.03);W.scene.add(g.g);H.m.g.visible=false;const hid=[...Object.values(W.npcs).map(n=>n.g),...W.walkers.map(w=>w.p.g)].filter(q=>q.visible);hid.forEach(q=>q.visible=false);c.position.set(...s.c);c.lookAt(...s.l);PH.vf=s.fov||46;c.fov=pf();c.updateProjectionMatrix();c.updateMatrixWorld();const t=W.time;W.time=15.5;W.update(0,{x:s.g[0],y,z:s.g[1]});hid.forEach(q=>q.visible=false);W.render(2);const im=grab(PH.r);W.time=t;hid.forEach(q=>q.visible=true);H.m.g.visible=true;W.scene.remove(g.g);c.position.copy(sv[0]);c.quaternion.copy(sv[1]);return im;}
let lock=false;async function shoot(){if(mode!=='photo'||lock)return;lock=true;sfx('shut');placeCam(0);W.render(PH.f);const im=grab(PH.r),r=judge();const f=$('fl');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .5s';f.style.opacity=0;}));await wait(420);
  const D0=pd(P.id);S.ph.push({i:im,p:P.id,c:r.cap,s:r.s});if(S.ph.length>40)S.ph.shift();if(r.sp&&!D0.spot[r.sp.id]){D0.spot[r.sp.id]=1;toast('📍 '+r.sp.name+' 사진을 남겼다');}const st=PH.step,ok=st&&r.sp&&r.has.includes(st.spot)&&Math.hypot(H.x-CH[P.id].shot.g[0],H.z-CH[P.id].shot.g[1])<9;if(ok)D0.now=im;save();if(r.s>=2)sfx('star');
  const b=await pop(ok?`<h2>같은 자리, 다른 시간</h2><div class="two"><div class="pol"><img src="${D0.old}">1968년</div><div class="pol"><img src="${im}">지금</div></div><p>할머니가 보신 풍경을, 나도 보고 있다.</p><div class="row"><button class="bt" data-r="ok">일기장에 붙이기</button><button class="bt w s" data-r="re">다시 찍기</button></div>`:`<div class="pol"><img src="${im}">${r.cap} ${'★'.repeat(r.s)}</div><p>${st&&!ok?'일기장 사진에는 '+jo(W.spots[st.spot].name,'이','가')+' 있어야 해요. 📷 표시가 있는 자리에서 찍어 보세요.':r.tip}</p><div class="row"><button class="bt" data-r="re">한 장 더</button><a class="bt w s" style="text-decoration:none" download="trip-${P.id}.jpg" href="${im}">저장</a><button class="bt w s" data-r="x">그만 찍기</button></div>`);
  lock=false;if(b==='x')endPhoto();if(b==='ok'){endPhoto();adv();await wait(700);mut('…어? 누가 이쪽을 보고 있어.',4);}}
function judge(){const c=W.cam,has=[];let best=null,bs=0;const R=PH.r;for(const k in W.spots){const s=W.spots[k];_v.set(s.x,s.y,s.z);const d=_v.distanceTo(c.position);_v.project(c);if(_v.z>1)continue;const x=(_v.x*.5+.5)*innerWidth,y=(-_v.y*.5+.5)*innerHeight,u=(x-R[0])/R[2],v=(y-R[1])/R[3];if(u<-.05||u>1.05||v<-.35||v>1.2)continue;const size=s.r/d/Math.tan(c.fov*Math.PI/360)*innerHeight/R[3];if(size<.05)continue;let bl=false;const o=c.position;for(let i=1;i<14;i++){const t=i/14*Math.max(0,1-(s.r+2.5)/d);if(W.inside(lerp(o.x,s.x,t),lerp(o.y,s.y,t),lerp(o.z,s.z,t))){bl=true;break;}}if(bl)continue;has.push(k);const q=1+(size>.16&&size<1.5?1:0)+(Math.abs(u-.5)<.12||Math.abs(Math.abs(u-.5)-.167)<.09?.5:0);if(q>bs){bs=q;best=s;}}
  const gold=W.time>16.6&&W.time<19.3,n=W.time>=19.3;let s=best?clamp(Math.floor(bs+(gold||n?.6:0)+(PH.self?.4:0)),1,3):1;return{sp:best,has,s,cap:best?best.name+(gold?', 노을 질 무렵':n?'의 밤':''):P.name+'에서',tip:best?(s>2?'엽서로 보내도 되겠다!':'조금만 더 가까이, 가운데나 3분의 1 선에 맞춰 보면 어떨까?'):'랜드마크가 나오게 찍으면 더 근사해요.'};}

/* ---------- 매 순간 ---------- */
function stepHero(dt){let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+J.x,iz=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+J.y;let l=Math.hypot(ix,iz);if(mode!=='play'||busy)l=0;let tx=0,tz=0;const run=K.ShiftLeft||K.ShiftRight||(touch&&l>.93);if(l>.12){const q=Math.min(1,l),s=(run?6.6:3.9)*q/l,c=Math.cos(C.yaw),n=Math.sin(C.yaw);tx=(ix*c+iz*n)*s;tz=(-ix*n+iz*c)*s;const a=Math.atan2(tx,tz);let e=a-H.ry;e=Math.atan2(Math.sin(e),Math.cos(e));H.ry+=e*Math.min(1,dt*11);if(C.man<=0&&!D.on){let y=H.ry+Math.PI-C.yaw;y=Math.atan2(Math.sin(y),Math.cos(y));if(Math.abs(y)<2.5)C.yaw+=y*dt*.75;}}C.man=(C.man||0)-dt;
  const k=Math.min(1,dt*(H.gr?12:4));H.vx+=(tx-H.vx)*k;H.vz+=(tz-H.vz)*k;if(jump){jump=false;if(H.gr&&mode==='play'&&!busy){H.vy=6.1;H.gr=false;sfx('jump');}}
  if(H.m.st==='sit'&&busy){H.m.g.position.set(H.x,H.y+(W.rest?.16:0),H.z);H.m.g.rotation.y=H.ry;return 0;}
  const mv=(dx,dz)=>{const x=H.x+dx,z=H.z+dz;if(Math.hypot(x,z)>P.bound+6||Math.abs(x)>P.bound||z>P.bound)return false;if(W.hit(x,z,H.y))return false;const g=W.ground(x,z,H.y);if(g.bl)return false;const hh=W.P.h(x,z);if(P.water!==undefined&&g.g<P.water-.3)return false;if(g.g===hh&&g.g-H.y>.02&&H.gr){const d=Math.hypot(dx,dz);if((g.g-W.P.h(H.x,H.z))/d>1.5)return false;}if(g.g>H.y+.62)return false;H.x=x;H.z=z;return true;};
  const n=Math.max(1,Math.ceil(Math.hypot(H.vx,H.vz)*dt/.16));for(let i=0;i<n;i++){const dx=H.vx*dt/n,dz=H.vz*dt/n;if(!mv(dx,dz)){if(!mv(dx,0))H.vx*=.5;if(!mv(0,dz))H.vz*=.5;}}
  const g=W.ground(H.x,H.z,H.y).g;if(H.gr){if(g<H.y-.45){H.gr=false;H.vy=0;}else H.y+=(g-H.y)*Math.min(1,dt*18);}if(!H.gr){H.vy-=17*dt;H.y+=H.vy*dt;if(H.y<=g){H.y=g;H.gr=true;sfx('land');}}
  const sp=Math.hypot(H.vx,H.vz);if(H.gr&&sp>1){gst+=dt*sp;if(gst>1.45){gst=0;sfx('step');}}return sp;}
function placeCam(dt){const c=W.cam,py=H.y;if(mode==='photo'&&!PH.self){const e=H.y+H.m.H*.92;c.position.set(H.x,e,H.z);const y=C.yaw,p=C.pit;c.lookAt(H.x-Math.sin(y)*Math.cos(p)*5,e+Math.sin(-p)*5+.0,H.z-Math.cos(y)*Math.cos(p)*5);if(c.fov!==PH.fov){c.fov=PH.fov;c.updateProjectionMatrix();}return;}
  const ph=mode==='photo',ey=mode==='eat',ty=py+(ph?lerp(1.32,1.75,clamp((C.d-1.5)/7,0,1)):ey?1.24:1.45);const f=dt?Math.min(1,dt*10):1;C.x+=(H.x-C.x)*f;C.z+=(H.z-C.z)*f;C.y+=(ty-C.y)*f;if(ph&&!dt||Math.hypot(C.x-H.x,C.z-H.z)>8){C.x=H.x;C.z=H.z;C.y=ty;}
  const pp=ph?Math.max(C.pit,.04):C.pit,cp=Math.cos(pp),dx=Math.sin(C.yaw)*cp,dy=Math.sin(pp),dz=Math.cos(C.yaw)*cp;let d=C.d;for(let i=1;i<=12;i++){const q=C.d*i/12;if(W.inside(C.x+dx*q,C.y+dy*q,C.z+dz*q)){d=Math.max(1.1,C.d*(i-1)/12);break;}}C.cd+=(d-C.cd)*(d<C.cd?Math.min(1,dt*20||1):Math.min(1,dt*3||1));const q=C.cd;c.position.set(C.x+dx*q,C.y+dy*q+.05,C.z+dz*q);let lx=C.x,ly=C.y,lz=C.z;if(ph){const o=clamp((C.d-1.5)*.12,.0,.6);ly+=o*.75;if(C.pit<.04)ly+=(.04-C.pit)*C.cd*1.6;}c.lookAt(lx,ly,lz);const fv=ph?pf():innerHeight>innerWidth?58:46;if(c.fov!==fv){c.fov=fv;c.updateProjectionMatrix();}}
const camAt=()=>{C.x=H.x;C.z=H.z;C.y=H.y+1.45;const m=mode;mode='play';placeCam(0);mode=m;return{p:W.cam.position.clone(),l:new T.Vector3(C.x,C.y,C.z)};};
let last=0,slow=0,tt=0;
function frame(n){requestAnimationFrame(frame);const raw=(n-last)/1000,dt=Math.min(.05,raw);last=n;if(dt<=0||document.hidden)return;if(M.active())return;if(raw>.036&&raw<.4){if(++slow>70&&W.q>.5){W.q-=.15;slow=0;W.resize();}}else slow=Math.max(0,slow-1);
  tick(dt);if(P&&mode!=='load')W.render(filt);}
function tick(dt){tt+=dt;if(!P)return;if(sayT>0){sayT-=dt;if(sayT<=0)$('say').classList.add('hide');}updVN(dt);
  if(mode==='title'){W.time=16.9;const a=Math.sin(tt*.07)*.5;W.cam.position.set(Math.sin(a)*13,3.4+Math.sin(tt*.13)*.5,44);W.cam.lookAt(0,14,-24);W.update(dt,{x:0,y:1,z:30});return;}
  if(mode==='map'||mode==='book'||mode==='load'||!H.m)return;
  const sp=stepHero(dt);if(mode==='play'&&!busy&&W.time<18.4)W.time+=dt*.0085;
  if(H.m){H.m.g.position.set(H.x,H.y+(H.m.st==='sit'?.16:0),H.z);if(mode==='photo'){if(PH.self){H.m.g.visible=true;const a=Math.atan2(W.cam.position.x-H.x,W.cam.position.z-H.z);H.ry=a;H.m.st=POSE[PH.pose];}else H.m.g.visible=false;}else if(['peace','heart','shy','think','air'].includes(H.m.st))H.m.st='idle';H.m.g.rotation.y=H.ry;if(!H.gr)H.m.st='air';else if(H.m.st==='air')H.m.st='idle';H.m.anim(dt,mode==='play'?sp:0);}
  if(fly)fly();else placeCam(dt);filt=mode==='photo'?PH.f:0;W.update(dt,{x:H.x,y:H.y,z:H.z});if(mode==='photo')for(const w of W.walkers)if(Math.hypot(w.p.g.position.x-H.x,w.p.g.position.z-H.z)<3.2)w.p.g.visible=false;
  if(mode!=='play')$('act').classList.add('hide');if(mode==='play'){near=null;let b=1e9;for(const a of acts){const d=Math.hypot(a.x-H.x,a.z-H.z);if(d<a.r+.5&&Math.abs(a.y-H.y)<2.2&&d-(a.g?1:0)<b){b=d-(a.g?1:0);near=a;}}const e=$('act');if(near&&!busy){if(e.dataset.l!==near.lb){e.dataset.l=near.lb;e.textContent=(touch?'':'E  ')+near.lb;}e.classList.remove('hide');}else{e.classList.add('hide');}mkUpd();}}

/* ---------- 지도 · 수첩 ---------- */
const stats=id=>{const D0=pd(id),st=CH[id].steps.length;const L=[['📔','이야기',Math.min(D0.st,st),st],['🍴','현지 음식',Object.keys(D0.eat).length,2],['📍','랜드마크 사진',Object.keys(D0.spot).length,{paris:2,kyoto:3,santorini:2,giza:3,newyork:2}[id]],['🎮','미니게임 별',Object.values(D0.mini).reduce((a,b)=>a+b,0),6],['🐱','고양이 친구',Object.keys(D0.cat).length,{paris:3,kyoto:3,santorini:4,giza:3,newyork:3}[id]],['🪑','벤치에서 쉬기',D0.rest,1]];return L;};
const pct=id=>{const L=stats(id);return Math.round(L.reduce((a,q)=>a+Math.min(1,q[2]/q[3]),0)/L.length*100);};
function map(){hud(false);const back=mode==='play';mode='map';const m=$('map');m.innerHTML=`<h2>어디로 떠날까?</h2><p class="sub">순서는 마음대로! 다섯 장 중 ${doneN()}장을 찾았어요.</p><div class="cg">${PLACES.map(p=>`<button class="cd pc" data-p="${p.id}"><img src="img/${p.id}.jpg" alt="">${pd(p.id).st>=CH[p.id].steps.length?'<span class="sp">방문<br>완료</span>':''}<b>${p.flag} ${p.name}</b><small>${{paris:'에펠탑 · 센강 · 유리 피라미드',kyoto:'천 개의 도리이 · 금빛 누각 · 오층탑',santorini:'파란 돔 · 하얀 골목 · 풍차',giza:'대피라미드 · 스핑크스 · 바자르',newyork:'전광판 거리 · 자유의 여신상'}[p.id]}<br>여행 수첩 ${pct(p.id)}%</small></button>`).join('')}</div><p></p>${back?'<button class="bt w" id="mb">돌아가기</button>':''}`;m.classList.remove('hide');m.scrollTop=0;m.querySelectorAll('.pc').forEach(b=>b.onclick=()=>{A.init();sfx('stamp');travel(b.dataset.p);});if(back)$('mb').onclick=()=>{sfx('tap');m.classList.add('hide');mode='play';hud(true);};}
function book(){if(mode!=='play'||busy)return;sfx('page');hud(false);mode='book';$('book').classList.remove('hide');bookR('list');}
function bookR(tab,end){const b=$('book');b.scrollTop=0;let h=`<h2>${end?'할머니의 다섯 장':S.name+'의 여행 수첩'}</h2><div class="tabs">${[['list','할 일'],['diary','일기장'],['album','사진첩']].map(q=>`<button class="bt s ${q[0]===tab?'':'w'}" data-t="${q[0]}">${q[1]}</button>`).join('')}</div>`;
  if(tab==='list'){const id=P.id,s=CH[id].steps;h+=`<div class="bk">${s.map((q,i)=>i>pd(id).st?'':`<div class="cd li ${i<pd(id).st?'ok':''}"><i>${i<pd(id).st?'✅':'❗'}</i>${q.goal}</div>`).join('')}<p class="sub" style="margin:16px 0 8px">${P.name}에서 해 볼 것 · ${pct(id)}%</p>${stats(id).slice(1).map(q=>`<div class="cd li ${q[2]>=q[3]?'ok':''}"><i>${q[0]}</i>${q[1]}<span>${Math.min(q[2],q[3])} / ${q[3]}</span></div>`).join('')}</div>`;}
  if(tab==='diary')h+=`<div class="bk">${PLACES.map(p=>{const D0=pd(p.id);return`<div class="pg"><div class="f">${p.flag} ${p.name}, 1968<br>${D0.in?CH[p.id].diary:'…아직 펼쳐 보지 않은 페이지'}</div><figure>${D0.old?`<img src="${D0.old}">1968년`:'<div class="em">빈자리</div>1968년'}</figure><figure>${D0.now?`<img src="${D0.now}">지금`:'<div class="em">빈자리</div>지금'}</figure></div>`;}).join('')}</div>`;
  if(tab==='album')h+=S.ph.length?`<div class="al">${S.ph.map((q,i)=>`<figure data-i="${i}"><img src="${q.i}">${q.c} ${'★'.repeat(q.s)}</figure>`).reverse().join('')}</div>`:'<p class="sub">아직 사진이 없어요. 📷 버튼으로 찍어 보세요.</p>';
  h+=`<p></p><button class="bt" id="bx">${end?'계속 여행하기':'닫기'}</button>`;b.innerHTML=h;b.querySelectorAll('[data-t]').forEach(q=>q.onclick=()=>{sfx('page');bookR(q.dataset.t,end);});b.querySelectorAll('[data-i]').forEach(q=>q.onclick=async()=>{const f=S.ph[+q.dataset.i];const r=await pop(`<div class="pol"><img src="${f.i}">${f.c} ${'★'.repeat(f.s)}</div><div class="row"><a class="bt s" style="text-decoration:none" download="trip.jpg" href="${f.i}">저장</a><button class="bt w s" data-r="d">지우기</button><button class="bt w s" data-r="x">닫기</button></div>`);if(r==='d'){S.ph.splice(+q.dataset.i,1);save();bookR('album',end);}});$('bx').onclick=()=>{sfx('tap');b.classList.add('hide');if(end){A.music(P.id);map();}else{mode='play';hud(true);}};}

/* ---------- 시작 ---------- */
function pickHero(){const b=$('pick');$('title').classList.add('hide');b.innerHTML='<h2>누가 떠날까?</h2><p class="sub">주인공을 고르고 이름을 지어 주세요</p><div class="hs"><button class="cd on" data-h="f"><canvas width="460" height="575"></canvas></button><button class="cd" data-h="m"><canvas width="460" height="575"></canvas></button></div><input id="nm" maxlength="8" value="하늘" aria-label="이름"><button class="bt" id="pk">이 모습으로!</button>';b.classList.remove('hide');const q=b.querySelectorAll('.hs button');const d=()=>q.forEach(x=>{const on=x.classList.contains('on'),c=x.firstElementChild.getContext('2d');c.clearRect(0,0,460,575);bust(c,460,575,x.dataset.h==='f'?HERO_F:HERO_M,on?'happy':'open');});d();q.forEach(x=>x.onclick=()=>{sfx('tap');q.forEach(y=>y.classList.toggle('on',y===x));d();});
  $('pk').onclick=async()=>{sfx('star');S=DEF();S.hero=b.querySelector('.on').dataset.h;S.name=$('nm').value.trim().replace(/[<>&"]/g,'')||'하늘';for(const k in BC)delete BC[k];b.classList.add('hide');A.music('memory');mode='end';await vn(PRO,1);S.pro=1;save();A.music('title');map();};}
$('tG').onclick=()=>{A.init();sfx('open');A.music('title');if(had){$('title').classList.add('hide');map();}else pickHero();};$('tN').onclick=async()=>{A.init();const r=await pop('<h2>처음부터 시작할까요?</h2><p>지금까지의 일기장과 사진이 모두 지워져요.</p><div class="row"><button class="bt w" data-r="0">아니요</button><button class="bt" data-r="1">네, 새로 시작</button></div>');if(r==='1'){localStorage.removeItem(KEY);had=false;A.music('title');pickHero();}};
if(had){$('tG').textContent='이어서 여행하기';$('tN').classList.remove('hide');}
addEventListener('resize',()=>{W.resize();if(mode==='photo')frame_();});document.addEventListener('visibilitychange',()=>{A.suspend(document.hidden);last=performance.now();});
M.bind();P=PL.paris;W.load(P);requestAnimationFrame(frame);
window.__g={get S(){return S;},W,H,C,PH,M,get mode(){return mode;},set mode(v){mode=v;},travel,photo,shoot,tick,act,get acts(){return acts;},get V(){return V;},K,adv,build,goal,vn,book,map,W,render:()=>W.render(0),hud,oldShot,get busy(){return busy;}};
