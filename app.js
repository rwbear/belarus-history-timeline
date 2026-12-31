(()=>{
const {periods,events,questions}=window.DATA;
const $=id=>document.getElementById(id);
const stage=$('stage'),track=$('track'),sheet=$('sheet'),shade=$('shade'),body=$('body');
const wide=matchMedia('(min-width:900px) and (min-height:520px)');
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const SHORT=['Древняя Русь','ВКЛ и РП','Империя','СССР','1990–1994','1994–2020','с 2020'];
const RANGE=['IX–XIII века','1230–1795','1795–1917','1917–1990','1990–1994','1994–2020','2020 — сегодня'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const yr=s=>parseInt(s,10);
function one(s,long){const p=s.split('-');const y=+p[0];
  if(p.length===3)return `${+p[2]} ${MG[p[1]-1]}${long?' '+y:''}`;
  if(p.length===2)return long?`${MN[p[1]-1]} ${y}`:MN[p[1]-1];
  return String(y);}
function label(d,long){const [a,b]=d.split('/');
  if(b)return `${yr(a)}–${yr(b)}`;return one(a,long);}

/* one node per distinct date */
const nodes=[],byKey=new Map();
for(const e of events){const k=e.period+'|'+e.date;let n=byKey.get(k);
  if(!n){n={i:nodes.length,date:e.date,period:e.period,year:yr(e.date),events:[]};byKey.set(k,n);nodes.push(n);}
  n.events.push(e);}

const count=p=>events.filter(e=>e.period===p).length;
let html='',x=48,lastY=null,lastP=0,side=0;const periodX=[];
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;
for(const n of nodes){
  if(n.period!==lastP){
    if(lastP)x+=120;
    const c=count(n.period);periodX[n.period-1]=x;
    html+=`<li class="period" style="--x:${x}px" id="p${n.period}"><div><small>Этап ${n.period} из 7</small><h2>${esc(periods[n.period-1])}</h2><p>${RANGE[n.period-1]}, ${c} ${plural(c,'событие','события','событий')}</p></div></li>`;
    x+=330;lastP=n.period;lastY=null;
  }
  if(n.year!==lastY){if(lastY!==null)x+=64;html+=`<li class="year" style="--x:${x-44}px" aria-label="${n.year} год">${n.year}</li>`;lastY=n.year;}
  const c=n.events.length;
  const more=c>1?`<span class="m">ещё ${c-1} ${plural(c-1,'событие','события','событий')}</span>`:'';
  html+=`<li class="node ${side?'down':'up'}" style="--x:${x}px" data-i="${n.i}"><button type="button"><span class="d">${label(n.date)}</span><span class="x">${esc(n.events[0].text)}</span>${more}</button><span class="dot" aria-hidden="true"></span></li>`;
  n.x=x;side^=1;x+=118;
}
track.innerHTML=html;
track.style.setProperty('--w',(x+320)+'px');
const els=[...track.querySelectorAll('.node')];
const periodEls=periods.map((_,i)=>$('p'+(i+1)));
els.forEach((el,i)=>nodes[i].el=el);

/* rail */
const rail=$('rail');
rail.innerHTML=periods.map((p,i)=>`<button type="button" data-p="${i}" title="${esc(p)}" aria-label="Этап ${i+1}: ${esc(p)}"><i><b></b></i><span></span></button>`).join('');
const railB=[...rail.children];
function railLabels(){railB.forEach((b,i)=>b.querySelector('span').textContent=wide.matches?SHORT[i]:i+1);}
railLabels();

/* scrolling */
let anim=0;
const pos=()=>wide.matches?stage.scrollLeft:scrollY;
const setPos=v=>wide.matches?(stage.scrollLeft=v):scrollTo(0,v);
const maxPos=()=>wide.matches?stage.scrollWidth-stage.clientWidth:document.documentElement.scrollHeight-innerHeight;
function stop(){cancelAnimationFrame(anim);anim=0;}
function glide(to){
  stop();to=Math.max(0,Math.min(maxPos(),to));
  if(calm.matches){setPos(to);return;}
  const span=(wide.matches?stage.clientWidth:innerHeight)*1.1;
  let from=pos();if(Math.abs(to-from)>span){from=to-Math.sign(to-from)*span;setPos(from);}
  const t0=performance.now(),dur=480;
  const step=t=>{const k=Math.min(1,(t-t0)/dur);setPos(from+(to-from)*(1-Math.pow(1-k,4)));anim=k<1?requestAnimationFrame(step):0;};
  anim=requestAnimationFrame(step);
}
['wheel','touchstart','pointerdown'].forEach(ev=>addEventListener(ev,stop,{passive:true}));
function reveal(n){
  if(wide.matches){const free=stage.clientWidth-(sheet.hidden?0:464);glide(n.x-Math.max(60,free/2-100));}
  else{const r=n.el.getBoundingClientRect();glide(scrollY+r.top-(sheet.hidden?innerHeight*.32:96));}
}
function goPeriod(i){
  if(wide.matches)glide(periodX[i]-48);else glide(scrollY+periodEls[i].getBoundingClientRect().top-72);
}
rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b){closeSheet();goPeriod(+b.dataset.p);}});

/* position readout */
let queued=false;
function update(){
  queued=false;
  const W=wide.matches;
  const mark=W?stage.scrollLeft+stage.clientWidth*.35:innerHeight*.35;
  let lo=0,hi=nodes.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;const v=W?nodes[m].x:els[m].getBoundingClientRect().top;if(v<=mark)lo=m;else hi=m-1;}
  let n=nodes[lo],k=lo;
  if(!W){let h=0;periodEls.forEach((el,i)=>{if(el.getBoundingClientRect().top<=mark)h=i+1;});
    if(h>n.period){k=nodes.findIndex(m=>m.period===h);n=nodes[k];}}
  const p=n.period-1;
  const atEnd=pos()>=maxPos()-2;
  $('now').textContent=`${n.year} · ${SHORT[p]}`;
  const first=nodes.findIndex(m=>m.period===n.period);
  const len=nodes.filter(m=>m.period===n.period).length;
  railB.forEach((b,i)=>{b.classList.toggle('on',i===p);b.querySelector('b').style.transform=`scaleX(${i<p?1:i>p?0:atEnd?1:(k-first+1)/len})`;});
}
const queue=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
addEventListener('scroll',queue,{passive:true});stage.addEventListener('scroll',queue,{passive:true});

/* desktop: wheel and drag move the line sideways */
let target=null,wr=0;
stage.addEventListener('wheel',e=>{
  if(!wide.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?32:1);
  target=Math.max(0,Math.min(maxPos(),(target??stage.scrollLeft)+d*1.25));
  if(calm.matches){stage.scrollLeft=target;target=null;return;}
  if(!wr){const f=()=>{if(target===null){wr=0;return;}const c=stage.scrollLeft,diff=target-c;
    if(Math.abs(diff)<1.5){stage.scrollLeft=target;target=null;wr=0;return;}
    stage.scrollLeft=c+Math.sign(diff)*Math.max(1,Math.abs(diff)*.22);wr=requestAnimationFrame(f);};wr=requestAnimationFrame(f);}
},{passive:false});
let drag=null,dragged=false;
stage.addEventListener('pointerdown',e=>{if(wide.matches&&e.pointerType==='mouse'&&e.button===0){drag={x:e.clientX,s:stage.scrollLeft};dragged=false;target=null;}});
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5){dragged=true;stage.classList.add('drag');}if(dragged)stage.scrollLeft=drag.s-dx;});
addEventListener('pointerup',()=>{drag=null;stage.classList.remove('drag');});

/* detail sheet */
let cur=null,opener=null,hideT=0;
function render(n){
  const long=n.date.includes('/')?label(n.date):one(n.date,true);
  let i=0;const a=()=>`style="--i:${Math.min(i++,6)}"`;
  body.innerHTML=`<p class="s-era" ${a()}>${esc(periods[n.period-1])}</p><h2 class="s-date" id="s-date" ${a()}>${long}</h2>`+
    n.events.map(e=>`<article class="ev" ${a()}><p>${esc(e.text)}</p>${e.note?`<p class="note">${esc(e.note)}</p>`:''}
      <div style="margin-top:14px">${e.q.map(q=>`<div class="ask"><strong>Экзаменационный вопрос ${q}</strong><span>${esc(questions[q-1])}</span></div>`).join('')}</div>
      <p class="src">Источник: ${e.sources.map(s=>s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label==='web'?new URL(s.url).hostname.replace(/^www\./,''):s.label)}</a>`:esc(s.label)).join('; ')}</p></article>`).join('');
  body.scrollTop=0;
  $('prev').disabled=n.i===0;$('next').disabled=n.i===nodes.length-1;
}
function open(i){
  const n=nodes[i];if(!n)return;
  clearTimeout(hideT);
  if(cur)cur.el.classList.remove('sel');else opener=document.activeElement;
  cur=n;n.el.classList.add('sel');
  render(n);
  if(sheet.hidden){sheet.hidden=false;shade.hidden=false;void sheet.offsetWidth;sheet.classList.add('open');shade.classList.add('open');$('close').focus({preventScroll:true});}
  reveal(n);
  try{history.replaceState(null,'','#'+n.events[0].id);}catch{}
}
function closeSheet(){
  if(sheet.hidden||!cur)return;
  cur.el.classList.remove('sel');cur=null;
  sheet.classList.remove('open');shade.classList.remove('open');sheet.style.transform='';
  hideT=setTimeout(()=>{sheet.hidden=true;shade.hidden=true;},calm.matches?0:300);
  try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  opener?.focus?.({preventScroll:true});
}
track.addEventListener('click',e=>{const li=e.target.closest('.node');if(!li||dragged){dragged=false;return;}const i=+li.dataset.i;cur&&cur.i===i?closeSheet():open(i);});
$('close').onclick=closeSheet;shade.onclick=closeSheet;
$('prev').onclick=()=>cur&&open(cur.i-1);$('next').onclick=()=>cur&&open(cur.i+1);
let gy=null;
$('grab').addEventListener('pointerdown',e=>{gy=e.clientY;e.target.setPointerCapture(e.pointerId);sheet.style.transition='none';});
$('grab').addEventListener('pointermove',e=>{if(gy!==null)sheet.style.transform=`translateY(${Math.max(0,e.clientY-gy)}px)`;});
const up=e=>{if(gy===null)return;const d=e.clientY-gy;gy=null;sheet.style.transition='';if(d>80)closeSheet();else sheet.style.transform='';};
$('grab').addEventListener('pointerup',up);$('grab').addEventListener('pointercancel',up);

/* search */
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
  if(b)return !!w.y&&!w.m&&w.y>=p[0]&&w.y<=yr(b);
  return(!w.y||p[0]===w.y)&&(!w.m||p[1]===w.m)&&(!w.d||p[2]===w.d);};
let res=[],at=0;
function find(){
  const q=input.value.trim();res=[];at=0;let note='';
  if(q){
    const w=parse(q);
    if(w){
      nodes.filter(n=>match(n,w)).forEach(n=>n.events.forEach(e=>res.push({n,e})));
      if(!res.length&&w.y){
        const t=w.y+((w.m||6)-1)/12+(w.d||15)/372;
        const key=n=>{const p=n.date.split('/')[0].split('-').map(Number);return p[0]+((p[1]||6)-1)/12+(p[2]||15)/372;};
        const near=[...nodes].sort((a,b)=>Math.abs(key(a)-t)-Math.abs(key(b)-t)).slice(0,5);
        near.forEach(n=>res.push({n,e:n.events[0]}));note='Точной даты нет в ленте. Ближайшие:';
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
function openSearch(){clearTimeout(sT);closeSheet();box.hidden=false;void box.offsetWidth;box.classList.add('open');input.value='';find();input.focus({preventScroll:true});}
function closeSearch(){if(box.hidden)return;box.classList.remove('open');input.blur();sT=setTimeout(()=>box.hidden=true,calm.matches?0:200);}
function pick(k){const r=res[k];if(!r)return;closeSearch();open(r.n.i);}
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
  if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();openSearch();return;}
  if(cur){
    if(e.key==='Escape')closeSheet();
    else if(e.key==='ArrowLeft'){e.preventDefault();open(cur.i-1);}
    else if(e.key==='ArrowRight'){e.preventDefault();open(cur.i+1);}
  }else if(wide.matches){
    if(e.key==='ArrowRight'){e.preventDefault();glide(stage.scrollLeft+stage.clientWidth*.6);}
    else if(e.key==='ArrowLeft'){e.preventDefault();glide(stage.scrollLeft-stage.clientWidth*.6);}
    else if(e.key==='Home')glide(0);else if(e.key==='End')glide(maxPos());
  }
});

wide.addEventListener('change',()=>{railLabels();if(cur)reveal(cur);else scrollTo(0,0);queue();});
addEventListener('resize',queue);

const id=location.hash.slice(1);
const hit=id&&nodes.find(n=>n.events.some(e=>e.id===id));
update();
if(hit)requestAnimationFrame(()=>open(hit.i));
})();
