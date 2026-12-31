'use strict';
/* audio.js — 효과음과 배경음을 전부 합성 (파일 없음) */
const SND=(()=>{
let AC=null,master,mus,sfxG,nbuf,cabin=null,cabinG=null,muted=false,musOn=false,rev;
try{muted=localStorage.getItem('skylog_mute')==='1';}catch(e){}
function init(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=muted?0:.8;const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  mus=AC.createGain();mus.gain.value=.5;mus.connect(master);sfxG=AC.createGain();sfxG.gain.value=.7;sfxG.connect(master);
  nbuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // 간단한 잔향
  const ir=AC.createBuffer(2,AC.sampleRate*2.4,AC.sampleRate);for(let ch=0;ch<2;ch++){const x=ir.getChannelData(ch);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,2.6);}
  rev=AC.createConvolver();rev.buffer=ir;const rg=AC.createGain();rg.gain.value=.5;rev.connect(rg);rg.connect(mus);
  cabin=AC.createBufferSource();cabin.buffer=nbuf;cabin.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;cabinG=AC.createGain();cabinG.gain.value=0;cabin.connect(f);f.connect(cabinG);cabinG.connect(master);cabin.start();
  if(musOn)startMusic();
}
function tone(type,f0,f1,when,dur,vol,dest,att){if(!AC)return;const t=AC.currentTime+when,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  if(att){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);}else g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0006,t+dur);o.connect(g);g.connect(dest||sfxG);o.start(t);o.stop(t+dur+.05);return g;}
function noise(when,dur,vol,type,freq,dest){if(!AC)return;const t=AC.currentTime+when,s=AC.createBufferSource(),g=AC.createGain();s.buffer=nbuf;s.loop=true;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0006,t+dur);
  const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;s.connect(f);f.connect(g);g.connect(dest||sfxG);s.start(t,Math.random());s.stop(t+dur+.05);}
const SF={
  flap(){noise(0,.03,.22,'highpass',2600);tone('square',180,120,0,.02,.06);},
  tap(){tone('sine',880,880,0,.05,.12);},
  chime(){tone('sine',784,784,0,.9,.22);tone('sine',622,622,.38,1.1,.22);},
  ding(){tone('sine',1047,1047,0,.8,.2);},
  board(){[523,659,784,1047].forEach((f,i)=>tone('sine',f,f,i*.16,.7,.16));},
  stamp(){tone('sine',120,50,0,.16,.6);noise(0,.09,.4,'lowpass',900);},
  coin(){tone('square',1319,1319,0,.06,.1);tone('square',1760,1760,.06,.2,.1);},
  ok(){tone('triangle',660,660,0,.1,.2);tone('triangle',990,990,.09,.22,.2);},
  no(){tone('sawtooth',200,140,0,.22,.14);},
  up(){[523,659,784,1047,1319,1568].forEach((f,i)=>{tone('triangle',f,f,i*.08,.4,.18);});},
  touch(){tone('sine',90,40,0,.25,.5);noise(0,.25,.3,'bandpass',1400);},
  thud(){tone('sine',110,30,0,.5,.9);noise(0,.4,.5,'lowpass',700);},
  rev(){noise(0,2.2,.4,'bandpass',480);},
  call(){tone('square',1200,1200,0,.05,.05);},
  whoosh(){noise(0,.9,.3,'bandpass',700);},
  fan(){[392,523,659,784,1047,784,1047,1319].forEach((f,i)=>{tone('triangle',f,f,i*.11,.5,.18);tone('sine',f/2,f/2,i*.11,.5,.12);});},
  tear(){noise(0,.18,.35,'highpass',1800);}
};
const last={};
function sfx(n){if(!AC||AC.state!=='running')return;const t=AC.currentTime;if(last[n]&&t-last[n]<.025)return;last[n]=t;SF[n]&&SF[n]();}
function cabinVol(v){if(cabinG)cabinG.gain.setTargetAtTime(v,AC.currentTime,.4);}
/* 배경음: 느린 화음 위에 5음계 음을 드문드문 얹는 생성형 라운지 음악 */
const CH=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,65]],PENT=[72,74,76,79,81,84,86,88];let mi=0,mTimer=null;
const mf=m=>440*Math.pow(2,(m-69)/12);
function bar(){if(!AC||!musOn||AC.state!=='running')return;const ch=CH[mi%4];mi++;
  for(const n of ch){const g=tone('sine',mf(n),mf(n),0,5.2,.07,mus,1.2);if(g)g.connect(rev);const g2=tone('triangle',mf(n+12)*1.003,mf(n+12),0,5,.025,mus,1.6);if(g2)g2.connect(rev);}
  tone('sine',mf(ch[0]-12),mf(ch[0]-12),0,4.6,.12,mus,.3);
  for(let i=0;i<5;i++){if(Math.random()<.62){const n=PENT[(Math.random()*PENT.length)|0]+(ch[0]%12===5?0:0),w=i*.96+Math.random()*.3;const g=tone('sine',mf(n),mf(n),w,1.6,.06,mus,.01);if(g)g.connect(rev);}}
}
function startMusic(){musOn=true;if(!AC||mTimer)return;bar();mTimer=setInterval(bar,4800);}
function mute(v){muted=v===undefined?!muted:v;if(master)master.gain.value=muted?0:.8;try{localStorage.setItem('skylog_mute',muted?'1':'0');}catch(e){}return muted;}
return{init,sfx,cabinVol,startMusic,mute,get muted(){return muted;}};
})();
