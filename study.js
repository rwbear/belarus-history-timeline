(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,plural,full,tiny,GROUPS,swap,move,glider,say}=A;
const vq=$('v-q'),va=$('v-a'),vt=$('v-test');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bh.'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('bh.'+k,JSON.stringify(v));}catch{}}};
const dates=n=>`${n} ${plural(n,'дата','даты','дат')}`;
const parts=d=>d.split('/')[0].split('-').map(Number);

/* ---------- список вопросов ---------- */
let listY=0;
function renderList(){
  if(vq.firstChild)return;
  vq.innerHTML=`<div class="page-in">${GROUPS.map(([name,a,b])=>`<section><h2>${name}</h2><ul class="qlist">${
    questions.slice(a-1,b).map((t,i)=>{const q=a+i,c=A.group(A.ofQ(q)).length;return `<li><a href="#/q/${q}"><b>${q}</b><span>${esc(t)}<small>${dates(c)}</small></span></a></li>`;}).join('')}</ul></section>`).join('')}</div>`;
}

/* ---------- ответ и даты вопроса ---------- */
let aNodes=[],curQ=0,brief=false,picked=[];
/* каждая дата в тексте получает проверенную связь из links.js */
function linkDates(root,q){
  let k=0;const L=window.LINKS[q];
  for(const block of root.querySelectorAll('[data-text] :is(p,li)')){
    const full=block.textContent,found=A.dates(full).map(t=>({...t,ids:L[k++]}));
    const w=document.createTreeWalker(block,NodeFilter.SHOW_TEXT),list=[];let at=0;
    while(w.nextNode()){list.push({n:w.currentNode,at});at+=w.currentNode.nodeValue.length;}
    for(const {n,at} of list){
      const s=n.nodeValue,mine=found.filter(t=>t.ids.length&&t.at>=at&&t.end<=at+s.length);if(!mine.length)continue;
      const f=document.createDocumentFragment();let last=0;
      for(const t of mine){f.append(s.slice(last,t.at-at));f.append(dt(t.ids,s.slice(t.at-at,t.end-at)));last=t.end-at;}
      f.append(s.slice(last));n.replaceWith(f);
    }
  }
}
function dt(ids,text){const b=document.createElement('button');b.type='button';b.className='dt';b.dataset.n=ids.join(' ');b.textContent=text;return b;}
const section=s=>`<section>${s.title?`<h3>${esc(s.title)}</h3>`:''}${A.html(s)}</section>`;
function renderAnswer(q){
  const secs=A.parse(A.answers[q]),short=secs.find(s=>s.title==='Коротко'),src=secs.find(s=>s.title==='Источники');
  const body=secs.filter(s=>s!==short&&s!==src);
  curQ=q;brief=false;picked=[];aNodes=A.group(A.ofQ(q));
  va.innerHTML=`<article class="ans">
    <a class="back" href="#/q">← Все вопросы</a>
    <p class="s-era">Вопрос ${q} из 54<span id="mode">полный ответ</span></p>
    <h2 class="ans-title"><button type="button" id="flip" aria-pressed="false" aria-controls="body">${esc(questions[q-1])}</button></h2>
    <div id="body">
      <div class="short" data-each hidden><div data-text>${A.html(short)}</div>${aNodes.length?`<div><a class="btn" href="#/test/q${q}">Проверить даты этого вопроса</a></div>`:''}</div>
      <div class="full" data-each><div data-text data-secs>${body.map(section).join('')}</div>
        ${src?`<section class="sources"><h3>Источники</h3>${A.html(src)}</section>`:''}</div>
    </div></article>
  <div class="strip"><div class="veil" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="strip-scroll"><ol class="strip-track">${aNodes.map((n,i)=>`<li class="${i%2?'down':'up'}"><button type="button" aria-pressed="false" data-n="${i}"><b>${tiny(n.date)}</b><span>${esc(n.events[0].s||n.events[0].text)}</span></button><i></i></li>`).join('')}</ol></div></div>`;
  linkDates(va,q);
  /* даты ленты, которых нет в полном тексте, идут отдельным списком */
  const text=va.querySelector('[data-secs]'),rest=aNodes.filter(n=>!text.querySelector(`[data-n~="${n.i}"]`));
  if(rest.length)text.insertAdjacentHTML('afterend',`<section class="rest"><h3>${rest.length<aNodes.length?'Другие даты':'Даты'}</h3><ul>${rest.map(n=>`<li><button type="button" class="dt" data-n="${n.i}">${full(n.date)}</button><span>${n.events.map(e=>esc(e.text)).join('. ')}</span></li>`).join('')}</ul></section>`);
}
const hits=ids=>ids.flatMap(i=>[...va.querySelectorAll(`[data-n~="${i}"]`)]);
function mark(ids,on){hits(ids).forEach(el=>el.classList.toggle('hi',on));}
const mention=ids=>ids.flatMap(i=>[...va.querySelectorAll(`${brief?'.short':'.full'} [data-n~="${i}"]`)])[0];
function toStrip(i,instant){
  const sc=va.querySelector('.strip-scroll'),li=va.querySelector(`.strip button[data-n="${i}"]`).parentElement;
  sc.scrollTo({left:li.offsetLeft-sc.clientWidth/2+60,behavior:instant||calm.matches?'auto':'smooth'});
}
/* видимая часть текста — между шапкой и лентой */
function reveal(el){
  const r=el.getBoundingClientRect(),top=document.querySelector('.top').offsetHeight+24,bot=va.querySelector('.strip').getBoundingClientRect().top-72;
  if(r.top<top||r.bottom>bot)A.scroll(scrollY+r.top-(top+bot)/2+r.height/2);
}
async function select(ids,from){
  const same=ids.join()===picked.join();
  va.querySelectorAll('[data-n].on').forEach(el=>{el.classList.remove('on');if(el.closest('.strip'))el.setAttribute('aria-pressed','false');});
  if(same&&from!=='link'){picked=[];return;}
  picked=ids;
  hits(ids).forEach(el=>{el.classList.add('on');if(el.closest('.strip'))el.setAttribute('aria-pressed','true');});
  toStrip(ids[0],from==='link');
  if(from==='strip'){
    /* в кратком ответе есть не все даты — тогда показываем полный */
    if(!mention(ids)&&brief&&!await flip())return;
    const el=mention(ids);if(el&&picked===ids)reveal(el);
  }
}
function flip(){
  brief=!brief;const b=$('flip');b.setAttribute('aria-pressed',brief);
  say($('mode'),brief?'коротко':'полный ответ');
  const box=$('body');
  return swap(box,()=>{box.querySelector('.short').hidden=!brief;box.querySelector('.full').hidden=brief;},{y:brief?8:-8}).then(ok=>ok!==false);
}
const ids=b=>b.dataset.n.split(' ').map(Number);
let sd=null,slid=false;
va.addEventListener('click',e=>{
  if(e.target.closest('#flip')){flip();return;}
  const b=e.target.closest('button[data-n]');if(b&&!(slid&&b.closest('.strip')))select(ids(b),b.closest('.strip')?'strip':'text');slid=false;});
va.addEventListener('pointerover',e=>{const b=e.target.closest('button[data-n]');if(b&&e.pointerType==='mouse')mark(ids(b),true);});
va.addEventListener('pointerout',e=>{const b=e.target.closest('button[data-n]');if(b)mark(ids(b),false);});
va.addEventListener('wheel',e=>{const sc=e.target.closest('.strip-scroll');if(!sc||Math.abs(e.deltaX)>Math.abs(e.deltaY)||sc.scrollWidth<=sc.clientWidth)return;e.preventDefault();sc.scrollLeft+=e.deltaY*(e.deltaMode===1?32:1);},{passive:false});
/* ленту вопроса можно тянуть мышью */
va.addEventListener('pointerdown',e=>{const sc=e.target.closest('.strip-scroll');slid=false;if(sc&&e.pointerType==='mouse'&&e.button===0)sd={sc,x:e.clientX,s:sc.scrollLeft};});
addEventListener('pointermove',e=>{if(!sd)return;const dx=e.clientX-sd.x;if(Math.abs(dx)>5)slid=true;if(slid)sd.sc.scrollLeft=sd.s-dx;});
addEventListener('pointerup',()=>{sd=null;});
addEventListener('keydown',e=>{
  if(view!=='a'||!$('search').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowLeft'&&curQ>1)location.hash='#/q/'+(curQ-1);
  else if(e.key==='ArrowRight'&&curQ<54)location.hash='#/q/'+(curQ+1);
  else if(e.key==='Escape'){if(picked.length)select(picked,'text');else location.hash='#/q';}
});

/* ---------- тесты ---------- */
const MODES={year:'Выбрать год',order:'Расставить по порядку',type:'Вписать дату'};
let cfg={scope:'all',mode:'year',...store.get('cfg',{})},run=null;
const wrong=()=>new Set(store.get('wrong',[]));
function pool(scope){
  let l;
  if(scope==='all')l=events.filter(e=>e.l>=2);
  else if(scope==='wrong'){const w=wrong();l=events.filter(e=>w.has(e.id));}
  else if(scope[0]==='p')l=events.filter(e=>e.period===+scope.slice(1)&&e.l>=2);
  else l=A.ofQ(+scope.slice(1));
  return l.filter(e=>!e.date.includes('/'));
}
const scopeName=s=>s==='all'?'Все главные даты':s==='wrong'?'Мои ошибки':s[0]==='p'?`Этап ${s.slice(1)}: ${periods[s.slice(1)-1]}`:`Вопрос ${s.slice(1)}: ${questions[s.slice(1)-1]}`;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const mask=t=>t.replace(/\b\d{1,2} (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)( \d{4})?( г\.)?/g,'…').replace(/\b(1\d|20)\d{2}([–-](\d{4}|\d{2}))?( гг?\.| года?)?/g,'…');
const y=e=>A.yr(e.date);
const key=e=>{const p=parts(e.date);return p[0]*10000+(p[1]||0)*100+(p[2]||0);};
const need=()=>cfg.mode==='order'?3:1;
const count=()=>{const n=pool(cfg.scope).length;return n<need()?'Для этого вида теста здесь мало дат.':`В наборе ${dates(n)}, за один раз до 10 заданий. Ошибки повторяются.`;};
function setup(anim=true){
  run=null;
  const w=pool('wrong').length;if(cfg.scope==='wrong'&&!w)cfg.scope='all';
  const opt=(v,t)=>`<button type="button" data-scope="${v}" aria-pressed="${cfg.scope===v}">${esc(t)}</button>`;
  const html=`<h2 class="ans-title">Проверка дат</h2>
    <div><p class="s-era" id="lab">Что проверять</p>
      <div class="pick"><button type="button" class="pick-b" data-pick aria-expanded="false" aria-labelledby="lab scope"><span id="scope">${esc(scopeName(cfg.scope))}</span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
        <div class="pick-list"><div><div class="pick-in">${opt('all','Все главные даты')}${w?opt('wrong','Мои ошибки'):''}
          <p>По этапам</p>${periods.map((p,i)=>opt('p'+(i+1),`${i+1}. ${p}`)).join('')}
          <p>По вопросам</p>${questions.map((q,i)=>opt('q'+(i+1),`${i+1}. ${q}`)).join('')}</div></div></div></div></div>
    <div><p class="s-era">Как проверять</p>
      <div class="modes seg">${Object.entries(MODES).map(([k,t])=>`<button type="button" data-mode="${k}" aria-pressed="${cfg.mode===k}">${t}</button>`).join('')}</div></div>
    <button type="button" class="btn solid" data-start${pool(cfg.scope).length<need()?' disabled':''}>Начать</button>
    <p class="s-era" id="cnt">${count()}</p>`;
  if(!vt.firstChild)vt.innerHTML='<div class="test"></div>';
  const box=vt.firstChild,put=()=>{box.innerHTML=html;glider(box.querySelector('.seg'));};
  if(anim)swap(box,put,{x:-14,y:0});else put();
}
function sync(){
  const n=pool(cfg.scope).length;store.set('cfg',cfg);
  vt.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===cfg.mode));
  vt.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===cfg.scope));
  glider(vt.querySelector('.seg'));say($('scope'),scopeName(cfg.scope));say($('cnt'),count());
  vt.querySelector('[data-start]').disabled=n<need();
}
function picker(on){
  const p=vt.querySelector('.pick');if(!p)return;
  p.classList.toggle('open',on);p.querySelector('.pick-b').setAttribute('aria-expanded',on);
  if(on){const l=p.querySelector('.pick-in'),s=l.querySelector('[aria-pressed=true]');if(s)l.scrollTop=s.offsetTop-l.clientHeight/2+20;}
}
function start(){
  const all=pool(cfg.scope),w=wrong();
  /* сначала прошлые ошибки */
  const pick=[...shuffle(all.filter(e=>w.has(e.id))),...shuffle(all.filter(e=>!w.has(e.id)))];
  let queue;
  if(cfg.mode==='order'){
    const rounds=Math.max(1,Math.min(5,Math.floor(all.length/4)));queue=[];let rest=[...pick];
    for(let r=0;r<rounds;r++){const g=[],seen=new Set();
      for(let i=0;i<rest.length&&g.length<4;i++)if(!seen.has(rest[i].date)){seen.add(rest[i].date);g.push(rest.splice(i--,1)[0]);}
      if(g.length>2)queue.push(g);}
  }else queue=shuffle(pick.slice(0,10));
  if(!queue.length)return;
  run={queue,total:queue.length,done:0,first:0,missed:new Set(),all};
  /* шапка с полосой живёт весь тест, меняется только задание */
  const mine=run;swap(vt.firstChild,()=>{if(run!==mine)return;vt.firstChild.innerHTML=`<div><div class="test-top"><button type="button" class="back" data-setup>← Настройки</button><span class="s-era" id="num"></span></div><div class="bar"><b></b></div></div><div class="step"></div>`;question(true);},{x:14,y:0});
}
const progress=()=>{vt.querySelector('.bar b').style.transform=`scaleX(${run.done/run.total})`;};
function question(first){
  const item=run.queue[0],step=vt.querySelector('.step');
  if(!item){finish();return;}
  let html;run.picked=[];
  if(cfg.mode==='order'){
    html=`<p class="s-era">Нажимайте от самого раннего к самому позднему</p><div class="opts col" data-each>${shuffle([...item]).map(e=>`<button type="button" data-ord="${e.id}"><i></i><span>${esc(mask(e.text))}</span></button>`).join('')}</div>`;
  }else if(cfg.mode==='year'){
    const s=new Set([y(item)]);
    for(const v of shuffle([...new Set(run.all.map(y).filter(v=>Math.abs(v-y(item))<=15))])){if(s.size>3)break;s.add(v);}
    for(let d=1;s.size<4;d++){s.add(y(item)-d);if(s.size<4&&y(item)+d<=2026)s.add(y(item)+d);}
    html=`<p class="prompt">${esc(mask(item.text))}</p><div class="opts" data-each>${[...s].sort((a,b)=>a-b).map(v=>`<button type="button" data-year="${v}">${v}</button>`).join('')}</div>`;
  }else{
    html=`<p class="prompt">${esc(mask(item.text))}</p><form class="type"><input name="a" inputmode="text" autocomplete="off" placeholder="Год или дата: 27.12.1991" aria-label="Ваш ответ"><button class="btn solid">Ответить</button></form>`;
  }
  const mine=run,put=()=>{if(run!==mine)return;step.innerHTML=html+'<div class="verdict" aria-live="polite"><div></div></div>';run.answered=false;
    say($('num'),`${Math.min(run.done+1,run.total)} из ${run.total}`);step.querySelector('input')?.focus({preventScroll:true});};
  if(first)put();else{swap(step,put,{x:14,y:0});if(scrollY>0)A.scroll(0);}
}
function finish(){
  const n=run.first,t=run.total;
  swap(vt.firstChild,()=>{
    vt.firstChild.innerHTML=`<p class="s-era">${esc(scopeName(cfg.scope))}</p><h2 class="big"><span id="score">${calm.matches?n:0}</span> из ${t}</h2><p>с первой попытки</p>
      <div class="modes"><button type="button" class="btn solid" data-start>Ещё раз</button><button type="button" class="btn" data-setup>Другой тест</button></div>`;
    if(!calm.matches&&n){const el=$('score'),t0=performance.now()+120;const f=now=>{const k=Math.min(1,Math.max(0,(now-t0)/600));el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1&&el.isConnected)requestAnimationFrame(f);};requestAnimationFrame(f);}
  },{x:14,y:0});
}
function answer(ok,list){
  run.answered=true;
  const item=run.queue.shift(),w=wrong(),all=[].concat(item).map(e=>e.id),id0=all.join();
  if(ok){all.forEach(id=>w.delete(id));run.done++;if(!run.missed.has(id0))run.first++;}
  else{all.forEach(id=>w.add(id));run.missed.add(id0);run.queue.splice(Math.min(3,run.queue.length),0,item);}
  store.set('wrong',[...w]);progress();
  const v=vt.querySelector('.verdict'),order=cfg.mode==='order';
  v.firstChild.innerHTML=`<p class="res"><b>${ok?'Верно':order?'Неверно. Правильный порядок — выше':'Неверно'}</b></p>${order?'':list.map(e=>`<p><b>${full(e.date)}</b> — ${esc(e.text)}</p>`).join('')}
    <div class="modes"><button type="button" class="btn solid" data-next>Дальше</button>${order?'':`<a class="btn" href="#/q/${item.q[0]}/${item.id}">Ответ на вопрос ${item.q[0]}</a>`}</div>`;
  vt.querySelectorAll('.opts button,.type input,.type .btn').forEach(b=>b.disabled=true);
  void v.offsetWidth;v.classList.add('open');
  const next=vt.querySelector('[data-next]');next.focus({preventScroll:true});
  setTimeout(()=>{if(!next.isConnected)return;const r=next.getBoundingClientRect();if(r.bottom>innerHeight-16)A.scroll(scrollY+r.bottom-innerHeight+24);},calm.matches?0:420);
}
const nudge=el=>{if(!calm.matches)el.animate([{transform:'none'},{transform:'translateX(-4px)'},{transform:'translateX(3px)'},{transform:'none'}],{duration:260,easing:'ease-out'});};
/* варианты сами переезжают в правильный порядок и показывают даты */
function settle(sorted,right){
  const box=vt.querySelector('.opts.col'),els=sorted.map(e=>box.querySelector(`[data-ord="${e.id}"]`)),was=els.map(el=>el.getBoundingClientRect().top);
  els.forEach((el,i)=>{el.classList.toggle('good',right[i]);el.classList.toggle('miss',!right[i]);
    const s=el.querySelector('span');s.innerHTML=`<b>${full(sorted[i].date)}</b>${esc(sorted[i].text)}`;box.append(el);});
  if(!calm.matches)els.forEach((el,i)=>{const d=was[i]-el.getBoundingClientRect().top;el.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:560,easing:A.EASE,delay:i*30,fill:'backwards'});
    move(el.querySelector('b'),{opacity:0,transform:'translateY(6px)'},{delay:220+i*40});});
}
vt.addEventListener('click',e=>{
  const t=e.target.closest('button');
  if(!e.target.closest('.pick'))picker(false);
  if(!t||t.disabled)return;
  const d=t.dataset;
  if('pick' in d)picker(!t.closest('.pick').classList.contains('open'));
  else if(d.scope){cfg.scope=d.scope;sync();picker(false);vt.querySelector('.pick-b').focus({preventScroll:true});}
  else if(d.mode){cfg.mode=d.mode;sync();}
  else if('start' in d)start();
  else if('setup' in d)setup();
  else if('next' in d){t.disabled=true;question();}
  else if(d.year&&!run.answered){const it=run.queue[0],ok=+d.year===y(it);t.classList.add(ok?'good':'bad');if(!ok)nudge(t);
    vt.querySelector(`[data-year="${y(it)}"]`).classList.add('good');answer(ok,[it]);}
  else if(d.ord&&!run.answered){
    const g=run.queue[0],p=run.picked,had=p.findIndex(e=>e.id===d.ord);
    /* повторное нажатие снимает выбор */
    if(had>=0)p.splice(had,1);else p.push(A.byId.get(d.ord));
    vt.querySelectorAll('[data-ord]').forEach(b=>{const k=p.findIndex(e=>e.id===b.dataset.ord),i=b.querySelector('i'),v=k<0?'':String(k+1);b.classList.toggle('good',k>=0);
      if(i.textContent!==v){i.textContent=v;if(v&&!calm.matches)i.animate([{transform:'scale(.6)'},{transform:'none'}],{duration:320,easing:A.EASE});}});
    if(p.length===g.length){const s=[...g].sort((a,b)=>key(a)-key(b));
      const even=(a,b)=>key(a)===key(b)||(parts(a.date)[0]===parts(b.date)[0]&&(!parts(a.date)[1]||!parts(b.date)[1]));
      const right=s.map((e,i)=>even(p[i],e)),ok=right.every(Boolean);run.answered=true;
      settle(s,right);answer(ok,s);}
  }
});
vt.addEventListener('keydown',e=>{if(e.key==='Escape'&&vt.querySelector('.pick.open')){picker(false);vt.querySelector('.pick-b').focus();}});
vt.addEventListener('submit',e=>{
  e.preventDefault();if(run.answered)return;
  const it=run.queue[0],f=e.target.a,v=f.value.trim();if(!v){nudge(f);return;}
  const n=(v.match(/\d+/g)||[]).map(Number),p=parts(it.date);
  let ok=false;
  if(n.length===1)ok=n[0]===p[0];
  else if(n.length===2)ok=n[1]===p[0]&&n[0]===p[1];
  else if(n.length===3)ok=n[2]===p[0]&&n[1]===p[1]&&n[0]===p[2];
  f.classList.add(ok?'good':'bad');if(!ok)nudge(f);
  answer(ok,[it]);
});

/* ---------- переходы ---------- */
const ORDER={line:0,q:1,a:1,test:2},NAMES={line:'Лента',q:'Вопросы',a:'Вопросы',test:'Тест'};
const tabs=document.querySelector('.tabs'),brand=$('brand');
let view='line',booted=false;
function show(v){
  if(v===view)return;
  if(view==='line')A.line.leave();
  if(view==='q')listY=scrollY;
  const was=view;view=v;document.body.dataset.view=v;
  $('v-line').hidden=v!=='line';vq.hidden=v!=='q';va.hidden=v!=='a';vt.hidden=v!=='test';
  tabs.querySelectorAll('a').forEach(a=>{const on=a.dataset.t===(v==='a'?'q':v);a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
  glider(tabs);
  if(NAMES[v]!==NAMES[was])say($('sec'),NAMES[v]);
  brand.setAttribute('aria-label',`Внешняя политика Беларуси. Раздел: ${NAMES[v]}. Открыть следующий`);
  if(v==='line')A.line.back();
}
function apply(h){
  if(h[0]==='q'&&+h[1]>=1&&+h[1]<=54){
    show('a');renderAnswer(+h[1]);scrollTo(0,0);$('now').textContent=`${+h[1]} из 54`;
    const n=h[2]&&aNodes.find(n=>n.events.some(e=>e.id===h[2]));if(n)select([n.i],'link');
  }else if(h[0]==='q'){renderList();show('q');scrollTo(0,listY);$('now').textContent='54 вопроса';}
  else if(h[0]==='test'){
    show('test');scrollTo(0,0);$('now').textContent='Проверка дат';
    if(h[1]){cfg.scope=h[1];store.set('cfg',cfg);setup(false);history.replaceState(null,'','#/test');}
    else if(!run)setup(false);
    const seg=vt.querySelector('.seg');if(seg)glider(seg);
  }else{const here=view==='line';show('line');A.line.show(h[0]==='e'?h[1]:null,here);}
}
/* между разделами — сдвиг в сторону раздела, вглубь вопроса — вверх */
let live=null;
function route(){
  const h=location.hash.slice(2).split('/');
  const to=h[0]==='q'?(+h[1]>=1&&+h[1]<=54?'a':'q'):h[0]==='test'?'test':'line';
  const plain=!booted||(to===view&&to!=='a')||calm.matches;booted=true;
  if(plain){apply(h);return;}
  let x=0,y=0;
  if(to==='a'&&view==='a')x=+h[1]>curQ?1:-1;
  else if(ORDER[to]===ORDER[view])y=to==='a'?1:-1;
  else x=ORDER[to]>ORDER[view]?1:-1;
  const root=document.documentElement;root.style.setProperty('--dx',x*28+'px');root.style.setProperty('--dy',y*20+'px');
  if(document.startViewTransition){
    live?.skipTransition();const t=live=document.startViewTransition(()=>apply(h));
    t.ready.catch(()=>{});t.finished.catch(()=>{}).then(()=>{if(live===t)live=null;});
  }else{
    apply(h);const el=[$('v-line'),vq,va,vt].find(v=>!v.hidden);
    el.animate([{opacity:0},{opacity:1}],{duration:300,easing:A.EASE});
  }
}
addEventListener('hashchange',route);
/* на телефоне разделы меняются по кругу нажатием на название */
const NEXT={line:'#/q',q:'#/test',a:'#/test',test:'#/'};
brand.addEventListener('click',()=>{location.hash=NEXT[view];});
const phone=()=>{brand.disabled=wide.matches;};
phone();wide.addEventListener('change',phone);
const refit=()=>{glider(tabs);const s=vt.querySelector('.seg');if(s)glider(s);};
addEventListener('resize',refit);document.fonts?.ready.then(refit);
tabs.querySelector('a').classList.add('on');glider(tabs);
brand.setAttribute('aria-label','Внешняя политика Беларуси. Раздел: Лента. Открыть следующий');
route();
})();
