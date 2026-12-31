(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,plural,full,tiny,GROUPS,MG,MN,SHORT}=A;
const vq=$('v-q'),va=$('v-a'),vt=$('v-test');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bh.'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('bh.'+k,JSON.stringify(v));}catch{}}};
const dates=n=>`${n} ${plural(n,'дата','даты','дат')}`;

/* ---------- список вопросов ---------- */
let listY=0;
function renderList(){
  if(vq.firstChild)return;
  vq.innerHTML=`<div class="page-in">${GROUPS.map(([name,a,b])=>`<section><h2>${name}</h2><ul class="qlist">${
    questions.slice(a-1,b).map((t,i)=>{const q=a+i,c=A.ofQ(q).length;return `<li><a href="#/q/${q}"><b>${q}</b><span>${esc(t)}<small>${dates(c)}</small></span></a></li>`;}).join('')}</ul></section>`).join('')}</div>`;
}

/* ---------- ответ и даты вопроса ---------- */
const MRE='января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря';
const NRE=MN.join('|')+'|'+MN.map(m=>m.toLowerCase()).join('|')+'|январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре';
const RE=new RegExp(`(\\d{1,2}) (${MRE})(?: (\\d{4}))?|(${NRE}) (\\d{4})|(?<![\\d.,–-])((?:9|1\\d|20)\\d{2})(?![\\d%]|[.,]\\d| (?:млн|млрд|тыс|км|долл|человек))`,'g');
const parts=d=>d.split('/')[0].split('-').map(Number);
function findNode(nodes,m){
  const by=(y,mo,d)=>nodes.filter(n=>{const p=parts(n.date);return(!y||p[0]===y)&&(!mo||p[1]===mo)&&(!d||p[2]===d);});
  if(m[1]){const d=+m[1],mo=MG.indexOf(m[2])+1,y=m[3]?+m[3]:0;const hit=by(y,mo,d);return hit.length||!y?hit:by(y,mo);}
  if(m[4]){const mo=['янв','фев','мар','апр','ма','июн','июл','авг','сен','окт','ноя','дек'].findIndex(s=>m[4].toLowerCase().startsWith(s))+1,y=+m[5];
    const hit=by(y,mo);return hit.length?hit:by(y);}
  const y=+m[6],exact=nodes.filter(n=>n.date===String(y));return exact.length?exact:by(y);
}
function linkDates(root,nodes){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];
  while(w.nextNode())if(!w.currentNode.parentElement.closest('a,.sources,h2,h3'))list.push(w.currentNode);
  for(const t of list){
    const s=t.nodeValue;let last=0,f=null;RE.lastIndex=0;let m;
    while((m=RE.exec(s))){const hit=findNode(nodes,m);if(!hit.length)continue;
      f=f||document.createDocumentFragment();f.append(s.slice(last,m.index));
      const b=document.createElement('button');b.type='button';b.className='dt';b.dataset.n=hit.map(n=>n.i).join(' ');b.textContent=m[0];f.append(b);last=m.index+m[0].length;}
    if(f){f.append(s.slice(last));t.replaceWith(f);}
  }
}
let aNodes=[];
function renderAnswer(q){
  const secs=A.parse(A.answers[q]),short=secs.find(s=>s.title==='Коротко'),src=secs.find(s=>s.title==='Источники');
  const body=secs.filter(s=>s!==short&&s!==src);
  aNodes=A.group(A.ofQ(q));
  va.innerHTML=`<div class="ans-scroll"><article class="ans">
    <div class="ans-top"><a class="back" href="#/q">← Все вопросы</a>
      <div class="ans-nav"><a class="ib" href="#/q/${q-1}" aria-label="Предыдущий вопрос"${q>1?'':' data-off'}>←</a><a class="ib" href="#/q/${q+1}" aria-label="Следующий вопрос"${q<54?'':' data-off'}>→</a></div></div>
    <p class="s-era">Вопрос ${q} из 54</p><h2 class="ans-title">${esc(questions[q-1])}</h2>
    <div class="ans-grid">
      <aside><div class="short"><h3>Коротко</h3>${A.html(short)}</div>
        ${aNodes.length?`<a class="btn" href="#/test/q${q}">Проверить даты этого вопроса</a>`:''}</aside>
      <div class="full">${body.map(s=>`<section>${s.title?`<h3>${esc(s.title)}</h3>`:''}${A.html(s)}</section>`).join('')}
        ${src?`<section class="sources"><h3>Источники</h3>${A.html(src)}</section>`:''}</div>
    </div></article></div>
  <div class="strip"><p class="cap" id="cap">Дат по этому вопросу: ${aNodes.length}. Нажмите на дату в тексте или на ленте.</p>
    <div class="strip-scroll"><ol class="strip-track">${aNodes.map((n,i)=>`<li class="${i%2?'down':'up'}"><button type="button" data-n="${i}"><b>${tiny(n.date)}</b><span>${esc(n.events[0].s||n.events[0].text)}</span></button><i></i></li>`).join('')}</ol></div></div>`;
  linkDates(va.querySelector('.ans-grid'),aNodes);
  va.querySelector('.ans-scroll').scrollTop=0;
  if(!wide.matches)scrollTo(0,0);
}
const hits=ids=>ids.flatMap(i=>[...va.querySelectorAll(`[data-n~="${i}"]`)]);
function mark(ids,on){hits(ids).forEach(el=>el.classList.toggle('hi',on));}
function select(ids,from){
  va.querySelectorAll('[data-n].on').forEach(el=>el.classList.remove('on'));
  /* в тексте выделяем только то, что нажато, на ленте — все его даты */
  ids.forEach(i=>va.querySelector(`.strip button[data-n="${i}"]`).classList.add('on'));
  const sel=ids.map(i=>aNodes[i]),i=ids[0];
  if(from.el)from.el.classList.add('on');else hits(ids).forEach(el=>el.classList.add('on'));
  $('cap').innerHTML=sel.map(n=>`<b>${full(n.date)}.</b> ${n.events.map(e=>esc(e.text)).join('. ')} <a href="#/e/${n.events[0].id}">На общей ленте</a>`).join('<br>');
  $('cap').scrollTop=0;
  const beh=calm.matches?'auto':'smooth';
  if(wide.matches){
    const sc=va.querySelector('.strip-scroll'),node=va.querySelector(`.strip button[data-n="${i}"]`);
    sc.scrollTo({left:node.parentElement.offsetLeft-sc.clientWidth/2,behavior:beh});
    if(!from.el){const t=va.querySelector(`.ans-grid [data-n~="${i}"]`);t?.scrollIntoView({block:'center',behavior:beh});}
  }
}
const ids=b=>b.dataset.n.split(' ').map(Number);
va.addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(b)select(ids(b),{el:b.classList.contains('dt')?b:null});});
va.addEventListener('pointerover',e=>{const b=e.target.closest('button[data-n]');if(b&&e.pointerType==='mouse')mark(ids(b),true);});
va.addEventListener('pointerout',e=>{const b=e.target.closest('button[data-n]');if(b)mark(ids(b),false);});
va.addEventListener('wheel',e=>{const sc=e.target.closest('.strip-scroll');if(!sc||!wide.matches||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();sc.scrollLeft+=e.deltaY;},{passive:false});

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
function setup(){
  run=null;
  const n=pool(cfg.scope).length,w=pool('wrong').length;
  const opt=(v,t)=>`<option value="${v}"${cfg.scope===v?' selected':''}>${esc(t)}</option>`;
  vt.innerHTML=`<div class="test"><h2 class="ans-title">Проверка дат</h2>
    <label class="s-era" for="scope">Что проверять</label>
    <select id="scope">${opt('all','Все главные даты')}${w?opt('wrong',`Мои ошибки (${w})`):''}
      <optgroup label="По этапам">${periods.map((p,i)=>opt('p'+(i+1),`${i+1}. ${p}`)).join('')}</optgroup>
      <optgroup label="По вопросам">${questions.map((q,i)=>opt('q'+(i+1),`${i+1}. ${q.length>60?q.slice(0,58)+'…':q}`)).join('')}</optgroup></select>
    <p class="s-era">Как проверять</p>
    <div class="modes">${Object.entries(MODES).map(([k,t])=>`<button type="button" data-mode="${k}" aria-pressed="${cfg.mode===k}">${t}</button>`).join('')}</div>
    <button type="button" class="btn solid" data-start${n<(cfg.mode==='order'?3:1)?' disabled':''}>Начать</button>
    <p class="s-era">${n<(cfg.mode==='order'?3:1)?'Для этого вида теста здесь мало дат.':`В наборе ${dates(n)}, за один раз до 10 заданий. Ошибки повторяются.`}</p></div>`;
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
  run={queue,total:queue.length,done:0,first:0,missed:new Set(),all};
  question();
}
function question(){
  const item=run.queue[0];
  if(!item){
    vt.innerHTML=`<div class="test"><p class="s-era">${esc(scopeName(cfg.scope))}</p><h2 class="big">${run.first} из ${run.total}</h2><p>с первой попытки</p>
      <div class="modes"><button type="button" class="btn solid" data-start>Ещё раз</button><button type="button" class="btn" data-setup>Другой тест</button></div></div>`;return;}
  run.answered=false;
  const head=`<div class="test-top"><button type="button" class="back" data-setup>← Настройки</button><span class="s-era">${run.done+1} из ${run.total}</span></div>
    <div class="bar"><b style="transform:scaleX(${run.done/run.total})"></b></div>`;
  let body;
  if(cfg.mode==='order'){
    run.picked=[];
    body=`<p class="s-era">Нажимайте от самого раннего к самому позднему</p><div class="opts col">${shuffle([...item]).map(e=>`<button type="button" data-ord="${e.id}"><i></i><span>${esc(mask(e.text))}</span></button>`).join('')}</div>`;
  }else if(cfg.mode==='year'){
    const s=new Set([y(item)]);
    for(const v of shuffle([...new Set(run.all.map(y).filter(v=>Math.abs(v-y(item))<=15))])){if(s.size>3)break;s.add(v);}
    for(let d=1;s.size<4;d++){s.add(y(item)-d);if(s.size<4&&y(item)+d<=2026)s.add(y(item)+d);}
    body=`<p class="prompt">${esc(mask(item.text))}</p><div class="opts">${[...s].sort((a,b)=>a-b).map(v=>`<button type="button" data-year="${v}">${v}</button>`).join('')}</div>`;
  }else{
    body=`<p class="prompt">${esc(mask(item.text))}</p><form class="type"><input name="a" inputmode="numeric" autocomplete="off" placeholder="Год или дата: 27.12.1991" aria-label="Ваш ответ"><button class="btn solid">Ответить</button></form>`;
  }
  vt.innerHTML=`<div class="test">${head}${body}<div class="verdict" id="verdict" aria-live="polite"></div></div>`;
  vt.querySelector('input')?.focus();
}
function answer(ok,list){
  run.answered=true;
  const item=run.queue.shift(),w=wrong(),ids=[].concat(item).map(e=>e.id);
  const key0=ids.join();
  if(ok){ids.forEach(id=>w.delete(id));run.done++;if(!run.missed.has(key0))run.first++;}
  else{ids.forEach(id=>w.add(id));run.missed.add(key0);run.queue.splice(Math.min(3,run.queue.length),0,item);}
  store.set('wrong',[...w]);
  $('verdict').innerHTML=`<p><b>${ok?'Верно':'Неверно'}</b></p>${list.map(e=>`<p><b>${full(e.date)}</b> — ${esc(e.text)}</p>`).join('')}
    <div class="modes"><button type="button" class="btn solid" data-next>Дальше</button>${[].concat(item).length===1?`<a class="btn" href="#/q/${item.q?.[0]}">Ответ на вопрос ${item.q?.[0]}</a>`:''}</div>`;
  vt.querySelectorAll('.opts button,.type input,.type .btn').forEach(b=>b.disabled=true);
  vt.querySelector('[data-next]').focus();
}
vt.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||t.disabled)return;
  if(t.dataset.mode){cfg.mode=t.dataset.mode;store.set('cfg',cfg);setup();}
  else if('start' in t.dataset)start();
  else if('setup' in t.dataset)setup();
  else if('next' in t.dataset)question();
  else if(t.dataset.year){const it=run.queue[0],ok=+t.dataset.year===y(it);t.classList.add(ok?'good':'bad');
    vt.querySelector(`[data-year="${y(it)}"]`).classList.add('good');answer(ok,[it]);}
  else if(t.dataset.ord){
    const g=run.queue[0],p=run.picked;p.push(A.byId.get(t.dataset.ord));t.disabled=true;t.querySelector('i').textContent=p.length;t.classList.add('good');
    if(p.length===g.length){const s=[...g].sort((a,b)=>key(a)-key(b));
      const ok=p.every((e,i)=>key(e)===key(s[i])||(parts(e.date)[0]===parts(s[i].date)[0]&&(!parts(e.date)[1]||!parts(s[i].date)[1])));answer(ok,s);}
  }
});
vt.addEventListener('change',e=>{if(e.target.id==='scope'){cfg.scope=e.target.value;store.set('cfg',cfg);setup();}});
vt.addEventListener('submit',e=>{
  e.preventDefault();if(run.answered)return;
  const it=run.queue[0],v=e.target.a.value.trim();if(!v)return;
  const n=(v.match(/\d+/g)||[]).map(Number),p=parts(it.date);
  let ok=false;
  if(n.length===1)ok=n[0]===p[0];
  else if(n.length===2)ok=n[1]===p[0]&&n[0]===p[1];
  else if(n.length===3)ok=n[2]===p[0]&&n[1]===p[1]&&n[0]===p[2];
  answer(ok,[it]);
});

/* ---------- переходы ---------- */
let view='line';
function show(v){
  if(v===view)return;
  if(view==='line')A.line.leave();
  if(view==='q')listY=scrollY;
  const was=view;view=v;document.body.dataset.view=v;
  $('v-line').hidden=v!=='line';vq.hidden=v!=='q';va.hidden=v!=='a';vt.hidden=v!=='test';
  document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===(v==='a'?'q':v)));
  if(v!=='line')$('now').textContent=v==='test'?'Проверка дат':'54 вопроса';
  if(v==='line'&&was!=='line')A.line.back();
}
function route(){
  const h=location.hash.slice(2).split('/');
  if(h[0]==='q'&&+h[1]>=1&&+h[1]<=54){show('a');renderAnswer(+h[1]);}
  else if(h[0]==='q'){renderList();show('q');scrollTo(0,listY);}
  else if(h[0]==='test'){
    show('test');scrollTo(0,0);
    if(h[1]){cfg.scope=h[1];setup();history.replaceState(null,'','#/test');}
    else if(!run)setup();
  }else{show('line');A.line.show(h[0]==='e'?h[1]:null);}
}
addEventListener('hashchange',route);
document.querySelector('.tabs a').classList.add('on');
route();
})();
