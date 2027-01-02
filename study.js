(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,plural,full,tiny,GROUPS,swap,move,glider,say}=A;
const vq=$('v-q'),va=$('v-a'),vt=$('v-test');
const store=A.store;
const dates=n=>`${n} ${plural(n,'дата','даты','дат')}`;
const CHEV='<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const parts=d=>d.split('/')[0].split('-').map(Number);

/* ---------- вопросы на колесе ---------- */
const noteOf=i=>{const n=A.group(A.ofQ(i+1)).length;return n?`Открыть · ${dates(n)}`:'Открыть';};
let wheel=null,named=0;
const groupOf=q=>GROUPS.find(([,a,b])=>q>=a&&q<=b)[0];
function renderWheel(){
  if(wheel)return;
  const host=document.createElement('div');vq.append(host);
  wheel=Wheel.mount(host,{
    label:'Вопросы',start:store.get('q',1)-1,top:()=>wide.matches?0:60,
    items:questions.map((t,i)=>({title:/ гг?\.$/.test(t)?t:t.replace(/\.$/,''),note:noteOf(i)})),
    groups:GROUPS.map(([name,a,b])=>({name,from:a-1,to:b-1})),
    busy:()=>!!sw?.on||A.held||!!ghost||!!shot,grab:()=>{sw=null;},stir:()=>homing?.hurry(),
    open:i=>{location.hash='#/q/'+(i+1);},
    rest:i=>{store.set('q',i+1);prepare(140);},
    /* подпись под названием показывает раздел, но не мелькает на ходу */
    pick:i=>{clearTimeout(named);named=setTimeout(()=>{if(view==='q'&&dest==='q'){const g=groupOf(wheel.at+1);if($('now').textContent!==g)A.caption(NAMES.q,g,1);}},90);}
  });
}

/* ---------- ответ и даты вопроса ---------- */
let aNodes=[],curQ=0,brief=false,picked=[];
const BACK='Вернуть исходный текст',MINE='Вернуть мои правки';
function page(q,nodes){
  const t=document.createElement('div'),secs=A.secs(q),src=A.sheet(q).src;
  const spot=A.spots(nodes),body=s=>A.body(s,spot);
  const orig=A.notes.edited(q)?`<button type="button" class="orig">${A.notes.get(q).off?MINE:BACK}</button>`:'',bs=secs.filter(s=>s.brief);
  t.innerHTML=`<article class="ans">
    <a class="back" href="#/q">← Все вопросы</a>
    <p class="s-era">Вопрос ${q} из ${A.nq}<span id="mode" class="mode">полный ответ</span></p>
    <h2 class="ans-title"><button type="button" id="flip" aria-pressed="false" aria-controls="body">${esc(questions[q-1])}</button></h2>
    <div id="body">
      <div class="short" data-each hidden><div data-text data-s="${bs[0]?.i??''}">${bs.map(body).join('')}</div>${nodes.length?`<div><a class="btn" href="#/test/q${q}">Проверить даты этого вопроса</a></div>`:''}${orig}</div>
      <div class="full" data-each><div data-text data-secs>${secs.filter(s=>!s.brief).map(s=>`<section data-s="${s.i}">${body(s)}</section>`).join('')}</div>
        ${src?`<section class="sources"><h3>Источники</h3>${A.html(src)}</section>`:''}${orig}</div>
    </div></article>
  <div class="strip"><div class="veil" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <i class="strip-line"></i>
    <div class="strip-scroll"><ol class="strip-track" style="--n:${nodes.length}">${nodes.map((n,i)=>A.beads.html(n,i,i===nodes.length-1)).join('')}</ol></div></div>`;
  /* даты ленты, которых нет в полном тексте, идут отдельным списком */
  const text=t.querySelector('[data-secs]'),rest=nodes.filter(n=>!text.querySelector(`[data-n~="${n.i}"]`));
  if(rest.length)text.insertAdjacentHTML('afterend',`<section class="rest"><h3><button type="button" class="rest-b" aria-expanded="false" aria-controls="rest">${rest.length<nodes.length?'Другие даты':'Даты'}<small>${rest.length}</small>${CHEV}</button></h3><div class="fold" id="rest"><div><ul>${rest.map(n=>`<li><button type="button" class="dt" data-n="${n.i}">${full(n.date)}</button><span>${n.events.map(e=>esc(e.text)).join('. ')}</span></li>`).join('')}</ul></div></div></section>`);
  return t;
}
function renderAnswer(q){curQ=q;brief=false;picked=[];aNodes=A.group(A.ofQ(q));va.replaceChildren(...page(q,aNodes).childNodes);}
/* ответ на экране приводится к тому, что записано. Где текст тот же, меняются только связи: ничего не мигает и не сдвигается */
function patch(el,to){
  const a=[...el.querySelectorAll('*')].filter(e=>!e.closest('.said')),b=[...to.querySelectorAll('*')];
  if(a.length===b.length&&a.every((x,i)=>x.tagName===b[i].tagName&&x.textContent===b[i].textContent)){a.forEach((x,i)=>{for(const k of ['n','e','k','ev'])if(b[i].dataset[k]!==x.dataset[k]){if(b[i].dataset[k]===undefined)delete x.dataset[k];else x.dataset[k]=b[i].dataset[k];}});return false;}
  el.replaceChildren(...to.childNodes);return true;
}
function refresh(){
  if(!curQ||va.querySelector('.editing'))return;picked=[];va.querySelectorAll('.on').forEach(e=>e.classList.remove('on'));
  part(null);aNodes=A.group(A.ofQ(curQ));const t=page(curQ,aNodes),$1=s=>va.querySelector(s),$2=s=>t.querySelector(s);let moved=false;
  for(const s of ['.short [data-text]','.full [data-text]'])moved=patch($1(s),$2(s))||moved;
  const tr=$1('.strip-track'),sc=tr.parentElement,x=sc.scrollLeft;if(patch(tr,$2('.strip-track')))sc.scrollLeft=x;tr.style.setProperty('--n',aNodes.length);
  const r=$1('.rest'),r2=$2('.rest'),open=r?.classList.contains('open');if(r&&r2)patch(r,r2);else if(r)A.flow(r.parentElement,()=>r.remove(),{come:false});else if(r2){$1('.full [data-text]').after(r2);A.move(r2,{opacity:0,filter:'blur(4px)'},{duration:420});}if(open&&r2&&$1('.rest'))unfold(true);
  for(const s of ['.short','.full']){const o=$1(s+'>.orig'),n=$2(s+'>.orig');if(o&&!n)A.flow($1(s),()=>o.remove(),{come:false});else if(!o&&n)$1(s).append(n);else if(o)A.say(o,n.textContent);}
  return moved;
}
/* исходный текст и свой сменяют друг друга одним движением: и ответ, и лента под ним */
function turn(){
  const b=va.querySelector(`${brief?'.short':'.full'} [data-text]`),tr=va.querySelector('.strip-track'),q=curQ;
  const fade=calm.matches?null:tr.animate([{opacity:1},{opacity:0}],{duration:130,easing:'ease-in',fill:'forwards'});turning=true;
  swap(b,()=>{turning=false;if(q!==curQ)return;A.notes.flip(q);refresh();fade?.cancel();A.move(tr,{opacity:0,filter:'blur(4px)'},{duration:420});}).then(()=>{turning=false;});
}
let turning=false,turned=null;
const hits=ids=>ids.flatMap(i=>[...va.querySelectorAll(`[data-n~="${i}"]`)]);
function mark(ids,on){hits(ids).forEach(el=>el.classList.toggle('hi',on));}
const mention=(ids,evs=[])=>evs.length?va.querySelector(`${brief?'.short':'.full'} [data-e~="${evs[0]}"]`):ids.flatMap(i=>[...va.querySelectorAll(`${brief?'.short':'.full'} [data-n~="${i}"]`)])[0];
const bead=i=>va.querySelector(`.strip button[data-n="${i}"]`).parentElement;
function toStrip(i,instant){A.beads.center(bead(i),instant);}
/* узел с несколькими событиями раскрывается вместе с выбором; evs — о каких из них речь */
function part(i,evs=[]){const tr=va.querySelector('.strip-track');if(i===null){A.beads.open(tr,null);return;}A.beads.open(tr,bead(i),evs);}
/* видимая часть текста — между шапкой и лентой */
function unfold(on){const b=va.querySelector('.rest-b');b.setAttribute('aria-expanded',on);b.closest('.rest').classList.toggle('open',on);}
function reveal(el){
  const fresh=el.closest('.rest:not(.open)');if(fresh)unfold(true);
  const r=el.getBoundingClientRect(),top=document.querySelector('.top').offsetHeight+24,bot=va.querySelector('.strip').getBoundingClientRect().top-72;
  if(r.top<top||r.bottom>bot)A.scroll(scrollY+r.top-(top+bot)/2+r.height/2,!!fresh);
}
async function select(ids,from,evs=[]){
  const same=ids.join()===picked.join()&&!(from==='one');
  va.querySelectorAll('[data-n].on').forEach(el=>{el.classList.remove('on');if(el.closest('.strip'))el.setAttribute('aria-pressed','false');});
  if(same&&from!=='link'){picked=[];part(null);return;}
  picked=ids;
  hits(ids).forEach(el=>{el.classList.add('on');if(el.closest('.strip'))el.setAttribute('aria-pressed','true');});
  part(ids[0],evs);toStrip(ids[0],from==='link');
  if(from==='strip'||from==='one'){
    /* в кратком ответе есть не все даты — тогда показываем полный */
    if(!mention(ids,evs)&&brief&&!await flip())return;
    const el=mention(ids,evs)||mention(ids);if(el&&picked===ids)reveal(el);
  }
}
function flip(){
  brief=!brief;const b=$('flip'),me={};b.setAttribute('aria-pressed',brief);
  say($('mode'),brief?'коротко':'полный ответ');
  const box=$('body');
  return turned=me.p=swap(box,()=>{box.querySelector('.short').hidden=!brief;box.querySelector('.full').hidden=brief;},{y:brief?8:-8}).then(ok=>{if(turned===me.p)turned=null;return ok!==false;});
}
const ids=b=>b.dataset.n.split(' ').map(Number);
let sd=null,slid=false;
va.addEventListener('click',e=>{
  if(e.target.closest('.orig')){if(!turning)turn();return;}
  if(va.classList.contains('edits')){const li=!slid&&e.target.closest('.strip-track li.many');slid=false;if(li){const tr=li.parentElement,one=e.target.closest('.also');A.beads.open(tr,li.classList.contains('open')&&!one?null:li,one?[one.dataset.ev]:[]);A.beads.center(li);}return;}
  if(e.target.closest('#flip')){flip();return;}
  const more=e.target.closest('.rest-b');if(more){unfold(more.getAttribute('aria-expanded')!=='true');return;}
  const one=e.target.closest('.also');if(one){if(!slid)select(ids(one.parentElement.firstChild),'one',[one.dataset.ev]);slid=false;return;}
  const b=e.target.closest('[data-n]');if(b&&!b.closest('.editing')&&!(slid&&b.closest('.strip')))select(ids(b),b.closest('.strip')?'strip':'text',b.dataset.e?b.dataset.e.split(' '):[]);slid=false;});
va.addEventListener('pointerover',e=>{const b=e.target.closest('[data-n]');if(b&&e.pointerType==='mouse')mark(ids(b),true);});
va.addEventListener('pointerout',e=>{const b=e.target.closest('[data-n]');if(b)mark(ids(b),false);});
/* ленту вопроса тянут мышью и крутят колесом, и она катится так же, как большая */
const strip_=()=>va.querySelector('.strip-scroll'),roll=A.coast({get:()=>strip_()?.scrollLeft||0,set:v=>{const s=strip_();if(s)s.scrollLeft=v;},max:()=>{const s=strip_();return s?s.scrollWidth-s.clientWidth:0;}});
va.addEventListener('wheel',e=>{const sc=e.target.closest('.strip-scroll');if(!sc)return;if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||sc.scrollWidth<=sc.clientWidth){roll.stop();return;}e.preventDefault();const d=e.deltaY*(e.deltaMode===1?32:1),notch=e.deltaMode===1||Math.abs(d)>=80;roll.push(d*(notch?1.5:1.25),notch);},{passive:false});
va.addEventListener('pointerdown',e=>{const sc=e.target.closest('.strip-scroll');slid=sc?Math.abs(roll.stop())>.25:false;if(sc&&e.pointerType==='mouse'&&e.button===0)sd={sc,x:e.clientX,s:sc.scrollLeft,on:false,h:A.hand(e.clientX,e.timeStamp)};});
addEventListener('pointermove',e=>{const g=sd;if(!g)return;g.h.move(e.clientX,e.timeStamp);if(!g.on){if(Math.abs(e.clientX-g.x)<=5)return;g.on=slid=true;g.x=e.clientX;}g.sc.scrollLeft=g.s-(e.clientX-g.x);});
for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{const g=sd;sd=null;if(g?.on)roll.toss(-g.h.end(e.timeStamp));});
/* пока луч летит, Esc отменяет открытие */
addEventListener('keydown',e=>{
  if(shot&&view==='q'&&e.key==='Escape'){location.hash='#/q';return;}
  if(view!=='a'||!$('search').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowLeft'&&curQ>1)location.hash='#/q/'+(curQ-1);
  else if(e.key==='ArrowRight'&&curQ<A.nq)location.hash='#/q/'+(curQ+1);
  else if(e.key==='Escape'){if(picked.length)select(picked,'text');else location.hash='#/q';}
});

/* ---------- переходы ---------- */
const ORDER={line:0,q:1,a:1,test:2},NAMES={line:'Лента',q:'Вопросы',a:'Вопросы',test:'Тест'};
const brand=$('brand');
let view='line',booted=false;
/* вкладка откликается сразу, не дожидаясь страницы */
let dest='line';
function nav(v,h,still){
  const was=dest;dest=A.dest=v;
  const now=v==='line'?A.line.caption(h[0]==='e'?h[1]:null):v==='a'?`${+h[1]} из ${A.nq}`:v==='q'?groupOf(wheel?wheel.at+1:store.get('q',1)):Quiz.title;
  A.caption(NAMES[v],now,still?0:way||Math.sign(ORDER[v]-ORDER[was])||(v==='a'&&was==='a'?Math.sign(h[1]-curQ):v==='q'?-1:1)||1);
  brand.setAttribute('aria-label',`Внешняя политика Беларуси. Раздел: ${NAMES[v]}. Открыть следующий`);
}
/* колесо, которое ещё гаснет поверх открытого ответа */
let shot=null,ghost=null,homing=null,spark=null;const unit=v=>v<0?0:v>1?1:v;
const bury=()=>{if(!ghost)return;const g=ghost;ghost=null;g.cancel();vq.classList.remove('leaving');shot?.an.clear();shot=null;vq.hidden=view!=='q';};
function show(v){
  homing?.end();bury();spark?.end();spark=null;
  if(v===view)return;
  if(view==='line')A.line.leave();
  if(view==='q')wheel.stop();
  view=v;document.body.dataset.view=v;prepare(1300);
  $('v-line').hidden=v!=='line';vq.hidden=v!=='q';va.hidden=v!=='a';vt.hidden=v!=='test';
  /* закрытая страница остаётся в документе: для чтения с экрана её нет, и клавиатура телефона вместе с ней закрывается */
  for(const e of [vq,va,vt])e.ariaHidden=e.hidden?'true':null;
  const f=document.activeElement;if(f?.closest('main[hidden]'))f.blur();
  if(v==='line')A.line.back();
}
function apply(h){
  if(h[0]==='q'&&+h[1]>=1&&+h[1]<=A.nq){
    show('a');if(built!==+h[1])renderAnswer(+h[1]);built=0;scrollTo(0,0);
    const n=h[2]&&aNodes.find(n=>n.events.some(e=>e.id===h[2]));if(n)select([n.i],'link',[h[2]]);
  }else if(h[0]==='q'){const from=view==='a'?curQ:0;renderWheel();show('q');wheel.fit();if(from)wheel.set(from-1);scrollTo(0,0);}
  else if(h[0]==='test'){
    show('test');scrollTo(0,0);
    Quiz.show(h[1]?+h[1].slice(1):0);if(h[1])try{history.replaceState(null,'','#/test');}catch{}
  }else{const here=view==='line';show('line');A.line.show(h[0]==='e'?h[1]:null,here);}
}
/* страница собирается от верхнего края к нижнему; движется только то, что видно */
function arrive(to,x,y){
  if(to==='q'){wheel.enter(y<0||x<0?-1:1);return;}
  const root={a:va,test:vt}[to];if(!root)return;
  const h=innerHeight,w=innerWidth;
  const els=[...root.querySelectorAll(to==='a'?'.back,.ans>.s-era,.ans-title,.full h3,.full p,.full li':'.t>*:not(.dial)')];
  const seen=els.filter(e=>!e.closest('.fold')).map(e=>[e,e.getBoundingClientRect()]).filter(([,r])=>r.height&&r.bottom>0&&r.top<h);
  const strip=to==='a'&&va.querySelector('.strip'),lis=strip?[...strip.querySelectorAll('li')].map(e=>[e,e.getBoundingClientRect().left]).filter(([,l])=>l>-170&&l<w):[];
  for(const [e,r] of seen)
    e.animate([{opacity:0,transform:`translate3d(${x*28}px,${y*22||10}px,0)`},{opacity:1,transform:'none'}],{duration:620,easing:A.EASE,fill:'backwards',delay:Math.max(0,r.top/h*230+r.left/w*70)});
  if(!strip)return;
  /* лента вопроса рисуется так же, как большая */
  strip.querySelector('.strip-line').animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:900,delay:80,easing:'cubic-bezier(.45,.1,.25,1)',fill:'backwards'});
  for(const [li,l] of lis){
    const o={duration:620,easing:A.EASE,fill:'backwards',delay:140+Math.max(0,l/w)*420},up=wide.matches&&li.classList.contains('up')?16:-16;
    li.querySelector('i').animate([{transform:'scale(0)'},{}],o);
    li.firstChild.animate([{opacity:0,transform:`translateY(${up}px)`},{opacity:1,transform:'none'}],o);
  }
}
/* свайп «назад» в Safari уже анимирован системой */
let swiped=false;
addEventListener('popstate',e=>{swiped=!!e.hasUAVisualTransition;});
/* пока старая страница уходит, новые нажатия только меняют цель: уход не начинается заново */
const cover=$('curtain');let wave=null,way=0,going=null,timer=0,anim=null;
const uncover=()=>{clearTimeout(timer);going=null;anim?.cancel();anim?.clear?.();anim=null;shot=null;};
/* ---------- луч ----------
   Выходит из имени раздела к номеру, проходит через весь экран и опускается вниз: это и есть линия дат вопроса.
   Название в это время само становится заголовком ответа */
function land(s){
  const from=s.name.getBoundingClientRect(),size=parseFloat(getComputedStyle(s.name).fontSize);
  apply(going);const q=curQ;going=null;anim=null;
  shot=s;vq.hidden=false;vq.classList.add('leaving');
  s.name.parentElement.style.visibility='hidden';const back=()=>{s.name.parentElement.style.visibility='';};
  ghost=vq.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(8px)'}],{duration:340,easing:'cubic-bezier(.3,0,.6,1)',fill:'forwards'});
  const g=ghost,end=()=>{back();if(ghost===g)bury();};g.onfinish=end;g.oncancel=back;
  const h=innerHeight,w=innerWidth,line=va.querySelector('.strip-line'),lr=line.getBoundingClientRect(),y=lr.top,T=600;
  /* свет уходит во всю ширину экрана, опускается и, теряя силу, становится линией дат */
  const a1=Math.min(w,lr.right);line.animate([{opacity:0},{opacity:0,offset:.86},{opacity:1}],{duration:T});
  const G={w:a1,x0:s.x0,x1:s.x1,y:s.y,to:()=>line.getBoundingClientRect().top+.5};
  spark=Light.run({y:s.y-140,h:280,ms:T,draw:(q,pen)=>Light.scene.spread(q,pen,G)});

  const t=$('flip'),r=t.getBoundingClientRect(),k=size/parseFloat(getComputedStyle(t).fontSize);
  t.animate([{transformOrigin:'0 0',transform:`translate(${from.left-r.left}px,${from.top+from.height/2-r.top-r.height*k/2}px) scale(${k})`},{transformOrigin:'0 0',transform:'none'}],{duration:620,easing:'cubic-bezier(.5,0,.1,1)'});
  /* остальное открывается, когда линия проходит мимо */
  [...va.querySelectorAll('.back,.ans>.s-era,.full h3,.full p,.full li')].map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.height&&r.bottom>0&&r.top<h&&!e.closest('.fold'))
    .forEach(([e,r])=>e.animate([{opacity:0,transform:'translateY(-10px)',filter:'blur(5px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:480,easing:A.EASE,fill:'backwards',delay:300+Math.max(0,(r.top-s.y)/(y-s.y))*260+Math.min(1,r.top/s.y)*60}));
  [...va.querySelectorAll('.strip li')].map(e=>[e,e.getBoundingClientRect().left]).filter(([,l])=>l>-170&&l<w).forEach(([li,l])=>{
    const o={duration:520,easing:A.EASE,fill:'backwards',delay:T*.78+l/w*220};
    li.querySelector('i').animate([{transform:'scale(0)'},{}],o);li.firstChild.animate([{opacity:0,transform:`translateY(${li.classList.contains('up')?12:-12}px)`},{opacity:1,transform:'none'}],o);});
}

/* ---------- возврат к вопросам ----------
   Луч в обратную сторону: линия дат поднимается и уходит в номер и в имя раздела, заголовок становится названием на колесе.
   Колесо стоит на месте и слушается с первого кадра: если его тронули, остаток движения просто проходит быстрее */
function home(h){
  const t=$('flip'),r=t.getBoundingClientRect(),size=parseFloat(getComputedStyle(t).fontSize),line=va.querySelector('.strip-line'),lr=line.getBoundingClientRect(),sy=scrollY,H=innerHeight,w=innerWidth;
  const seen=[...va.querySelectorAll('.back,.ans>.s-era,.full h3,.full p,.full li,.strip li,.strip .veil')].filter(e=>{const b=e.getBoundingClientRect();return b.height&&b.bottom>0&&b.top<H&&b.right>0&&b.left<w&&!e.closest('.fold');});
  way=0;going=null;apply(h);uncover();
  const s=wheel.hold(),n=s.name.getBoundingClientRect(),k=parseFloat(getComputedStyle(s.name).fontSize)/size,all=[];
  va.hidden=false;va.style.top=-sy+'px';va.classList.add('leaving');line.style.visibility='hidden';
  const add=(e,f,o)=>{const a=e.animate(f,{fill:'both',...o});all.push(a);return a;};
  for(const e of seen)add(e,e.matches('.strip *')?[{opacity:0}]:[{opacity:0,filter:'blur(5px)'}],{duration:170,easing:'ease-out'});
  /* заголовок и название — один путь: на середине, в размытии, одно сменяет другое */
  const m=.45,c=(r.top+r.height/2)*(1-m)+(n.top+n.height/2)*m,z1=1+(k-1)*m,z2=1+(1/k-1)*(1-m),fly=r.bottom>70&&r.top<H-120;
  add(t,[{transformOrigin:'0 0',transform:fly?`translate(${(n.left-r.left)*m}px,${c-r.height*z1/2-r.top}px) scale(${z1})`:'none',opacity:0,filter:'blur(4px)'}],{duration:190,easing:'cubic-bezier(.5,0,.9,.6)'});
  add(s.name,[{transformOrigin:'0 0',transform:fly?`translate(${(r.left-n.left)*(1-m)}px,${c-n.height*z2/2-n.top}px) scale(${z2})`:'none',opacity:0,filter:'blur(4px)'},{transformOrigin:'0 0',transform:'none',filter:'blur(0)'}],{duration:380,delay:120,easing:'cubic-bezier(.1,.6,.2,1)',fill:'backwards'});
  all.push(...wheel.rise(110));
  /* линия дат наливается светом, стягивается к номеру и уходит в имя раздела */
  const a0=Math.max(0,lr.left),b0=Math.max(a0,Math.min(w,lr.right)),ray=Light.run({y:lr.top-140,h:280,ms:430,draw:(q,pen)=>Light.home(q,pen,{a0,b0,from:lr.top,x0:s.x0,x1:s.x1,y:s.y})});

  all.push(ray);ray.onfinish=()=>{freed=true;wheel.loose();};
  /* кольцо разделов отпускают ровно один раз; keep — его тут же подхватывает новый луч */
  let freed=false;
  const me=homing={
    hurry(){for(const a of all)if(a.playState==='running')a.updatePlaybackRate(3);},
    end(keep){if(homing!==me)return;homing=null;if(!freed&&!keep)wheel.loose(320);all.forEach(a=>{a.onfinish=null;a.cancel();});ray.end();line.style.visibility='';va.classList.remove('leaving');va.style.top='';va.hidden=view!=='a';}
  };
  Promise.all(all.map(a=>a.finished)).then(()=>me.end(),()=>{});
}

function unveil(){const o=+getComputedStyle(cover).opacity;uncover();if(o)cover.animate([{opacity:o},{opacity:0}],{duration:220,easing:'ease-out'});}
const place=h=>h[0]==='q'?(+h[1]>=1&&+h[1]<=A.nq?'a':'q'):h[0]==='test'?'test':'line';
function route(){
  const h=location.hash.slice(2).split('/'),to=place(h),same=to===view&&to!=='a',first=!booted,still=first||calm.matches||swiped;
  if(first&&to==='line'&&h[0]!=='e')A.line.boot();
  quiet=Math.max(quiet,performance.now()+1300);
  booted=true;swiped=false;nav(to,h,still);
  if(still||same){
    if(going){if(same&&view==='line')A.line.stay();unveil();}
    apply(h);way=0;
    /* адрес успел вернуться, пока шла волна: открывать нечего */
    if(wave){wave.back();wave=null;}
    if(to==='line'){if(!A.line.live)A.line.enter(first?820:300);}else if(first&&!calm.matches)arrive(to,0,1);
    return;
  }
  const busy=going;going=h;if(busy)return;
  const go=()=>{
    const h=going,to=place(h),was=view,q=curQ;let x=0,y=1;
    if(to==='a'&&was==='a'){x=+h[1]>q?1:-1;y=0;}
    else if(ORDER[to]!==ORDER[was]){x=ORDER[to]>ORDER[was]?1:-1;y=0;}
    else if(to==='q')y=-1;
    if(way){x=way;y=0;}
    way=0;
    apply(h);uncover();
    const waved=wave;if(wave){wave.reveal();wave=null;}
    if(to==='line')A.line.enter(waved?560:820);else arrive(to,x,y);
  };
  if(wave)wave.done.then(go);
  else if(view==='line')timer=setTimeout(go,A.line.out());
  else if(to==='q'&&view==='a'&&!way)home(h);
  else if(to==='a'&&view==='q'&&wheel.still&&wheel.at===h[1]-1&&(homing?.end(true),shot=wheel.fire())){const s=shot;anim=s.an;anim.onfinish=()=>{
    /* пока луч летел, адрес мог смениться */
    if(place(going)==='a'&&wheel.at===going[1]-1&&!going[2]){way=0;land(s);}else go();};}
  else{anim=cover.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out',fill:'forwards'});anim.onfinish=go;}
}
addEventListener('hashchange',route);
/* разделы меняются по кругу нажатием на название */
const NEXT={line:'#/q',q:'#/test',a:'#/test',test:'#/'};
const PREV={line:'#/test',q:'#/',a:'#/',test:'#/q'};
const step=d=>{way=d;location.hash=(d>0?NEXT:PREV)[dest];};
brand.addEventListener('click',()=>step(1));
/* компьютер: двойной щелчок по свободному месту справа — следующий раздел, слева — предыдущий */
const onText=(el,x,y)=>[...el.childNodes].some(n=>{if(n.nodeType!==3||!n.data.trim())return false;
  const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].some(b=>x>b.left-6&&x<b.right+6&&y>b.top-4&&y<b.bottom+4);});
const spare=e=>wide.matches&&e.button===0&&!e.target.closest('a,button,.wh-row,input,textarea,label,.mpan,.panel,.rail,.search,.strip li,.dial:not(.idle),.tape,.sort')&&!onText(e.target,e.clientX,e.clientY);
let sought=0;
addEventListener('pointerdown',e=>{if(document.body.classList.contains('seeking'))sought=e.timeStamp;},{capture:true,passive:true});
/* первое нажатие пришлось на кнопку, и экран под рукой сменился: это не жест смены раздела */
let free=false;addEventListener('mousedown',e=>{if(e.detail<2)free=spare(e);else if(spare(e))e.preventDefault();},true);
addEventListener('dblclick',e=>{if(free&&spare(e)&&e.timeStamp-sought>700)step(e.clientX<innerWidth/2?-1:1);});
/* ---------- смахивание на телефоне ----------
   влево — следующий раздел, вправо — предыдущий, по кругу. Вслед за пальцем по экрану идёт мягкая волна:
   страница перед ней размывается и исчезает, а за ней уже открывается новая — со своей собственной анимацией */
let sw=null,swR=0;
/* начало хода легче, чем у пальца: волна входит в экран мягко, а к порогу её уже хорошо видно */
const reachQ=s=>Math.max(0,Math.min(.94,s.dx*s.d/(innerWidth*.82)));
function drawSwipe(){swR=0;if(sw?.wave)sw.wave.set(reachQ(sw));}
function release(commit,v=0){
  const s=sw;sw=null;cancelAnimationFrame(swR);swR=0;if(!s?.on)return;
  const to=(s.d>0?PREV:NEXT)[view];
  if(!s.wave){if(commit){way=-s.d;location.hash=to;}return;}
  s.wave.set(reachQ(s));
  if(!commit){s.wave.back();return;}
  navigator.vibrate?.(6);way=-s.d;wave=s.wave;wave.cover(Math.abs(v));location.hash=to;
}
addEventListener('touchstart',e=>{
  if(sw?.on){release(false);return;}sw=null;
  /* следующее движение началось раньше, чем закончилось прошлое: новая страница открывается сейчас же */
  if(wave)wave.rush();
  const t=e.touches[0];
  /* края экрана принадлежат системному жесту «назад» */
  if(wide.matches||e.touches.length!==1||going&&!wave||!$('search').hidden||t.clientX<22||t.clientX>innerWidth-22||e.target.closest('.rail,.strip,input,.grip,.tape,.sort:not(.done)'))return;
  sw={x:t.clientX,y:t.clientY,dx:0,d:0,on:false,wave:null,trail:[]};
},{passive:true});
addEventListener('touchmove',e=>{
  if(!sw)return;if(A.held||wheel?.held||e.touches.length>1){if(sw.on)release(false);sw=null;return;}
  const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
  if(!sw.on){
    if(Math.abs(dy)>10&&Math.abs(dy)*1.6>Math.abs(dx)){sw=null;return;}
    if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*2||wave)return;
    sw.on=true;sw.d=Math.sign(dx);sw.x+=sw.d*12;
    if(!calm.matches)sw.wave=Wipe.start(sw.d);
  }
  sw.dx=t.clientX-sw.x;sw.trail.push([e.timeStamp,t.clientX]);if(sw.trail.length>5)sw.trail.shift();
  if(!swR)swR=requestAnimationFrame(drawSwipe);
},{passive:true});
addEventListener('touchend',e=>{
  if(!sw?.on){sw=null;return;}
  /* палец постоял — скорость прошлого движения уже не считается */
  const a=sw.trail[0],b=sw.trail[sw.trail.length-1],v=b&&a&&b[0]>a[0]&&e.timeStamp-b[0]<70?(b[1]-a[1])/(b[0]-a[0]):0,path=sw.dx*sw.d;
  /* случайный взмах не считается: нужен либо путь в треть экрана, либо уверенный быстрый жест в ту же сторону */
  const back=v*sw.d<-.15;
  release(!back&&(path>=innerWidth*.3||(path>40&&v*sw.d>.45)),v);
},{passive:true});
addEventListener('touchcancel',()=>{if(sw?.on)release(false);sw=null;},{passive:true});

/* ---------- заготовка ----------
   Всё, что откроется следующим, собирается, раскладывается и один раз незаметно рисуется заранее: соседние разделы,
   ответ на билет под указателем, свет и волна. Поэтому первое открытие ничем не отличается от повторного.
   Работа разбита на короткие шаги и идёт только в паузах: пока экрана касаются, его листают или что-то движется, она ждёт */
let quiet=0,fingers=0,prep=0,built=0;
const ready=new Set();
const stir=()=>{quiet=Math.max(quiet,performance.now()+180);};
const resting=()=>!fingers&&performance.now()>quiet&&!sw&&!going&&!wave&&!homing&&!ghost&&(!wheel||wheel.still)&&!document.hidden&&$('search').hidden;
const warm=el=>{el.classList.add('warm');let n=3;requestAnimationFrame(function f(){if(--n)requestAnimationFrame(f);else el.classList.remove('warm');});};
const once=(k,f)=>!ready.has(k)&&(ready.add(k),f(),true);
/* один шаг; false — всё готово */
function chore(){
  if(!wheel){renderWheel();return true;}
  if(view!=='q')wheel.fit();
  if(view!=='q'&&once('q',()=>warm(vq)))return true;
  if(view!=='test'){if(Quiz.prepare())return true;if(once('dial',Quiz.warm)||once('test',()=>warm(vt)))return true;}
  const q=wheel.at+1;
  if(view!=='a'&&built!==q){renderAnswer(q);built=q;void va.offsetHeight;ready.delete('a');return true;}
  if(view!=='a'&&once('a',()=>warm(va)))return true;
  return once('light',Light.warm)||once('wave',Wipe.warm);
}
function prepare(wait=0){
  if(wide.matches)return;quiet=Math.max(quiet,performance.now()+wait);
  if(!prep)prep=setTimeout(function f(){prep=0;if(wide.matches)return;const on=!resting()||chore();if(on)prep=setTimeout(f,70);},70);
}
for(const t of ['touchstart','touchend','touchcancel'])addEventListener(t,e=>{fingers=e.touches.length;stir();},{capture:true,passive:true});
for(const t of ['touchmove','scroll','wheel'])addEventListener(t,stir,{capture:true,passive:true});
addEventListener('resize',()=>prepare(300));
wide.addEventListener('change',()=>{ready.clear();prepare(300);});

A.ans={roll,get turned(){return turned;},get nodes(){return aNodes;},get q(){return curQ;},get root(){return va;},toStrip,refresh,get brief(){return brief;}};
/* события или тексты изменились: подписи на колесе, заготовленный ответ и открытая страница */
A.changed(()=>{wheel?.notes(noteOf);if(built)renderAnswer(built);else if(view==='a'&&!turning)refresh();});
route();prepare(1100);
})();
