/* =====================================================================
   fun.js — 여행 코인 · 레벨 · 기념품 캡슐 · 오늘의 부탁
   원칙: 꽝 없음, 중복 없음, 결제 없음, 하루 쉬어도 손해 없음
   ===================================================================== */
export const COST=30;
/* [이모지, 이름, 설명, 희귀(1이면 반짝)] */
export const GOODS={
 paris:[['🗼','에펠탑 열쇠고리','가방에 달면 짤랑짤랑 소리가 난다.'],['🥐','크루아상 자석','냄새까지 날 것 같은 냉장고 자석.'],['🎨','쥘의 몽당연필','60년 동안 강을 그린 연필의 마지막 조각.'],['🎠','회전목마 오르골','돌리면 파리의 밤이 흘러나온다.',1]],
 kyoto:[['🎐','유리 풍경','바람이 불면 여름이 온다.'],['🦊','여우 가면','쓰면 조금 장난꾸러기가 된다.'],['🌸','벚꽃 책갈피','일기장에 꽂아 두었다.'],['🏮','금빛 등롱','소원을 하나 넣을 수 있다고 한다.',1]],
 santorini:[['🐚','하얀 조개','귀에 대면 파도 소리가 난다.'],['🫒','올리브 비누','햇볕 냄새가 난다.'],['🐈','대장 고양이 인형','이름은 물론 대장.'],['⛵','유리병 속의 배','니코스 할아버지가 젊을 때 만든 것.',1]],
 giza:[['🪲','행운의 풍뎅이','주머니에 넣으면 길을 잃지 않는다.'],['🐪','번개 나무 인형','두 번째로 빠른 낙타.'],['📜','파피루스 엽서','내 이름이 상형문자로 적혀 있다.'],['🌙','사막의 별 병','밤하늘을 한 숟갈 담았다.',1]],
 newyork:[['🗽','자유의 여신 펜','횃불을 누르면 불이 켜진다.'],['🚕','노란 택시 모형','바퀴가 진짜로 굴러간다.'],['🏀','미아의 농구공 배지','인정받은 사람만 받는다.'],['🌃','도시의 스노볼','흔들면 불 켜진 창문 위로 눈이 내린다.',1]]};
export const LV=['첫걸음 여행자','골목 탐험가','길 위의 친구','노을 수집가','지도 읽는 사람','도시의 단골','별을 따라 걷는 이','다섯 도시의 여행가','추억 배달부','전설의 여행자'];
export const lvOf=xp=>{let n=1,need=60,x=xp;while(x>=need){x-=need;n++;need=60+n*25;}return{n,x,need,t:LV[Math.min(LV.length-1,n-1)]};};
const ASK=[['paris','eiffel','에펠탑'],['kyoto','torii','천 개의 도리이'],['kyoto','kinkaku','금빛 누각'],['kyoto','pagoda','오층탑'],['santorini','dome','파란 돔 성당'],['santorini','mill','풍차'],['giza','pyramid','대피라미드'],['giza','sphinx','스핑크스'],['newyork','square','전광판 거리'],['newyork','liberty','자유의 여신상']];
const FL=['원본','필름','흑백','선명'];
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
export function ask(){let h=7;for(const c of today())h=(h*31+c.charCodeAt(0))>>>0;const a=ASK[h%ASK.length],f=(h>>>8)%4;return{p:a[0],s:a[1],f,txt:`${a[2]}을(를) 「${FL[f]}」 필터로 찍어 주세요`.replace(/(.)을\(를\)/,(m,c)=>c+((c.charCodeAt(0)-0xac00)%28?'을':'를'))};}
/* 걸어서 갈 수 있는 곳에만 코인을 놓는다 (너비 우선 탐색) */
export function coinSpots(W,P,n=24){const s=.8,Q=[[Math.round(P.start.x/s),Math.round(P.start.z/s),W.y(P.start.x,P.start.z)]],V=new Set(),pts=[];V.add(Q[0][0]+','+Q[0][1]+','+Math.round(Q[0][2]/2));for(let q=0;q<Q.length;q++){const[i,j,y]=Q[q];pts.push([i*s,y,j*s]);for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){let yy=y,ok=true;for(let k=1;k<=4&&ok;k++){const X=(i+a*k/4)*s,Z=(j+c*k/4)*s;if(Math.abs(X)>P.bound-2||Z>P.bound-2||Math.hypot(X,Z)>P.bound||W.hit(X,Z,yy))ok=false;else{const g=W.ground(X,Z,yy);if(g.bl||g.g>yy+.6||g.g<yy-1.2||(P.water!==undefined&&g.g<P.water)||(g.g===P.h(X,Z)&&(g.g-yy)/(s/4)>1.3))ok=false;else yy=g.g;}}if(!ok)continue;const k=(i+a)+','+(j+c)+','+Math.round(yy/2);if(V.has(k))continue;V.add(k);Q.push([i+a,j+c,yy]);}}
  const out=[];let h=P.id.charCodeAt(0)*977+P.id.length*131;for(let t=0;t<4000&&out.length<n;t++){h=(h*1103515245+12345)&0x7fffffff;const p=pts[(h>>8)%pts.length];if(out.every(q=>Math.hypot(q[0]-p[0],q[2]-p[2])>6||Math.abs(q[1]-p[1])>3)&&Math.hypot(p[0]-P.start.x,p[2]-P.start.z)>3)out.push(p);}return out;}
