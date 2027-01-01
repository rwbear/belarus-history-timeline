(()=>{
const {periods,events,questions}=window.DATA;
const A=window.APP={periods,events,questions,answers:window.ANSWERS,views:{}};
A.$=id=>document.getElementById(id);
A.wide=matchMedia('(min-width:900px) and (min-height:520px)');
A.calm=matchMedia('(prefers-reduced-motion:reduce)');
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
A.MG=MG;A.MN=MN;
A.SHORT=['Древняя Русь','ВКЛ и РП','Империя','СССР','1990–1994','1994–2020','с 2020'];
A.RANGE=['IX–XIII века','1230–1795','1795–1917','1917–1990','1990–1994','1994–2020','2020 — сегодня'];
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
A.ofQ=q=>events.filter(e=>e.q.includes(q));
/* один узел на дату */
A.group=list=>{const out=[],m=new Map();
  for(const e of list){const k=e.period+'|'+e.date;let n=m.get(k);
    if(!n){n={i:out.length,date:e.date,period:e.period,year:A.yr(e.date),events:[]};m.set(k,n);out.push(n);}
    n.events.push(e);}
  return out;};
A.GROUPS=[['Периоды',1,7],['Основы внешней политики',8,17],['Россия и СНГ',18,27],['Европа',28,37],['Мир',38,48],['Организации',49,54]];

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
const DR=new RegExp(`(?<!\\d)(\\d{1,2})(?:(?:[–-]| и )(\\d{1,2}))? (${MR})(?: (\\d{4}))?|(?<![а-яё])(${MX}) (\\d{4})|(?<![\\d.,])((?:9|1\\d|20)\\d{2})(?:[–-](\\d{4}|\\d{2}(?!\\d)))?(?![\\d%]|[.,]\\d| (?:млн|млрд|тыс|км|долл|человек))`,'gi');
const MS=['янв','фев','мар','апр','ма','июн','июл','авг','сен','окт','ноя','дек'];
const mon=w=>MS.findIndex(s=>w.toLowerCase().startsWith(s))+1;
A.dates=s=>{const out=[];let m;DR.lastIndex=0;
  while((m=DR.exec(s))){const o={at:m.index,end:m.index+m[0].length};
    if(m[1]){o.d=+(m[1]);o.d2=m[2]?+m[2]:0;o.mo=mon(m[3]);
      /* год может стоять дальше: «25 и 30 августа 1991» или в начале фразы */
      o.y=m[4]?+m[4]:+(s.slice(o.end).match(/^[^.;]{0,60}?((?:1\d|20)\d{2})/)||s.slice(0,o.at).match(/.*?((?:1\d|20)\d{2})(?!.*(?:1\d|20)\d{2})/)||[])[1]||0;}
    else if(m[5]){o.mo=mon(m[5]);o.y=+m[6];}
    else{o.y=+m[7];if(m[8])o.y2=m[8].length===2?+(m[7].slice(0,2)+m[8]):+m[8];}
    out.push(o);}
  return out;};
/* текстовые блоки ответа в порядке показа, без источников */
A.blocks=q=>{const s=A.parse(A.answers[q]).filter(x=>x.title!=='Источники');
  const short=s.filter(x=>x.title==='Коротко'),rest=s.filter(x=>x.title!=='Коротко');
  return [...short,...rest].flatMap(x=>x.blocks.flatMap(b=>(b.items||[b.text]).map(A.plain)));};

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
    const i=A.group(A.ofQ(q)).findIndex(m=>m.period===n.period&&m.date===n.date);let k=0;const hit=[];
    for(const txt of A.blocks(q))for(const t of A.dates(txt))if(window.LINKS[q][k++].includes(i))hit.push(A.sentence(txt,t));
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
/* старое уходит, новое приходит с небольшим сдвигом по очереди */
const turns=new WeakMap();
A.swap=async(el,change,{x=0,y=8}={})=>{
  const my=(turns.get(el)||0)+1;turns.set(el,my);
  if(!still()&&el.childElementCount){
    el.inert=true;
    const o=el.animate([{opacity:1,transform:'none',filter:'none'},{opacity:0,transform:`translate(${-x}px,${-y}px)`,filter:'blur(4px)'}],{duration:130,easing:'ease-in',fill:'forwards'});
    await o.finished.catch(()=>{});o.cancel();
    if(turns.get(el)!==my)return false;
  }
  el.inert=false;change();
  [...el.children].filter(c=>!c.hidden).flatMap(c=>c.hasAttribute('data-each')?[...c.children]:[c]).slice(0,14)
    .forEach((c,i)=>A.move(c,{opacity:0,transform:`translate(${x}px,${y}px)`,filter:'blur(4px)'},{delay:i*28}));
  return true;};
A.say=(el,text)=>{if(el.textContent===text)return;el.textContent=text;A.move(el,{opacity:0,transform:'translateY(7px)',filter:'blur(3px)'},{duration:320});};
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
/* плавная прокрутка страницы, жест пользователя её отменяет */
let sr=0;const halt=()=>{cancelAnimationFrame(sr);sr=0;};
['wheel','touchstart','pointerdown'].forEach(e=>addEventListener(e,halt,{passive:true}));
A.scroll=(to,grow)=>{halt();const max=document.documentElement.scrollHeight-innerHeight;to=Math.max(0,grow?to:Math.min(max,to));
  const from=scrollY,t0=performance.now();if(still()||Math.abs(to-from)<2){scrollTo(0,to);return;}
  const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/520));scrollTo(0,from+(to-from)*(1-Math.pow(1-k,4)));sr=k<1?requestAnimationFrame(f):0;};sr=requestAnimationFrame(f);};
})();
