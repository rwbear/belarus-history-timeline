(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,SHORT,RANGE,plural,label,one}=A;
const stage=$('stage'),track=$('track');
const nodes=A.group(events);
const count=p=>events.filter(e=>e.period===p).length;

let html='',x=48,lastY=null,lastP=0,side=0;const periodX=[];
for(const n of nodes){
  if(n.period!==lastP){
    if(lastP)x+=120;
    const c=count(n.period);periodX[n.period-1]=x;
    html+=`<li class="period" style="--x:${x}px" data-x="${x}" id="p${n.period}"><div><small>Этап ${n.period} из 7</small><h2>${esc(periods[n.period-1])}</h2><p>${RANGE[n.period-1]}, ${c} ${plural(c,'событие','события','событий')}</p></div></li>`;
    x+=330;lastP=n.period;lastY=null;
  }
  if(n.year!==lastY){if(lastY!==null)x+=64;html+=`<li class="year" style="--x:${x-44}px" data-x="${x-44}" aria-label="${n.year} год">${n.year}</li>`;lastY=n.year;}
  const c=n.events.length;
  const more=c>1?`<span class="m">ещё ${c-1} ${plural(c-1,'событие','события','событий')}</span>`:'';
  html+=`<li class="node ${side?'down':'up'}" style="--x:${x}px" data-x="${x}" data-i="${n.i}" data-d="${label(n.date)}"><button type="button" aria-expanded="false"><span class="d">${label(n.date)}</span><span class="x">${esc(n.events[0].text)}</span>${more}</button><span class="dot" aria-hidden="true"></span></li>`;
  n.x=x;side^=1;x+=118;
}
track.innerHTML=html;
const width=x+320;
track.style.setProperty('--w',width+'px');
const items=[...track.children];
const years=items.filter(e=>e.classList.contains('year')),pin=$('pin');
const els=items.filter(e=>e.classList.contains('node'));
const periodEls=periods.map((_,i)=>$('p'+(i+1)));
els.forEach((el,i)=>nodes[i].el=el);

/* этапы внизу */
const rail=$('rail');
rail.innerHTML=periods.map((p,i)=>`<button type="button" data-p="${i}" title="${esc(p)}" aria-label="Этап ${i+1}: ${esc(p)}"><i><b></b></i><span></span></button>`).join('');
const railB=[...rail.children];
const railLabels=()=>railB.forEach((b,i)=>b.querySelector('span').textContent=wide.matches?SHORT[i]:i+1);
railLabels();

/* адрес уже сменился, а лента ещё уходит: её нажатия больше не считаются */
const here=()=>!/^#\/(q|test)/.test(location.hash);

/* прокрутка */
let anim=0;
const pos=()=>wide.matches?stage.scrollLeft:scrollY;
const setPos=v=>wide.matches?(stage.scrollLeft=v):scrollTo(0,v);
const maxPos=()=>wide.matches?stage.scrollWidth-stage.clientWidth:document.documentElement.scrollHeight-innerHeight;
function stop(){cancelAnimationFrame(anim);anim=0;}
function glide(to){
  stop();to=Math.max(0,to);
  if(calm.matches){setPos(to);return;}
  const span=(wide.matches?stage.clientWidth:innerHeight)*1.1;
  let from=pos();if(Math.abs(to-from)>span){from=to-Math.sign(to-from)*span;setPos(from);}
  const t0=performance.now(),dur=460;
  const step=t=>{const k=Math.min(1,(t-t0)/dur);setPos(from+(to-from)*(1-Math.pow(1-k,4)));anim=k<1?requestAnimationFrame(step):0;};
  anim=requestAnimationFrame(step);
}
['wheel','touchstart','pointerdown'].forEach(ev=>addEventListener(ev,stop,{passive:true}));
function goPeriod(i){
  if(wide.matches)glide(periodX[i]-48);else glide(scrollY+periodEls[i].getBoundingClientRect().top-topH());
}
const topH=()=>document.querySelector('.top').offsetHeight;
rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&here()){close();goPeriod(+b.dataset.p);}});

/* ---------- рост от линии ----------
   Даты вырастают из линии у одного края экрана и уходят в неё у другого.
   Здесь только решается, какие даты сейчас «выросли»: само движение ведут переходы CSS
   (transform и opacity), поэтому оно не зависит от занятости страницы.
   Координаты посчитаны заранее, при прокрутке страница ничего не измеряет. */
const main=$('v-line'),axis=$('axis'),N=items.length;
const P=new Float64Array(N),E=new Float64Array(N),KEEP={period:160,year:10,node:-16};
const kind=items.map(e=>e.classList[0]);
items.forEach((el,k)=>{if(el.dataset.i)nodes[+el.dataset.i].k=k;});
const yearK=years.map(e=>items.indexOf(e)),periodK=periodEls.map(e=>items.indexOf(e));
const first=periods.map((_,i)=>nodes.findIndex(n=>n.period===i+1)),size=periods.map((_,i)=>nodes.filter(n=>n.period===i+1).length);
let live=false,dirty=true,lo0=0,hi0=-1,lastP2=0,lastT=0,gap=0,wideNow=true,len=0,head=0,dT=0;
function measure(){
  dirty=false;wideNow=wide.matches;head=topH();
  if(wideNow){len=stage.clientWidth;items.forEach((el,k)=>{P[k]=+el.dataset.x;E[k]=P[k]+KEEP[kind[k]];});}
  else{const base=track.getBoundingClientRect().top+scrollY;items.forEach((el,k)=>{P[k]=base+el.offsetTop;E[k]=P[k]+el.offsetHeight;});}
}
const off=k=>wideNow&&cur&&k>cur.k?gap:0;
const firstAfter=v=>{let a=0,b=N;while(a<b){const m=(a+b)>>1;if(E[m]+off(m)>v)b=m;else a=m+1;}return a;};
const lastBefore=v=>{let a=-1,b=N-1;while(a<b){const m=(a+b+1)>>1;if(P[m]+off(m)<v)a=m;else b=m-1;}return a;};
const edges=p=>wideNow?[p+24,p+len-130]:[p+head+44,p+innerHeight-100];
/* свёрнутое состояние есть только у дат рядом с экраном: остальные браузеру ничего не стоят.
   При раскрытой дате сдвигаются тоже только они */
let n0=0,n1=-1;
const shift=k=>{const t=wideNow&&cur&&k>cur.k?gap+'px 0':'',s=items[k].style;if(s.translate!==t)s.translate=t;};
function near(a,b){
  for(let k=n0;k<=n1;k++)if(k<a||k>b){items[k].classList.remove('near','slide');items[k].style.translate='';}
  for(let k=a;k<=b;k++)if(k<n0||k>n1){items[k].classList.add('near');if(gap)shift(k);}
  n0=a;n1=b;
}
const around=(p,a,b)=>{const m=(wideNow?len:innerHeight)*1.5;
  /* окно двигается рывками, а не на каждом кадре */
  if(n1<0||n0>a||n1<b||(n0>0&&E[n0]+off(n0)>p-m*.5)||(n1<N-1&&P[n1]+off(n1)<p+m*1.1)||n1-n0>(b-a+8)*7)near(Math.min(a,firstAfter(p-m)),Math.max(b,lastBefore(p+m*1.67)));};
function put(a,b){
  for(let k=lo0;k<=hi0;k++)if(k<a||k>b){items[k].classList.remove('in');items[k].style.removeProperty('--d');}
  for(let k=a;k<=b;k++)if(k<lo0||k>hi0)items[k].classList.add('in');
  lo0=a;hi0=b;
}
function grow(p){
  const now=performance.now(),dt=now-lastT,by=p-lastP2,v=dt>0&&dt<120?Math.abs(by)/dt:0;
  lastT=now;lastP2=p;
  /* чем быстрее листают, тем раньше растут даты: пустых мест не видно */
  const lead=Math.min(wideNow?len:innerHeight*1.5,v*180),[L,R]=edges(p);
  let a=firstAfter(L-(by<0?lead:0)),b=lastBefore(R+(by>0?lead:0));
  if(by>0&&hi0>=a)b=Math.max(b,hi0);
  if(by<0&&hi0>=0&&lo0<=b)a=Math.min(a,lo0);
  around(p,a,b);put(a,b);
}
/* кривая рисования линии и обратная к ней: дата растёт, когда до неё дошла линия */
const DRAW=1000,bez=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
const reach=y=>{let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;if(bez(m,.1,1)<y)a=m;else b=m;}return bez(a,.45,.25);};
const calmDelays=()=>{clearTimeout(dT);dT=0;for(let k=lo0;k<=hi0;k++)items[k].style.removeProperty('--d');};
function enter(quick){
  live=true;main.classList.remove('away');
  if(dirty||wideNow!==wide.matches)measure();
  const p=pos(),[L,R]=edges(p),a=firstAfter(L),b=lastBefore(R),span=wideNow?len:innerHeight;
  lastP2=p;lastT=performance.now();
  main.classList.add('set');around(p,a,b);axis.classList.add('bare');rail.classList.add('bare');void axis.offsetWidth;
  if(!quick&&!calm.matches){
    for(let k=a;k<=b;k++){const f=Math.min(1,Math.max(0,(P[k]+off(k)-p)/span));items[k].style.setProperty('--d',Math.round(DRAW*reach(f))+'ms');}
    clearTimeout(dT);dT=setTimeout(calmDelays,DRAW+100);
  }
  main.classList.remove('set');axis.classList.remove('bare');rail.classList.remove('bare');put(a,b);
}
/* уход: даты прячутся в линию, линия стирается вслед за ними */
function out(){
  clearTimeout(dT);dT=0;const p=pos(),span=wideNow?len:innerHeight;
  for(let k=lo0;k<=hi0;k++)items[k].style.setProperty('--d',Math.round(80*Math.min(1,Math.max(0,(P[k]+off(k)-p)/span)))+'ms');
  main.classList.add('away');return 270;
}
function stay(){calmDelays();main.classList.remove('away');}
new ResizeObserver(()=>{dirty=true;if(live)queue();}).observe(track);

/* где мы */
let queued=false,nowText='',railAt='',seenI=0;
function update(){
  queued=false;
  if(document.body.dataset.view!=='line')return;
  if(dirty||wideNow!==wide.matches)measure();
  const W=wideNow,p=pos(),mark=p+(W?len:innerHeight)*.35;
  if(live)grow(p);
  let k;
  if(cur&&W)k=cur.i;
  else{let lo=0,hi=nodes.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[nodes[m].k]<=mark)lo=m;else hi=m-1;}k=lo;}
  if(!W){
    /* один закреплённый год вместо двухсот */
    const line=p+head+4;let a=-1,b=years.length-1;
    while(a<b){const m=(a+b+1)>>1;if(P[yearK[m]]<=line)a=m;else b=m-1;}
    const t=a<0?'':years[a].textContent;if(pin.textContent!==t)pin.textContent=t;
    let h=0;periodK.forEach((q,i)=>{if(P[q]<=mark)h=i+1;});
    if(h>nodes[k].period)k=first[h-1];
  }
  seenI=p>4?k:-1;
  const n=nodes[k],at=n.period-1,end=at===periods.length-1&&!cur&&p>=maxPos()-2;
  const text=`${n.year} · ${SHORT[at]}`;if(text!==nowText||$('now').textContent!==text)$('now').textContent=nowText=text;
  const fill=end?1:(k-first[at]+1)/size[at];
  if(railAt!==at+'/'+fill){railAt=at+'/'+fill;railB.forEach((b,i)=>{b.classList.toggle('on',i===at);b.firstChild.firstChild.style.transform=`scaleX(${i<at?1:i>at?0:fill})`;});}
}
const queue=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
addEventListener('scroll',queue,{passive:true});stage.addEventListener('scroll',queue,{passive:true});

/* колесо и перетаскивание */
let target=null,wr=0;
stage.addEventListener('wheel',e=>{
  if(!wide.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const box=e.target.closest('.panel-in');
  if(box&&box.scrollHeight>box.clientHeight+1)return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?32:1);
  target=Math.max(0,Math.min(maxPos(),(target??stage.scrollLeft)+d*1.25));
  if(calm.matches){stage.scrollLeft=target;target=null;return;}
  if(!wr){const f=()=>{if(target===null){wr=0;return;}const c=stage.scrollLeft,diff=target-c;
    if(Math.abs(diff)<1.5){stage.scrollLeft=target;target=null;wr=0;return;}
    stage.scrollLeft=c+Math.sign(diff)*Math.max(1,Math.abs(diff)*.22);wr=requestAnimationFrame(f);};wr=requestAnimationFrame(f);}
},{passive:false});
let drag=null,dragged=false;
stage.addEventListener('pointerdown',e=>{dragged=false;if(wide.matches&&e.pointerType==='mouse'&&e.button===0&&!e.target.closest('.panel')){drag={x:e.clientX,s:stage.scrollLeft};target=null;}});
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5){dragged=true;stage.classList.add('drag');}if(dragged)stage.scrollLeft=drag.s-dx;});
addEventListener('pointerup',()=>{drag=null;stage.classList.remove('drag');});

/* раскрытие даты прямо в ленте */
let cur=null,panel=null;
function content(n){
  const long=n.date.includes('/')?label(n.date):one(n.date,true);
  const ex=A.excerpts(n),qs=[...new Set(n.events.flatMap(e=>e.q))];
  const at='/'+n.events[0].id;
  return `<div class="panel-in"><div class="panel-head"><p class="s-era">${esc(periods[n.period-1])}</p><h2 class="s-date">${long}</h2></div>
    <div class="cols"><div>${n.events.map(e=>`<article class="ev"><p>${esc(e.text)}</p>${e.note?`<p class="note">${esc(e.note)}</p>`:''}</article>`).join('')}
      ${ex.length?`<h3>Из ответа</h3>${ex.map(f=>`<a class="quote" href="#/q/${f.q}${at}">${esc(f.text)}<small>Вопрос ${f.q}</small></a>`).join('')}`:''}</div>
    <div><h3>${qs.length>1?'Входит в вопросы':'Входит в вопрос'}</h3>${qs.map(q=>`<a class="ask" href="#/q/${q}${at}"><strong>Вопрос ${q}</strong><span>${esc(questions[q-1])}</span></a>`).join('')}</div></div></div>`;
}
function part(from,by){
  gap=from===null?0:by;calmDelays();
  for(let k=n0;k<=n1;k++){items[k].classList.add('slide');shift(k);}
}
/* телефон: место под панель появляется сразу, а даты ниже съезжают к нему одним движением */
function unroll(k,p,on){
  if(calm.matches)return null;
  const h=p.offsetHeight,o={duration:on?460:360,easing:A.EASE};
  for(let i=k+1;i<=n1;i++)items[i].animate([{translate:`0 ${on?-h:h}px`},{translate:'0 0'}],o);
  const a=[{clipPath:'inset(0 0 100% 0)',opacity:0},{clipPath:'inset(0 0 0 0)',opacity:1}];
  return p.animate(on?a:a.reverse(),{...o,fill:on?'none':'forwards'});
}
function open(i,instant){
  const n=nodes[i];if(!n)return;
  const same=cur===n,prevTop=n.el.getBoundingClientRect().top;
  if(cur){cur.el.classList.remove('sel');cur.el.firstElementChild.setAttribute('aria-expanded','false');}
  if(panel){panel.remove();panel=null;}
  cur=n;n.el.classList.add('sel');n.el.firstElementChild.setAttribute('aria-expanded','true');
  panel=document.createElement(wide.matches?'li':'div');
  panel.className='panel';panel.innerHTML=content(n);
  if(wide.matches){
    const W=Math.min(760,stage.clientWidth-64);
    panel.style.cssText=`left:${n.x-28}px;width:${W}px;max-height:${stage.clientHeight-124}px`;
    track.appendChild(panel);
    stage.classList.add('opened');
    part(n.x,W-70);
    track.style.width=(width+W)+'px';
    void panel.offsetWidth;panel.classList.add('open');
    (instant?setPos:glide)(n.x-28-(stage.clientWidth-W)/2);
  }else{
    n.el.appendChild(panel);
    /* закрытая выше панель не должна сдвигать экран */
    if(!instant)scrollBy(0,n.el.getBoundingClientRect().top-prevTop);
    if(!instant&&!same)unroll(n.k,panel,1);
    (instant?setPos:glide)(scrollY+n.el.getBoundingClientRect().top-topH()-36);
  }
  try{history.replaceState(null,'','#/e/'+n.events[0].id);}catch{}
  queue();
}
function close(){
  if(!cur)return;
  const el=cur.el,p=panel;
  el.classList.remove('sel');el.firstElementChild.setAttribute('aria-expanded','false');
  cur=null;panel=null;
  stage.classList.remove('opened');part(null);track.style.width='';
  p.classList.remove('open');
  if(p.tagName==='DIV'){
    const a=here()&&document.body.dataset.view==='line'?unroll(items.indexOf(el),p,0):null;
    if(a){p.style.cssText=`position:absolute;left:0;right:0;top:${p.offsetTop}px;pointer-events:none`;a.onfinish=()=>p.remove();}else p.remove();
  }else setTimeout(()=>p.remove(),calm.matches?0:300);
  el.firstElementChild.focus({preventScroll:true});
  try{history.replaceState(null,'',location.pathname+location.search+'#/');}catch{}
  queue();
}
track.addEventListener('click',e=>{
  if(!here())return;
  if(e.target.closest('.panel-head')){close();return;}
  if(e.target.closest('.panel'))return;
  const li=e.target.closest('.node');if(!li||dragged){dragged=false;return;}
  const i=+li.dataset.i;cur&&cur.i===i?close():open(i);
});

/* щелчок по пустому месту сворачивает дату */
stage.addEventListener('click',e=>{if(cur&&here()&&wide.matches&&!dragged&&!e.target.closest('.node,.panel'))close();});

/* поиск */
const box=$('search'),input=$('q'),list=$('results'),hint=$('hint');
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const STEMS=['янв','фев','мар','апр','ма[йя]','июн','июл','авг','сен','окт','ноя','дек'];
function parse(q){
  q=norm(q).trim().replace(/\s*(года|год|г\.?)$/,'');let m;
  if(m=q.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{3,4})$/))return{d:+m[1],m:+m[2],y:+m[3]};
  if(m=q.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/))return{y:+m[1],m:+m[2],d:m[3]?+m[3]:0};
  if(m=q.match(/^(\d{1,2})[./](\d{3,4})$/))return{m:+m[1],y:+m[2]};
  if(m=q.match(/^(\d{3,4})$/))return{y:+m[1]};
  if(m=q.match(/^(?:(\d{1,2})\s+)?([а-я]+)(?:\s+(\d{3,4}))?$/)){const i=STEMS.findIndex(s=>new RegExp('^'+s+'[а-я]{0,5}$').test(m[2]));
    if(i>=0)return{d:m[1]?+m[1]:0,m:i+1,y:m[3]?+m[3]:0};}
  return null;
}
const match=(n,w)=>{const [a,b]=n.date.split('/');const p=a.split('-').map(Number);
  if(b)return !!w.y&&!w.m&&w.y>=p[0]&&w.y<=A.yr(b);
  return(!w.y||p[0]===w.y)&&(!w.m||p[1]===w.m)&&(!w.d||p[2]===w.d);};
let res=[],at=0;
function find(){
  const q=input.value.trim();res=[];at=0;let note='';
  if(q){
    const w=parse(q);
    if(w){
      nodes.filter(n=>match(n,w)).sort((a,b)=>a.date.includes('/')-b.date.includes('/')).forEach(n=>n.events.forEach(e=>res.push({n,e})));
      if(!res.length&&w.y){
        const t=w.y+((w.m||6)-1)/12+(w.d||15)/372;
        const key=n=>{const p=n.date.split('/')[0].split('-').map(Number);return p[0]+((p[1]||6)-1)/12+(p[2]||15)/372;};
        [...nodes].sort((a,b)=>Math.abs(key(a)-t)-Math.abs(key(b)-t)).slice(0,5).forEach(n=>res.push({n,e:n.events[0]}));
        note='Точной даты нет в ленте. Ближайшие:';
      }
    }else{
      const words=norm(q).split(/\s+/);
      nodes.forEach(n=>n.events.forEach(e=>{const t=norm(e.text+' '+e.note);if(words.every(s=>t.includes(s)))res.push({n,e});}));
    }
    if(!note)note=res.length?`Найдено: ${res.length}${res.length>80?', показаны первые 80':''}`:'Ничего не найдено. Попробуйте год, дату вида 27.12.1991 или слово.';
  }else note='Год, месяц, точная дата или слово из события';
  hint.textContent=note;
  list.innerHTML=res.slice(0,80).map((r,i)=>`<li><button type="button" data-k="${i}" class="${i?'':'cur'}"><b>${r.n.date.includes('/')?label(r.n.date):one(r.n.date,true)}</b><span>${esc(r.e.text)}</span></button></li>`).join('');
  list.scrollTop=0;
}
let sT=0;
/* клавиатура телефона не должна закрывать результаты */
const vv=window.visualViewport;
const fit=()=>{if(!vv||box.hidden)return;box.style.setProperty('--vh',vv.height+'px');box.style.top=vv.offsetTop+'px';};
vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
function openSearch(){clearTimeout(sT);box.hidden=false;document.documentElement.classList.add('lock');fit();void box.offsetWidth;box.classList.add('open');input.value='';find();input.focus({preventScroll:true});}
function closeSearch(){if(box.hidden)return;box.classList.remove('open');document.documentElement.classList.remove('lock');input.blur();sT=setTimeout(()=>box.hidden=true,calm.matches?0:200);}
function pick(k){const r=res[k];if(!r)return;closeSearch();const h='#/e/'+r.n.events[0].id;location.hash===h?open(r.n.i):location.hash=h;}
$('find').onclick=openSearch;$('qclose').onclick=()=>{closeSearch();$('find').focus();};
input.addEventListener('input',find);
list.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.k);});
box.addEventListener('click',e=>{if(e.target===box)closeSearch();});

addEventListener('keydown',e=>{
  if(!box.hidden&&box.classList.contains('open')){
    const max=Math.min(res.length,80)-1;
    if(e.key==='Escape'){e.preventDefault();closeSearch();$('find').focus();}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=Math.max(0,Math.min(max,at+(e.key==='ArrowDown'?1:-1)));
      const bs=list.querySelectorAll('button');bs.forEach((b,i)=>b.classList.toggle('cur',i===at));bs[at]?.scrollIntoView({block:'nearest'});}
    else if(e.key==='Enter'&&document.activeElement===input){e.preventDefault();pick(at);}
    else if(e.key==='Tab'){const f=[...box.querySelectorAll('input,button')];const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}
    return;
  }
  if(e.target.matches('input,textarea,select'))return;
  if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();openSearch();return;}
  if(document.body.dataset.view!=='line')return;
  if(cur){
    if(e.key==='Escape')close();
    else if(e.key==='ArrowLeft'){e.preventDefault();open(cur.i-1);}
    else if(e.key==='ArrowRight'){e.preventDefault();open(cur.i+1);}
  }else if(wide.matches){
    if(e.key==='ArrowRight'){e.preventDefault();glide(stage.scrollLeft+stage.clientWidth*.6);}
    else if(e.key==='ArrowLeft'){e.preventDefault();glide(stage.scrollLeft-stage.clientWidth*.6);}
    else if(e.key==='Home')glide(0);else if(e.key==='End')glide(maxPos());
  }
});

const relayout=()=>{if(cur&&wide.matches&&document.body.dataset.view==='line')open(cur.i);queue();};
wide.addEventListener('change',()=>{railLabels();const i=cur?.i;close();if(document.body.dataset.view==='line'){
  if(i!=null)open(i);
  /* поворот планшета меняет раскладку, но не место в ленте */
  else if(seenI>=0){measure();setPos(P[nodes[seenI].k]-(wideNow?len:innerHeight)*.35+1);}
}queue();});
let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(wide.matches)relayout();else queue();},150);});

history.scrollRestoration='manual';
addEventListener('pagehide',()=>{try{sessionStorage.setItem('bh.y',Math.round(document.body.dataset.view==='line'?pos():A.line.saved));}catch{}});
A.line={
  show(id,smooth){
    const hit=id&&nodes.find(n=>n.events.some(e=>e.id===id));
    if(hit)open(hit.i,!smooth);
    queue();
  },
  saved:0,
  /* Safari выгружает вкладки: место в ленте возвращаем после перезагрузки */
  get live(){return live;},enter,out,stay,
  boot(){try{this.saved=+sessionStorage.getItem('bh.y')||0;}catch{}if(this.saved)this.back();},
  leave(){this.saved=pos();put(0,-1);near(0,-1);live=false;main.classList.remove('away');},
  back(){setPos(this.saved);if(cur&&wide.matches)open(cur.i,true);queue();}
};
})();
