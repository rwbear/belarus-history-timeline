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
rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b){close();goPeriod(+b.dataset.p);}});

/* где мы */
let queued=false;
function update(){
  queued=false;
  if(document.body.dataset.view!=='line')return;
  const W=wide.matches;
  const mark=W?stage.scrollLeft+stage.clientWidth*.35:innerHeight*.35;
  let lo=0,hi=nodes.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;const v=W?nodes[m].x:els[m].getBoundingClientRect().top;if(v<=mark)lo=m;else hi=m-1;}
  if(!W){
    /* один закреплённый год вместо двухсот */
    const line=pin.offsetTop||topH()+4;let a=-1,b=years.length-1;
    while(a<b){const m=(a+b+1)>>1;if(years[m].getBoundingClientRect().top<=line)a=m;else b=m-1;}
    const t=a<0?'':years[a].textContent;if(pin.textContent!==t)pin.textContent=t;
  }
  let k=lo;
  if(cur&&W)k=cur.i;
  let n=nodes[k];
  if(!W){let h=0;periodEls.forEach((el,i)=>{if(el.getBoundingClientRect().top<=mark)h=i+1;});
    if(h>n.period){k=nodes.findIndex(m=>m.period===h);n=nodes[k];}}
  const p=n.period-1,atEnd=!cur&&pos()>=maxPos()-2;
  $('now').textContent=`${n.year} · ${SHORT[p]}`;
  const first=nodes.findIndex(m=>m.period===n.period);
  const len=nodes.filter(m=>m.period===n.period).length;
  railB.forEach((b,i)=>{b.classList.toggle('on',i===p);b.querySelector('b').style.transform=`scaleX(${i<p?1:i>p?0:atEnd?1:(k-first+1)/len})`;});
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
let cur=null,panel=null,moved=[];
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
  moved.forEach(el=>el.style.translate='');
  moved=[];
  if(from===null)return;
  for(const el of items){const v=+el.dataset.x;
    el.classList.toggle('slide',Math.abs(v-from)<2600);
    if(v>from+1){el.style.translate=by+'px 0';moved.push(el);}}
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
    if(!same){void panel.offsetWidth;}
    panel.classList.add('open');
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
  p.classList.remove('open');setTimeout(()=>p.remove(),calm.matches?0:300);
  el.firstElementChild.focus({preventScroll:true});
  try{history.replaceState(null,'',location.pathname+location.search+'#/');}catch{}
  queue();
}
track.addEventListener('click',e=>{
  if(e.target.closest('.panel-head')){close();return;}
  if(e.target.closest('.panel'))return;
  const li=e.target.closest('.node');if(!li||dragged){dragged=false;return;}
  const i=+li.dataset.i;cur&&cur.i===i?close():open(i);
});

/* щелчок по пустому месту сворачивает дату */
stage.addEventListener('click',e=>{if(cur&&wide.matches&&!dragged&&!e.target.closest('.node,.panel'))close();});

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
wide.addEventListener('change',()=>{railLabels();const i=cur?.i;close();if(i!=null&&document.body.dataset.view==='line')open(i);queue();});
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
  boot(){try{this.saved=+sessionStorage.getItem('bh.y')||0;}catch{}if(this.saved)this.back();},
  leave(){this.saved=pos();},
  back(){setPos(this.saved);if(cur&&wide.matches)open(cur.i,true);queue();}
};
})();
