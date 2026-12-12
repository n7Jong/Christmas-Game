import {hasServer} from './server.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b=n=>`<b>${esc(n)}</b>`;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- timers ---------- */
function scope(){const l=[];return{later(f,ms){const id=setTimeout(f,ms);l.push(()=>clearTimeout(id))},every(f,ms){const id=setInterval(f,ms);l.push(()=>clearInterval(id))},clear(){l.splice(0).forEach(f=>f())}}}
const main=scope(), wscope=scope();

/* ---------- sound (synthesised, no files) ---------- */
let ac=null;
function A(){try{if(!ac)ac=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}return ac}
function tone(f,d,type='sine',v=.15,w=0){const a=A();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+w;o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setValueAtTime(v,t+Math.max(.02,d-.04));g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(dest||a.destination);o.start(t);o.stop(t+d+.05)}
const sfx={
  ringBurst(w=0){for(let i=0;i<20;i++)tone(i%2?1320:1650,.05,'triangle',.2,w+i*.05)},
  tick(){tone(1800,.03,'square',.06)},
  beep(f=880,d=.15){tone(f,d,'sine',.22)},
  go(){tone(660,.12,'square',.14);tone(990,.25,'square',.14,.12)},
  buzz(){tone(140,.45,'sawtooth',.22)},
  elim(){tone(420,.15,'square',.12);tone(260,.3,'square',.12,.15)},
  win(){[523,659,784,1046].forEach((f,i)=>tone(f,.25,'triangle',.22,i*.15))},
  glitchBurst(w=0){for(let i=0;i<20;i++)tone(i%2?1320+Math.random()*900:400+Math.random()*1600,.05,Math.random()<.5?'square':'sawtooth',.16,w+i*.05+(Math.random()<.2?.03:0))},
  static(d=1.4){const a=A();if(!a)return;const len=Math.floor(a.sampleRate*d),buf=a.createBuffer(1,len,a.sampleRate),x=buf.getChannelData(0);for(let i=0;i<len;i++)x[i]=(Math.random()*2-1)*(Math.floor(i/1800)%3?1:.15);const s=a.createBufferSource();s.buffer=buf;const g=a.createGain();g.gain.value=.35;s.connect(g);g.connect(a.destination);s.start();const o=a.createOscillator(),g2=a.createGain(),t=a.currentTime;o.type='square';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(50,t+d);g2.gain.setValueAtTime(.12,t);g2.gain.linearRampToValueAtTime(0,t+d);o.connect(g2);g2.connect(a.destination);o.start();o.stop(t+d)},
  boom(){const a=A();if(!a)return;const len=a.sampleRate,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const s=a.createBufferSource();s.buffer=buf;const g=a.createGain();g.gain.value=.5;s.connect(g);g.connect(a.destination);s.start();const o=a.createOscillator(),g2=a.createGain(),t=a.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(30,t+.9);g2.gain.setValueAtTime(.3,t);g2.gain.linearRampToValueAtTime(0,t+.9);o.connect(g2);g2.connect(a.destination);o.start();o.stop(t+1)}
};
let musicId=null;
function stopMusic(){if(musicId){clearInterval(musicId);musicId=null}}
/* ---- mobile-safe voice: unlocked by the first tap, voice picked explicitly, caption fallback ---- */
let voiceOn=store.get('ring-voice')!==false,voices=[],spk=[],speechReady=false,capT=0,ka=null;
function loadVoices(){try{voices=speechSynthesis.getVoices()||[]}catch(e){}}
try{loadVoices();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',loadVoices)}catch(e){}
function bestVoice(){const en=voices.filter(v=>/^en/i.test(v.lang));return en.find(v=>/Samantha|Google US English|Google UK English Female|Karen|Moira|Zira|Aria|Jenny|Daniel/i.test(v.name))||en.find(v=>v.default)||en[0]||null}
function unlockSpeech(){if(speechReady)return;speechReady=true;try{const u=new SpeechSynthesisUtterance('ok');u.volume=.01;u.rate=2;speechSynthesis.speak(u)}catch(e){}}
function keepAlive(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(ka)return;try{ka=new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABAAZGF0YQQAAAAAAAAA');ka.loop=true;ka.volume=.01;const p=ka.play();p&&p.catch&&p.catch(()=>{ka=null})}catch(e){ka=null}}
function unlockAll(){A();unlockSpeech();keepAlive()}
['pointerdown','touchend','click'].forEach(ev=>document.addEventListener(ev,unlockAll,{passive:true}));
function caption(t,ic='🔊 '){const c=document.getElementById('caption');if(!c)return;c.textContent=ic+String(t).replace(/<[^>]+>/g,'');c.classList.add('on');clearTimeout(capT);capT=setTimeout(()=>c.classList.remove('on'),3600)}
function speak(t,h){caption(t);if(!voiceOn&&!(h&&h.force))return;serverSpeak(t,h).catch(()=>browserSpeak(t,h))}
function browserSpeak(t,h){caption(t);if(!voiceOn&&!(h&&h.force))return;try{const S=speechSynthesis;S.cancel();setTimeout(()=>{try{const u=new SpeechSynthesisUtterance(t),v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';u.rate=1;u.pitch=1.05;u.volume=1;spk.push(u);
 u.onstart=()=>{h&&h.start&&h.start(v)};u.onerror=e=>{const i=spk.indexOf(u);if(i>=0)spk.splice(i,1);h&&h.err&&h.err((e&&e.error)||'error')};u.onend=()=>{const i=spk.indexOf(u);if(i>=0)spk.splice(i,1)};S.resume();S.speak(u)}catch(e){h&&h.err&&h.err(String(e))}},120)}catch(e){h&&h.err&&h.err(String(e))}}

/* ---- jingle-bell ringtone, 5–10 s, cancellable ---- */
let dest=null,ringBus=null;
const JB=[[330,1],[330,1],[330,2],[330,1],[330,1],[330,2],[330,1],[392,1],[262,1.5],[294,.5],[330,4],[349,1],[349,1],[349,1.5],[349,.5],[349,1],[330,1],[330,1],[330,.5],[330,.5],[330,1],[294,1],[294,1],[330,1],[294,2],[392,2]];
function bell(f,t,len,v=.24){const a=A();if(!a)return;[[1,1],[2,.35],[3.01,.18]].forEach(([m,k])=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*k,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(dest||a.destination);o.start(t);o.stop(t+len+.05)})}
/* marimba-style ringtone (original pattern, in the spirit of a phone's classic marimba) */
const MAR=[740,988,1175,988,880,1175,1319,1175,988,1319,1480,1319,1175,1480,1760,1480];
function marimba(f,t,v){const a=A();if(!a)return;[[1,1,.42],[4,.22,.12],[10,.05,.05]].forEach(([m,k,len])=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*k,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(dest||a.destination);o.start(t);o.stop(t+len+.05)})}
function stopRing(){if(!ringBus)return;const rb=ringBus;ringBus=null;try{rb.gain.cancelScheduledValues(0);rb.gain.setTargetAtTime(0,ac.currentTime,.03)}catch(e){}setTimeout(()=>{try{rb.disconnect()}catch(e){}},500)}
function startRing(D,glitch){const a=A();if(!a)return;stopRing();ringBus=a.createGain();ringBus.connect(a.destination);dest=ringBus;const t0=a.currentTime+.05,beat=.24;
 try{if(glitch){for(let t=0;t<D;t+=.09){if(Math.random()<.25)continue;tone(Math.random()<.5?300+Math.random()*1800:1200+Math.random()*900,.07,Math.random()<.5?'square':'sawtooth',.12,t+.05)}}
 else{let t=0;while(t<D){for(let i=0;i<MAR.length;i++){if(t>=D)break;marimba(MAR[i],t0+t,i%4?.2:.3);t+=.11}t+=.95}}
 ringBus.gain.setValueAtTime(1,t0+Math.max(0,D-.35));ringBus.gain.linearRampToValueAtTime(0,t0+D)}catch(e){}
 dest=null}
const vibPat=D=>{const p=[];let t=0;while(t<D*1000){p.push(550,200);t+=750}return p};
function endWidget(){wscope.clear();stopMusic();stopVoice()}

/* ---------- shared widget helpers ---------- */
function countdown(el,steps,ms,done){let i=0;const s=()=>{if(i<steps.length){el.textContent=steps[i];el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');sfx.beep(i===steps.length-1?990:660,.12);i++;wscope.later(s,ms)}else done()};s()}

function turns(w,ctx,o){
  let order=ctx.order.slice(),idx=0,fails=0,running=false,begun=false,timedOut=false,tEnd=0;
  w.innerHTML=`${o.head||''}<p class="mute small center" style="margin:10px 0 0">Now answering</p><div class="big txt" data-k="name">${esc(order[0])}</div><div class="bar"><i></i></div><div class="center" data-k="extra"></div><p class="center small mute" data-k="info">Out this round: 0 / ${ctx.target}</p><div class="row"><button class="btn-go" data-k="start">Start</button><button class="hidden" data-k="ok">✓ Good</button><button class="hidden lost" data-k="bad">✗ Out</button></div>`;
  const q=k=>w.querySelector(`[data-k="${k}"]`),name=q('name'),bar=w.querySelector('.bar'),fill=bar.firstChild,extra=q('extra'),info=q('info'),start=q('start'),ok=q('ok'),bad=q('bad');
  extra.onclick=e=>{const p=e.target.closest('.peek');if(p)p.classList.toggle('shown')};
  const showTurn=()=>{name.textContent=order[idx];extra.innerHTML=o.extra?o.extra():'';tEnd=Date.now()+o.per*1000;timedOut=false;bar.classList.remove('over')};
  const next=()=>{idx=(idx+1)%order.length;showTurn()};
  const btns=on=>{ok.classList.toggle('hidden',!on);bad.classList.toggle('hidden',!on);start.classList.toggle('hidden',on)};
  wscope.every(()=>{if(!running)return;const left=tEnd-Date.now();fill.style.width=Math.max(0,left/(o.per*1000)*100)+'%';if(left<=0&&!timedOut){timedOut=true;bar.classList.add('over');sfx.buzz()}},50);
  start.onclick=()=>{o.onStart&&o.onStart();running=true;btns(true);sfx.go();if(!begun){begun=true;idx=0;showTurn()}else next()};
  ok.onclick=()=>{o.onOk&&o.onOk();sfx.beep(990,.06);next()};
  bad.onclick=()=>{ctx.mark(order[idx],true);fails++;sfx.elim();order.splice(idx,1);idx--;o.onBad&&o.onBad();info.textContent=`Out this round: ${fails} / ${ctx.target}`;
    if(fails>=ctx.target||order.length<=1){running=false;btns(false);start.textContent='Keep going';name.textContent='Round over!';extra.innerHTML='';fill.style.width='0%';return}
    next()};
}

/* ---------- backend announcer ---------- */
let clip=null,spoken=0;
function stopVoice(){spoken++;if(clip){clip.pause();clip=null}try{speechSynthesis.cancel()}catch(e){}}
async function serverSpeak(t,h){const my=++spoken;if(!await hasServer)throw new Error('no server');const res=await fetch('/api/tts?text='+encodeURIComponent(String(t).replace(/<[^>]+>/g,'')));
 if(!res.ok)throw new Error('voice not ready');const url=URL.createObjectURL(await res.blob());if(my!==spoken)return;
 if(clip)clip.pause();clip=new Audio(url);clip.onended=()=>URL.revokeObjectURL(url);await clip.play();h&&h.start&&h.start({name:'PC announcer'})}
function setVoiceOn(v){voiceOn=v}
export {$,esc,b,pick,shuffle,store,vib,scope,main,wscope,ac,A,tone,sfx,musicId,stopMusic,voiceOn,voices,spk,speechReady,capT,ka,loadVoices,bestVoice,unlockSpeech,keepAlive,unlockAll,caption,speak,browserSpeak,dest,ringBus,JB,bell,MAR,marimba,stopRing,startRing,vibPat,endWidget,countdown,turns,clip,spoken,stopVoice,serverSpeak,setVoiceOn};
