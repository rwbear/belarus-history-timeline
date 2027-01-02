(()=>{
const {periods,questions}=window.DATA,pack=window.PACK,base=window.DATA.events;
/* events — то, что видно сейчас: исходные события и правки человека. Список меняется на месте (notes.js), исходный не трогают */
const events=base.map(e=>({...e}));
const A=window.APP={pack,base,periods,events,questions,answers:window.ANSWERS,nq:questions.length,np:periods.length};
A.$=id=>document.getElementById(id);
A.wide=matchMedia('(min-width:900px) and (min-height:520px)');
A.calm=matchMedia('(prefers-reduced-motion:reduce)');
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
A.MG=MG;A.MN=MN;
A.SHORT=pack.short;A.RANGE=pack.range;A.GROUPS=pack.groups;
A.esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
A.yr=s=>parseInt(s,10);
A.one=(s,long)=>{const p=s.split('-'),y=+p[0];
  if(p.length===3)return `${+p[2]} ${MG[p[1]-1]}${long?' '+y:''}`;
  if(p.length===2)return long?`${MN[p[1]-1]} ${y}`:MN[p[1]-1];
  return String(y);};
A.label=(d,long)=>{const [a,b]=d.split('/');return b?`${A.yr(a)}–${A.yr(b)}`:A.one(a,long);};
/* подпись с годом: для тестов, полосы вопроса и списков */
A.full=d=>A.label(d,true);
A.tiny=d=>{const [a,b]=d.split('/');if(b)return `${A.yr(a)}–${A.yr(b)}`;const p=a.split('-');
  return p.length===3?`${p[2]}.${p[1]}.${p[0]}`:p.length===2?`${p[1]}.${p[0]}`:String(+p[0]);};
A.plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;
A.byId=new Map(events.map(e=>[e.id,e]));
/* changed(f) — позвать f, когда события изменились; changed() — сообщить об этом */
const heard=[];A.changed=f=>{if(f){heard.push(f);return;}A.byId=new Map(events.map(e=>[e.id,e]));heard.forEach(f=>f());};
A.ofQ=q=>events.filter(e=>e.q.includes(q));
/* один узел на дату */
A.group=list=>{const out=[],m=new Map();
  for(const e of list){const k=e.period+'|'+e.date;let n=m.get(k);
    if(!n){n={i:out.length,date:e.date,period:e.period,year:A.yr(e.date),events:[]};m.set(k,n);out.push(n);}
    n.events.push(e);}
  return out;};

/* разметка ответа */
const inline=s=>A.esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
A.parse=md=>{const secs=[];let cur=null;
  for(const raw of md.split('\n')){const l=raw.trim();if(!l)continue;
    if(l.startsWith('## ')){cur={title:l.slice(3),blocks:[]};secs.push(cur);continue;}
    if(!cur){cur={title:'',blocks:[]};secs.push(cur);}
    const m=l.match(/^(-|\d+\.)\s+(.*)/);
    if(m){const t=m[1]==='-'?'ul':'ol';let b=cur.blocks[cur.blocks.length-1];
      if(!b||b.t!==t){b={t,items:[]};cur.blocks.push(b);}b.items.push(m[2]);}
    else cur.blocks.push({t:'p',text:l});}
  return secs;};
A.html=s=>s.blocks.map(b=>b.t==='p'?`<p>${inline(b.text)}</p>`:`<${b.t}>${b.items.map(i=>`<li>${inline(i)}</li>`).join('')}</${b.t}>`).join('');

A.plain=s=>s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');

/* даты в тексте ответа: один разбор и для страницы, и для сборки связей */
const MR=MG.join('|'),MX=MN.map(m=>m.toLowerCase()).join('|')+'|январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре|'+MR;
const MS=['янв','фев','мар','апр','ма','июн','июл','авг','сен','окт','ноя','дек'],SH='янв|февр?|мар|апр|июн|июл|авг|сент?|окт|нояб?|дек';
const mon=w=>MS.findIndex(s=>w.toLowerCase().startsWith(s))+1;
const DR=new RegExp([
  `(?<!\\d)(\\d{1,2})(?:-?го)?(?:(?:[–-]| и )(\\d{1,2})(?:-?го)?)? (${MR}|(?:${SH})\\.?(?= \\d{4}))(?:,? (\\d{4}))?`,
  `(?<![а-яё])(${MX}|(?:${SH})\\.?) (\\d{4})`,
  `(?<![\\d.,/-])((?:9|1\\d|20)\\d{2})(?!-\\d\\d-\\d\\d)(?:[–-](\\d{4}|\\d{2}(?!\\d)))?(?![\\d%]|[.,]\\d|[/-]\\d\\d?[/-]| (?:млн|млрд|тыс|км|долл|руб|евро|человек|экземпляр|солдат|военнослужащ|студент|учени|участник|мест|штук|метр|тонн|кг|га|раз)(?![а-я]{9}))`,
  `(?<![\\d.])(\\d{1,2})[./](\\d{1,2})[./](\\d{4}|\\d{2})(?![\\d.]\\d|\\d)`,
  `(?<![\\d-])(\\d{4})-(\\d{2})-(\\d{2})(?![\\d-])`].join('|'),'gi');
/* месяц без года: «в 1991 г. шли споры, в декабре СССР распался» — год назван раньше в той же фразе */
const LONE=new RegExp(`(?<=(?<![а-яё])(?:[вк]|с|до|после|уже в|лишь в) )(${MX})(?![а-яё]|,? \\d{4})`,'gi');
/* A.dates(s) — даты с годом; A.dates(s,true) — ещё и месяцы без года: так читается то, что человек пишет сам */
A.dates=(s,more)=>{const out=[];let m;DR.lastIndex=0;
  while((m=DR.exec(s))){const o={at:m.index,end:m.index+m[0].length};
    if(m[1]){o.d=+(m[1]);o.d2=m[2]?+m[2]:0;o.mo=mon(m[3]);
      /* год может стоять дальше: «25 и 30 августа 1991» или в начале фразы */
      o.y=m[4]?+m[4]:+(s.slice(o.end).match(/^(?![^.;]{0,60}?(?:[,(—]|(?<![а-яё])(?:в|во|с|до|от|к|на|по|после|а|но)(?![а-яё]))[^.;]*?(?:1\d|20)\d{2})[^.;]{0,60}?((?:1\d|20)\d{2})/i)||s.slice(0,o.at).match(/.*?((?:1\d|20)\d{2})(?!.*(?:1\d|20)\d{2})/)||[])[1]||0;}
    else if(m[5]){o.mo=mon(m[5]);o.y=+m[6];}
    else if(m[9]){o.d=+m[9];o.mo=+m[10];o.y=+m[11];if(m[11].length===2)o.y+=o.y>40?1900:2000;if(o.mo>12||o.d>31)continue;}
    else if(m[12]){o.y=+m[12];o.mo=+m[13];o.d=+m[14];}
    else{o.y=+m[7];if(m[8])o.y2=m[8].length===2?+(m[7].slice(0,2)+m[8]):+m[8];}
    out.push(o);}
  if(more){LONE.lastIndex=0;while((m=LONE.exec(s))){const at=m.index,end=at+m[0].length;if(out.some(o=>o.at<end&&o.end>at))continue;const p=out.filter(o=>o.end<=at).at(-1);
    if(p?.y&&!p.y2&&!/[.!?]\s+[А-ЯЁ]/.test(s.slice(p.end,at).replace(/(?<![а-яё])гг?\./g,'')))out.push({at,end,mo:mon(m[1]),y:p.y});}out.sort((a,b)=>a.at-b.at);}
  return out;};
/* ---- ответ как данные ----
   Раздел: {title,items:[{k,t,s,links}]}; k — постоянное имя абзаца, t — p, ul, ol или h, links — [[начало, конец, [события]]].
   Сначала «Коротко», затем остальное: в этом же порядке записаны связи в links.js */
const sheets=new Map();
A.sheet=q=>{let r=sheets.get(q);if(r)return r;
  const all=A.parse(A.answers[q]),src=all.find(x=>x.title==='Источники'),L=window.LINKS[q]||[];let n=0;
  const secs=all.filter(x=>x!==src).map((x,i)=>({title:x.title,i,b:x.blocks})).sort((a,b)=>(b.title==='Коротко')-(a.title==='Коротко'));
  r={src,secs:secs.map(({title,i,b})=>({i,title,brief:title==='Коротко',items:[...title&&title!=='Коротко'?[{k:'h'+i,t:'h',s:title,links:[]}]:[],
    ...b.flatMap(b=>(b.items||[b.text]).map(s=>({t:b.t,s:A.plain(s)}))).map((x,j)=>({k:i+'.'+j,...x,links:A.dates(x.s).map(t=>[t.at,t.end,L[n++]||[]]).filter(l=>l[2].length)}))]}))};
  sheets.set(q,r);return r;};
/* правки подключаются здесь: notes.js подменяет A.secs */
A.secs=q=>A.sheet(q).secs;
/* на какие узлы ленты смотрят связи: at — событие → номер узла */
A.spots=nodes=>{const m=new Map();nodes.forEach(n=>n.events.forEach(e=>m.set(e.id,n.i)));return ids=>[...new Set(ids.map(i=>m.get(i)).filter(i=>i!==undefined))];};
A.markup=(x,spot)=>{let h='',at=0;for(const [a,b,ids] of x.links){const n=spot(ids);if(!n.length)continue;h+=`${A.esc(x.s.slice(at,a))}<span role="button" tabindex="0" class="dt" data-n="${n.join(' ')}" data-e="${ids.join(' ')}">${A.esc(x.s.slice(a,b))}</span>`;at=b;}return h+A.esc(x.s.slice(at));};
A.body=(sec,spot)=>{let h='',list='';const shut=()=>{if(list)h+=`</${list}>`;list='';};
  for(const x of sec.items){const t=x.t==='ul'||x.t==='ol'?x.t:'';if(t!==list){shut();if(t)h+=`<${t}>`;list=t;}const g=t?'li':x.t==='h'?'h3':'p';h+=`<${g} data-k="${x.k}">${A.markup(x,spot)}</${g}>`;}
  shut();return h;};
/* тексты ответа подряд, без заголовков и источников */
A.blocks=q=>A.secs(q).flatMap(s=>s.items.filter(x=>x.t!=='h').map(x=>x.s));

/* предложение вокруг даты; hard — делить и по «;» */
const STOP=/(^|[\s(])([А-ЯЁ]|гг?|вв?|млн|млрд|долл|тыс)$/;
A.sentence=(txt,t,hard)=>{
  let from=0,to=txt.length;
  for(const x of hard?['. ','; ']:['. ']){
    let p=t.at;while((p=txt.lastIndexOf(x,p-1))>0){if(x==='; '||!STOP.test(txt.slice(0,p))){from=Math.max(from,p+1);break;}}
    p=t.end-1;while((p=txt.indexOf(x,p+1))>=0){if(x==='; '||!STOP.test(txt.slice(0,p))){to=Math.min(to,p+1);break;}}
  }
  return txt.slice(from,to).trim();};
/* фрагменты ответов, где говорится именно об этой дате */
A.excerpts=n=>{
  const out=[],seen=new Set();
  for(const q of new Set(n.events.flatMap(e=>e.q))){
    const own=new Set(n.events.map(e=>e.id)),hit=[];
    for(const x of A.secs(q).flatMap(s=>s.items))for(const [a,b,ids] of x.links)if(ids.some(i=>own.has(i)))hit.push(A.sentence(x.s,{at:a,end:b}));
    /* краткая версия идёт первой, полная говорит больше */
    const best=hit.sort((a,b)=>b.length-a.length).find(s=>!seen.has(s));
    if(best){seen.add(best);out.push({q,text:best});}
  }
  return out.slice(0,3);};

/* ---------- движение ---------- */
const EASE='cubic-bezier(.22,1,.36,1)';
A.EASE=EASE;
const still=()=>A.calm.matches;
A.move=(el,from,opt={})=>still()?null:el.animate([{...from},{opacity:1,transform:'none',filter:'none'}],{duration:380,easing:EASE,fill:'backwards',...opt});
/* ---- ничего не прыгает ----
   Всё, что стоит вокруг el, доезжает до нового места от того, где его видно сейчас:
     const go=A.around(el); ...высота или ширина el меняется...; go()
   own — дети el, за которыми тоже надо следить. Страница стала короче и сдвинулась — это учтено.
   Повторный вызов на ходу подхватывает движение. A.swap, A.flow и A.say делают это сами */
const box4=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height];},near=([,y,,h])=>y<innerHeight+200&&y+h>-200;
A.around=(el,own=[])=>{
  if(still()||!el.isConnected)return ()=>{};
  const was=new Map(),add=e=>{if(!was.has(e)&&!e.matches('.ghost,.said,script'))was.set(e,box4(e));};own.forEach(add);
  for(let e=el;e&&e.tagName!=='MAIN'&&e!==document.body;e=e.parentElement)for(const s of e.parentElement?.children||[])if(s!==e)add(s);
  return ()=>{
    const l=[...was].filter(([e])=>e.isConnected);for(const [e] of l)for(const a of e.getAnimations())if(a.id==='slide')a.cancel();
    for(const [e,o,r] of l.map(([e,o])=>[e,o,box4(e)])){const x=o[0]-r[0],y=o[1]-r[1];
      if(!o[2]&&!o[3]||!r[2]&&!r[3]||Math.abs(x)<.5&&Math.abs(y)<.5||!near(o)&&!near(r))continue;
      e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:460,easing:EASE,fill:'backwards'}).id='slide';}
  };};
/* change() добавляет, убирает, прячет и показывает детей box: ушедшее гаснет там, где стояло, оставшееся занимает его место,
   новое приходит. Срабатывает сразу, поэтому нажимать можно с любой скоростью. come:false — новое приходит само */
A.flow=(box,change,{y=8,come=true}={})=>{
  if(still()||!box.getClientRects().length){change();return;}
  const kids=[...box.children].filter(e=>!e.matches('.ghost,.said')),was=new Map(kids.map(e=>[e,[box4(e),getComputedStyle(e).opacity,getComputedStyle(e).display]])),there=e=>{const r=was.get(e)?.[0];return !!r&&!!(r[2]||r[3]);},go=A.around(box,kids);
  change();go();
  if(come)[...box.children].filter(e=>!there(e)&&!e.matches('.ghost,.said')&&e.getClientRects().length).slice(0,14).forEach((e,i)=>A.move(e,{opacity:0,transform:`translateY(${y}px)`,filter:'blur(4px)'},{delay:60+i*28}));
  const gone=kids.filter(e=>there(e)&&near(was.get(e)[0])&&(e.parentElement!==box||!e.getClientRects().length)).slice(0,14);if(!gone.length)return;
  const b=box4(box),s=getComputedStyle(box);if(s.position==='static')box.style.position='relative';
  for(const e of gone){const [r,o,d]=was.get(e),g=e.cloneNode(true);g.hidden=false;g.inert=true;g.classList.add('ghost');g.setAttribute('aria-hidden','true');g.removeAttribute('id');
    Object.assign(g.style,{display:d,position:'absolute',margin:0,left:r[0]-b[0]+box.scrollLeft+'px',top:r[1]-b[1]+box.scrollTop+'px',width:r[2]+'px',height:r[3]+'px',pointerEvents:'none'});
    box.append(g);g.animate([{opacity:o},{opacity:0,transform:`translateY(${-y}px)`,filter:'blur(4px)'}],{duration:170,easing:'ease-in',fill:'forwards'}).onfinish=()=>g.remove();}
};
/* старое уходит, новое приходит с небольшим сдвигом по очереди. Уходят сами части, а не то, в чём они лежат:
   сдвинутый предок увёл бы за собой и то, что закреплено на экране */
const turns=new WeakMap();
A.swap=async(el,change,{x=0,y=8}={})=>{
  const my=(turns.get(el)||0)+1;turns.set(el,my);let o=[];
  if(!still()&&el.childElementCount){
    el.inert=true;
    o=[...el.children].map(c=>c.animate([{},{opacity:0,transform:`translate(${-x}px,${-y}px)`,filter:'blur(4px)'}],{duration:130,easing:'ease-in',fill:'forwards'}));
    await Promise.all(o.map(a=>a.finished.catch(()=>{})));
    if(turns.get(el)!==my){o.forEach(a=>a.cancel());return false;}
  }
  const go=A.around(el);o.forEach(a=>a.cancel());el.inert=false;change();go();
  [...el.children].filter(c=>!c.hidden).flatMap(c=>c.hasAttribute('data-each')?[...c.children]:[c]).slice(0,14)
    .forEach((c,i)=>A.move(c,{opacity:0,transform:`translate(${x}px,${y}px)`,filter:'blur(4px)'},{delay:i*28}));
  return true;};
/* строка меняется: старая уходит вверх, новая встаёт на её место; стала длиннее или короче — соседи подвинутся */
A.say=(el,text)=>{
  text=String(text);const before=el.textContent;if(before===text)return;const p=el.parentElement;
  if(still()||!el.isConnected||!el.getClientRects().length){el.textContent=text;return;}
  const c=getComputedStyle(el),at={opacity:c.opacity,transform:c.transform,filter:c.filter};p.querySelectorAll(':scope>.said').forEach(o=>o.of===el&&o.remove());
  if(before){
    const r=box4(el),old=el.cloneNode(true);old.of=el;old.removeAttribute('id');old.classList.add('said');old.setAttribute('aria-hidden','true');old.tabIndex=-1;
    if(getComputedStyle(p).position==='static')p.style.position='relative';
    Object.assign(old.style,{position:'absolute',left:el.offsetLeft+'px',top:el.offsetTop+'px',width:r[2]+1+'px',margin:0,pointerEvents:'none'});
    p.append(old);old.animate([at,{opacity:0,transform:'translateY(-7px)',filter:'blur(3px)'}],{duration:170,easing:'cubic-bezier(.3,0,.7,.7)',fill:'forwards'}).onfinish=()=>old.remove();}
  const go=A.around(el);el.getAnimations().forEach(a=>a.id!=='slide'&&a.cancel());el.textContent=text;go();
  A.move(el,{opacity:0,transform:'translateY(7px)',filter:'blur(3px)'},{duration:320,delay:before?70:0});};
/* подпись на кнопке: сама кнопка стоит на месте */
A.tag=(b,text)=>{let s=b.querySelector(':scope>span:not(.said)');if(!s){s=document.createElement('span');s.textContent=b.textContent;b.replaceChildren(s);}A.say(s,text);};
/* подпись под названием меняется целиком и одним движением: старая строка уходит, новая встаёт на её место.
   Направление то же, что у перехода; прерванная смена продолжается с того места, где была */
A.caption=(sec,now,dir)=>{
  const cap=A.$('cap'),s=A.$('sec'),n=A.$('now'),whole=s.textContent!==sec;
  if(!whole&&n.textContent===now)return;
  const el=whole?cap:n;
  if(dir&&!still()){
    const c=getComputedStyle(el),at={opacity:c.opacity,transform:c.transform,filter:c.filter},old=el.cloneNode(true);
    old.removeAttribute('id');old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
    old.classList.add('old');old.setAttribute('aria-hidden','true');old.style.left=el.offsetLeft+'px';
    (whole?cap.parentElement:cap).append(old);
    el.getAnimations().forEach(a=>a.cancel());
    old.animate([at,{opacity:0,transform:`translateY(${-dir*11}px)`,filter:'blur(4px)'}],{duration:200,easing:'cubic-bezier(.3,0,.7,.7)',fill:'forwards'}).onfinish=()=>old.remove();
    s.textContent=sec;n.textContent=now;
    el.animate([{opacity:0,transform:`translateY(${dir*13}px)`,filter:'blur(4px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:520,delay:100,easing:EASE,fill:'backwards'});
  }else{s.textContent=sec;n.textContent=now;}
};
/* белая подложка едет к выбранному пункту */
A.glider=box=>{
  const a=box.querySelector('.on,[aria-pressed=true]');let g=box.querySelector('.glide');
  const fresh=!g;if(fresh){g=document.createElement('span');g.className='glide';g.setAttribute('aria-hidden','true');box.prepend(g);}
  if(!a||!a.offsetWidth)return;
  if(fresh||!g.style.width)g.style.transition='none';
  g.style.width=a.offsetWidth+'px';g.style.height=a.offsetHeight+'px';g.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  if(g.style.transition){void g.offsetWidth;g.style.transition='';}};
/* ---------- ход ленты ----------
   Одно правило для всего, что тянут рукой и крутят колесом мыши: отпустили — лента катится дальше и мягко встаёт.
   Трение то же, что у колеса вопросов: на скорости слабое, у остановки сильнее.
     A.coast({get,set,max})   get и set — положение в точках, max() — крайнее
       toss(v)        пустить со скоростью v, точек в миллисекунду
       push(d,notch)  сдвинуть цель на d; notch — щелчок колеса мыши: у него свой ход, у тачпада он уже есть
       stop()         остановить; возвращает скорость, которая была
       on, v, goal    едет ли, скорость, место остановки */
const drag_=v=>.0017+.0085*Math.exp(-v*v/.05);
A.coast=({get,set,max})=>{
  let raf=0,v=0,p=0,to=null,w=0,last=0,goal=0;const lim=x=>Math.max(0,Math.min(max(),x));
  const tick=t=>{
    let dt=last?Math.min(50,t-last):16;last=t;const at=get();if(Math.abs(at-p)>2)p=at;
    for(;dt>0;dt-=4){const h=Math.min(4,dt);if(to===null)v*=Math.exp(-drag_(v)*h);else v+=(w*w*(to-p)-2*w*v)*h;p+=v*h;}
    const c=lim(p);if(c!==p){p=c;v=0;if(to===null)goal=p;}
    if(to===null?Math.abs(v)<.012:Math.abs(to-p)<.4&&Math.abs(v)<.01){if(to!==null)p=to;set(p);raf=0;v=0;to=null;return;}
    set(p);raf=requestAnimationFrame(tick);
  };
  const run=()=>{if(!raf){p=get();last=0;raf=requestAnimationFrame(tick);}};
  const me={get on(){return !!raf;},get v(){return raf?v:0;},get goal(){return goal;},
    stop(){const was=me.v;cancelAnimationFrame(raf);raf=0;v=0;to=null;return was;},
    toss(x){me.stop();if(still()||Math.abs(x)<.05)return;v=Math.max(-9,Math.min(9,x));let q=v,d=0;while(Math.abs(q)>.012){d+=q*8;q*=Math.exp(-drag_(q)*8);}goal=lim(get()+d);run();},
    push(d,notch){const from=to??get();if(still()){set(lim(from+d));return;}to=goal=lim(from+d);w=notch?.0115:.026;run();}};
  return me;};
/* скорость руки: последние движения весят больше, остановка перед отпусканием — это остановка */
A.hand=(x,t)=>{let v=0;return {move(a,b){const dt=b-t;if(dt>0){v+=((a-x)/dt-v)*Math.min(1,dt/28);x=a;t=b;}},end:b=>b-t>70?0:v};};
/* плавная прокрутка страницы, жест пользователя её отменяет */
let sr=0;const halt=()=>{cancelAnimationFrame(sr);sr=0;};
['wheel','touchstart','pointerdown'].forEach(e=>addEventListener(e,halt,{passive:true}));
A.scroll=(to,grow)=>{halt();const max=document.documentElement.scrollHeight-innerHeight;to=Math.max(0,grow?to:Math.min(max,to));
  const from=scrollY,t0=performance.now();if(still()||Math.abs(to-from)<2){scrollTo(0,to);return;}
  const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/520));scrollTo(0,from+(to-from)*(1-Math.pow(1-k,4)));sr=k<1?requestAnimationFrame(f):0;};sr=requestAnimationFrame(f);};
})();
