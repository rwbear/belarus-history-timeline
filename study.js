(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,plural,full,tiny,GROUPS,swap,move,glider,say}=A;
const vq=$('v-q'),va=$('v-a'),vt=$('v-test');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bh.'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('bh.'+k,JSON.stringify(v));}catch{}}};
const dates=n=>`${n} ${plural(n,'дата','даты','дат')}`;
const CHEV='<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const parts=d=>d.split('/')[0].split('-').map(Number);

/* ---------- вопросы на колесе ---------- */
let wheel=null,named=0;
const groupOf=q=>GROUPS.find(([,a,b])=>q>=a&&q<=b)[0];
function renderWheel(){
  if(wheel)return;
  const host=document.createElement('div');vq.append(host);
  wheel=Wheel.mount(host,{
    label:'Вопросы',start:store.get('q',1)-1,top:()=>wide.matches?0:60,
    items:questions.map((t,i)=>({title:/ гг?\.$/.test(t)?t:t.replace(/\.$/,''),note:`Открыть · ${dates(A.group(A.ofQ(i+1)).length)}`})),
    groups:GROUPS.map(([name,a,b])=>({name,from:a-1,to:b-1})),
    busy:()=>!!sw?.on||A.held||!!ghost||!!shot,grab:()=>{sw=null;},stir:()=>homing?.hurry(),
    open:i=>{location.hash='#/q/'+(i+1);},
    rest:i=>store.set('q',i+1),
    /* подпись под названием показывает раздел, но не мелькает на ходу */
    pick:i=>{clearTimeout(named);named=setTimeout(()=>{if(view==='q'&&dest==='q'){const g=groupOf(wheel.at+1);if($('now').textContent!==g)A.caption(NAMES.q,g,1);}},90);}
  });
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
    <i class="strip-line"></i>
    <div class="strip-scroll"><ol class="strip-track" style="--n:${aNodes.length}">${aNodes.map((n,i)=>`<li class="${i%2?'down':'up'}"><button type="button" aria-pressed="false" data-n="${i}"><b>${tiny(n.date)}</b><span>${esc(n.events[0].s||n.events[0].text)}</span></button><i></i></li>`).join('')}</ol></div></div>`;
  linkDates(va,q);
  /* даты ленты, которых нет в полном тексте, идут отдельным списком */
  const text=va.querySelector('[data-secs]'),rest=aNodes.filter(n=>!text.querySelector(`[data-n~="${n.i}"]`));
  if(rest.length)text.insertAdjacentHTML('afterend',`<section class="rest"><h3><button type="button" class="rest-b" aria-expanded="false" aria-controls="rest">${rest.length<aNodes.length?'Другие даты':'Даты'}<small>${rest.length}</small>${CHEV}</button></h3><div class="fold" id="rest"><div><ul>${rest.map(n=>`<li><button type="button" class="dt" data-n="${n.i}">${full(n.date)}</button><span>${n.events.map(e=>esc(e.text)).join('. ')}</span></li>`).join('')}</ul></div></div></section>`);
}
const hits=ids=>ids.flatMap(i=>[...va.querySelectorAll(`[data-n~="${i}"]`)]);
function mark(ids,on){hits(ids).forEach(el=>el.classList.toggle('hi',on));}
const mention=ids=>ids.flatMap(i=>[...va.querySelectorAll(`${brief?'.short':'.full'} [data-n~="${i}"]`)])[0];
function toStrip(i,instant){
  const sc=va.querySelector('.strip-scroll'),li=va.querySelector(`.strip button[data-n="${i}"]`).parentElement;
  sc.scrollTo({left:li.offsetLeft-sc.clientWidth/2+60,behavior:instant||calm.matches?'auto':'smooth'});
}
/* видимая часть текста — между шапкой и лентой */
function unfold(on){const b=va.querySelector('.rest-b');b.setAttribute('aria-expanded',on);b.closest('.rest').classList.toggle('open',on);}
function reveal(el){
  const fresh=el.closest('.rest:not(.open)');if(fresh)unfold(true);
  const r=el.getBoundingClientRect(),top=document.querySelector('.top').offsetHeight+24,bot=va.querySelector('.strip').getBoundingClientRect().top-72;
  if(r.top<top||r.bottom>bot)A.scroll(scrollY+r.top-(top+bot)/2+r.height/2,!!fresh);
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
  const more=e.target.closest('.rest-b');if(more){unfold(more.getAttribute('aria-expanded')!=='true');return;}
  const b=e.target.closest('button[data-n]');if(b&&!(slid&&b.closest('.strip')))select(ids(b),b.closest('.strip')?'strip':'text');slid=false;});
va.addEventListener('pointerover',e=>{const b=e.target.closest('button[data-n]');if(b&&e.pointerType==='mouse')mark(ids(b),true);});
va.addEventListener('pointerout',e=>{const b=e.target.closest('button[data-n]');if(b)mark(ids(b),false);});
va.addEventListener('wheel',e=>{const sc=e.target.closest('.strip-scroll');if(!sc||Math.abs(e.deltaX)>Math.abs(e.deltaY)||sc.scrollWidth<=sc.clientWidth)return;e.preventDefault();sc.scrollLeft+=e.deltaY*(e.deltaMode===1?32:1);},{passive:false});
/* ленту вопроса можно тянуть мышью */
va.addEventListener('pointerdown',e=>{const sc=e.target.closest('.strip-scroll');slid=false;if(sc&&e.pointerType==='mouse'&&e.button===0)sd={sc,x:e.clientX,s:sc.scrollLeft};});
addEventListener('pointermove',e=>{if(!sd)return;const dx=e.clientX-sd.x;if(Math.abs(dx)>5)slid=true;if(slid)sd.sc.scrollLeft=sd.s-dx;});
addEventListener('pointerup',()=>{sd=null;});
/* пока луч летит, Esc отменяет открытие */
addEventListener('keydown',e=>{
  if(shot&&view==='q'&&e.key==='Escape'){location.hash='#/q';return;}
  if(view!=='a'||!$('search').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowLeft'&&curQ>1)location.hash='#/q/'+(curQ-1);
  else if(e.key==='ArrowRight'&&curQ<54)location.hash='#/q/'+(curQ+1);
  else if(e.key==='Escape'){if(picked.length)select(picked,'text');else location.hash='#/q';}
});

/* ---------- тесты ---------- */
const MODES={year:'Выбрать год',order:'Расставить по порядку',type:'Вписать дату'};
const cfg={sel:['all'],mode:'year',n:20,...store.get('cfg',{})};let run=null;
const wrong=()=>new Set(store.get('wrong',[]));
/* набор: одно задание на каждую дату ленты, без повторов */
const has=t=>t==='all'?()=>true:t==='main'?e=>e.l>=2:t==='wrong'?(w=>e=>w.has(e.id))(wrong()):t[0]==='p'?e=>e.period===+t.slice(1):e=>e.q.includes(+t.slice(1));
const pool=sel=>{const f=sel.map(has);return A.group(events.filter(e=>f.some(g=>g(e))));};
const solo=t=>t==='all'||t==='main'||t==='wrong';
/* 1, 2, 3, 7 → «1–3, 7» */
const spans=l=>{const o=[];for(const n of l.sort((a,b)=>a-b)){const p=o[o.length-1];p&&p[1]===n-1?p[1]=n:o.push([n,n]);}return o.map(([a,b])=>a===b?a:b===a+1?`${a}, ${b}`:`${a}–${b}`).join(', ');};
const scopeName=sel=>{
  if(sel.length===1){const t=sel[0],n=+t.slice(1);return{all:'Все даты',main:'Главные даты',wrong:'Мои ошибки'}[t]||(t[0]==='p'?`Этап ${n}: ${periods[n-1]}`:`Вопрос ${n}: ${questions[n-1]}`);}
  const of=k=>sel.filter(t=>t[0]===k).map(t=>+t.slice(1)),p=of('p'),q=of('q'),o=[];
  if(p.length)o.push((p.length>1?'этапы ':'этап ')+spans(p));if(q.length)o.push((q.length>1?'вопросы ':'вопрос ')+spans(q));
  const s=o.join(' и ');return s[0].toUpperCase()+s.slice(1);};
/* шаг ползунка растёт вместе с набором */
const stepOf=N=>N<=60?1:N<=150?5:10;
const exact=()=>cfg.sel.length===1&&cfg.sel[0][0]==='q';
const amount=N=>exact()?N:Math.min(N,cfg.n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const mask=t=>t.replace(/\b\d{1,2} (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)( \d{4})?( г\.)?/g,'…').replace(/\b(1\d|20)\d{2}([–-](\d{4}|\d{2}))?( гг?\.| года?)?/g,'…');
const y=e=>A.yr(e.date);
const key=e=>{const p=parts(e.date);return p[0]*10000+(p[1]||0)*100+(p[2]||0);};
const need=()=>cfg.mode==='order'?2:1;
const rounds=n=>n<6?1:Math.round(n/4);
const count=N=>{const n=amount(N),k=rounds(n);
  return n<need()?'Чтобы расставлять по порядку, нужно хотя бы две даты.':`${n===N?(N===1?'В наборе 1 дата':`Все ${dates(N)}`):`Случайный набор: ${dates(n)} из ${N}`}${cfg.mode==='order'?`, ${k} ${plural(k,'задание','задания','заданий')}`:''}. Каждая встретится один раз.`;};
function setup(anim=true){
  run=null;
  const w=pool(['wrong']).length;if(!w&&cfg.sel[0]==='wrong')cfg.sel=['all'];
  const opt=(v,t,n)=>`<button type="button" data-scope="${v}" aria-pressed="false"><i></i><span>${esc(t)}</span><small>${n??pool([v]).length}</small></button>`;
  const html=`<h2 class="ans-title">Проверка дат</h2>
    <div><p class="s-era" id="lab">Что проверять</p>
      <div class="pick"><button type="button" class="pick-b" data-pick aria-expanded="false" aria-labelledby="lab scope"><span id="scope">${esc(scopeName(cfg.sel))}</span>${CHEV}</button>
        <div class="fold"><div><div class="pick-in">${opt('all','Все даты')}${opt('main','Главные даты')}${w?opt('wrong','Мои ошибки',w):''}
          <button type="button" class="grp" data-grp="p1-7"><i></i><span>Этапы</span></button>${periods.map((p,i)=>opt('p'+(i+1),`${i+1}. ${p}`)).join('')}
          ${GROUPS.map(([name,a,b])=>`<button type="button" class="grp" data-grp="q${a}-${b}"><i></i><span>Вопросы ${a}–${b}: ${name}</span></button>${questions.slice(a-1,b).map((q,i)=>opt('q'+(a+i),`${a+i}. ${q}`)).join('')}`).join('')}</div></div></div></div>
      <div class="fold" id="amt"><div><div class="amount"><label class="s-era" for="rng">Сколько дат</label><output for="rng" id="num-n"></output><input type="range" id="rng" min="1"></div></div></div></div>
    <div><p class="s-era">Как проверять</p>
      <div class="modes seg">${Object.entries(MODES).map(([k,t])=>`<button type="button" data-mode="${k}" aria-pressed="${cfg.mode===k}">${t}</button>`).join('')}</div></div>
    <button type="button" class="btn solid" data-start>Начать</button>
    <p class="s-era" id="cnt"></p>`;
  if(!vt.firstChild)vt.innerHTML='<div class="test"></div>';
  const box=vt.firstChild,put=()=>{box.innerHTML=html;sync(true);};
  if(anim)swap(box,put,{x:-14,y:0});else put();
}
let N=0;
function sync(quiet){
  store.set('cfg',cfg);N=pool(cfg.sel).length;
  vt.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===cfg.mode));
  vt.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',cfg.sel.includes(b.dataset.scope)));
  vt.querySelectorAll('[data-grp]').forEach(b=>b.setAttribute('aria-pressed',grp(b).every(t=>cfg.sel.includes(t))));
  const on=!exact()&&N>1,rng=$('rng');
  /* раскрыть раньше любого измерения: иначе на готовой странице блок раскрывался бы заново */
  $('amt').classList.toggle('open',on);
  glider(vt.querySelector('.seg'));
  const put=quiet?(el,t)=>{el.textContent=t;}:say;put($('scope'),scopeName(cfg.sel));
  /* одна тема — всегда все её даты, ползунок не нужен */
  if(on){const st=stepOf(N);rng.max=Math.ceil(N/st);rng.value=Math.max(1,Math.min(N,cfg.n)===N?rng.max:Math.round(cfg.n/st));}
  amt(quiet);
}
function amt(quiet){
  const n=amount(N),rng=$('rng');
  $('num-n').innerHTML=`${n} <small>из ${N}, ${Math.max(1,Math.round(n/N*100))} %</small>`;
  rng.style.setProperty('--p',rng.max>1?(rng.value-1)/(rng.max-1)*100+'%':'100%');rng.setAttribute('aria-valuetext',`${n} из ${N}`);
  const c=$('cnt'),t=count(N);quiet?c.textContent=t:say(c,t);
  vt.querySelector('[data-start]').disabled=n<need();
}
vt.addEventListener('input',e=>{if(e.target.id!=='rng')return;
  const v=+e.target.value;cfg.n=v===+e.target.max?1e4:v*stepOf(N);store.set('cfg',cfg);amt(true);});
const grp=b=>{const [a,z]=b.dataset.grp.slice(1).split('-').map(Number);return Array.from({length:z-a+1},(_,i)=>b.dataset.grp[0]+(a+i));};
function choose(list){
  if(solo(list[0]))cfg.sel=list;
  else{const s=new Set(cfg.sel.filter(t=>!solo(t))),off=list.every(t=>s.has(t));list.forEach(t=>off?s.delete(t):s.add(t));cfg.sel=s.size?[...s]:['all'];}
  sync();
}
function picker(on){
  const p=vt.querySelector('.pick');if(!p||p.classList.contains('open')===on)return;
  p.classList.toggle('open',on);p.querySelector('.pick-b').setAttribute('aria-expanded',on);
  if(on){const l=p.querySelector('.pick-in'),s=l.querySelector('[data-scope][aria-pressed=true]');if(s)l.scrollTop=Math.max(0,s.offsetTop-l.clientHeight/2+20);}
}
function start(again){
  const all=pool(cfg.sel),set=again||shuffle([...all]).slice(0,amount(all.length));
  if(set.length<need())return;
  let queue=set;
  if(cfg.mode==='order'){const k=rounds(set.length);queue=Array.from({length:k},(_,i)=>set.filter((_,j)=>j%k===i));}
  run={queue:[...queue],total:queue.length,done:0,first:0,missed:[],all};
  /* шапка с полосой живёт весь тест, меняется только задание */
  const mine=run;swap(vt.firstChild,()=>{if(run!==mine)return;vt.firstChild.innerHTML=`<div><div class="test-top"><button type="button" class="back" data-setup>← Настройки</button><span class="s-era" id="num"></span></div><div class="bar"><b></b></div></div><div class="step"></div>`;question(true);if(scrollY>0)scrollTo(0,0);},{x:14,y:0});
}
const progress=()=>{vt.querySelector('.bar b').style.transform=`scaleX(${run.done/run.total})`;};
const id=n=>n.events[0].id,span=n=>n.date.includes('/');
/* самое важное событие даты идёт первым */
const texts=n=>[...n.events].sort((a,b)=>b.l-a.l).map(e=>e.text);
const ask=n=>`<div class="prompt">${span(n)?'<small>Нужен год начала</small>':''}${texts(n).slice(0,3).map(t=>`<p>${esc(mask(t))}</p>`).join('')}</div>`;
function question(first){
  const item=run.queue[0],step=vt.querySelector('.step');
  if(!item){finish();return;}
  let html;run.picked=[];
  if(cfg.mode==='order'){
    html=`<p class="s-era">Нажимайте от самого раннего к самому позднему</p><div class="opts col" data-each>${shuffle([...item]).map(n=>`<button type="button" data-ord="${id(n)}"><i></i><span>${esc(mask(texts(n)[0]))}</span></button>`).join('')}</div>`;
  }else if(cfg.mode==='year'){
    const s=new Set([y(item)]);
    for(const v of shuffle([...new Set(run.all.map(y).filter(v=>Math.abs(v-y(item))<=15))])){if(s.size>3)break;s.add(v);}
    for(let d=1;s.size<4;d++){s.add(y(item)-d);if(s.size<4&&y(item)+d<=2026)s.add(y(item)+d);}
    html=`${ask(item)}<div class="opts" data-each>${[...s].sort((a,b)=>a-b).map(v=>`<button type="button" data-year="${v}">${v}</button>`).join('')}</div>`;
  }else{
    html=`${ask(item)}<form class="type"><input name="a" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${span(item)?'Год':'Год или дата: 27.12.1991'}" aria-label="Ваш ответ"><button class="btn solid">Ответить</button></form>`;
  }
  const mine=run,put=()=>{if(run!==mine)return;step.innerHTML=html+'<div class="verdict" aria-live="polite"><div></div></div>';run.answered=false;
    say($('num'),`${run.done+1} из ${run.total}`);step.querySelector('input')?.focus({preventScroll:true});};
  if(first)put();else{swap(step,put,{x:14,y:0});if(scrollY>0)A.scroll(0);}
}
function finish(){
  const n=run.first,t=run.total,miss=run.missed,k=miss.length;
  swap(vt.firstChild,()=>{
    vt.firstChild.innerHTML=`<p class="s-era">${esc(scopeName(cfg.sel))}</p><h2 class="big"><span id="score">${calm.matches?n:0}</span> из ${t}</h2>
      <div class="modes">${k?`<button type="button" class="btn solid" data-again>Повторить ошибки: ${k}</button>`:''}<button type="button" class="btn${k?'':' solid'}" data-start>${amount(N)<N?'Другие даты набора':'Ещё раз'}</button><button type="button" class="btn" data-setup>Настройки</button></div>`;
    if(!calm.matches&&n){const el=$('score'),t0=performance.now()+120;const f=now=>{const k=Math.min(1,Math.max(0,(now-t0)/600));el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1&&el.isConnected)requestAnimationFrame(f);};requestAnimationFrame(f);}
  },{x:14,y:0});
}
function answer(ok){
  run.answered=true;run.done++;
  const item=run.queue.shift(),list=[].concat(item),w=wrong();
  list.flatMap(n=>n.events).forEach(e=>ok?w.delete(e.id):w.add(e.id));
  if(ok)run.first++;else run.missed.push(...list);
  store.set('wrong',[...w]);progress();
  const v=vt.querySelector('.verdict'),order=cfg.mode==='order';
  /* ссылка ведёт в вопрос из выбранных тем */
  const q=order?0:item.events[0].q.find(q=>cfg.sel.includes('q'+q))||item.events[0].q[0];
  v.firstChild.innerHTML=`<p class="res"><b>${ok?'Верно':order?'Неверно. Правильный порядок — выше':'Неверно'}</b></p>${order?'':`<p><b>${full(item.date)}</b> — ${texts(item).map(esc).join('. ')}</p>`}
    <div class="modes"><button type="button" class="btn solid" data-next>${run.queue.length?'Дальше':'Результат'}</button>${q?`<a class="btn" href="#/q/${q}/${id(item)}">Ответ на вопрос ${q}</a>`:''}</div>`;
  vt.querySelectorAll('.opts button,.type input,.type .btn').forEach(b=>b.disabled=true);
  void v.offsetWidth;v.classList.add('open');
  const next=vt.querySelector('[data-next]');next.focus({preventScroll:true});
  setTimeout(()=>{if(!next.isConnected)return;const r=next.getBoundingClientRect(),h=window.visualViewport?.height||innerHeight;if(r.bottom>h-16)A.scroll(scrollY+r.bottom-h+24);},calm.matches?0:420);
}
const nudge=el=>{if(!calm.matches)el.animate([{transform:'none'},{transform:'translateX(-4px)'},{transform:'translateX(3px)'},{transform:'none'}],{duration:260,easing:'ease-out'});};
/* варианты сами переезжают в правильный порядок и показывают даты */
function settle(sorted,right){
  const box=vt.querySelector('.opts.col'),els=sorted.map(n=>box.querySelector(`[data-ord="${id(n)}"]`)),was=els.map(el=>el.getBoundingClientRect().top);
  els.forEach((el,i)=>{el.classList.toggle('good',right[i]);el.classList.toggle('miss',!right[i]);
    const s=el.querySelector('span');s.innerHTML=`<b>${full(sorted[i].date)}</b>${esc(texts(sorted[i])[0])}`;box.append(el);});
  if(!calm.matches)els.forEach((el,i)=>{const d=was[i]-el.getBoundingClientRect().top;el.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:560,easing:A.EASE,delay:i*30,fill:'backwards'});
    move(el.querySelector('b'),{opacity:0,transform:'translateY(6px)'},{delay:220+i*40});});
}
vt.addEventListener('click',e=>{
  const t=e.target.closest('button');
  if(!e.target.closest('.pick,.amount'))picker(false);
  if(!t||t.disabled)return;
  const d=t.dataset;
  if('pick' in d)picker(!t.closest('.pick').classList.contains('open'));
  else if(d.scope)choose([d.scope]);
  else if(d.grp)choose(grp(t));
  else if('again' in d){const m=run.missed;if(cfg.mode==='order'&&m.length<2)return;start(m);}
  else if(d.mode){cfg.mode=d.mode;sync();}
  else if('start' in d)start();
  else if('setup' in d)setup();
  else if('next' in d){t.disabled=true;question();}
  else if(d.year&&!run.answered){const it=run.queue[0],ok=+d.year===y(it);t.classList.add(ok?'good':'bad');if(!ok)nudge(t);
    vt.querySelector(`[data-year="${y(it)}"]`).classList.add('good');answer(ok);}
  else if(d.ord&&!run.answered){
    const g=run.queue[0],p=run.picked,had=p.findIndex(n=>id(n)===d.ord);
    /* повторное нажатие снимает выбор */
    if(had>=0)p.splice(had,1);else p.push(g.find(n=>id(n)===d.ord));
    vt.querySelectorAll('[data-ord]').forEach(b=>{const k=p.findIndex(n=>id(n)===b.dataset.ord),i=b.querySelector('i'),v=k<0?'':String(k+1);b.classList.toggle('good',k>=0);
      if(i.textContent!==v){i.textContent=v;if(v&&!calm.matches)i.animate([{transform:'scale(.6)'},{transform:'none'}],{duration:320,easing:A.EASE});}});
    if(p.length===g.length){const s=[...g].sort((a,b)=>key(a)-key(b));
      const even=(a,b)=>key(a)===key(b)||(parts(a.date)[0]===parts(b.date)[0]&&(!parts(a.date)[1]||!parts(b.date)[1]));
      const right=s.map((e,i)=>even(p[i],e)),ok=right.every(Boolean);run.answered=true;
      settle(s,right);answer(ok);}
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!vt.hidden&&vt.querySelector('.pick.open')){picker(false);vt.querySelector('.pick-b').focus();}});
vt.addEventListener('submit',e=>{
  e.preventDefault();if(run.answered)return;
  const it=run.queue[0],f=e.target.a,v=f.value.trim();if(!v){nudge(f);return;}
  const n=(v.match(/\d+/g)||[]).map(Number),p=parts(it.date);
  let ok=false;
  if(n.length===1||span(it))ok=n[0]===p[0];
  else if(n.length===2)ok=n[1]===p[0]&&n[0]===p[1];
  else if(n.length===3)ok=n[2]===p[0]&&n[1]===p[1]&&n[0]===p[2];
  f.classList.add(ok?'good':'bad');if(!ok)nudge(f);
  answer(ok);
});

/* ---------- переходы ---------- */
const ORDER={line:0,q:1,a:1,test:2},NAMES={line:'Лента',q:'Вопросы',a:'Вопросы',test:'Тест'};
const brand=$('brand');
let view='line',booted=false;
/* вкладка откликается сразу, не дожидаясь страницы */
let dest='line';
function nav(v,h,still){
  const was=dest;dest=A.dest=v;
  const now=v==='line'?A.line.caption(h[0]==='e'?h[1]:null):v==='a'?`${+h[1]} из 54`:v==='q'?groupOf(wheel?wheel.at+1:store.get('q',1)):'Проверка дат';
  A.caption(NAMES[v],now,still?0:way||Math.sign(ORDER[v]-ORDER[was])||(v==='a'&&was==='a'?Math.sign(h[1]-curQ):v==='q'?-1:1)||1);
  brand.setAttribute('aria-label',`Внешняя политика Беларуси. Раздел: ${NAMES[v]}. Открыть следующий`);
}
const idle=window.requestIdleCallback||(f=>setTimeout(f,700));let idling=0;
/* колесо, которое ещё гаснет поверх открытого ответа */
let shot=null,ghost=null,homing=null,spark=null;const unit=v=>v<0?0:v>1?1:v;
const bury=()=>{if(!ghost)return;const g=ghost;ghost=null;g.cancel();vq.classList.remove('leaving');shot?.an.clear();shot=null;vq.hidden=view!=='q';};
function show(v){
  homing?.end();bury();spark?.end();spark=null;
  if(v===view)return;
  if(view==='line')A.line.leave();
  if(view==='q')wheel.stop();
  view=v;document.body.dataset.view=v;prepare();
  $('v-line').hidden=v!=='line';vq.hidden=v!=='q';va.hidden=v!=='a';vt.hidden=v!=='test';
  if(v==='line')A.line.back();
}
function apply(h){
  if(h[0]==='q'&&+h[1]>=1&&+h[1]<=54){
    show('a');renderAnswer(+h[1]);scrollTo(0,0);
    const n=h[2]&&aNodes.find(n=>n.events.some(e=>e.id===h[2]));if(n)select([n.i],'link');
  }else if(h[0]==='q'){const from=view==='a'?curQ:0;renderWheel();show('q');wheel.fit();if(from)wheel.set(from-1);scrollTo(0,0);}
  else if(h[0]==='test'){
    show('test');scrollTo(0,0);
    if(h[1]){cfg.sel=[h[1]];setup(false);try{history.replaceState(null,'','#/test');}catch{}}
    else if(!run)setup(false);
    const seg=vt.querySelector('.seg');if(seg)glider(seg);
  }else{const here=view==='line';show('line');A.line.show(h[0]==='e'?h[1]:null,here);}
}
/* страница собирается от верхнего края к нижнему; движется только то, что видно */
function arrive(to,x,y){
  if(to==='q'){wheel.enter(y<0||x<0?-1:1);return;}
  const root={a:va,test:vt}[to];if(!root)return;
  const h=innerHeight,w=innerWidth;
  const els=[...root.querySelectorAll(to==='a'?'.back,.ans>.s-era,.ans-title,.full h3,.full p,.full li':'.test>*')];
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
  const h=innerHeight,w=innerWidth,line=va.querySelector('.strip-line'),lr=line.getBoundingClientRect(),y=lr.top,L=lr.width,T=600,cross=.34;
  /* разряд рвётся во всю ширину экрана, падает вниз и, теряя силу, выпрямляется в линию дат */
  const a1=Math.min(w,lr.right);line.animate([{opacity:0},{opacity:0,offset:.86},{opacity:1}],{duration:T});
  spark=Bolt.run({y:s.y-75,h:150,ms:T,draw(q,pen){
    const e=unit(q/cross),o=1-(1-e)**3,f=unit((q-cross)/(.9-cross)),d=f*f*(3-2*f),yy=s.y+(line.getBoundingClientRect().top+.5-s.y)*d;
    pen.move(yy-75);pen.line(s.x0*(1-o),s.x1+(a1-s.x1)*o,yy,{amp:(5+7*e)*(1-d),o:1-unit((q-.86)/.14),k:1.2*(1-d*.5),pin:e<1||d>.9});
  }});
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
  /* линия дат снова заряжается, стягивается к номеру и уходит в имя раздела */
  const a0=Math.max(0,lr.left),b0=Math.max(a0,Math.min(w,lr.right)),ray=Bolt.run({y:lr.top-75,h:150,ms:430,draw(q,pen){
    const e=unit(q/.74),d=e*e*(3-2*e),z=unit((q-.74)/.26),yy=lr.top+(s.y-lr.top)*d;
    pen.move(yy-75);pen.line(a0+(s.x0-a0)*d,(b0+(s.x1-b0)*d)*(1-z)+s.x0*z,yy,{amp:8*Math.sin(Math.PI*Math.min(1,e*.8+.05)),o:.5+.5*unit(e*3),k:1.2,dir:-1});
  }});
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
const place=h=>h[0]==='q'?(+h[1]>=1&&+h[1]<=54?'a':'q'):h[0]==='test'?'test':'line';
function route(){
  const h=location.hash.slice(2).split('/'),to=place(h),same=to===view&&to!=='a',first=!booted,still=first||calm.matches||swiped;
  if(first&&to==='line'&&h[0]!=='e')A.line.boot();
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
const spare=e=>wide.matches&&e.button===0&&!e.target.closest('a,button,.wh-row,input,textarea,label,.panel,.rail,.search,.strip li')&&!onText(e.target,e.clientX,e.clientY);
let sought=0;
addEventListener('pointerdown',e=>{if(document.body.classList.contains('seeking'))sought=e.timeStamp;},{capture:true,passive:true});
addEventListener('mousedown',e=>{if(e.detail>1&&spare(e))e.preventDefault();});
addEventListener('dblclick',e=>{if(spare(e)&&e.timeStamp-sought>700)step(e.clientX<innerWidth/2?-1:1);});
/* ---------- смахивание на телефоне ----------
   влево — следующий раздел, вправо — предыдущий, по кругу. Вслед за пальцем по экрану идёт мягкая волна:
   страница перед ней размывается и исчезает, а за ней уже открывается новая — со своей собственной анимацией */
/* соседние разделы готовятся заранее, в свободную минуту: переход не ждёт раскладки */
function prepare(){if(wide.matches||idling)return;idling=1;setTimeout(()=>idle(()=>{idling=0;if(sw||going)return prepare();if(view!=='line')A.line.ready();if(view!=='q')renderWheel();if(view!=='test'&&!run&&!vt.firstChild)setup(false);}),500);}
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
  if(wide.matches||e.touches.length!==1||going&&!wave||!$('search').hidden||t.clientX<22||t.clientX>innerWidth-22||e.target.closest('.rail,.strip,input'))return;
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

const refit=()=>{const s=vt.querySelector('.seg');if(s)glider(s);};
addEventListener('resize',refit);document.fonts?.ready.then(refit);
route();
})();
