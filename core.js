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

/* фрагменты ответов, где упомянута эта дата */
const cache={};
const lines=q=>cache[q]||(cache[q]=A.parse(A.answers[q]||'').filter(s=>s.title!=='Источники')
  .flatMap(s=>s.blocks.flatMap(b=>b.t==='p'?b.text.split(/(?<=\.)(?<!(?:^|[\s(])[А-ЯЁ]\.)\s+(?=[А-ЯЁ«])/):b.items).map(t=>({t,title:s.title}))));
const stems=s=>new Set((s.toLowerCase().replace(/ё/g,'е').match(/[а-я]{5,}/g)||[]).map(w=>w.slice(0,5))
  .filter(w=>!['белар','респу','белор','отнош','между','года,','котор'].includes(w)));
A.excerpts=n=>{
  const [y,m,d]=n.date.split('/')[0].split('-').map(Number);
  const ev=stems(n.events.map(e=>e.text).join(' ')),qs=[...new Set(n.events.flatMap(e=>e.q))],found=[];
  for(const q of qs)for(const l of lines(q)){
    const t=l.t.toLowerCase(),hasY=t.includes(String(y));let s=0;
    if(d&&t.includes(`${d} ${MG[m-1]}`)&&(hasY||!/\d{4}/.test(t)))s=12;
    else if(m&&hasY&&(t.includes(MN[m-1].toLowerCase())||t.includes(MG[m-1])))s=5;
    else if(hasY)s=1;
    if(!s)continue;
    let o=0;stems(t).forEach(w=>ev.has(w)&&o++);
    if((s===1&&o<1)||(s===5&&o<1))continue;
    found.push({q,text:l.t,s:s+o*2});}
  found.sort((a,b)=>b.s-a.s);
  const seen=new Set();return found.filter(f=>!seen.has(f.text)&&seen.add(f.text)).slice(0,2);
};
A.plain=s=>s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
})();
