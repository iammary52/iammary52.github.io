'use strict';
/* =====================================================================
   game.js — SKYLOG 본체: 상태 · 전광판 · 비행 · 도착 · 수집 화면
   ===================================================================== */
(()=>{
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const hashStr=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const isTouch=('ontouchstart' in window)||matchMedia('(pointer:coarse)').matches;
const wide=()=>innerWidth>=900;

/* ---------------- 상태 ---------------- */
const DEF=()=>({v:1,cur:'ICN',coins:300,miles:0,life:0,utc:1,log:[],visited:{ICN:{n:1,t:1}},routes:{},types:{},liv:{},butter:0,lands:0,sumFpm:0,handLand:{},nightLand:0,equator:0,dateline:0,polar:0,km:0,hours:0,longest:0,shortest:0,quest:0,ach:{},quizOk:0,quizAt:'',premium:0,first:0,n:0,tut:0,stars:0,perfect:0,auto:0,arc:'',arcP:{},best:{}});
let S=DEF(),hasSave=false;
try{const s=JSON.parse(localStorage.getItem('skylog_v1')||'null');if(s&&s.cur&&AP[s.cur]){S=Object.assign(DEF(),s);hasSave=true;}}catch(e){}
const save=()=>{try{localStorage.setItem('skylog_v1',JSON.stringify(S));}catch(e){}};
const tierIdx=()=>{let i=0;TIERS.forEach((t,k)=>{if(S.life>=t.m)i=k;});return i;};
function stats(){const codes=Object.keys(S.visited),cs=new Set(),ct=new Set();let sea=0;for(const c of codes){const a=AP[c];cs.add(a.country);ct.add(a.cont);if(a.env==='s')sea++;}
  return{flights:S.n,countries:cs.size,butter:S.butter,airports:codes.length,tier:tierIdx(),types:Object.keys(S.types).length,conts:ct.size,premium:S.premium,equator:S.equator,km:S.km,typeSet:S.types,
    hardLand:Object.keys(S.handLand).filter(c=>AP[c].diff===2).length,visited:S.visited,handLand:S.handLand,liv:S.liv,first:S.first,quizOk:S.quizOk,longest:S.longest,shortest:S.shortest,dateline:S.dateline,polar:S.polar,seaAp:sea,nightLand:S.nightLand,stars:S.stars,perfect:S.perfect};}
const dateAt=(utc,lon)=>new Date(Date.UTC(2026,0,1)+(utc+lon/15)*3600e3);
const p2=n=>String(n).padStart(2,'0');
const dstr=d=>p2(d.getUTCMonth()+1)+'.'+p2(d.getUTCDate()),tstr=d=>p2(d.getUTCHours())+':'+p2(d.getUTCMinutes());
const today=new Date(),dailyCode=(()=>{const l=AIRPORTS.filter(a=>a.code!=='ICN');return l[hashStr(today.getFullYear()+'-'+today.getMonth()+'-'+today.getDate())%l.length].code;})();
function toast(s){const d=document.createElement('div');d.className='toast';d.textContent=s;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3100);}

/* ---------------- 항공편 만들기 ---------------- */
function mkFlight(to){const a=AP[S.cur],b=AP[to],d=GLOBE.km(a,b),r=rng(hashStr(S.cur+to+S.n)),ts=typesFor(d,a,b),ty=TY[ts[(r()*ts.length)|0]],al=AIRLINES[(r()*AIRLINES.length)|0];
  return{to,d,ty:ty.id,al:al.c,no:al.c+(100+(r()*880|0)),price:Math.round(20+d*.035),h:d/ty.spd+.5,liv:r()<.09?LIVERIES[(r()*LIVERIES.length)|0].id:null,gate:'ABCDEF'[(r()*6)|0]+(1+(r()*40|0)),seat:(1+(r()*40|0))+'ACDFHK'[(r()*6)|0]};}
const range=()=>TIERS[tierIdx()].r;
function reachable(){const a=AP[S.cur],all=AIRPORTS.filter(b=>b.code!==S.cur).map(b=>({b,d:GLOBE.km(a,b)})).filter(o=>o.d>90).sort((p,q)=>p.d-q.d);let inr=all.filter(o=>o.d<=range());if(inr.length<3)inr=all.slice(0,3);return inr;}
let curBoard=[],reachSet={};
function board(){const inr=reachable(),r=rng(hashStr(S.cur+S.n+'b')),sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
  reachSet={};inr.forEach(o=>reachSet[o.b.code]=1);
  const un=inr.filter(o=>!S.visited[o.b.code]),vi=inr.filter(o=>S.visited[o.b.code]),pick=new Map();
  un.slice(0,3).forEach(o=>pick.set(o.b.code,o));sh(un.slice(3)).slice(0,4).forEach(o=>pick.set(o.b.code,o));sh(vi).slice(0,2).forEach(o=>pick.set(o.b.code,o));
  const dl=inr.find(o=>o.b.code===dailyCode);if(dl)pick.set(dailyCode,dl);
  if(pick.size<3)inr.slice(0,3).forEach(o=>pick.set(o.b.code,o));
  curBoard=[...pick.values()].sort((p,q)=>p.d-q.d).map(o=>mkFlight(o.b.code));
  const cheap=Math.min(...curBoard.map(f=>f.price));if(S.coins<cheap){const g=cheap-S.coins+60;S.coins+=g;toast('여행 지원금 +'+g+' — 다시 떠나 보자!');save();}
  return curBoard;}

/* ---------------- 위쪽 정보 ---------------- */
function top(){const a=AP[S.cur],d=dateAt(S.utc,a.lon),ti=tierIdx(),T=TIERS[ti],N=TIERS[ti+1];
  $('loc').innerHTML=`<b>${a.code}</b><span>${a.city}</span><div>${dstr(d)} ${tstr(d)} 현지 · ${a.country}</div>`;
  $('wc').textContent='₩ '+fmt(S.coins);$('wm').textContent='✈ '+fmt(S.miles);
  $('tier').innerHTML=`<span style="color:${T.c}">${T.n}</span>`+(N?` <span style="color:#8e9ac4;font-weight:400">→ ${N.n} ${fmt(N.m-S.life)}mi</span>`:'');
  $('tbar').firstElementChild.style.width=(N?Math.min(100,(S.life-T.m)/(N.m-T.m)*100):100)+'%';
  const st=stats(),q=QUESTS[S.quest];const dot=$('nav').querySelector('[data-s=goal] .dot');if(dot)dot.remove();
}

/* ---------------- 시트 ---------------- */
let sheet='';
function openSheet(name,title,html){sheet=name;$('st').innerHTML=title;$('sb').innerHTML=html;$('sb').scrollTop=0;$('sheet').classList.add('open');
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.s===name));
  if(wide()){GLOBE.cam.tOffX=-200;GLOBE.cam.tOffY=0;}else{GLOBE.cam.tOffX=0;GLOBE.cam.tOffY=innerHeight*.24;}}
function closeSheet(){sheet='';$('sheet').classList.remove('open');document.querySelectorAll('#nav button').forEach(b=>b.classList.remove('on'));GLOBE.cam.tOffX=0;GLOBE.cam.tOffY=0;}
$('sx').onclick=()=>{SND.sfx('tap');closeSheet();};
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{SND.init();SND.sfx('tap');if(FL)return;if(sheet===b.dataset.s){closeSheet();return;}VIEW[b.dataset.s]();});
const CHS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const flapH=s=>`<span class="fl" data-t="${s}">${[...s].map(()=>'<i> </i>').join('')}</span>`;
function runFlaps(root){root.querySelectorAll('.fl').forEach((el,ri)=>{const t=el.dataset.t;[...el.children].forEach((c,i)=>{let k=0;const n=3+((i*3+ri*2)%7);const iv=setInterval(()=>{k++;c.textContent=k>=n?t[i]:CHS[(Math.random()*CHS.length)|0];c.classList.remove('f');void c.offsetWidth;c.classList.add('f');if(k%2===0&&ri<4)SND.sfx('flap');if(k>=n)clearInterval(iv);},52+i*5);});});}
const planeCv=(ty,al,liv,dark,w=320,h=110)=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.scale(2,2);const T=TY[ty],A=AIRLINES.find(a=>a.c===al)||AIRLINES[2];
  drawPlane(x,T,{x:w/2+4,y:h*.5,s:Math.min(w*.74,w*.9/T.L*.9)/ (T.L>1?1.22:1),col:A.col,col2:A.col2,livery:liv,gear:1,dark:dark?'#2a3358':null,t:1});return c;};
const VIEW={};
VIEW.board=()=>{const fl=board(),a=AP[S.cur];
  let h=`<div class="brd">`;fl.forEach((f,i)=>{const b=AP[f.to],T=TY[f.ty],nw=!S.visited[f.to];
    h+=`<div class="brow" data-i="${i}">${flapH(f.to)}<div class="mid"><div class="city">${b.city}${nw?'<span class="tag n">NEW</span>':''}${f.to===dailyCode?'<span class="tag d">오늘의 목적지 ×2</span>':''}${f.liv?'<span class="tag s">특별 도장</span>':''}${b.diff?`<span class="tag h">${'★'.repeat(b.diff)}</span>`:''}</div>
      <div class="sub">${f.no} · ${T.name} · ${fmt(f.d)}km · ${Math.floor(f.h)}h${p2(Math.round(f.h%1*60))}m</div></div><div class="pr">₩${fmt(f.price)}<small>GATE ${f.gate}</small></div></div>`;});
  h+=`</div><div class="note">지구본에서 공항을 직접 눌러도 항공편을 찾을 수 있어요. 지금 등급(${TIERS[tierIdx()].n})으로는 <b>${fmt(Math.min(range(),20000))}km</b>까지 갈 수 있습니다.</div>`;
  h+=`<button class="btn2" id="qz">🎮 공항 미니게임으로 여행 경비 벌기</button><button class="btn2" id="au">비행 중 미니게임: ${S.auto?'꺼짐 (착륙만)':'켜짐'}</button>`;
  openSheet('board',`출발 <small>${a.code} ${a.city}</small>`,h);runFlaps($('sb'));
  $('sb').querySelectorAll('.brow').forEach(r=>r.onclick=()=>{SND.sfx('tap');ticket(fl[+r.dataset.i]);});const q=$('qz');if(q)q.onclick=()=>{SND.sfx('tap');arcade();};$('au').onclick=()=>{S.auto=S.auto?0:1;save();SND.sfx('tap');VIEW.board();};
  const d=Math.max(...fl.map(f=>f.d));GLOBE.cam.td=Math.max(2.1,Math.min(3.6,1.7+d/3800));GLOBE.cam.tl=a.lat;GLOBE.cam.to=a.lon;};
function ticket(f){const a=AP[S.cur],b=AP[f.to],T=TY[f.ty],A=AIRLINES.find(x=>x.c===f.al),dep=dateAt(S.utc+.75,a.lon),arr=dateAt(S.utc+.75+f.h,b.lon);let cab=0;
  const html=()=>{const C=CABINS[cab],mc=Math.round(f.d*C.mile*.25);return `<div class="bp"><div class="hd" style="background:linear-gradient(90deg,${A.col},${A.col2})"><span>${A.name}</span><span>BOARDING PASS</span></div>
    <div class="rt"><div><b>${a.code}</b><span>${a.city}</span></div><div class="pl"><em>✈</em></div><div style="text-align:right"><b>${b.code}</b><span>${b.city}</span></div></div>
    <div id="pcv"></div>
    <div class="gr"><div><small>편명</small>${f.no}</div><div><small>출발</small>${tstr(dep)}</div><div><small>도착(현지)</small>${tstr(arr)}</div><div><small>좌석</small>${f.seat}</div>
      <div><small>기종</small>${T.name.replace(' 트윈 오터','')}</div><div><small>거리</small>${fmt(f.d)}km</div><div><small>비행 시간</small>${Math.floor(f.h)}h${p2(Math.round(f.h%1*60))}</div><div><small>클래스</small>${C.n}</div></div>
    <div class="pc"></div><div class="ft"><div class="bar"></div><div style="font:700 13px var(--m)">GATE ${f.gate}</div></div></div>
    <div class="cab">${CABINS.map((c,i)=>{const m=Math.round(f.d*c.mile*.25);return `<button data-c="${i}" class="${i===cab?'on':''}" ${S.miles<m?'disabled':''}>${c.n}<small>${i?'+'+fmt(m)+' 마일':'기본'}</small></button>`;}).join('')}</div>
    <button class="btn" id="bk" ${S.coins<f.price?'disabled':''}>₩${fmt(f.price)}${mc?' + '+fmt(mc)+'마일':''} · 탑승하기</button>
    ${S.coins<f.price?'<div class="note">여행 경비가 모자라요. 더 가까운 곳부터 다녀오거나 라운지 퀴즈를 풀어 보세요.</div>':''}
    <div class="note">${b.diff?'착륙 난이도 '+'★'.repeat(b.diff)+' · ':''}${S.visited[f.to]?'다시 찾는 공항':'처음 가는 공항 — 수익과 마일 보너스!'}${f.liv?' · ✨ '+LIVERIES.find(l=>l.id===f.liv).name:''}</div>
    <button class="btn2" id="bb">← 전광판으로</button>`;};
  const draw=()=>{openSheet('board',`탑승권 <small>${f.no}</small>`,html());$('pcv').appendChild(planeCv(f.ty,f.al,f.liv,false,320,84));
    $('sb').querySelectorAll('.cab button').forEach(x=>x.onclick=()=>{cab=+x.dataset.c;SND.sfx('tap');draw();});
    $('bk').onclick=()=>book(f,cab);$('bb').onclick=()=>{SND.sfx('tap');VIEW.board();};};
  draw();GLOBE.cam.td=Math.max(2,Math.min(3.6,1.6+f.d/3600));const m=GLOBE.slerp(GLOBE.ll2v(a.lat,a.lon),GLOBE.ll2v(b.lat,b.lon),.5),ll=GLOBE.v2ll(m);GLOBE.cam.tl=Math.max(-70,Math.min(70,ll[0]));GLOBE.cam.to=ll[1];PREVIEW=f;}
let PREVIEW=null;

/* ---------------- 비행 ---------------- */
let FL=null;
const MEALS={AS:['비빔밥','치킨 덮밥','누들 볶음'],EU:['파스타','오믈렛','크루아상 샌드위치'],NA:['치즈버거','치킨 or 비프?','프레첼과 진저에일'],SA:['엠파나다','소고기 스튜'],AF:['커리와 쿠스쿠스','양고기 타진'],OC:['미트 파이','연어 스테이크']};
function book(f,cab){const C=CABINS[cab],mc=Math.round(f.d*C.mile*.25);if(S.coins<f.price||S.miles<mc)return;SND.init();S.coins-=f.price;S.miles-=mc;
  let up=false;if(cab===0&&tierIdx()>=2&&Math.random()<.14){cab=1;up=true;}
  const a=AP[S.cur],b=AP[f.to],va=GLOBE.ll2v(a.lat,a.lon),vb=GLOBE.ll2v(b.lat,b.lon),evs=[],fg={};let pl=null;
  for(let i=0;i<=80;i++){const t=i/80,ll=GLOBE.v2ll(GLOBE.slerp(va,vb,t));if(pl){if(pl[0]*ll[0]<0&&!fg.eq){fg.eq=1;evs.push({p:t,s:'적도를 통과합니다 🌍'});}if(Math.abs(ll[1]-pl[1])>180&&!fg.dl){fg.dl=1;evs.push({p:t,s:'날짜변경선을 넘었습니다 — 시계를 다시 맞추세요 🕐'});}}
    if(ll[0]>66.5&&!fg.po){fg.po=1;evs.push({p:t,s:'북극권 상공입니다 ❄️'});}pl=ll;}
  const r=Math.random;if(f.h>1.2){const ms=MEALS[b.cont];evs.push({p:.22+r()*.1,s:'기내식: '+ms[(r()*ms.length)|0]+' 🍱',ding:1});}
  const mid=r();if(mid<.3){evs.push({p:.5+r()*.2,s:'제트기류 순풍! 마일 +10% 💨'});fg.tail=1;}else if(mid<.55)evs.push({p:.45+r()*.3,s:'난기류입니다. 좌석벨트를 매 주세요 ⚠️',ding:1,shake:1});
  else if(fg.po&&mid<.8)evs.push({p:.5,s:'창밖에 오로라가 보입니다 🌌'});else if(f.d>3000)evs.push({p:.6+r()*.2,s:['구름 위로 해가 떠오릅니다 🌅','날개 끝에 달이 걸렸습니다 🌙','창밖으로 번개 구름이 지나갑니다 ⛈'][(r()*3)|0]});
  if(up)evs.push({p:.06,s:'깜짝 업그레이드! 비즈니스석으로 모십니다 🥂',ding:1});
  evs.sort((x,y)=>x.p-y.p);
  FL={f,cab,va,vb,p:0,T:Math.max(7,Math.min(17,6+f.d/1150)),fast:false,evs,fg,hdg:0,done:false,sh:0,ms:{tk:1,mid:1,st:1},mid:false,hold:false,storm:mid>=.3&&mid<.55};PREVIEW=null;
  closeSheet();$('nav').classList.add('hide');SND.sfx('tear');setTimeout(()=>SND.sfx('board'),250);SND.cabinVol(.16);
  const T=TY[f.ty];$('fly').classList.remove('hide');
  $('fly').innerHTML=`<div class="t"><span>${a.code} → ${b.code}</span><small>${f.no} · ${T.name} · ${CABINS[cab].n}</small></div><div class="pg"><i id="fp"></i><b id="fpl">✈</b></div>
    <div class="d"><div><small>고도</small><span id="fa"></span></div><div><small>속도</small><span id="fs"></span></div><div><small>남은 거리</small><span id="fd"></span></div><div><small>도착까지</small><span id="ft"></span></div></div>
    <div class="a"><button class="btn2" id="ff">▶▶ 빨리 감기</button></div>`;
  $('ff').onclick=()=>{FL.fast=!FL.fast;$('ff').textContent=FL.fast?'▶ 보통 속도':'▶▶ 빨리 감기';SND.sfx('tap');};
  top();save();
  if(!S.auto){FL.hold=true;$('fly').classList.add('hide');const hr=dateAt(S.utc+.75,a.lon).getUTCHours();MINI.run('takeoff',mopts(f,hr<6||hr>=19),r=>{FL.ms.tk=r.stars;FL.hold=false;$('fly').classList.remove('hide');last=performance.now();});}
}
const mopts=(f,night)=>{const A=AIRLINES.find(x=>x.c===f.al)||AIRLINES[0];return{type:TY[f.ty],col:A.col,col2:A.col2,livery:f.liv,touch:isTouch,sfx:SND.sfx,night};};
function updFlight(dt){
  const F=FL,f=F.f,T=TY[f.ty];if(F.done||F.hold)return;F.p=Math.min(1,F.p+dt/F.T*(F.fast?5:1));
  if(!F.mid&&F.p>=.45){F.mid=true;if(!S.auto){F.hold=true;SND.cabinVol(.05);MINI.run(f.h<1.2||F.storm||Math.random()<.4?'storm':'meal',mopts(f,false),r=>{F.ms.mid=r.stars;F.ms.bonus=r.bonus||0;F.hold=false;SND.cabinVol(.16);last=performance.now();});return;}}if(F.sh>0)F.sh-=dt;
  while(F.evs.length&&F.evs[0].p<=F.p){const e=F.evs.shift();toast(e.s);if(e.ding)SND.sfx('chime');if(e.shake)F.sh=1.6;}
  const v=GLOBE.slerp(F.va,F.vb,F.p),ll=GLOBE.v2ll(v),cz=Math.max(1.9,Math.min(3.1,1.55+f.d/5200));
  GLOBE.cam.tl=Math.max(-78,Math.min(78,ll[0]));GLOBE.cam.to=ll[1];GLOBE.cam.td=cz;GLOBE.cam.tOffY=wide()?0:innerHeight*.07;
  const prof=Math.min(1,F.p/.12,(1-F.p)/.14),alt=Math.round((T.prop?17000:38000)*Math.max(0,prof)/100)*100,rem=f.d*(1-F.p),hrs=f.h*(1-F.p);
  $('fp').style.width=(F.p*100)+'%';$('fpl').style.left=(F.p*100)+'%';$('fa').textContent=fmt(alt)+' ft';$('fs').textContent=fmt(T.spd*(.55+.45*Math.min(1,prof*1.6)))+' km/h';$('fd').textContent=fmt(rem)+' km';$('ft').textContent=Math.floor(hrs)+'h'+p2(Math.floor(hrs%1*60));
  if(F.p>=1){F.done=true;SND.cabinVol(.08);SND.sfx('chime');landPrompt();}
}
function landPrompt(){const b=AP[FL.f.to];$('fly').classList.add('hide');
  modal(`<h3>${b.code} 접근 중</h3><div class="s">${b.city} · 착륙 난이도 ${b.diff?'★'.repeat(b.diff):'보통'}</div>
    <div class="fact"><b>CAPTAIN'S CHOICE</b>직접 조종간을 잡으면 착지 실력에 따라 수익과 마일이 최대 60% 늘어납니다. 「버터」처럼 부드럽게 내려 보세요.</div>
    <button class="btn" id="lm">🕹 직접 착륙한다</button><button class="btn2" id="la">오토랜드에 맡긴다</button>`);
  $('lm').onclick=()=>{closeModal();const f=FL.f,T=TY[f.ty],A=AIRLINES.find(x=>x.c===f.al),hr=dateAt(S.utc+.75+f.h,b.lon).getUTCHours()+dateAt(S.utc+.75+f.h,b.lon).getUTCMinutes()/60;
    const night=hr<5.5||hr>=19.5,dusk=!night&&(hr<7||hr>=17.5);FL.night=night;
    LAND.start({type:T,col:A.col,col2:A.col2,livery:f.liv,env:b.env,diff:b.diff,night,dusk,wx:b.env!=='d'&&Math.random()<.16?'rain':'clear',voice:!SND.muted,airbus:T.mk==='에어버스',touch:isTouch,sfx:SND.sfx},res=>afterLand(res));};
  $('la').onclick=()=>{closeModal();SND.sfx('touch');setTimeout(()=>SND.sfx('rev'),300);afterLand(null);};}
function afterLand(res){const b=AP[FL.f.to];if(S.auto){arrive(res);return;}MINI.run('stamp',{stampImg:stampCv(b,dstr(dateAt(S.utc+1.25+FL.f.h,b.lon)),220),ap:b,touch:isTouch,sfx:SND.sfx},r=>{FL.ms.st=r.stars;arrive(res);});}
function modal(h){$('mc').innerHTML=h;$('modal').classList.remove('hide');$('mc').scrollTop=0;}
function closeModal(){$('modal').classList.add('hide');}

/* ---------------- 도착 ---------------- */
function stampCv(a,date,size=190){const c=document.createElement('canvas');c.width=c.height=size*2;const x=c.getContext('2d');x.scale(2,2);const h=hashStr(a.code),ink=['#c8323c','#2a62c8','#1e8a5a','#7a3aa8','#c0661a','#0e7a8a'][h%6],shape=(h>>3)%4,rot=(((h>>6)%25)-12)*Math.PI/180,m=size/2;
  x.translate(m,m);x.rotate(rot);x.strokeStyle=ink;x.fillStyle=ink;x.lineWidth=size*.022;x.textAlign='center';x.textBaseline='middle';const R=size*.4;
  const path=(r)=>{x.beginPath();if(shape===0)x.arc(0,0,r,0,TAU);else if(shape===1){const w=r*1.08,hh=r*.78,q=r*.16;x.moveTo(-w+q,-hh);x.arcTo(w,-hh,w,hh,q);x.arcTo(w,hh,-w,hh,q);x.arcTo(-w,hh,-w,-hh,q);x.arcTo(-w,-hh,w,-hh,q);}else if(shape===2)x.ellipse(0,0,r*1.12,r*.8,0,0,TAU);else{for(let i=0;i<6;i++){const an=i*Math.PI/3+Math.PI/6;x.lineTo(Math.cos(an)*r,Math.sin(an)*r);}}x.closePath();};
  path(R);x.stroke();x.lineWidth=size*.009;path(R*.88);x.stroke();
  x.font=`700 ${size*.068}px 'Noto Sans KR',sans-serif`;x.fillText(a.country.length>9?a.country.slice(0,9):a.country,0,-R*.5);
  x.font=`700 ${size*.21}px 'B612',sans-serif`;x.fillText(a.code,0,-R*.06);
  x.font=`700 ${size*.062}px 'B612 Mono',monospace`;x.fillText(date,0,R*.33);x.font=`700 ${size*.05}px 'B612',sans-serif`;x.fillText('✈ ARRIVAL · 입국',0,R*.56);
  x.globalCompositeOperation='destination-out';const r=rng(h);for(let i=0;i<260;i++){x.globalAlpha=r()*.8;x.fillRect((r()-.5)*size,(r()-.5)*size,r()*2.4,r()*2.4);}return c;}
const RNAME=['버터 랜딩 🧈','좋은 착륙','조금 쿵','하드 랜딩'],st3=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function arrive(res){
  const F=FL,f=F.f,a=AP[S.cur],b=AP[f.to],T=TY[f.ty],first=!S.visited[f.to],before=stats(),tierB=tierIdx(),C=CABINS[F.cab];
  const ms=F.ms,hand=res&&!res.fail,mult=(!res?1:res.fail?.9:[1.6,1.3,1.1,.9][res.rating])+(ms.tk-1)*.07+(ms.mid-1)*.07+(ms.st-1)*.05;
  const got=ms.tk+ms.mid+ms.st+(hand?3-res.rating:0),perfect=!S.auto&&ms.tk===3&&ms.mid===3&&ms.st===3&&hand&&res.rating===0;S.stars+=got;if(perfect)S.perfect++;
  const coins=Math.round((30+f.d*.03)*(first?2.2:.9)*mult),miles=Math.round(f.d*.621*C.mul*(first?1.5:1)*(f.to===dailyCode?2:1)*(1+(mult-1)*.5)*(F.fg.tail?1.1:1));
  S.coins+=coins+(ms.bonus||0)*15;S.miles+=miles;S.life+=miles;S.utc+=.75+f.h+.5;S.km+=f.d;S.hours+=f.h;S.n++;S.longest=Math.max(S.longest,f.d);S.shortest=S.shortest?Math.min(S.shortest,f.d):f.d;
  const key=[S.cur,f.to].sort().join('-');S.routes[key]=(S.routes[key]||0)+1;
  S.visited[f.to]=S.visited[f.to]||{n:0,t:S.utc};S.visited[f.to].n++;
  const newType=!S.types[f.ty];S.types[f.ty]=S.types[f.ty]||{n:0,c:{}};S.types[f.ty].n++;S.types[f.ty].c[C.id]=1;
  const newLiv=f.liv&&!S.liv[f.liv];if(f.liv)S.liv[f.liv]=1;if(F.cab>0)S.premium++;if(F.cab===2)S.first++;
  if(F.fg.eq)S.equator++;if(F.fg.dl)S.dateline++;if(F.fg.po)S.polar++;
  if(hand){S.lands++;S.sumFpm+=res.fpm;if(res.rating===0)S.butter++;S.handLand[f.to]=1;if(F.night)S.nightLand++;}
  S.log.unshift({a:S.cur,b:f.to,ty:f.ty,d:Math.round(f.d),r:hand?res.rating:-1,t:S.utc});if(S.log.length>60)S.log.length=60;
  S.cur=f.to;S.quizAt='';
  // 목표 · 업적
  const ev=[];let st=stats();
  if(perfect)ev.push('🌟 퍼펙트 플라이트! 모든 미니게임 최고 등급');if(ms.bonus)ev.push('💨 순풍 고리 '+ms.bonus+'개 통과 (+₩'+ms.bonus*15+')');
  if(first)ev.push('🆕 새 공항 '+b.code+' — 수익 ×2.2 · 마일 ×1.5');if(f.to===dailyCode)ev.push('🎯 오늘의 목적지 — 마일 ×2');
  if(before.countries<st.countries)ev.push('🛂 새로운 나라: '+b.country);if(before.conts<st.conts)ev.push('🌏 새로운 대륙: '+CONT[b.cont]);
  if(newType)ev.push('✈️ 새 기종 기록: '+T.name);if(newLiv)ev.push('✨ 특별 도장 수집: '+LIVERIES.find(l=>l.id===f.liv).name);
  while(S.quest<QUESTS.length&&QUESTS[S.quest].v(st)>=QUESTS[S.quest].g){const q=QUESTS[S.quest];S.coins+=q.coin;S.miles+=q.mile;S.life+=q.mile;S.quest++;ev.push('🏆 버킷리스트 달성: '+q.n+' (+₩'+fmt(q.coin)+(q.mile?' · +'+fmt(q.mile)+'mi':'')+')');st=stats();}
  for(const A of ACHS){if(!S.ach[A.id]&&A.v(st)>=A.g){S.ach[A.id]=1;S.coins+=300;ev.push('🎖 업적: '+A.n+' (+₩300)');}}
  const tierA=tierIdx();if(tierA>tierB)ev.push('⬆️ '+TIERS[tierA].n+' 등급 승급! 이제 '+(TIERS[tierA].r>50000?'어디든':fmt(TIERS[tierA].r)+'km까지')+' 갈 수 있습니다');
  FL=null;save();top();SND.cabinVol(0);$('fly').classList.add('hide');$('nav').classList.remove('hide');
  GLOBE.cam.tl=b.lat;GLOBE.cam.to=b.lon;GLOBE.cam.td=2.7;GLOBE.cam.tOffY=0;
  const d=dateAt(S.utc,b.lon);
  modal(`<h3>${b.city} 도착</h3><div class="s">${b.country} · ${dstr(d)} ${tstr(d)} 현지${res?' · '+(res.fail?'복행 후 오토랜드':RNAME[res.rating]+' −'+res.fpm+'fpm'):' · 오토랜드'}</div><div id="stp"></div>
    <div class="rw"><div class="c"><span id="rc">0</span><small>여행 수익</small></div><div class="m"><span id="rm">0</span><small>마일</small></div><div>${fmt(f.d)}<small>km</small></div></div>
    ${S.auto?'':`<div class="sc"><span>이륙 <b>${st3(ms.tk)}</b></span><span>기내 <b>${st3(ms.mid)}</b></span><span>착륙 <b>${hand?st3(3-res.rating):'AUTO'}</b></span><span>도장 <b>${st3(ms.st)}</b></span></div>`}
    <div class="ev">${ev.map((e,i)=>`<div style="animation-delay:${.5+i*.18}s">${e}</div>`).join('')}</div>
    <div class="fact"><b>${b.code} · 덕후 한 줄</b>${b.fact}</div><div class="fact"><b>볼거리 · 먹거리</b>${b.see}</div>
    <button class="btn" id="ok">확인</button>`);
  const sc=stampCv(b,dstr(d));sc.className='stp';$('stp').appendChild(sc);setTimeout(()=>SND.sfx('stamp'),330);if(tierA>tierB||ev.some(e=>e.startsWith('🏆')))setTimeout(()=>SND.sfx('fan'),700);else setTimeout(()=>SND.sfx('coin'),600);
  let t0=performance.now();const cu=()=>{const k=Math.min(1,(performance.now()-t0)/900);$('rc')&&($('rc').textContent='+₩'+fmt(coins*k),$('rm').textContent='+'+fmt(miles*k));if(k<1&&$('rc'))requestAnimationFrame(cu);};cu();
  $('ok').onclick=()=>{SND.sfx('tap');closeModal();if(!S.tut){S.tut=1;save();toast('🎯 목표 탭에서 버킷리스트를 확인해 보세요');}VIEW.board();};
}

/* ---------------- 여권 · 로그북 · 도감 · 목표 ---------------- */
VIEW.pass=()=>{let h='';const vis=S.visited;
  for(const k of Object.keys(CONT)){const l=AIRPORTS.filter(a=>a.cont===k),n=l.filter(a=>vis[a.code]).length;h+=`<h4>${CONT[k]}<span>${n}/${l.length}</span></h4><div class="grid" data-c="${k}"></div>`;}
  openSheet('pass',`여권 <small>${Object.keys(vis).length}/${AIRPORTS.length} 공항</small>`,h);
  $('sb').querySelectorAll('.grid').forEach(g=>{AIRPORTS.filter(a=>a.cont===g.dataset.c).forEach(a=>{if(vis[a.code]){const c=stampCv(a,dstr(dateAt(vis[a.code].t,a.lon)),110);c.onclick=()=>info(a.code);g.appendChild(c);}else{const d=document.createElement('div');d.className='e';d.textContent=reachSet[a.code]?a.code:'???';g.appendChild(d);}});});};
VIEW.log=()=>{const st=stats(),avg=S.lands?Math.round(S.sumFpm/S.lands):0;
  let h=`<div class="st"><div><b>${S.n}</b><small>비행 횟수</small></div><div><b>${fmt(S.km)}</b><small>누적 km · 지구 ${(S.km/40075).toFixed(2)}바퀴</small></div>
    <div><b>${Math.floor(S.hours)}h</b><small>하늘에서 보낸 시간</small></div><div><b>${st.airports}/${AIRPORTS.length}</b><small>공항</small></div>
    <div><b>${st.countries}</b><small>나라</small></div><div><b>${st.conts}/6</b><small>대륙</small></div>
    <div><b>${S.butter}</b><small>버터 랜딩 🧈</small></div><div><b>${avg?'−'+avg:'—'}</b><small>평균 착지 fpm</small></div>
    <div><b>${fmt(S.longest)}</b><small>최장 비행 km</small></div><div><b>${S.shortest?fmt(S.shortest):'—'}</b><small>최단 비행 km</small></div></div>
    <button class="btn2" id="rm">🗺 내 노선도 보기</button><h4>최근 비행<span>${S.log.length}</span></h4>`;
  h+=S.log.length?S.log.map(l=>`<div class="li"><b>${l.a} → ${l.b}</b><span>${TY[l.ty].name.split(' ')[0]} · ${fmt(l.d)}km · ${l.r<0?'AUTO':['🧈','GOOD','FIRM','HARD'][l.r]}</span></div>`).join(''):'<div class="note">아직 비행 기록이 없어요. 출발 전광판에서 첫 항공편을 골라 보세요.</div>';
  openSheet('log','로그북',h);$('rm').onclick=()=>{closeSheet();GLOBE.cam.td=3.6;toast('지금까지 날아온 길입니다');};};
VIEW.dex=()=>{let h=`<h4>기종 도감<span>${Object.keys(S.types).length}/${TYPES.length}</span></h4><div id="dx"></div><h4>특별 도장<span>${Object.keys(S.liv).length}/${LIVERIES.length}</span></h4><div id="lv"></div>`;
  openSheet('dex','도감',h);
  TYPES.forEach((T,i)=>{const own=S.types[T.id],d=document.createElement('div');d.className='card'+(own?'':' lock');d.appendChild(planeCv(T.id,AIRLINES[i%5].c,null,!own,320,96));
    d.insertAdjacentHTML('beforeend',`<h5>${own?T.name:'???'}<small>${own?own.n+'회 탑승':'아직 못 타 봄'}</small></h5>${own?`<p>${T.mk} · 약 ${T.seats}석 · 첫 비행 ${T.year}년<br>${T.tip}</p><p style="margin-top:6px">${CABINS.map(c=>`<span class="pill ${own.c[c.id]?'on':''}">${c.n}</span>`).join('')}</p>`:`<p>힌트: ${T.tip}</p>`}`);$('dx').appendChild(d);});
  LIVERIES.forEach((L,i)=>{const own=S.liv[L.id],d=document.createElement('div');d.className='card'+(own?'':' lock');d.appendChild(planeCv('A59',AIRLINES[i%5].c,own?L.id:null,!own,320,96));d.insertAdjacentHTML('beforeend',`<h5>${own?L.name:'???'}<small>${own?'수집 완료':'전광판의 ✨ 항공편'}</small></h5>`);$('lv').appendChild(d);});};
VIEW.goal=()=>{const st=stats(),dl=AP[dailyCode];let h=`<div class="q cur"><b>🎯 오늘의 목적지: ${dl.code} ${dl.city}</b><p>오늘 이 공항에 도착하면 마일이 2배. 매일 바뀝니다.</p></div><h4>버킷리스트<span>${S.quest}/${QUESTS.length}</span></h4>`;
  QUESTS.forEach((q,i)=>{if(i<S.quest-1||i>S.quest+3)return;const v=Math.min(q.g,q.v(st)),done=i<S.quest;h+=`<div class="q ${i===S.quest?'cur':done?'done':''}"><b>${done?'✅ ':''}${q.n}</b><p>${q.d}</p><div class="pb"><i style="width:${done?100:v/q.g*100}%"></i></div><small>${done?'달성':fmt(v)+' / '+fmt(q.g)} · 보상 ₩${fmt(q.coin)}${q.mile?' + '+fmt(q.mile)+'mi':''}</small></div>`;});
  h+=`<h4>업적<span>${Object.keys(S.ach).length}/${ACHS.length}</span></h4>`;ACHS.forEach(A=>{const v=Math.min(A.g,A.v(st)),done=S.ach[A.id];h+=`<div class="q ${done?'done':''}"><b>${done?'🎖 ':''}${A.n}</b><p>${A.d}</p><div class="pb"><i style="width:${v/A.g*100}%"></i></div></div>`;});
  openSheet('goal','목표',h);};
/* 공항 정보(지구본에서 눌렀을 때) */
function info(code){const a=AP[S.cur],b=AP[code],d=code===S.cur?0:GLOBE.km(a,b),vis=S.visited[code],can=code!==S.cur&&(d<=range()||reachable().some(o=>o.b.code===code));
  let h=`<div class="qq">${b.code}<small>${b.city} · ${b.country} · ${CONT[b.cont]}</small></div>`;
  if(vis)h+=`<div class="fact"><b>덕후 한 줄</b>${b.fact}</div><div class="fact"><b>볼거리 · 먹거리</b>${b.see}</div><div class="note">방문 ${vis.n}회${S.handLand[code]?' · 직접 착륙 성공':''}</div>`;
  else h+=`<div class="fact"><b>아직 가 보지 못한 곳</b>도착하면 이 공항의 이야기가 열립니다.${b.diff?' 착륙 난이도 '+'★'.repeat(b.diff)+'.':''}</div>`;
  if(code===S.cur)h+=`<div class="note">지금 여기에 있습니다.</div>`;
  else if(can)h+=`<button class="btn" id="go">${fmt(d)}km · 이 공항행 항공편 보기</button>`;
  else h+=`<div class="note">여기서 ${fmt(d)}km. 지금 등급으로는 ${fmt(range())}km까지 갈 수 있어요. 중간 공항을 거치거나 등급을 올려 보세요.</div>`;
  openSheet('info',`${b.code} <small>${b.city}</small>`,h);GLOBE.cam.tl=b.lat;GLOBE.cam.to=b.lon;const g=$('go');if(g)g.onclick=()=>{SND.sfx('tap');ticket(mkFlight(code));};}
/* 공항 미니게임 모음 */
function arcade(){if(S.arc!==S.cur+'-'+S.n){S.arc=S.cur+'-'+S.n;S.arcP={};}
  const G=[['xray','🛃','보안 검색','금지 물품만 골라내기'],['bags','🧳','수하물 찾기','벨트에서 내 가방 찾기'],['photo','📷','비행기 사진','뷰파인더 한가운데서 찰칵'],['quiz','🛋','라운지 퀴즈','공항 코드 · 기종 맞히기']];
  let h='<div class="note">공항마다 게임별로 한 번씩 할 수 있어요. 별 하나에 ₩45. 다음 공항에 도착하면 다시 열립니다.</div>';
  G.forEach(g=>{const done=g[0]==='quiz'?S.quizAt===S.cur+S.n:S.arcP[g[0]]!==undefined,b=S.best[g[0]];h+=`<button class="opt" data-g="${g[0]}" ${done?'disabled style="opacity:.45"':''}>${g[1]} ${g[2]} <span style="float:right;color:var(--gd)">${done?(g[0]==='quiz'?'완료':st3(S.arcP[g[0]])):'▶'}</span><div style="font-size:12px;font-weight:400;color:var(--mu);margin-top:3px">${g[3]}${b!==undefined?' · 최고 '+st3(b):''}</div></button>`;});
  h+='<button class="btn2" id="ab">← 전광판으로</button>';openSheet('board','공항 미니게임',h);$('ab').onclick=()=>{SND.sfx('tap');VIEW.board();};
  $('sb').querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const n=b.dataset.g;SND.sfx('tap');if(n==='quiz'){quiz();return;}const A=AIRLINES[(Math.random()*5)|0];
    MINI.run(n,{type:TY.A20,col:A.col,col2:A.col2,touch:isTouch,sfx:SND.sfx},r=>{last=performance.now();S.arcP[n]=r.stars;if(!r.skip){S.best[n]=Math.max(S.best[n]||0,r.stars);S.stars+=r.stars;S.coins+=r.stars*45;if(r.stars)toast('여행 경비 +₩'+r.stars*45);}
      for(const A2 of ACHS)if(!S.ach[A2.id]&&A2.v(stats())>=A2.g){S.ach[A2.id]=1;S.coins+=300;toast('🎖 업적: '+A2.n);}save();top();arcade();});});}
/* 라운지 퀴즈 */
function quiz(){const r=Math.random,qs=[];const pick=(arr,n,not)=>{const o=[];while(o.length<n){const x=arr[(r()*arr.length)|0];if(x!==not&&!o.includes(x))o.push(x);}return o;};
  for(let i=0;i<5;i++){const k=(r()*4)|0;
    if(k===0){const a=AIRPORTS[(r()*AIRPORTS.length)|0],o=pick(AIRPORTS,3,a).concat(a).sort(()=>r()-.5);qs.push({q:`<div class="qq">${a.code}<small>이 코드는 어느 도시의 공항일까?</small></div>`,o:o.map(x=>x.city),a:o.indexOf(a),x:a.city+' ('+a.country+')'});}
    else if(k===1){const a=AIRPORTS[(r()*AIRPORTS.length)|0],o=pick(AIRPORTS,3,a).concat(a).sort(()=>r()-.5);qs.push({q:`<div class="qq" style="font-size:30px;letter-spacing:0">${a.city}<small>이 도시 공항의 코드는?</small></div>`,o:o.map(x=>x.code),a:o.indexOf(a),x:a.code});}
    else if(k===2){const T=TYPES[(r()*TYPES.length)|0],o=pick(TYPES,3,T).concat(T).sort(()=>r()-.5);qs.push({q:`<div class="qq" style="font-size:15px;letter-spacing:0"><small>이 실루엣은 어떤 기종일까?</small></div>`,cv:T.id,o:o.map(x=>x.name),a:o.indexOf(T),x:T.name+' — '+T.tip});}
    else{const a=AIRPORTS[(r()*AIRPORTS.length)|0],cs=[...new Set(AIRPORTS.map(x=>x.country))],o=pick(cs,3,a.country).concat(a.country).sort(()=>r()-.5);qs.push({q:`<div class="qq">${a.code}<small>이 공항은 어느 나라에 있을까?</small></div>`,o,a:o.indexOf(a.country),x:a.city+', '+a.country});}}
  let i=0,ok=0;S.quizAt=S.cur+S.n;save();
  const show=()=>{const Q=qs[i];openSheet('board',`라운지 퀴즈 <small>${i+1}/5</small>`,Q.q+'<div id="qc"></div>'+Q.o.map((o,k)=>`<button class="opt" data-k="${k}">${o}</button>`).join('')+'<div class="note" id="qx"></div>');
    if(Q.cv)$('qc').appendChild(planeCv(Q.cv,'MD',null,true,320,110));
    $('sb').querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if($('sb').querySelector('.ok'))return;const k=+b.dataset.k,good=k===Q.a;$('sb').querySelectorAll('.opt')[Q.a].classList.add('ok');if(!good)b.classList.add('bad');
      if(good){ok++;S.quizOk++;S.coins+=35;SND.sfx('ok');top();}else SND.sfx('no');$('qx').textContent=(good?'정답! +₩35 · ':'아쉽다! 정답은 ')+Q.x;
      setTimeout(()=>{i++;if(i<5)show();else{const bonus=ok===5?150:0;S.coins+=bonus;for(const A of ACHS)if(!S.ach[A.id]&&A.v(stats())>=A.g){S.ach[A.id]=1;S.coins+=300;toast('🎖 업적: '+A.n);}save();top();SND.sfx(ok>=4?'fan':'coin');
          openSheet('board','라운지 퀴즈',`<div class="qq">${ok}/5<small>${ok===5?'만점! 보너스 +₩150':'여행 경비 +₩'+ok*35}</small></div><div class="note">다음 공항의 라운지에서 또 풀 수 있어요.</div><button class="btn" id="qb">전광판으로</button>`);$('qb').onclick=()=>arcade();}},good?900:1900);});};
  show();}

/* ---------------- 지구본 그리기 · 조작 ---------------- */
let last=0,gt=0,slow=0,started=false;
const ov=$('ov');
function overlay(){
  GLOBE.clear();const c=GLOBE.ctx,D=GLOBE.dpr,cur=AP[S.cur],vc=GLOBE.ll2v(cur.lat,cur.lon);
  // 지금까지 날아온 길
  for(const k in S.routes){const [x,y]=k.split('-'),a=AP[x],b=AP[y];GLOBE.arc(GLOBE.ll2v(a.lat,a.lon),GLOBE.ll2v(b.lat,b.lon),0,1,.035+Math.min(.1,GLOBE.km(a,b)/90000),'rgba(255,215,106,.5)',1.1);}
  const bset={};if(started&&!FL&&(sheet==='board'||sheet===''))curBoard.forEach(f=>bset[f.to]=1);
  if(PREVIEW&&!FL){const b=AP[PREVIEW.to];GLOBE.arc(vc,GLOBE.ll2v(b.lat,b.lon),0,1,.05+Math.min(.12,PREVIEW.d/80000),'rgba(120,230,255,.95)',2,'#5fe0ff');bset[PREVIEW.to]=1;}
  // 공항
  c.textAlign='center';c.textBaseline='middle';
  for(const a of AIRPORTS){const p=GLOBE.proj(GLOBE.ll2v(a.lat,a.lon));if(!p.vis)continue;a._x=p.x;a._y=p.y;const x=p.x*D,y=p.y*D,isCur=a.code===S.cur&&!FL,vis=S.visited[a.code],onB=bset[a.code]||(FL&&FL.f.to===a.code);
    if(isCur){const q=(gt*1.2)%1;c.strokeStyle=`rgba(95,224,255,${1-q})`;c.lineWidth=2*D;c.beginPath();c.arc(x,y,(6+q*16)*D,0,TAU);c.stroke();c.fillStyle='#5fe0ff';c.beginPath();c.arc(x,y,5*D,0,TAU);c.fill();}
    else if(onB){c.fillStyle='#fff';c.beginPath();c.arc(x,y,3.6*D,0,TAU);c.fill();c.strokeStyle=vis?'rgba(255,215,106,.95)':'rgba(255,255,255,.8)';c.lineWidth=1.4*D;c.beginPath();c.arc(x,y,(7+Math.sin(gt*4+a.lat)*1.2)*D,0,TAU);c.stroke();}
    else{c.fillStyle=vis?'#ffd76a':started&&reachSet[a.code]?'rgba(255,255,255,.75)':'rgba(170,190,230,.38)';c.beginPath();c.arc(x,y,(vis?3:2.2)*D,0,TAU);c.fill();}
    if(isCur||onB||(vis&&GLOBE.cam.dist<2.9)||(a.code===dailyCode&&started)){c.font=`700 ${(isCur?13:11)*D}px 'B612',sans-serif`;c.lineWidth=3*D;c.strokeStyle='rgba(3,5,15,.85)';c.strokeText(a.code,x,y-13*D);c.fillStyle=isCur?'#5fe0ff':a.code===dailyCode?'#ff7a9a':vis?'#ffd76a':'#fff';c.fillText(a.code,x,y-13*D);}
    else a._l=0;}
  // 비행 중
  if(FL){const F=FL,h=.035+Math.min(.11,F.f.d/85000);GLOBE.arc(F.va,F.vb,0,1,h,'rgba(255,255,255,.28)',1.2);GLOBE.arc(F.va,F.vb,0,Math.max(.001,F.p),h,'rgba(120,230,255,1)',2.4,'#5fe0ff');
    const v=GLOBE.slerp(F.va,F.vb,F.p),al=Math.sin(F.p*Math.PI)*h,p=GLOBE.proj(v,al),p2_=GLOBE.proj(GLOBE.slerp(F.va,F.vb,Math.min(1,F.p+.01)),Math.sin(Math.min(1,F.p+.01)*Math.PI)*h);
    if(p.vis){const an=Math.atan2(p2_.y-p.y,p2_.x-p.x),sk=F.sh>0?(Math.random()-.5)*5:0;c.save();c.translate(p.x*D+sk,p.y*D+sk);c.rotate(an);c.shadowColor='#5fe0ff';c.shadowBlur=18*D;c.fillStyle='#fff';const s=7*D;
      c.beginPath();c.moveTo(s*1.9,0);c.lineTo(s*.2,-s*.34);c.lineTo(-s*.5,-s*1.7);c.lineTo(-s*.95,-s*1.7);c.lineTo(-s*.55,-s*.3);c.lineTo(-s*1.5,-s*.24);c.lineTo(-s*1.9,-s*.8);c.lineTo(-s*2.2,-s*.8);c.lineTo(-s*1.95,0);
      c.lineTo(-s*2.2,s*.8);c.lineTo(-s*1.9,s*.8);c.lineTo(-s*1.5,s*.24);c.lineTo(-s*.55,s*.3);c.lineTo(-s*.95,s*1.7);c.lineTo(-s*.5,s*1.7);c.lineTo(s*.2,s*.34);c.closePath();c.fill();c.restore();}}
}
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;if(dt<=0)return;gt+=dt;
  if(raw>.034&&raw<.5){if(++slow>70){slow=0;GLOBE.lower();}}else slow=Math.max(0,slow-1);
  if(LAND.running||MINI.running)return;
  if(FL)updFlight(dt);
  if(!started){GLOBE.cam.to+=dt*5;GLOBE.cam.tl=18;GLOBE.cam.td=wide()?2.9:3.4;GLOBE.cam.tOffY=innerHeight*.12;}
  GLOBE.camUpdate(dt);const utc=S.utc+(FL?(.75+FL.f.h*FL.p):0)+gt/240;GLOBE.draw(gt,GLOBE.sunAt(((utc%24)+24)%24));overlay();}
/* 끌어서 돌리기 · 확대 · 공항 누르기 */
const ptr=new Map();let moved=0,pinch=0;
ov.addEventListener('pointerdown',e=>{SND.init();ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(ptr.size===2){const p=[...ptr.values()];pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}});
addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||!started||FL)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size===2){const q=[...ptr.values()],d=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y);if(pinch)GLOBE.cam.td=Math.max(1.55,Math.min(4.6,GLOBE.cam.td*pinch/d));pinch=d;moved=99;return;}
  moved+=Math.abs(dx)+Math.abs(dy);const k=.32*GLOBE.cam.dist/2.6*(600/Math.max(400,innerHeight));GLOBE.cam.to-=dx*k;GLOBE.cam.tl=Math.max(-82,Math.min(82,GLOBE.cam.tl+dy*k));GLOBE.cam.lon=GLOBE.cam.to;GLOBE.cam.lat=GLOBE.cam.tl;});
const pend=e=>{const had=ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pinch=0;if(!had||!started||FL||moved>8)return;
  let best=null,bd=26;for(const a of AIRPORTS){const p=GLOBE.proj(GLOBE.ll2v(a.lat,a.lon));if(!p.vis)continue;const d=Math.hypot(p.x-e.clientX,p.y-e.clientY);if(d<bd){bd=d;best=a;}}
  if(best){SND.sfx('tap');PREVIEW=null;info(best.code);}};
addEventListener('pointerup',pend);addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);});
ov.addEventListener('wheel',e=>{e.preventDefault();if(started&&!FL)GLOBE.cam.td=Math.max(1.55,Math.min(4.6,GLOBE.cam.td*(1+e.deltaY*.001)));},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',()=>GLOBE.resize());
$('mute').onclick=()=>{SND.init();const m=SND.mute();$('mute').style.opacity=m?.4:1;};$('mute').style.opacity=SND.muted?.4:1;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)last=performance.now();});

/* ---------------- 시작 ---------------- */
function begin(fresh){SND.init();SND.startMusic();SND.sfx('board');if(fresh){S=DEF();save();}started=true;$('title').classList.add('hide');['top','nav','mute'].forEach(i=>$(i).classList.remove('hide'));top();
  const a=AP[S.cur];GLOBE.cam.tl=a.lat;GLOBE.cam.to=a.lon;GLOBE.cam.td=2.7;GLOBE.cam.tOffY=0;board();
  if(!S.n){toast('SKYLOG에 오신 걸 환영합니다 ✈');setTimeout(()=>toast('전광판에서 첫 항공편을 골라 보세요'),1200);}setTimeout(()=>VIEW.board(),S.n?300:1500);}
if(hasSave){$('tstart').textContent='이어서 여행하기 · '+S.cur;$('tnew').classList.remove('hide');}
$('tstart').onclick=()=>begin(false);$('tnew').onclick=()=>{if(confirm('지금까지의 여행 기록을 지우고 처음부터 시작할까요?'))begin(true);};
LAND.bind();MINI.bind();
if(!GLOBE.init($('gl'),ov)){$('title').querySelector('p').innerHTML='이 브라우저는 WebGL을 지원하지 않아 지구본을 그릴 수 없습니다.<br>최신 크롬이나 사파리에서 열어 주세요.';$('tstart').disabled=true;}
const c0=AP[S.cur];GLOBE.cam.lat=GLOBE.cam.tl=18;GLOBE.cam.lon=GLOBE.cam.to=c0.lon-30;GLOBE.cam.dist=GLOBE.cam.td=3.4;
window.__g={arcade,get S(){return S;},set S(v){S=v;},get FL(){return FL;},begin,book,mkFlight,board,arrive,VIEW,info,quiz,stats,save,top,LAND,GLOBE,ticket,get curBoard(){return curBoard;}};
requestAnimationFrame(frame);
})();
