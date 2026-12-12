import {$,esc,b,pick,shuffle,vib,main,wscope,A,tone,sfx,ka,bell,countdown,turns} from './core.js';
/* ---------- the games ---------- */
const CATS=['Fruits','Animals','Countries','Car brands','Things in a kitchen','Sports','Colors','Jobs','Things that are cold','Body parts','Vegetables','Cities','Things at the beach','Musical instruments','Desserts','Things with wheels','Clothing','Drinks','School subjects','Superpowers','Things in a bathroom','Fast-food chains','Insects','Flowers','Languages','Things that fly','Breakfast foods','Famous landmarks','Things in a classroom','Pizza toppings'];
const buzzWord=n=>(n%7===0||String(n).includes('7'))?'BUZZ':String(n);
const outLine=t=>t?`Keep playing until <b>${t} player${t>1?'s are':' is'} out</b>.`:'Keep playing until <b>1–3 players are out</b> (3 with 12+ players left, 2 with 7–11, 1 with fewer).';
const duelIntro=c=>c.generic?'The player who answered the call faces an opponent picked at random by the phone.':`The phone picked ${b(c.opponent)} to face ${b(c.caller)}.`;
const padsHTML=(names,sub)=>`<div class="pads">${names.map(n=>`<div class="pad"><b>${esc(n)}</b><span>${sub}</span></div>`).join('')}</div>`;
const padSet=(p,cls,txt)=>{p.className='pad '+cls;p.querySelector('span').textContent=txt};
const vsHTML=c=>`<div class="vs"><span>${esc(c.caller)}</span><em>vs</em><span>${esc(c.opponent)}</span></div>`;
const optsOf=it=>shuffle(it.a.map((t,i)=>({t,ok:i===0})));

/* Question bank: the first answer is the correct one (choices are shuffled on screen). x = Christmas question. */
const Q=[
 {q:'What is the largest planet in our solar system?',a:['Jupiter','Saturn','Neptune']},
 {q:'How many continents are there?',a:['7','6','5']},
 {q:'Which gas do plants take in from the air?',a:['Carbon dioxide','Oxygen','Nitrogen']},
 {q:'Which is the largest ocean on Earth?',a:['Pacific','Atlantic','Indian']},
 {q:'How many legs does a spider have?',a:['8','6','10']},
 {q:'What is the capital of Japan?',a:['Tokyo','Kyoto','Osaka']},
 {q:'Which planet is known as the Red Planet?',a:['Mars','Venus','Mercury']},
 {q:'H₂O is the chemical formula for…',a:['Water','Salt','Hydrogen gas']},
 {q:'How many days are in a leap year?',a:['366','365','364']},
 {q:'What is the largest mammal in the world?',a:['Blue whale','African elephant','Giraffe']},
 {q:'Who painted the Mona Lisa?',a:['Leonardo da Vinci','Michelangelo','Vincent van Gogh']},
 {q:'What is the hardest natural substance?',a:['Diamond','Gold','Iron']},
 {q:'At sea level, water boils at…',a:['100 °C','90 °C','120 °C']},
 {q:'What is the capital of Australia?',a:['Canberra','Sydney','Melbourne']},
 {q:'How many sides does a hexagon have?',a:['6','5','8']},
 {q:'What is the fastest land animal?',a:['Cheetah','Lion','Horse']},
 {q:'What is the smallest prime number?',a:['2','1','3']},
 {q:'In which country are the Pyramids of Giza?',a:['Egypt','Mexico','Peru']},
 {q:'Blue + yellow paint makes…',a:['Green','Purple','Orange']},
 {q:'Which bird is a common symbol of peace?',a:['Dove','Eagle','Owl']},
 {q:'Water freezes at what temperature in Fahrenheit?',a:['32 °F','0 °F','100 °F']},
 {q:'Which instrument usually has 88 keys?',a:['Piano','Guitar','Violin']},
 {q:'Which planet is most famous for its rings?',a:['Saturn','Jupiter','Mars']},
 {q:'What is 9 × 8?',a:['72','64','81']},
 {q:'What is 15 + 27?',a:['42','41','43']},
 {q:'Who wrote “Romeo and Juliet”?',a:['William Shakespeare','Charles Dickens','Jane Austen']},
 {q:'What is the chemical symbol for gold?',a:['Au','Ag','Gd']},
 {q:'Which organ pumps blood around the body?',a:['Heart','Liver','Lungs']},
 {q:'How many players per team are on the field in soccer?',a:['11','10','9']},
 {q:'What is the longest river in Africa?',a:['Nile','Congo','Niger']},
 {q:'How many hours are in 3 days?',a:['72','48','96']},
 {q:'Which is the closest star to Earth?',a:['The Sun','Sirius','Polaris']},
 {q:'Which country is home to the kangaroo?',a:['Australia','South Africa','Brazil']},
 {q:'What do bees make?',a:['Honey','Milk','Silk']},
 {q:'How many colors are in a rainbow?',a:['7','6','8']},
 {q:'In “A Christmas Carol”, what is Scrooge’s first name?',a:['Ebenezer','Jacob','Bob'],x:1},
 {q:'Which reindeer has a red nose?',a:['Rudolph','Dasher','Comet'],x:1},
 {q:'Who wrote “A Christmas Carol”?',a:['Charles Dickens','Mark Twain','Dr. Seuss'],x:1},
 {q:'On what date is Christmas Day?',a:['December 25','December 24','January 1'],x:1},
 {q:'In “The Twelve Days of Christmas”, how many gifts are given in total?',a:['364','78','144'],x:1},
 {q:'What is Frosty made of?',a:['Snow','Ice cream','Cotton'],x:1},
 {q:'Where is Santa’s workshop said to be?',a:['North Pole','South Pole','Iceland'],x:1},
 {q:'What do children traditionally leave out for Santa?',a:['Milk and cookies','Tea and cake','Juice and chips'],x:1},
 {q:'Which country started the Christmas tree tradition?',a:['Germany','USA','England'],x:1},
 {q:'What is the star-shaped Filipino Christmas lantern called?',a:['Parol','Belen','Bibingka'],x:1},
 {q:'Simbang Gabi is a series of how many dawn Masses?',a:['9','7','12'],x:1},
 {q:'“Feliz Navidad” means Merry Christmas in which language?',a:['Spanish','Italian','French'],x:1},
 {q:'Which Christmas plant has bright red leaves?',a:['Poinsettia','Ivy','Lavender'],x:1},
 {q:'What color is Santa’s suit traditionally?',a:['Red','Green','Blue'],x:1},
 {q:'What does the Grinch steal?',a:['Christmas','Easter eggs','Halloween candy'],x:1},
 {q:'Which drink is made with eggs, milk and sugar at Christmas?',a:['Eggnog','Mulled wine','Hot cider'],x:1},
 {q:'Who helps Santa make toys?',a:['Elves','Gnomes','Fairies'],x:1},
 {q:'What do you traditionally do under the mistletoe?',a:['Kiss','Sing','Dance'],x:1},
 {q:'What shape is a classic candy cane?',a:['A hook (letter J)','A star','A circle'],x:1},
 {q:'Which of these is one of Santa’s reindeer?',a:['Blitzen','Sparky','Thunder'],x:1},
 {q:'Which cookie is shaped like a little man for Christmas?',a:['Gingerbread','Oatmeal','Shortbread'],x:1}
];


const RESCUES=['scoops up {n} with one arm','pulls {n} out of the tractor beam just in time','carries {n} to safety piggyback-style','catches {n} mid-air like a falling Christmas ornament','wraps {n} in a cape and flies them home','throws {n} safely onto a pile of pillows','rescues {n} and even saves their plate of food','grabs {n} by the collar and zooms away'];
const REASONS=['they stopped to take a selfie with the aliens','they were still finishing their third plate of Noche Buena ham','they said “just five more minutes” — like they do every morning','they were arguing with the aliens about the Wi-Fi password','they insisted on bringing the karaoke machine','the hero’s cape has a weight limit and they ate too many cookies','they were busy asking the aliens for a discount','they started singing a Christmas carol to the aliens and wouldn’t stop','they were still choosing what to wear','they left {h}’s message on “seen” last week','they still owe {h} money from last Christmas','they asked if the UFO had free food and got back in line','they regifted {h} the same present two years in a row','they were too busy filming everything for their story'];
const CASES=[
 {c:'Being on “Filipino time.”',s:'At 6:00 PM, {n} posted “OTW na ako!” in the group chat. At 6:45 PM, witnesses found {n} still deciding what to wear, hair wrapped in a towel. {n} finally arrived at 8:30 PM carrying one bag of ice.'},
 {c:'Never returning Tita’s Tupperware.',s:'In 2019, {n} took home leftover pancit in Tita Baby’s favorite Tupperware. It has not been seen since. Every Noche Buena, Tita Baby still asks: “Nasaan na ’yung Tupperware ko?”'},
 {c:'Taking home way too much “pabalot.”',s:'{n} came to the party with nothing and went home with two containers of lechon, a bag of lumpia, half a leche flan… and the centerpiece.'},
 {c:'Hiding from inaanak during Christmas.',s:'Every December, {n} suddenly “has a fever” when the 7 inaanaks come over for aguinaldo. Yet that same day, {n} posted an IG story from the mall’s 12.12 sale.'},
 {c:'Eating the last Chickenjoy reserved for Papa.',s:'Mama clearly said, “Kay Papa ’yan!” When Papa got home, only the bones were left — and {n} had a suspiciously oily smile.'},
 {c:'Leaving the family group chat on “seen.”',s:'Tita posted 47 “Good morning” flower pictures and a prayer chain. {n} read every single one, replied to none, but reacted 😂 to a cousin’s meme within 2 seconds.'},
 {c:'Regifting at Monito-Monita.',s:'{n}’s Kris Kringle gift was a mug… still in the box from last year’s party, with the old tag “To {n}” scribbled out.'},
 {c:'Fake sleeping to dodge “Kailan ka mag-aasawa?”',s:'The second Tita Lorna walked in, {n} “fell asleep” sitting up — holding a plate of spaghetti, eyes slightly open.'},
 {c:'Hogging the electric fan.',s:'For the whole of Christmas Eve, {n} pointed the electric fan only at themselves. When confronted, {n} said, “Umiikot naman ’yan ah.” It was not rotating.'},
 {c:'Online shopping while “nagtitipid.”',s:'{n} announced, “Nagtitipid ako ngayong Pasko.” Three days later, eleven parcels arrived. The delivery rider now knows {n} by name.'},
 {c:'Attending Simbang Gabi only for the bibingka.',s:'{n} proudly completed all 9 Simbang Gabi… in the parking lot, next to the puto bumbong stall. Witnesses say {n} never entered the church once.'},
 {c:'The ice cream tub betrayal.',s:'{n} stored frozen fish in an empty ice cream tub. Three cousins opened it hoping for dessert. They have never trusted ice cream tubs again.'},
 {c:'Aircon on, door wide open.',s:'{n} set the aircon to 16°C and left the door wide open “para presko.” When the electric bill arrived, Papa had to sit down.'},
 {c:'Videoke until 3 AM.',s:'Despite the barangay’s warning, {n} sang the same power ballad four times, scored 98 each time, and demanded an encore at 3 AM.'},
 {c:'“Libre kita!” — then the wallet disappeared.',s:'{n} invited the barkada for milk tea: “My treat!” At the counter, {n} patted every pocket and gasped, “Ay, naiwan ko wallet ko.” This is the fourth time.'},
 {c:'Using the “pang-bisita” plates.',s:'Mama keeps special plates only for guests. {n} used them for instant pancit canton — and then left them in the sink overnight.'},
 {c:'Eating the ulam before the rice was cooked.',s:'By the time the rice was ready, the whole plate of fried chicken had “mysteriously” shrunk to two pieces. {n} was spotted with crumbs on their shirt.'}
];
const BOMBS=['Santa','Gift','Tree','Snow','Star','Lechon','Parol','Reindeer','Candy cane','Bell','Ham','Lights','Elf','Noche Buena','Stocking','Snowman','Cookies','Carol','Bibingka','Mistletoe','Present','Rudolph','Puto bumbong','Queso de bola'];
const gavel=()=>{tone(130,.08,'square',.3);tone(130,.08,'square',.3,.2)};
function flash(color){const f=document.createElement('div');f.className='flash';f.style.background=color;document.body.appendChild(f);setTimeout(()=>f.remove(),1200)}

const GAMES=[
 /* ===== group games ===== */
 {id:'answer',name:'Answer Me',icon:'☎️',type:'Everyone',tag:'One question each. Wrong answer, you’re out.',min:3,
  rules:c=>[`${b(c.caller)} goes first: pick up the phone in the middle and press <b>Show my question</b>.`,'Every player gets their own random question with <b>3 choices</b> — only one is correct. You have <b>15 seconds</b>.','Wrong answer or out of time — you are <b>OUT</b>.','After answering, <b>call the next player</b>: tap who goes next and hand them the phone.','The round ends when every player has answered.'],
  play(w,c){let left=c.order.slice(),cur=left[0],wrong=0,done=0,pool=shuffle(Q.slice()),state='intro',qid=0;
   w.innerHTML='<p class="mute small center" data-k="p" style="margin:0"></p><div class="big txt" data-k="w"></div><div data-k="b"></div>';
   const prog=w.querySelector('[data-k="p"]'),who=w.querySelector('[data-k="w"]'),body=w.querySelector('[data-k="b"]');
   const upd=()=>prog.textContent=`Answered ${done} / ${c.order.length} · Wrong ${wrong}`;
   function intro(){state='intro';upd();who.textContent=cur;body.innerHTML=`<p class="center">📞 ${b(cur)}, pick up the phone!</p><div class="row"><button class="btn-go">Show my question</button></div>`;body.querySelector('button').onclick=ask}
   function ask(){state='q';const my=++qid,it=pool.pop()||pick(Q),opts=optsOf(it),tEnd=Date.now()+15000;
    body.innerHTML=`<p class="qtext">${esc(it.q)}</p><div class="bar"><i></i></div><div class="choices">${opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>`;
    const fill=body.querySelector('.bar i'),btns=[...body.querySelectorAll('.choice')];sfx.go();
    const finish=i=>{if(state!=='q'||my!==qid)return;state='res';const right=i!=null&&opts[i].ok;
     btns.forEach((bt,k)=>{bt.disabled=true;if(opts[k].ok)bt.classList.add('right');else if(k===i)bt.classList.add('wrongc')});
     done++;left=left.filter(n=>n!==cur);if(right)sfx.beep(990,.2);else{wrong++;c.mark(cur,true);sfx.buzz()}upd();
     const res=document.createElement('p');res.className='center';res.innerHTML=right?`✅ Correct! ${b(cur)} is safe.`:i==null?`⏰ Time’s up! ${b(cur)} is <b>OUT</b>.`:`❌ Wrong! ${b(cur)} is <b>OUT</b>.`;body.appendChild(res);
     if(!left.length){res.innerHTML+='<br><b>Everyone has answered — round over!</b>';return}
     const nx=document.createElement('div');nx.innerHTML=`<p class="center small mute" style="margin:14px 0 6px">${esc(cur)}, call the next player:</p><div class="picker" style="justify-content:center">${left.map(n=>`<button class="chip" data-n="${esc(n)}">📞 ${esc(n)}</button>`).join('')}</div>`;body.appendChild(nx);
     nx.querySelectorAll('button').forEach(bt=>bt.onclick=()=>{cur=bt.dataset.n;sfx.ringBurst(0);intro()})};
    btns.forEach((bt,i)=>bt.onclick=()=>finish(i));
    wscope.every(()=>{if(state!=='q'||my!==qid)return;const l=tEnd-Date.now();fill.style.width=Math.max(0,l/150)+'%';if(l<=0)finish(null)},50)}
   intro()}},

 {id:'hell',name:'Who Should Go to Hell',icon:'😈',type:'Vote',tag:'Two in danger. The group secretly decides.',min:3,
  rules:c=>[`${b(c.caller)} chooses one other player to join them in danger.`,'Those two stand up and <b>turn their backs</b> to the group.','One by one, every other player takes the phone and secretly taps the player they want to <b>SAVE</b>. The score stays hidden.','When everyone has voted, the phone reveals the result. The player with fewer saves <b>goes to hell — OUT</b>.','A tie is settled with one round of rock-paper-scissors.'],
  play(w,c){let other=null,votes={},voters=[],vi=0;w.innerHTML='<div></div>';const body=w.firstChild;
   body.innerHTML=`<p class="center" style="margin-top:0">${b(c.caller)}, choose who goes into danger with you:</p><div class="picker" style="justify-content:center">${c.order.slice(1).map(n=>`<button class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
   body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>{other=bt.dataset.n;start()});
   function start(){votes={[c.caller]:0,[other]:0};voters=c.order.filter(n=>n!==c.caller&&n!==other);vi=0;sfx.buzz();
    body.innerHTML=`<div class="vs"><span>${esc(c.caller)}</span><em>😈</em><span>${esc(other)}</span></div><p class="center">You two: stand up and <b>turn around</b> — face away from the circle!</p><div class="row"><button class="btn-go">They’ve turned — start the vote</button></div>`;
    body.querySelector('button').onclick=nextVoter}
   function nextVoter(){if(vi>=voters.length)return ready();const v=voters[vi];
    body.innerHTML=`<p class="mute small center" style="margin:0">Voter ${vi+1} of ${voters.length}</p><div class="big txt">${esc(v)}</div><p class="center">Pass the phone to ${b(v)}. Nobody else looks!</p><div class="row"><button class="btn-go">I’m ${esc(v)} — let me vote</button></div>`;
    body.querySelector('button').onclick=()=>{body.innerHTML=`<p class="center" style="margin-top:0">${b(v)}, who do you <b>SAVE</b> from hell?</p><div class="pads">${[c.caller,other].map(n=>`<button class="pad" data-n="${esc(n)}"><b>${esc(n)}</b><span>😇 Save</span></button>`).join('')}</div>`;
     body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>{votes[bt.dataset.n]++;vi++;sfx.beep(700,.08);body.innerHTML='<div class="big">🤫</div><p class="center">Vote locked in. Pass the phone on.</p>';wscope.later(nextVoter,1300)})}}
   function ready(){body.innerHTML=`<div class="big">🗳️</div><p class="center">All ${voters.length} vote${voters.length>1?'s are':' is'} in. You two can turn back around…</p><div class="row"><button class="btn-main">Reveal who goes to hell</button></div>`;body.querySelector('button').onclick=reveal}
   function reveal(){body.innerHTML='<div class="big"></div><p class="center" data-k="m"></p><div class="row" data-k="r"></div>';const big=body.firstChild,m=body.querySelector('[data-k="m"]'),r=body.querySelector('[data-k="r"]');
    countdown(big,['3','2','1'],900,()=>{const a=votes[c.caller],z=votes[other];m.innerHTML=`${b(c.caller)}: ${a} save${a===1?'':'s'} &nbsp;·&nbsp; ${b(other)}: ${z} save${z===1?'':'s'}`;
     if(a===z){big.textContent='⚖️';big.className='big pop';m.innerHTML+='<br><b>A tie!</b> Play one round of rock-paper-scissors. Who lost?';r.innerHTML=`<button class="lost">${esc(c.caller)} lost</button><button class="lost">${esc(other)} lost</button>`;r.children[0].onclick=()=>c.only(c.caller);r.children[1].onclick=()=>c.only(other);return}
     const lose=a<z?c.caller:other;big.textContent='🔥';big.className='big boom';sfx.boom();m.innerHTML+=`<br>${b(lose)} goes to hell — <b>OUT</b>.`;c.only(lose)})}}},

 {id:'kill',name:'Who’s Gonna Be Killed Tonight?',icon:'🔪',type:'Caller decides',tag:'The caller picks a victim. No vote, no mercy.',min:3,
  rules:c=>[`${b(c.caller)} answered the call, so tonight they hold all the power.`,`${b(c.caller)} picks <b>one player to kill</b> on the phone.`,'The victim is <b>eliminated automatically</b> — no vote, no appeal.'],
  play(w,c){w.innerHTML='<div></div>';const body=w.firstChild;
   function choose(){body.innerHTML=`<div class="big">🌙</div><p class="center">${b(c.caller)}, who’s gonna be killed tonight?</p><div class="picker" style="justify-content:center">${c.order.slice(1).map(n=>`<button class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>confirmKill(bt.dataset.n))}
   function confirmKill(n){body.innerHTML=`<div class="big txt">${esc(n)}?</div><p class="center">Are you sure? There’s no going back.</p><div class="row"><button class="btn-main">🔪 Kill ${esc(n)}</button><button class="ghost">Change my mind</button></div>`;
    const [k,back]=body.querySelectorAll('button');back.onclick=choose;k.onclick=()=>kill(n)}
   function kill(n){sfx.boom();flash('#b3001b');vib([500]);c.only(n);document.querySelectorAll('#picker .chip').forEach(ch=>ch.disabled=true);
    body.innerHTML=`<div class="big boom">🔪</div><p class="center" style="font-size:1.2rem">${b(n)} was killed tonight. 🌙</p><p class="center small mute" data-k="t"></p>`;
    let s=4;const t=body.querySelector('[data-k="t"]');const tick=()=>{if(s<=0){$('#btnConfirm').click();return}t.textContent=`Eliminating automatically in ${s}…`;s--;wscope.later(tick,1000)};tick()}
   choose()}},

 {id:'roulette',name:'Russian Roulette',icon:'🔫',type:'Luck',tag:'One bullet. Six chambers. Pass it on.',min:3,
  rules:c=>['The phone is loaded with <b>one bullet</b> in <b>six chambers</b>.',`${b(c.caller)} holds the phone first: choose a target on screen, aim the phone at them like a gun and press <b>FIRE</b>.`,'Screen turns <b>green</b> = empty chamber. Pass the phone to the player you aimed at — now they aim at someone.','Screen turns <b>red</b> = BANG! The player who was aimed at is <b>OUT</b>.','The bullet is always in one of the six chambers, so it fires by the sixth shot at the latest.'],
  play(w,c){let bullet,ch,holder;w.innerHTML='<div></div>';const body=w.firstChild;
   const cyl=()=>`<div class="cyl">${Array.from({length:6},(_,i)=>`<span class="${i<ch?'spent':i===ch?'now':''}"></span>`).join('')}</div><p class="mute small center" style="margin:4px 0 0">Chamber ${ch+1} of 6</p>`;
   function reset(){bullet=Math.floor(Math.random()*6);ch=0;holder=c.caller;aim()}
   function aim(){body.innerHTML=`${cyl()}<p class="center">${b(holder)} has the phone. Who are you aiming at?</p><div class="picker" style="justify-content:center">${c.order.filter(n=>n!==holder).map(n=>`<button class="chip" data-n="${esc(n)}">🎯 ${esc(n)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>ready(bt.dataset.n))}
   function ready(t){body.innerHTML=`${cyl()}<div class="big txt">🎯 ${esc(t)}</div><p class="center">${b(holder)}, aim the phone at ${b(t)}…</p><div class="row"><button class="fire">FIRE</button></div><div class="row"><button class="ghost">Change target</button></div>`;
    const [f,back]=body.querySelectorAll('button');back.onclick=aim;
    f.onclick=()=>{f.disabled=true;back.disabled=true;sfx.tick();wscope.later(()=>shoot(t),700)}}
   function shoot(t){if(ch===bullet){sfx.boom();flash('#e00024');vib([800]);c.only(t);
     body.innerHTML=`<div class="shot red"><div class="big">💥</div><b>BANG!</b><p>${esc(t)} took the bullet and is OUT.</p></div><div class="row"><button class="ghost">Reload &amp; play again</button></div>`;body.querySelector('button').onclick=reset;return}
    tone(220,.06,'square',.2);flash('#18c77a');ch++;
    body.innerHTML=`<div class="shot green"><div class="big">😮‍💨</div><b>*click* — empty!</b><p>${esc(t)} survives. Pass the phone to ${esc(t)}.</p></div><div class="row"><button class="btn-go">${esc(t)} has the phone</button></div>`;
    body.querySelector('button').onclick=()=>{holder=t;aim()}}
   reset()}},

 {id:'ufo',name:'UFO Sighting: You Are the Superhero',icon:'🛸',type:'Hero',tag:'Save everyone… except one.',min:3,
  rules:c=>['A UFO appears! The phone picks the players caught in its <b>tractor beam</b> — the more players left, the more are in danger.',`${b(c.caller)} answered the call, so they are the <b>superhero</b> and are safe.`,'The hero can save everyone in danger <b>except one</b>. Choose who to leave behind.','The phone writes the rescue story. The hero must <b>read it out loud</b>, including the funny reason the last one was left behind.','The player left behind is taken by the aliens — <b>OUT</b>.'],
  play(w,c){const hero=c.caller,others=c.order.slice(1),k=Math.max(2,Math.min(others.length,6,Math.round(others.length*.3)));let danger=[];w.innerHTML='<div></div>';const body=w.firstChild;
   body.innerHTML=`<div class="big ufo">🛸</div><p class="center">A UFO is hovering over the party! ${b(hero)}, suit up — you’re the hero. 🦸</p><div class="row"><button class="btn-go">Scan for victims</button></div>`;
   body.querySelector('button').onclick=scan;
   function scan(){body.innerHTML=`<div class="big ufo">🛸</div><p class="center">Tractor beam scanning…</p><div class="picker" style="justify-content:center">${others.map(n=>`<span class="chip" data-n="${esc(n)}">${esc(n)}</span>`).join('')}</div>`;
    const chips=[...body.querySelectorAll('.chip')];let i=0;
    const step=()=>{chips.forEach(ch=>ch.classList.remove('beam'));if(i++<14){pick(chips).classList.add('beam');tone(300+i*40,.08,'sine',.12);wscope.later(step,110)}else{danger=shuffle(others.slice()).slice(0,k);choose()}};step()}
   function choose(){sfx.buzz();body.innerHTML=`<div class="big ufo">🛸</div><p class="center">Caught in the tractor beam (${danger.length}):</p><p class="center small mute" style="margin:0">${b(hero)}, you can save all but <b>ONE</b>. Tap who you leave behind.</p><div class="picker" style="justify-content:center">${danger.map(n=>`<button class="chip beam" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>sure(bt.dataset.n))}
   function sure(n){body.innerHTML=`<div class="big txt">Leave ${esc(n)}?</div><div class="row"><button class="btn-main">Yes, leave them to the aliens</button><button class="ghost">Change my mind</button></div>`;
    const [y,back]=body.querySelectorAll('button');back.onclick=choose;y.onclick=()=>story(n)}
   function story(left){const saved=danger.filter(n=>n!==left),R=shuffle(RESCUES.slice());c.only(left);tone(900,.6,'sine',.15);tone(400,.6,'sine',.15,.3);
    body.innerHTML=`<p class="center small mute" style="margin:0">📜 ${esc(hero)}, read this out loud!</p><div class="story"><p>🛸 <b>BREAKING NEWS!</b> A giant UFO is hovering over the Christmas party and its tractor beam is pulling people into the sky!</p><p>But wait — is it a bird? Is it a plane? No! It’s ${b(hero)}, the superhero! 🦸</p><p>${saved.map((n,i)=>`${i?'Then':'First,'} our hero ${R[i%R.length].replace('{n}',b(n))}.`).join(' ')}</p><p>And ${b(left)}? ${b(hero)} left them behind because ${pick(REASONS).replace(/\{h\}/g,b(hero))}. 👽</p><p>The UFO zooms away with ${b(left)} on board. Farewell, ${b(left)}! Merry Christmas from outer space! 🎄</p></div>`}}},

 {id:'court',name:'Order in the Court',icon:'⚖️',type:'Jury vote',tag:'Guilty or not guilty? The jury decides.',min:3,
  rules:c=>[`${b(c.caller)} is the <b>accused</b>. The phone reveals the case — someone reads it out loud.`,`${b(c.caller)} gets <b>15 seconds</b> to defend themselves: “Your Honor, I can explain!”`,'Everyone else is the jury: <b>raise your hand</b> if you think the accused is <b>GUILTY</b>.','More than half the hands up = <b>GUILTY — OUT</b>. Half or fewer = not guilty, case dismissed.'],
  play(w,c){const acc=c.caller,voters=c.order.length-1;let cs=pick(CASES);w.innerHTML='<div></div>';const body=w.firstChild;
   function showCase(){body.innerHTML=`<div class="case"><p class="case-h">⚖️ THE PEOPLE vs. ${esc(acc).toUpperCase()}</p><p><b>Charge:</b> ${cs.c}</p><p>${cs.s.replace(/\{n\}/g,b(acc))}</p></div><div class="row"><button class="ghost">Different case</button><button class="btn-go">Start the defense (15s)</button></div>`;
    const [d,g]=body.querySelectorAll('button');d.onclick=()=>{let x;do{x=pick(CASES)}while(x===cs);cs=x;showCase()};g.onclick=defense;gavel()}
   function defense(){let s=15,on=true;body.innerHTML=`<div class="big txt">15</div><p class="center">${b(acc)}: “Your Honor, I can explain!” 🙋</p><div class="row"><button class="btn-main">Proceed to the verdict</button></div>`;
    const t=body.querySelector('.big');const tick=()=>{if(!on)return;t.textContent=s>0?s:'Time’s up!';if(s===0){sfx.buzz();return}s--;wscope.later(tick,1000)};tick();
    body.querySelector('button').onclick=()=>{on=false;vote()}}
   function vote(){let g=0;body.innerHTML=`<p class="center" style="font-size:1.15rem;margin-top:0">Jury: <b>raise your hand</b> if ${b(acc)} is <b>GUILTY</b>! ✋</p><p class="center small mute">Count the hands — ${voters} juror${voters>1?'s':''}.</p><div class="stepper" style="justify-content:center"><button>−</button><output>0</output><button>+</button></div><div class="row"><button class="btn-main">Deliver the verdict</button></div>`;
    const [mi,pl,dv]=body.querySelectorAll('button'),o=body.querySelector('output');const S=()=>{o.textContent=g;mi.disabled=g<=0;pl.disabled=g>=voters};S();
    mi.onclick=()=>{g--;S()};pl.onclick=()=>{g++;S()};
    dv.onclick=()=>{gavel();const guilty=g*2>voters;if(guilty){c.only(acc);sfx.buzz();flash('#b3001b')}else{c.mark(acc,false);sfx.win()}
     body.innerHTML=`<div class="verdict ${guilty?'red':'green'}"><b>${guilty?'GUILTY!':'NOT GUILTY'}</b><p>${g} of ${voters} jurors said guilty. ${guilty?`${esc(acc)} is <b>OUT</b>.`:'Case dismissed!'}</p></div><p class="center small mute">The court is adjourned. 🔨</p>`}}
   showCase()}},

 {id:'seven',name:'Choose 1 to 7',icon:'7️⃣',type:'Group',tag:'Seven numbers. Only one is safe.',min:3,
  rules:()=>['Everyone secretly picks a number from <b>1 to 7</b>.','On <b>SHOW!</b>, everyone shows their number with their fingers. No changing!','The phone picks the <b>only safe number</b>.','Everyone who did <b>not</b> pick the safe number is <b>OUT</b>. If nobody picked it, nobody is out — play again.'],
  play(w){w.innerHTML='<div class="big">🤞</div><p class="center" data-k="m">Pick a number from 1 to 7 in your head.</p><div class="row"><button class="btn-go">Start countdown</button></div>';
   const big=w.querySelector('.big'),msg=w.querySelector('[data-k="m"]'),go=w.querySelector('button');
   go.onclick=()=>{go.disabled=true;big.className='big';msg.textContent='Get ready to show your fingers…';
    countdown(big,['3','2','1','SHOW!'],900,()=>{msg.textContent='Finding the safe number…';let k=0;
     const roll=()=>{big.textContent=1+Math.floor(Math.random()*7);sfx.tick();if(++k<22)wscope.later(roll,50+k*9);else{const n=1+Math.floor(Math.random()*7);big.innerHTML=`<small>SAFE</small>${n}`;big.className='big pop safe';sfx.win();
      msg.innerHTML=`Only players showing <b>${n}</b> are safe. Everyone else is <b>OUT</b>.<br><span class="small mute">Tip: press “Select all” below, then untick the safe players.</span>`;go.disabled=false;go.textContent='Play again'}};roll()})}}},

 {id:'mystery',name:'???',icon:'❓',type:'Everyone',tag:'Answer the question. That’s all you need to know.',min:3,
  rules:c=>[`${b(c.caller)} goes first: pick up the phone and press <b>Show my question</b>.`,'Every player gets one question with <b>3 choices</b> and 15 seconds to answer.','Your answer is locked in secretly — nobody finds out yet whether it was right.','After answering, <b>call the next player</b> and hand them the phone.','When everyone has answered, the phone reveals who is <b>OUT</b>. 🤫'],
  play(w,c){let left=c.order.slice(),cur=left[0],pool=shuffle(Q.slice()),state='intro',qid=0;const res=[];
   w.innerHTML='<p class="mute small center" data-k="p" style="margin:0"></p><div class="big txt" data-k="w"></div><div data-k="b"></div>';
   const prog=w.querySelector('[data-k="p"]'),who=w.querySelector('[data-k="w"]'),body=w.querySelector('[data-k="b"]');
   const upd=()=>prog.textContent=`Locked in: ${res.length} / ${c.order.length}`;
   function intro(){state='intro';upd();who.textContent=cur;body.innerHTML=`<p class="center">📞 ${b(cur)}, pick up the phone!</p><div class="row"><button class="btn-go">Show my question</button></div>`;body.querySelector('button').onclick=ask}
   function ask(){state='q';const my=++qid,it=pool.pop()||pick(Q),opts=optsOf(it),tEnd=Date.now()+15000;
    body.innerHTML=`<p class="qtext">${esc(it.q)}</p><div class="bar"><i></i></div><div class="choices">${opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>`;
    const fill=body.querySelector('.bar i'),btns=[...body.querySelectorAll('.choice')];sfx.go();
    const finish=i=>{if(state!=='q'||my!==qid)return;state='res';btns.forEach((bt,k)=>{bt.disabled=true;if(k===i)bt.classList.add('picked')});
     res.push({n:cur,q:it.q,pickT:i==null?null:opts[i].t,ok:i!=null&&opts[i].ok,right:it.a[0]});left=left.filter(n=>n!==cur);sfx.beep(600,.12);upd();
     const p=document.createElement('p');p.className='center';p.innerHTML='🔒 Answer locked in. No peeking at the results!';body.appendChild(p);
     if(!left.length){const r=document.createElement('div');r.className='row';r.innerHTML='<button class="btn-main">Everyone has answered — reveal!</button>';body.appendChild(r);r.firstChild.onclick=reveal;return}
     const nx=document.createElement('div');nx.innerHTML=`<p class="center small mute" style="margin:14px 0 6px">${esc(cur)}, call the next player:</p><div class="picker" style="justify-content:center">${left.map(n=>`<button class="chip" data-n="${esc(n)}">📞 ${esc(n)}</button>`).join('')}</div>`;body.appendChild(nx);
     nx.querySelectorAll('button').forEach(bt=>bt.onclick=()=>{cur=bt.dataset.n;sfx.ringBurst(0);intro()})};
    btns.forEach((bt,i)=>bt.onclick=()=>finish(i));
    wscope.every(()=>{if(state!=='q'||my!==qid)return;const l=tEnd-Date.now();fill.style.width=Math.max(0,l/150)+'%';if(l<=0)finish(null)},50)}
   function reveal(){who.textContent='';prog.textContent='';body.innerHTML='<div class="big txt"></div>';const big=body.firstChild;
    countdown(big,['3','2','1'],800,()=>{sfx.boom();flash('#7b2cbf');big.innerHTML='<small style="color:var(--warn)">TWIST!</small>You had to pick the <span style="color:var(--ring)">WRONG</span> answer!';big.className='big txt pop';
     res.forEach(r=>{if(r.ok||r.pickT==null)c.mark(r.n,true)});
     const list=document.createElement('div');list.className='reslist';list.innerHTML=res.map(r=>{const out=r.ok||r.pickT==null;return `<div class="${out?'bad':'good'}"><b>${esc(r.n)}</b> ${out?'— OUT':'— safe'}<small>${esc(r.q)} · picked: ${r.pickT==null?'nothing (too slow)':esc(r.pickT)}${r.ok?' ✓ correct… unfortunately':''}</small></div>`}).join('');body.appendChild(list)})}
   intro()}},

 /* ===== games with a twist ===== */



 {id:'bombword',name:'Don’t Say It',icon:'💣',type:'Twist',tag:'There’s a bomb word. Don’t be the one who says it.',min:3,
  rules:c=>[`${b(c.caller)} secretly looks at the <b>bomb word</b> on the phone — a Christmas word.`,`Starting with the player to ${b(c.caller)}’s left, everyone says one Christmas-related word in turn. No repeats!`,'<b>Twist:</b> the obvious words are the most dangerous. Whoever says the bomb word — <b>BOOM</b> — is <b>OUT</b>.',`${b(c.caller)} keeps the bomb and is <b>safe</b>.`,outLine(c.target)],
  play(w,c){let word=pick(BOMBS);w.innerHTML='<div></div>';const body=w.firstChild;
   function hidden(){body.innerHTML=`<div class="big">💣</div><p class="center">${b(c.caller)}, take the phone and peek at the bomb word. Nobody else looks!</p><div class="row"><button class="btn-go">Show the bomb word</button></div>`;
    body.querySelector('button').onclick=()=>{body.innerHTML=`<div class="big txt">${esc(word)}</div><p class="center">Remember it, then hide it.</p><div class="row"><button class="btn-main">Hide it &amp; start</button></div>`;body.querySelector('button').onclick=live}}
   function live(){sfx.go();body.innerHTML=`<div class="big pulse">💣</div><p class="center">Go around the circle saying Christmas words. ${b(c.caller)}: tap the player who says the bomb word!</p><div class="picker" style="justify-content:center">${c.order.slice(1).map(n=>`<button class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div><div class="row"><button class="ghost" data-k="new">Two full rounds and nobody said it? Reveal &amp; new word</button></div>`;
    body.querySelectorAll('[data-n]').forEach(bt=>bt.onclick=()=>boom(bt.dataset.n));
    body.querySelector('[data-k="new"]').onclick=()=>{const old=word;newWord();body.innerHTML=`<p class="center">The bomb word was <b>${esc(old)}</b>. Nobody said it!</p><div class="row"><button class="btn-go">Arm a new bomb</button></div>`;body.querySelector('button').onclick=hidden}}
   function boom(n){c.mark(n,true);sfx.boom();flash('#e00024');vib([600]);const old=word;newWord();
    body.innerHTML=`<div class="big boom">💥</div><p class="center" style="font-size:1.15rem">${b(n)} said “${esc(old)}”! BOOM — <b>OUT</b>.</p><div class="row"><button class="ghost">Arm a new bomb</button></div>`;body.querySelector('button').onclick=hidden}
   function newWord(){let x;do{x=pick(BOMBS)}while(x===word);word=x}
   hidden()}},



 {id:'category',name:'Category Chain',icon:'🔗',type:'Group',tag:'Name it in 5 seconds.',min:3,
  rules:c=>[`The phone shows a category. ${b(c.caller)} goes first, then clockwise around the circle.`,'You have <b>5 seconds</b> to name something that fits. No repeats, no “umm”, no going back.','Fail and you are <b>OUT</b> — the chain carries on with the next player.',outLine(c.target)],
  play(w,c){let cat=pick(CATS);
   turns(w,c,{per:5,head:`<p class="center small mute" style="margin:0">Category</p><div class="cat" data-k="cat">${esc(cat)}</div><div class="row" style="margin-top:6px"><button class="ghost" data-k="swap" style="padding:.4em 1em;font-size:.8rem">Different category</button></div>`,onStart(){const s=w.querySelector('[data-k="swap"]');if(s)s.remove()}});
   w.querySelector('[data-k="swap"]').onclick=()=>{let n;do{n=pick(CATS)}while(n===cat);cat=n;w.querySelector('[data-k="cat"]').textContent=cat}}},

 {id:'buzz',name:'Buzz 7',icon:'🐝',type:'Group',tag:'Count up. Dodge the sevens.',min:3,
  rules:c=>[`${b(c.caller)} says “1”, then the count goes clockwise: 2, 3, 4…`,'Any number that is a <b>multiple of 7</b> or <b>contains a 7</b> (7, 14, 17, 21, 27…) — say <b>“BUZZ”</b> instead.','Wrong number, wrong buzz, or longer than 4 seconds — you are <b>OUT</b> and the count restarts at 1.',outLine(c.target)],
  play(w,c){let n=1;turns(w,c,{per:4,extra:()=>`<span class="small mute">Answer (tap to peek):</span> <span class="peek">${buzzWord(n)}</span>`,onOk(){n++},onBad(){n=1}})}},



 {id:'lucky',name:'Unlucky Number',icon:'🎲',type:'Group',tag:'Don’t match the dice.',min:3,
  rules:()=>['Everyone hides one hand behind their back and secretly picks <b>1 to 5 fingers</b>.','On zero, everyone shows their hand. Then the phone rolls a number.','Everyone showing that number is <b>OUT</b>. Nobody matched? Roll again.'],
  play(w){w.innerHTML='<div class="big">🎲</div><p class="center" data-k="m">Pick 1–5 fingers behind your back.</p><div class="row"><button class="btn-go">Start countdown</button></div>';
   const big=w.querySelector('.big'),msg=w.querySelector('[data-k="m"]'),go=w.querySelector('button');
   go.onclick=()=>{go.disabled=true;big.className='big';msg.textContent='Get ready to show…';
    countdown(big,['3','2','1','✋'],900,()=>{msg.textContent='Rolling…';let k=0;const roll=()=>{big.textContent=1+Math.floor(Math.random()*5);sfx.tick();if(++k<18)wscope.later(roll,50+k*10);else{const n=1+Math.floor(Math.random()*5);big.textContent=n;big.className='big boom';sfx.buzz();msg.innerHTML=`Everyone showing <b>${n}</b> finger${n>1?'s':''} is OUT.`;go.disabled=false;go.textContent='Roll again'}};roll()})}}},


 /* ===== 1v1 duels ===== */
 {id:'rps',name:'Showdown',icon:'✊',type:'1v1',tag:'Rock, paper, scissors — best of three.',min:2,duel:true,
  rules:c=>[duelIntro(c),'Rock, paper, scissors — <b>best of three</b>. Everyone else counts the wins out loud.','The loser is <b>OUT</b>.'],
  play(w,c){w.innerHTML=`${vsHTML(c)}<div class="big txt">✊ ✋ ✌️</div><div class="row"><button class="btn-go">Shoot!</button></div><p class="center small mute" style="margin:16px 0 0">After three rounds, who lost?</p><div class="row" style="margin-top:6px"><button class="lost">${esc(c.caller)} lost</button><button class="lost">${esc(c.opponent)} lost</button></div>`;
   const big=w.querySelector('.big'),go=w.querySelector('.btn-go'),[l1,l2]=w.querySelectorAll('.lost');
   go.onclick=()=>{go.disabled=true;countdown(big,['Rock…','Paper…','Scissors…','SHOOT!'],650,()=>{go.disabled=false;go.textContent='Shoot again'})};
   l1.onclick=()=>c.only(c.caller);l2.onclick=()=>c.only(c.opponent)}},

 {id:'draw',name:'Quick Draw',icon:'⚡',type:'1v1',tag:'Fastest hand wins.',min:2,duel:true,
  rules:c=>[`${duelIntro(c)} Kneel on either side of the phone, hands on knees.`,'Wait for your half of the screen to turn <b>green</b>, then tap it. First tap wins.','Tap before it turns green and you lose. The loser is <b>OUT</b>.'],
  play(w,c){const names=[c.caller,c.opponent];w.innerHTML=`${padsHTML(names,'Hands off!')}<p class="center" data-k="m" style="margin:12px 0 0"></p><div class="row"><button class="btn-go">Get ready</button></div>`;
   const pads=[...w.querySelectorAll('.pad')],msg=w.querySelector('[data-k="m"]'),go=w.querySelector('button');let state='idle',token=0;
   const finish=(win,why)=>{state='done';const lose=1-win;padSet(pads[win],'win','WINNER');padSet(pads[lose],'lose','OUT');msg.innerHTML=why;c.only(names[lose]);sfx.win();go.disabled=false;go.textContent='Rematch'};
   go.onclick=()=>{state='wait';go.disabled=true;msg.textContent='';const my=++token;pads.forEach(p=>padSet(p,'wait','Wait for green…'));
    wscope.later(()=>{if(token!==my||state!=='wait')return;state='go';sfx.go();pads.forEach(p=>padSet(p,'go','TAP!'))},2000+Math.random()*4500)};
   pads.forEach((p,i)=>p.addEventListener('pointerdown',e=>{e.preventDefault();if(state==='wait')finish(1-i,`${b(names[i])} jumped the gun!`);else if(state==='go')finish(i,`${b(names[i])} was faster!`)}))}},

 /* ===== Christmas 1v1 duels ===== */
 {id:'tapoff',name:'Jingle Bell Tap-Off',icon:'🔔',type:'1v1 · Christmas',tag:'Ring your bell faster than your rival.',min:2,duel:true,
  rules:c=>[duelIntro(c),'Each player gets one half of the screen. When it says <b>GO!</b>, tap your half as fast as you can for <b>10 seconds</b>.','Most taps wins. The loser is <b>OUT</b>. A tie means a rematch.'],
  play(w,c){const names=[c.caller,c.opponent];w.innerHTML=`<div class="big txt" data-k="t">🔔</div>${padsHTML(names,'Ready')}<div class="row"><button class="btn-go">Start</button></div>`;
   const pads=[...w.querySelectorAll('.pad')],t=w.querySelector('[data-k="t"]'),go=w.querySelector('button');let state='idle',n=[0,0];
   pads.forEach((p,i)=>p.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='go')return;n[i]++;p.querySelector('span').textContent=n[i];tone(1500+Math.random()*500,.03,'triangle',.05)}));
   const fin=()=>{go.disabled=false;go.textContent='Rematch';if(n[0]===n[1]){t.textContent=`Tie ${n[0]}–${n[1]}!`;pads.forEach((p,i)=>padSet(p,'',n[i]+' taps'));return}
    const win=n[0]>n[1]?0:1;padSet(pads[win],'win',`${n[win]} taps — WINNER`);padSet(pads[1-win],'lose',`${n[1-win]} taps — OUT`);t.textContent='Time!';c.only(names[1-win]);sfx.win()};
   go.onclick=()=>{go.disabled=true;n=[0,0];state='count';pads.forEach(p=>padSet(p,'','Ready'));
    countdown(t,['3','2','1'],800,()=>{state='go';sfx.go();pads.forEach(p=>padSet(p,'go','0'));const end=Date.now()+10000;
     const tick=()=>{const l=end-Date.now();if(l<=0){state='done';fin();return}t.textContent=(l/1000).toFixed(1)+'s';wscope.later(tick,100)};tick()})}}},







 {id:'wordchain',name:'Christmas Word Chain',icon:'🎅',type:'1v1 · Christmas',tag:'Christmas words, back and forth.',min:2,duel:true,
  rules:c=>[duelIntro(c),`Take turns naming something related to Christmas, starting with ${b(c.caller)}.`,'You have <b>5 seconds</b> per turn. No repeats, no hesitating.','First to fail is <b>OUT</b>.'],
  play(w,c){turns(w,{...c,order:[c.caller,c.opponent],target:1},{per:5,head:'<p class="center small mute" style="margin:0">Category</p><div class="cat">Anything Christmas 🎄</div>'})}},


];

export {GAMES,flash};

import { DRINKING } from './drinking.js';
GAMES.push(...DRINKING);
