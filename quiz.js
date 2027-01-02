/* ---------- тест ----------
   Круг выбора, пять способов проверки и итог. На компьютере весь выбор на одном экране, на телефоне — в два шага.
     Quiz.show(q)     раздел открыт; q — номер билета из ссылки
     Quiz.prepare()   собрать заранее, пока раздел не виден
     Quiz.title       подпись под названием приложения */
(()=>{
const A=window.APP,{$,esc,plural,full,EASE,wide,store,mem}=A,vt=$('v-test'),calm=A.calm,page=document.createElement('div');vt.append(page);
const one=s=>page.querySelector(s),live=()=>document.body.dataset.view==='test';
const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],MS=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'],STEM=['янв','фев','мар','апр','ма[йя]','июн','июл','авг','сен','окт','ноя','дек'];
const mask=t=>t.replace(/\b\d{1,2}\.\d{1,2}\.\d{4}\b/g,'…').replace(/\b\d{1,2} (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)( \d{4})?( г\.)?/g,'…').replace(/(?<![а-яё])(?:январ|феврал|март|апрел|ма[йяе]|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-яё]{0,2} \d{4}( гг?\.| года?)?/gi,'…').replace(/\b(1\d|20)\d{2}([–-](\d{4}|\d{2}))?( гг?\.| года?)?/g,'…')
  /* от спрятанной даты не остаётся следа: уходят скобка, предлог и пустое место */
  .replace(/ ?\([^()]*…[^()]*\)/g,'').replace(/: [^:]*…[^:]*…[^:]*$/,'').replace(/(?:(?<![а-яё])(?:на|до|с|в|от|к|по) )?…/gi,'').replace(/ +([,;:.]|$)/g,'$1').replace(/ {2,}/g,' ').trim();
/* расплывчатые записи видны на ленте и в вопросе, но спросить по ним точную дату нельзя */
const fit=l=>A.group(l.filter(e=>!e.quiet));let ALL=fit(A.events);const id=n=>n.events[0].id,main=n=>n.events.some(e=>e.l>=2);
const best=n=>[...n.events].sort((a,b)=>b.l-a.l)[0],text=n=>best(n).text,short=n=>best(n).s||text(n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const ticketName=q=>A.questions[q-1].replace(/([^г])\.$/,'$1');
const mapped=()=>new Map(ALL.flatMap(n=>n.events.map(e=>[e.id,n])));let NODE=mapped();const level=mem.level;
/* ключ набора: q12 — билет, p3 — период */
const real=k=>{const m=/^([pq])([1-9]\d?)$/.exec(k);return !!m&&+m[2]<=(m[1]==='q'?A.nq:A.np);};
/* выбор помнится между заходами; всё, чего в нём быть не может, отбрасывается */
const S={src:'q',q:0,era:0,how:1,n:10,two:!wide.matches,step:0,pick:'all',exact:true,pins:new Set()};
{
  const s=store.get('set',null),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,pin=real;
  if(s&&typeof s==='object'){
    if(s.src==='p')S.src='p';if(int(s.q,0,A.nq-1))S.q=s.q;if(int(s.era,0,A.np))S.era=s.era;if(int(s.how,0,4))S.how=s.how;if(int(s.n,1,1e4))S.n=s.n;
    if(['main','wrong'].includes(s.pick))S.pick=s.pick;S.exact=s.exact!==false;if(Array.isArray(s.pins))s.pins.filter(pin).forEach(k=>S.pins.add(k));
  }else{
    /* первый заход: билет — тот, на котором остановились в «Вопросах», остальное из прежних настроек теста */
    const q=store.get('q',1),c=store.get('cfg',null);if(int(q,1,A.nq))S.q=q-1;
    if(c&&typeof c==='object'){const l=(Array.isArray(c.sel)?c.sel:[]).filter(pin);if(l.length===1){const n=+l[0].slice(1);if(l[0][0]==='q')S.q=n-1;else{S.src='p';S.era=n;}}
      if(c.mode==='year'){S.how=2;S.exact=false;}else if(c.mode==='type')S.how=3;else if(c.mode==='order')S.how=4;if(int(c.n,1,1e4))S.n=c.n;}
  }
}
let kept='';
const keep=()=>{const v={src:S.src,q:S.q,era:S.era,how:S.how,n:S.n,pick:S.pick,exact:S.exact,pins:[...S.pins]},t=JSON.stringify(v);if(t!==kept){kept=t;store.set('set',v);}};
/* начатый тест переживает перезагрузку вкладки: телефон выгружает её, когда памяти мало */
const tab={get(){try{return JSON.parse(sessionStorage.getItem('bh.run'));}catch{return null;}},set(v){try{v?sessionStorage.setItem('bh.run',JSON.stringify(v)):sessionStorage.removeItem('bh.run');}catch{}}};
const ids=l=>l.map(x=>Array.isArray(x)?x.map(id):id(x));
const save=()=>tab.set({how:run.how,name:run.name,exact:S.exact,q:ids(run.q),i:run.i+(run.done?1:0),res:run.res.map(r=>r.ok?1:0),miss:ids(run.miss)});
function resume(){
  const r=tab.get();if(r?.how===0){
    const ok=Array.isArray(r.parts)&&r.parts.length&&r.parts.every(p=>Array.isArray(p)&&real(p[0])&&Array.isArray(p[1])&&p[1].length)&&Array.isArray(r.res)&&r.res.length===r.i&&r.i<r.parts.length;
    const parts=ok&&r.parts.map(([k,l])=>{const m=new Map(nodesOf(k).map(n=>[id(n),n]));return {k,l:l.map(i=>m.get(i))};});
    if(!ok||parts.some(p=>p.l.some(n=>!n))){tab.set(null);return false;}
    S.how=0;run={how:0,name:String(r.name),parts,i:r.i,res:r.res.map(x=>({ok:!!x?.ok}))};talk();return true;
  }
  if(!r||!Array.isArray(r.q)||!r.q.length||!(r.how>=1&&r.how<=4)||!Array.isArray(r.res)||!Array.isArray(r.miss))return false;
  const near=new Map(pool('all').map(n=>[id(n),n])),one=i=>near.get(i)||NODE.get(i),back=x=>Array.isArray(x)?x.map(one):one(x),q=r.q.map(back),miss=r.miss.map(back);
  if([...q.flat(),...miss].some(n=>!n)||r.res.length!==r.i||r.i>q.length||(r.how===4)!==Array.isArray(r.q[0])){tab.set(null);return false;}
  S.how=r.how;S.exact=r.exact!==false;run={how:r.how,name:String(r.name),q,i:r.i,res:r.res.map((ok,i)=>({ok:!!ok,it:q[i]})),miss,all:pool()};step();return true;
}
let w=null,tape=null,keys=null,busy=false,drawing=false,land=null,run=null;
let title='',saidT=0;
/* подпись под названием не мелькает на ходу: ждёт, пока выбор установится */
const say=(t,wait)=>{title=t;clearTimeout(saidT);const f=()=>{if(A.dest==='test'&&live())A.caption('Тест',title,1);};wait?saidT=setTimeout(f,110):f();};
function put(html,cls,then,dir=1){tape?.drop();tape=null;keys=null;const old=w;w=null;return A.swap(page,()=>{old?.drop();page.className='t '+cls;page.innerHTML=html;if(live())scrollTo(0,0);then?.();},{x:14*dir,y:0});}

/* ---------- набор: что под указателем плюс то, что добавлено ---------- */
const here=()=>S.src==='q'?'q'+(S.q+1):'p'+S.era;
const keysOf=()=>[...new Set([...S.pins,here()])];
const nodesOf=k=>{const n=+k.slice(1);return k[0]==='p'?(n?ALL.filter(x=>x.period===n):ALL):fit(A.ofQ(n));};
const PICK={all:()=>true,main,wrong:n=>level(n)===1};
const cache=new Map();
function base(){const k=keysOf().sort().join();if(cache.has(k))return cache.get(k);let l;const ks=k.split(',');
  if(ks.length===1)l=nodesOf(ks[0]);else if(ks.includes('p0'))l=ALL;else{const ids=new Set(ks.flatMap(nodesOf).flatMap(n=>n.events.map(e=>e.id)));l=fit(A.events.filter(e=>ids.has(e.id)));}
  if(cache.size>200)cache.clear();cache.set(k,l);return l;}
const pool=(p=S.pick)=>base().filter(PICK[p]);
const nums=(l,a,b)=>l.length?`${l.length>1?b:a} ${l.map(k=>+k.slice(1)).sort((a,b)=>a-b).join(', ')}`:'';
function name(){const ks=keysOf();if(ks.length===1)return S.src==='q'?`Билет ${S.q+1}`:Circle.ERA[S.era];if(ks.includes('p0'))return 'Вся история';
  const s=[nums(ks.filter(k=>k[0]==='p'),'период','периоды'),nums(ks.filter(k=>k[0]==='q'),'билет','билеты')].filter(Boolean).join(' и ');return s[0].toUpperCase()+s.slice(1);}

/* ---------- выбор ---------- */
const PART=[],words=(k,l)=>l.map(([v,t])=>`<button type="button" data-${k}="${v}">${t}</button>`).join('');
const learned=()=>{for(let i=0;i<=A.np;i++){const l=i?ALL.filter(n=>n.period===i):ALL;PART[i]=l.length?l.filter(n=>level(n)>1).length/l.length:0;}};
function home(dir=1,mark=-1){
  busy=false;run=null;S.step=0;tab.set(null);cache.clear();if(S.pick==='wrong'&&!ALL.some(PICK.wrong))S.pick='all';learned();
  const how=words('how',Circle.HOW.map((t,i)=>[i,t])),pick=words('pick',[['all','Все даты'],['main','Главные'],['wrong','Мои ошибки']]),ex=words('exact',[['1','Полная дата'],['0','Только год']]);
  return put(`<h2 class="vh">Тест</h2><div class="side l" role="group" aria-label="Какие даты">${S.two?pick:pick+'<hr>'+ex}</div><div class="dial" role="group"></div><div class="side r" role="group" aria-label="Как проверять">${S.two?ex:how}</div>
    <div class="told"><p class="sub"></p><h3></h3></div>
    <div class="acts"><button type="button" class="btn solid" data-main></button><div class="links"><button type="button" class="sub" data-add></button><button type="button" class="sub" data-clear>Сбросить</button><button type="button" class="sub" data-rnd>Случайный билет</button><button type="button" class="sub" data-back hidden>Назад</button></div></div>`,'home',()=>{
    told='';told_=false;w=Circle(one('.dial'),S,{say:caption,open,turned,level:i=>mem.ticket(i+1),part:i=>PART[i],total:()=>pool().length,pinned:k=>S.pins.has(k)});ui();
    if(mark>=0)setTimeout(()=>w?.flash(mark),650);
    keys=e=>{if(!w||busy||e.target.closest?.('button')&&(e.key==='Enter'||e.key===' '))return;const d={ArrowLeft:-1,ArrowRight:1}[e.key],v={ArrowUp:1,ArrowDown:-1}[e.key];
      if(d){e.preventDefault();S.step?w.how.step(d):w[S.src].step(d);}else if(v){e.preventDefault();w.n?.step(v);}
      else if(e.key===' '){e.preventDefault();add();}else if(/^[1-5]$/.test(e.key)){S.how=e.key-1;w.how.go(S.how);ui();}else if(e.key==='Enter')open();};
  },dir);
}
let told='',told_=false,ticks=0;
/* подпись под кругом: при быстрой прокрутке гаснет, чтобы не мелькать */
function caption(n){
  const c=one('.told');if(!w||!c)return;const f=w.speed>1,dim_=c.classList.contains('fast')||!told_;c.classList.toggle('fast',f);if(f)return;
  const t=pool().length,k=[name(),n,t,S.step,S.how,S.src,S.exact].join('|');if(k===told)return;told=k;told_=true;
  const cnt=!t?'подходящих дат нет':n>=t?`все ${t} ${plural(t,'дата','даты','дат')}`:`${n} из ${t} ${plural(t,'даты','дат','дат')}`;
  one('.dial').setAttribute('aria-label',`${name()}, ${S.two&&!S.step?`${t} ${plural(t,'дата','даты','дат')}`:cnt}`);
  /* на телефоне всё, кроме названия билета, уже видно на самом круге */
  /* число на ходу просто меняется, название сменяется целиком; после быстрой прокрутки всё проступает вместе */
  const [a,b]=[c.querySelector('.sub'),c.querySelector('h3')],set=(e,t,now)=>now||dim_?e.textContent=t:A.say(e,t),top=S.two?'':`${name()} · ${cnt}`;
  set(a,top,a.textContent.split(' · ')[0]===name());
  set(b,S.step||S.two&&S.src==='p'?'':S.src==='q'?ticketName(S.q+1):S.era?`${A.periods[S.era-1]}, ${A.RANGE[S.era-1]}`:A.pack.all);
  b.classList.toggle('long',b.textContent.length>150);
  say(name(),true);ui();keep();
}
function ui(){
  if(!w)return;const on=(k,v)=>page.querySelectorAll(`[data-${k}]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===String(v)));
  on('how',S.how);on('pick',S.pick);on('exact',+S.exact);
  const t=pool().length,b=page.querySelector('[data-main]'),l=S.two&&!S.step?'Дальше':'Начать';if(b.dataset.l!==l){b.dataset.l?A.tag(b,l):b.textContent=l;b.dataset.l=l;}b.disabled=!t||S.how===4&&t<2&&(!S.two||!!S.step);
  page.querySelectorAll('[data-pick]').forEach(b=>{b.disabled=!pool(b.dataset.pick).length&&b.dataset.pick!==S.pick;});
  page.querySelectorAll('[data-exact]').forEach(b=>{b.disabled=S.how===0||S.how===4;});
  /* строка под кнопкой: что ушло, освобождает место остальным */
  const L=page.querySelector('.links'),at=s=>L.querySelector(`[data-${s}]:not(.ghost,.said)`),a=at('add'),had=S.pins.has(here())?'Убрать':'Добавить ещё',hide={add:!!S.step||here()==='p0',clear:!S.pins.size||!!S.step,rnd:!!S.step||S.src!=='q',back:!S.step},now=had+Object.values(hide);
  if(L.dataset.now!==now){const first=!L.dataset.now,set=()=>{for(const s in hide)at(s).hidden=hide[s];first||hide.add?a.textContent=had:A.say(a,had);};L.dataset.now=now;first?set():A.flow(L,set,{y:6});}
  if(S.two)for(const e of page.querySelectorAll('.side'))e.classList.toggle('off',!S.step);one('.told').classList.toggle('off',S.two&&!!S.step);
}
function turned(z){if((z==='q'||z==='p')&&S.src!==z){S.src=z;w.src();w.sync();}told='';ui();}
function add(){const k=here();if(k==='p0')return;S.pins.has(k)?S.pins.delete(k):S.pins.add(k);if(S.src==='q')w.flash(S.q);told='';w.sync();w.draw();ui();}
/* чаще попадаются билеты, которые надо повторить, и те, которых ещё не было */
function lot(){const k=A.questions.map((_,i)=>i===S.q?0:[3,4,.5][mem.ticket(i+1)]);let x=Math.random()*k.reduce((a,b)=>a+b,0);return k.findIndex(v=>(x-=v)<0);}
function stepTo(v){S.step=v;told='';w.step();ui();w.draw();}
async function open(){
  if(!w||busy)return;const me=w;if(drawing){me.q.finish();return;}
  me.q.hold();me.p.hold();S[S.src==='q'?'q':'era']=me[S.src].at;me.sync();const t=pool().length;if(!t||S.how===4&&t<2&&(!S.two||S.step))return;
  if(S.two&&!S.step){me.pulse();stepTo(1);return;}
  S.how=me.how.at;const n=Math.max(S.how===4?2:1,me.amount());const how=S.how;busy=true;await me.fire();if(w!==me){busy=false;return;}
  S.how=how;keep();ray(me.beam());how===0?tell(deal(n),name()):start(choose(n));
}
/* луч от указателя становится линией следующего экрана */
function ray(b){
  if(A.calm.matches){land=null;return;}
  const el=document.createElement('div');el.className='t-ray';el.style.height='100px';document.body.append(el);
  const at=(x,a,z)=>`translate3d(${x}px,${a}px,0) scaleY(${Math.max(.01,(z-a)/100)})`;el.style.transform=at(b.x,b.y0,b.y1);
  el.animate([{opacity:0},{opacity:1}],{duration:90});
  const kill=setTimeout(()=>el.remove(),2000);
  land=t=>{land=null;clearTimeout(kill);el.animate([{transform:at(b.x,b.y0,b.y1)},{transform:at((b.x+t.x)/2,Math.min(b.y0,t.y0)*.5,Math.max(b.y1,t.y1)*.5+innerHeight*.5),offset:.4},{transform:at(t.x,t.y0,t.y1)}],{duration:560,easing:'cubic-bezier(.45,0,.15,1)',fill:'forwards'}).finished.then(()=>el.animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'}).finished).then(()=>el.remove()).catch(()=>{});};
}

/* ---------- тест ---------- */
/* сначала ошибки (не больше 4 из 10), затем новые главные даты, затем остальное */
function choose(n,from=pool()){
  const l=shuffle([...from]);if(n>=l.length)return l;const rank=x=>{const k=level(x);return k===1?0:k===0?(main(x)?1:2):k===2?1.5:3;};
  const top=l.sort((a,b)=>rank(a)-rank(b)),bad=top.filter(x=>level(x)===1).slice(0,Math.ceil(n*.4)),rest=top.filter(x=>!bad.includes(x));return shuffle([...bad,...rest.slice(0,n-bad.length)]);
}
const when=n=>{const s=n.date.split('/')[0].split('-').map(Number);return {y:s[0],m:n.date.includes('/')?0:s[1]||0,d:n.date.includes('/')?0:s[2]||0};};
const LAST=Math.max(new Date().getFullYear(),2026);
const sortKey=n=>{const a=when(n);return a.y*10000+a.m*100+a.d;};
const show=(a,ex=true)=>!ex||!a.m?String(a.y):a.d?`${a.d} ${MON[a.m-1]} ${a.y}`:`${NOM[a.m-1]} ${a.y}`;
const NOM=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const need=n=>{const a=when(n);return S.exact?a:{y:a.y,m:0,d:0};};
function start(set){
  const how=S.how;  let q=set;if(how===4){const l=[...set],k=l.length<6?1:Math.round(l.length/4);q=Array.from({length:k},(_,i)=>l.filter((_,j)=>j%k===i));}
  run={how,name:name(),q,i:0,res:[],miss:[],all:pool()};step();
}
const bar=(l=run.q)=>`<div class="steps">${l.map((_,i)=>`<i class="${i in run.res?(run.res[i].ok?'ok':'no'):i===run.i?'on':''}"></i>`).join('')}</div>`;
/* одинаково названные события различаются порядком: два визита в одну страну */
const twin=n=>{const t=mask(text(n)),l=ALL.filter(m=>mask(text(m))===t).sort((a,b)=>sortKey(a)-sortKey(b));if(l.length<2)return '';const i=l.findIndex(m=>id(m)===id(n));return i<0?'':l.length===2?(i?' · позднее из двух':' · раннее из двух'):` · ${i+1}-е из ${l.length}`;};
const sub=n=>`${esc(A.SHORT[n.period-1])}${n.date.includes('/')?' · год начала':''}${twin(n)}`;
const BTN='<button type="button" class="btn solid" data-check>Ответить</button>';
const frame=(top,mid,btn=BTN)=>`<button type="button" class="t-back" data-home>К выбору</button>${bar()}<div class="task">${top}</div>${mid}<div class="note" aria-live="polite"></div>${btn}`;
const box=(s,f)=>{if(!land)return;const e=page.querySelector(s);if(e)land(f(e.getBoundingClientRect()));};
function step(){
  const n=run.q[run.i];if(!n){finish();return;}run.done=false;save();
  const q=[,ruler,four,write,order][run.how];q(n);say(`${run.name} · ${run.i+1} из ${run.q.length}`);
  /* Enter всегда делает следующий шаг */
  const own=keys;keys=e=>{if(own?.(e))return;if(e.key==='Enter'&&!e.target.closest?.('button,a,form')){e.preventDefault();page.querySelector('[data-next],[data-check]')?.click();}};
}
const ticketOf=n=>{const q=[...new Set(n.events.flatMap(e=>e.q))];return q.find(x=>S.pins.has('q'+x)||S.src==='q'&&x===S.q+1)||q[0]||0;};
/* строка под заданием: прежняя уходит, новая приходит; та же самая стоит */
const note=h=>{const n=one('.note');if(n._h===h)return;n._h=h;A.flow(n,()=>{n.innerHTML=h;},{y:7});};
/* общий итог задания */
function verdict(ok,t,more=''){
  run.done=true;const it=run.q[run.i];run.res[run.i]={ok,it};[].concat(it).forEach(n=>{if(run.how!==4){mem.mark(n,ok);if(!ok)run.miss.push(n);}});
  save();
  /* полный ответ открывается в «Вопросах», тест ждёт на месте */
  const q=run.how===4?0:ticketOf(it),link=q?`<a href="#/q/${q}/${id(it)}">Билет ${q}</a>`:'',line=[more,link].filter(Boolean).join(' · ');
  note(`<p><b>${t}</b>${line?'<br>'+line:''}</p>`);
  page.querySelector('.steps').children[run.i].className=ok?'ok':'no';
  let b=page.querySelector('[data-check]');if(!b){b=page.querySelector('.hold');b.classList.remove('hold');b.style.visibility='';A.move(b,{opacity:0,transform:'translateY(7px)',filter:'blur(4px)'},{delay:120});}delete b.dataset.check;b.dataset.next='';b.disabled=false;A.tag(b,run.i+1<run.q.length?'Дальше':'Итог');
}

/* 1. Найти на шкале: одна линейка по очереди служит году, месяцу и дню */
const edged=()=>ALL.reduce((m,n)=>{const e=m[n.period]||=[9999,0];e[0]=Math.min(e[0],n.year);e[1]=Math.max(e[1],n.year);return m;},{});let EDGE=edged();
const dim=(y,m)=>new Date(y<100?2000:y,m,0).getDate();
function ruler(n){
  const t=need(n),parts=['y',...(t.m?['m']:[]),...(t.d?['d']:[])],g={y:0,m:0,d:0},NEXT={m:'Дальше: месяц',d:'Дальше: день'},NIL={m:'месяц',d:'день'};let on='',buf='',bT=0;
  let [a,b]=EDGE[n.period];a=Math.floor(a/5)*5-5;b=Math.max(b,Math.min(LAST,Math.ceil(b/5)*5+5));
  const btn=p=>page.querySelector(`[data-part="${p}"]`),next=()=>parts.slice(parts.indexOf(on)+1).find(p=>!g[p])||parts.find(p=>!g[p]);
  const label=()=>{const b=page.querySelector('[data-check]');const t=next()?NEXT[next()]:'Ответить';if(b)busy?b.textContent=t:A.tag(b,t);};
  function part(p,first){
    if(run.done||p===on)return;const was=on;on=p;buf='';const o=p==='y'?{from:a,to:b,at:g.y,label:'Год'}:p==='m'?{from:1,to:12,at:g.m||6,label:'Месяц',px:84,big:1,fmt:v=>MS[v-1]}:{from:1,to:dim(g.y,g.m||1),at:Math.min(g.d||15,dim(g.y,g.m||1)),label:'День',px:38,big:1,fmt:v=>v};
    const host=one('.tape'),old=host.firstChild,into=parts.indexOf(p)>parts.indexOf(was);tape?.drop();
    const neu=document.createElement('div');neu.className='tape';host.replaceWith(neu);if(!g[p])g[p]=o.at;let turn=true;
    tape=Tape.mount(neu,{...o,pick:v=>{if(run?.done)return;g[p]=v;const t=p==='m'?MON[v-1]:v;turn&&!first?A.say(btn(p),t):btn(p).textContent=t;btn(p).classList.remove('nil');if(p==='m'&&g.d>dim(g.y,v)){g.d=dim(g.y,v);btn('d').textContent=g.d;}}});
    page.querySelectorAll('[data-part]').forEach(b=>b.classList.toggle('on',b.dataset.part===p));label();turn=false;
    if(first)tape.enter();
    else if(!calm.matches){ /* деление раскрывается в более мелкую шкалу */
      neu.firstChild.animate([{transform:`scaleX(${into?.12:2.6})`,opacity:0,filter:'blur(5px)'},{transform:'none',opacity:1,filter:'none'}],{duration:460,easing:EASE});
      if(old){old.style.cssText+=';position:absolute;inset:0;pointer-events:none';neu.append(old);old.animate([{transform:'none',opacity:1},{transform:`scaleX(${into?5:.2})`,opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'}).onfinish=()=>old.remove();}
    }
    neu.focus({preventScroll:true});
  }
  run.part=p=>part(p);
  run.check=()=>{
    g[on]=tape.at;const x=next();if(x){part(x);return;}
    const tol=t.y<1800?3:0,dy=g.y-t.y,okY=Math.abs(dy)<=tol,okM=!t.m||okY&&g.m===t.m,okD=!t.d||okM&&g.d===t.d,ok=okY&&okM&&okD;
    const bad=!okY?'y':!okM?'m':!okD?'d':'y';if(on!==bad)part(bad);run.done=true;const mine=show({y:g.y,m:t.m&&g.m,d:t.d&&g.d});one('.whole').classList.add('done');
    const truth={y:t.y,m:MON[t.m-1],d:t.d};parts.forEach(p=>{const e=btn(p);e.disabled=true;A.say(e,truth[p]);});
    tape.show(t[bad],bad==='y'?[...new Set(run.all.filter(m=>m.period===n.period).map(m=>m.year))]:[]);
    const late=v=>v>0?'позже':'раньше',far=Math.abs(dy);
    const msg=ok?(dy?`Почти: ${far} ${plural(far,'год','года','лет')}`:'Точно'):!okY?`На ${far} ${plural(far,'год','года','лет')} ${late(dy)}`:!okM?'Год верный, месяц — нет':`Год и месяц верные, день ${late(g.d-t.d)} на ${Math.abs(g.d-t.d)}`;
    verdict(ok,msg,ok&&!dy?(n.date.includes('/')?esc(full(n.date)):''):`Ваш ответ: ${esc(mine.toLowerCase())}`);
  };
  put(frame(`<p class="sub">${sub(n)}</p><h2>${esc(mask(text(n)))}</h2>`,`<div class="whole">${[...parts].reverse().map(p=>`<button type="button" data-part="${p}" class="nil">${NIL[p]||''}</button>`).join('')}</div><div class="tape"></div>`),'quest',()=>{
    let s;do s=Math.round(a+(b-a)*(.25+Math.random()*.5));while(Math.abs(s-t.y)<Math.min(3,(b-a)/4));g.y=s;part('y',true);
    box('.tape',r=>({x:r.left+r.width/2,y0:r.bottom-94,y1:r.bottom-38}));busy=false;});
  /* цифры с клавиатуры двигают линейку */
  keys=e=>{if(!tape||run.done||!/^\d$/.test(e.key))return false;clearTimeout(bT);bT=setTimeout(()=>buf='',900);buf+=e.key;const v=+buf;
    if(on==='y'?buf.length===(a<1000&&buf[0]!=='1'?3:4):v>0){if(on==='y'||v<=(on==='m'?12:31))tape.go(v);if(on==='y'||buf.length===2)buf='';}return true;};
}

/* 2. Выбрать: четыре даты на линии, неверные взяты из соседних событий */
function four(n){
  const t=need(n),me=show(t),form=x=>(x.m?1:0)+(x.d?1:0),s=new Map([[me,sortKey(n)]]);
  const near=shuffle(run.all.length>12?[...run.all]:ALL.filter(m=>m.period===n.period)).filter(m=>mask(text(m))!==mask(text(n))&&form(need(m))===form(t)&&Math.abs(m.year-n.year)<=(n.year<1800?60:12));
  for(const m of near){if(s.size>3)break;const v=show(need(m));if(!s.has(v))s.set(v,sortKey(m));}
  for(let d=1;s.size<4;d++)for(const y of [t.y-d,t.y+d])if(s.size<4&&y<=Math.max(LAST,t.y)&&(!t.d||t.d<=dim(y,t.m))){const v={...t,y};s.set(show(v),v.y*10000+v.m*100+v.d);}
  put(frame(`<p class="sub">${sub(n)}</p><h2>${esc(mask(text(n)))}</h2>`,`<ul class="lineup">${[...s].sort((a,b)=>a[1]-b[1]).map(([v],i)=>`<li><button type="button" class="it" data-four="${esc(v)}"><i></i><span>${esc(v)}</span><small>${i+1}</small></button></li>`).join('')}</ul>`,'<button type="button" class="btn solid hold" style="visibility:hidden">Дальше</button>'),'quest',()=>{box('.lineup',r=>({x:r.left+4,y0:r.top+12,y1:r.bottom-12}));busy=false;});
  run.four=v=>{if(run.done)return;page.querySelectorAll('.it').forEach(b=>{b.disabled=true;const x=b.dataset.four;b.classList.add(x===me?'good':x===v?'bad':'mute');});verdict(v===me,v===me?'Верно':'Неверно',n.date.includes('/')||me!==full(n.date)?esc(full(n.date)):'');};
  keys=e=>{if(!run.done&&/^[1-4]$/.test(e.key)){page.querySelectorAll('.it')[e.key-1]?.click();return true;}return false;};
}

/* 3. Вписать */
function read(s){s=s.toLowerCase().replace(/ё/g,'е');const d=(s.match(/\d+/g)||[]).map(Number),i=STEM.findIndex(x=>new RegExp('(^|[^а-я])'+x).test(s));
  if(i>=0)return d.length>1?(d[0]>31?{d:d[1]>31?0:d[1],m:i+1,y:d[0]}:{d:d[0],m:i+1,y:d[1]}):d[0]<=31?{d:d[0],m:i+1,y:0}:{d:0,m:i+1,y:d[0]||0};
  if(d.length===1&&/^\d{8}$/.test(s.trim())){const t=s.trim();return {d:+t.slice(0,2),m:+t.slice(2,4),y:+t.slice(4)};}
  return d.length>2?(d[0]>31?{y:d[0],m:d[1],d:d[2]}:{d:d[0],m:d[1],y:d[2]}):d.length===2?(d[0]>31?{d:0,m:d[1]>12?0:d[1],y:d[0]}:{d:0,m:d[0],y:d[1]}):{d:0,m:0,y:d[0]||0};}
/* точки в дате ставятся сами: на цифровой клавиатуре телефона их может не быть */
function dots(i,t,e){
  if(!t.m||!e.inputType?.startsWith('insert')||i.selectionStart!==i.value.length||!/^[\d.]+$/.test(i.value))return;
  const v=i.value;let g=v.replace(/\D/g,''),o='';const cut=v.split('.');
  const parts=[...(t.d?[3]:[]),1];let k=0;
  for(const max of parts){if(!g)break;let p=g.slice(0,2);
    if(p.length===1||+p>(max===3?31:12)){if(p.length===1&&+p<=max&&!(cut.length>k+1&&cut[k].length===1)){o+=p;g='';break;}p='0'+p[0];g=g.slice(1);}else g=g.slice(2);
    o+=p+'.';k++;}
  i.value=o+g.slice(0,4);
}
function write(n){
  const t=need(n);
  put(frame(`<p class="sub">${sub(n)}</p><h2>${esc(mask(text(n)))}</h2>`,`<form class="write"><input name="a" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Дата" placeholder="${t.d?'27.12.1991':t.m?'12.1991':'1991'}"></form>`),'quest',()=>{
    const i=page.querySelector('.write input');i.oninput=e=>dots(i,t,e);i.focus({preventScroll:true});box('.write',r=>({x:r.left+r.width/2,y0:r.top+18,y1:r.bottom-18}));busy=false;
    page.querySelector('.write').onsubmit=e=>{e.preventDefault();page.querySelector('[data-next],[data-check]')?.click();};});
  run.check=()=>{const i=page.querySelector('.write input'),v=read(i.value),nudge=()=>{if(!calm.matches)i.animate([{transform:'none'},{transform:'translateX(-5px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:260});i.focus();};
    if(!v.y||v.y<100&&t.y<1900){nudge();if(i.value.trim())note('<p>Нужен год</p>');return;}
    /* дата неполная: это не ошибка, просим дописать */
    if(t.m&&!v.m||t.d&&!v.d){nudge();note(`<p>Нужен ещё ${t.d&&!v.d?(v.m?'день':'день и месяц'):'месяц'}</p>`);return;}
    if(v.y<100&&t.y>=1900)v.y+=v.y>LAST%100?1900:2000;const okY=v.y===t.y,ok=okY&&(!t.m||v.m===t.m)&&(!t.d||v.d===t.d);i.readOnly=true;i.blur();
    verdict(ok,ok?'Верно':okY&&t.m?(v.m===t.m?'Год и месяц верные, день — нет':'Год верный, остальное — нет'):'Неверно',esc(full(n.date)));};
}

/* 4. Расставить: строки перетаскиваются по линии времени */
function order(set){
  let l=shuffle([...set]);if(l.every((n,i)=>!i||sortKey(l[i-1])<=sortKey(n)))l.reverse();
  put(frame('<p class="sub tip">Перетащите: раннее сверху, позднее снизу</p>',`<ol class="lineup sort">${l.map(n=>`<li data-id="${id(n)}"><div class="it" tabindex="0"><i></i><span><b aria-hidden="true">${esc(full(n.date))}</b><span>${esc(mask(text(n)))}</span></span></div></li>`).join('')}</ol>`),'quest',()=>{drag(page.querySelector('.sort'));box('.sort',r=>({x:r.left+4,y0:r.top+12,y1:r.bottom-12}));busy=false;});
  run.check=()=>{const ul=page.querySelector('.sort'),li=[...ul.children],by=new Map(set.map(n=>[id(n),n])),now=li.map(e=>by.get(e.dataset.id)),good=[...set].sort((a,b)=>sortKey(a)-sortKey(b));
    /* позже — только если это видно из того, что известно: «1918» и «март 1918» стоят в любом порядке */
    const later=(a,b)=>{const x=when(a),y=when(b);return x.y!==y.y?x.y>y.y:!!x.m&&!!y.m&&(x.m!==y.m?x.m>y.m:!!x.d&&!!y.d&&x.d>y.d);},off=now.map((n,i)=>now.some((m,j)=>i<j?later(n,m):later(m,n)));
    const ok=!off.some(Boolean),right=ok?good.map(()=>true):good.map((n,i)=>now[i]===n||!off[now.indexOf(n)]);if(ok)good.splice(0,good.length,...now);run.done=true;
    slide(ul,()=>{const l=good.map(n=>li.find(e=>e.dataset.id===id(n)));ul.append(...l);/* переставленная строка начинает заново: без этого дата появилась бы сразу */ul.offsetWidth;good.forEach((n,i)=>{l[i].firstChild.classList.toggle('good',right[i]);if(!right[i])run.miss.push(n);});ul.classList.add('done');ul.closest('.quest')?.classList.add('done');},620);
    ul.querySelectorAll('b').forEach(b=>b.removeAttribute('aria-hidden'));
    verdict(ok,ok?'Верный порядок':`На своих местах ${right.filter(Boolean).length} из ${right.length}`);};
}
function slide(ul,f,ms=300,skip){const li=[...ul.children],was=new Map(li.map(e=>[e,e.getBoundingClientRect().top]));f();if(calm.matches)return;li.forEach(e=>{if(e===skip)return;const d=was.get(e)-e.getBoundingClientRect().top;if(Math.abs(d)>.5)e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:ms,easing:EASE});});}
function drag(ul){
  let h=null;
  ul.addEventListener('pointerdown',e=>{const li=e.target.closest('li');if(!li||e.button||run.done||h)return;e.preventDefault();li.firstChild.focus({preventScroll:true});h={li,y:e.clientY,id:e.pointerId};li.classList.add('up');ul.classList.add('held');ul.setPointerCapture(e.pointerId);});
  ul.addEventListener('pointermove',e=>{if(!h||e.pointerId!==h.id)return;const d=e.clientY-h.y;h.li.style.transform=`translateY(${d}px)`;const r=h.li.getBoundingClientRect(),mid=r.top+r.height/2;
    for(const s of [h.li.previousElementSibling,h.li.nextElementSibling]){if(!s)continue;const b=s.getBoundingClientRect(),up=s===h.li.previousElementSibling,base=s.offsetTop+ul.getBoundingClientRect().top;
      if(up?mid<base+b.height/2:mid>base+b.height/2){const o=h.li.offsetTop;slide(ul,()=>up?s.before(h.li):s.after(h.li),260,h.li);h.y+=h.li.offsetTop-o;h.li.style.transform=`translateY(${e.clientY-h.y}px)`;break;}}});
  const up=e=>{if(!h||e.pointerId!==h.id)return;const {li}=h,t=li.style.transform;h=null;li.style.transform='';li.classList.remove('up');ul.classList.remove('held');if(!calm.matches&&t)li.animate([{transform:t},{transform:'none'}],{duration:260,easing:EASE});};
  ul.addEventListener('pointerup',up);ul.addEventListener('pointercancel',up);
  ul.addEventListener('keydown',e=>{const li=e.target.closest('li'),d={ArrowUp:-1,ArrowDown:1}[e.key];if(!li||!d||run.done)return;e.preventDefault();const s=d<0?li.previousElementSibling:li.nextElementSibling;if(!s)return;
    if(e.altKey){s.firstChild.focus();return;}slide(ul,()=>d<0?s.before(li):s.after(li));li.firstChild.focus({preventScroll:true});});
}
function finish(){
  const ok=run.res.filter(r=>r.ok).length,t=run.res.length,miss=run.miss,l=(run.how===4?run.q.flat():run.q).slice().sort((a,b)=>sortKey(a)-sortKey(b)),bad=new Set(miss);
  const n=miss.length,can=run.how===4?n>1:n>0;
  tab.set(null);
  put(`<p class="sub">${esc(run.name)} · ${Circle.HOW[run.how].toLowerCase()}</p><p class="sum">${ok} из ${t}</p>
    <ul class="res">${l.map(x=>{const q=ticketOf(x);return `<li><a href="#/q/${q}/${id(x)}"><b>${x.year}</b><span>${esc(short(x))}</span><i class="${!bad.has(x)?'ok':'no'}" role="img" aria-label="${!bad.has(x)?'верно':'ошибка'}"></i></a></li>`;}).join('')}</ul>
    <div class="go row">${can?`<button type="button" class="btn solid" data-again>Повторить ошибки: ${n}</button>`:`<button type="button" class="btn solid" data-more>Ещё раз</button>`}<button type="button" class="btn" data-home>К выбору</button></div>`,'end');
  run.again=()=>start(shuffle([...miss]));say('Итог');
}

/* 0. Рассказать: билеты идут по одному, у каждого свои опорные даты; вся история — по периодам */
const partOf=k=>{const n=+k.slice(1);return k[0]==='q'?{q:n,name:`Билет ${n}`,note:'',title:ticketName(n)}:{q:0,name:`Период ${n}`,note:` · ${A.RANGE[n-1]}`,title:A.periods[n-1]};};
/* выбранное количество делится между частями по их размеру, хотя бы одна дата есть у каждой */
function deal(n){
  const ks=keysOf(),all=n>=pool().length,l=(ks.includes('p0')?A.periods.map((_,i)=>'p'+(i+1)):ks.sort((a,b)=>a[0].localeCompare(b[0])||a.slice(1)-b.slice(1))).map(k=>({k,l:nodesOf(k).filter(PICK[S.pick])})).filter(p=>p.l.length);
  const sum=l.reduce((a,p)=>a+p.l.length,0),want=l.map(p=>n*p.l.length/sum),c=want.map(v=>Math.max(1,Math.floor(v)));
  for(let left=n-c.reduce((a,b)=>a+b,0);left>0;left--){let m=-1;l.forEach((p,i)=>{if(c[i]<p.l.length&&(m<0||want[i]-c[i]>want[m]-c[m]))m=i;});if(m<0)break;c[m]++;}
  return l.map((p,i)=>({k:p.k,l:all?p.l:choose(c[i],p.l)}));
}
function tell(parts,name){run={how:0,name,parts:parts.map(p=>({k:p.k,l:[...p.l].sort((a,b)=>sortKey(a)-sortKey(b))})),i:0,res:[]};talk();}
function talk(){
  const many=run.parts.length>1,part=run.parts[run.i];if(!part){outcome();return;}
  const p=partOf(part.k);tab.set({how:0,name:run.name,parts:run.parts.map(x=>[x.k,ids(x.l)]),i:run.i,res:run.res});
  put(`<button type="button" class="t-back" data-home>К выбору</button>${many?bar(run.parts):''}<p class="sub">${p.name}${esc(p.note)}</p><h2>${esc(p.title)}</h2>${run.i?'':'<p class="sub">Расскажите вслух, потом сверьтесь</p>'}
    <ol class="recall">${part.l.map(n=>`<li><button type="button" data-open aria-label="${esc(full(n.date))}, открыть событие"><i></i><span><b>${esc(full(n.date))}</b><span aria-hidden="true">${esc(text(n))}</span></span></button></li>`).join('')}</ol>
    ${p.q?`<p class="more"><a class="sub" href="#/q/${p.q}">Полный ответ</a></p>`:''}
    <div class="go row"><button type="button" class="btn" data-mark="1">Повторить</button><button type="button" class="btn solid" data-mark="2">Рассказал</button></div>`,'talk',()=>{
    talk.t=performance.now();if(land){const r=one('.recall').getBoundingClientRect(),z=page.querySelector('.go').getBoundingClientRect().top-8;land({x:r.left+3,y0:Math.min(r.top+20,z),y1:Math.min(r.bottom-20,z)});}busy=false;});
  say(many?`${p.name} · ${run.i+1} из ${run.parts.length}`:p.name);
}
function mark(v){
  /* второе касание двойного нажатия не должно отметить следующий билет */
  if(performance.now()-talk.t<350)return;talk.t=Infinity;
  const q=partOf(run.parts[run.i].k).q;if(q)mem.setTicket(q,v);
  if(run.parts.length===1){home(-1,q?q-1:-1);return;}
  run.res[run.i]={ok:v===2};run.i++;talk();
}
function outcome(){
  const l=run.parts,bad=l.filter((_,i)=>!run.res[i].ok),name=run.name;tab.set(null);
  put(`<p class="sub">${esc(name)} · рассказать</p><p class="sum">${l.length-bad.length} из ${l.length}</p>
    <ul class="res parts">${l.map((x,i)=>{const p=partOf(x.k),t=`<b>${p.name}</b><span>${esc(p.title)}</span><i class="${run.res[i].ok?'ok':'no'}" role="img" aria-label="${run.res[i].ok?'верно':'ошибка'}"></i>`;return `<li>${p.q?`<a href="#/q/${p.q}">${t}</a>`:`<div>${t}</div>`}</li>`;}).join('')}</ul>
    <div class="go row"><button type="button" class="btn solid" data-again>${bad.length?`Повторить: ${bad.length}`:'Ещё раз'}</button><button type="button" class="btn" data-home>К выбору</button></div>`,'end');
  run.again=()=>tell(bad.length?bad:l,name);say('Итог');
}

page.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if('main' in d)open();
  else if(d.how){S.how=+d.how;w.how.go(S.how);told='';ui();w.draw();}
  else if(d.pick){S.pick=d.pick;told='';w.sync();ui();}
  else if(d.exact){S.exact=d.exact==='1';told='';ui();w.draw();}
  else if('add' in d)add();
  else if('clear' in d){S.pins.clear();told='';w.sync();w.draw();ui();}
  else if('back' in d)stepTo(0);
  else if('rnd' in d){if(drawing){w.q.finish();return;}const me=w;drawing=true;await me.q.spin(lot(),900,1);drawing=false;if(w===me){told='';ui();me.sync();}}
  else if('home' in d)home(-1);
  else if('more' in d)start(choose(run.how===4?run.q.flat().length:run.q.length));
  else if('again' in d)run.again();
  else if(d.mark)mark(+d.mark);
  else if(d.part)run.part(d.part);
  else if(d.four)run.four(d.four);
  else if('check' in d)run.check();
  else if('next' in d){b.disabled=true;run.i++;step();}
  else if('open' in d)b.classList.toggle('on');
});
addEventListener('keydown',e=>{
  if(!live()||e.metaKey||e.ctrlKey||e.altKey&&!e.target.closest?.('.sort')||document.body.classList.contains('seeking'))return;
  if(e.key==='Escape'){if(!page.classList.contains('home'))home(-1);else if(S.step)stepTo(0);}else keys?.(e);
});
/* окно или поворот меняют число шагов; начатое задание остаётся */
wide.addEventListener('change',()=>{S.two=!wide.matches;if(w&&!busy){w.drop();w=null;home(0);}});
const again=()=>{cache.clear();if(w&&!busy){learned();told='';w.sync();w.draw();ui();}};
mem.watch(again);
/* события изменились: начатый тест остаётся, а из того, что впереди, пропадает только то, чего больше нет */
A.changed(()=>{
  ALL=fit(A.events);NODE=mapped();EDGE=edged();
  if(run){const now=n=>n.events.map(e=>NODE.get(e.id)).find(Boolean),keep=l=>l.map(n=>now(n)||n),left=l=>l.map(now).filter(Boolean);
    if(run.parts)run.parts.forEach((p,i)=>{if(i>run.i)p.l=left(p.l);else p.l=keep(p.l);});
    else{const on=run.i+(run.done?0:1);run.q=run.q.flatMap((x,i)=>{if(i<on)return [Array.isArray(x)?keep(x):now(x)||x];if(!Array.isArray(x))return now(x)||[];const l=left(x);return l.length>1?[l]:[];});run.miss=left(run.miss);run.all=pool();}}
  again();});

window.Quiz={
  get title(){return title;},
  show(q){
    if(q>=1&&q<=A.nq){S.src='q';S.q=q-1;S.pins.clear();keep();home(0);return;}
    if(w){cache.clear();told='';learned();w.sync();w.enter();}
    else if(!page.firstChild&&!resume())home(0);
  },
  /* true — было что собирать */
  prepare(){if(page.firstChild||tab.get())return false;home(0);return true;},
  warm(){w?.warm();}
};
})();
