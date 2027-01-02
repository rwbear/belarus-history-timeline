/* ---------- о чём эта дата ----------
   Чистая логика без страницы: текст и дата на входе, решение на выходе. Её же проверяет tools/check.js на всех ответах.
     A.smart.find(txt,t,{q,own})  t — дата из A.dates(txt), own — события этого вопроса
        {ids}          речь о том, что уже есть на ленте
        {make:{text,s,quiet}}  новое событие: полное и короткое имя; quiet — в тест не годится
        null           пока непонятно
     A.smart.iso(t)               дата в виде, в котором она хранится
     A.smart.about(txt,t)         то же имя события отдельно */
(()=>{
const A=window.APP;
/* слова, которые есть почти в каждом событии, ничего не доказывают */
const GEN=new Set('белар респу белор отнош между котор страны госуд догов согла подпи устан визит перво после новых новый минис презе перег полит совме также стран года начал стала приня внешн лукаш шушке право сотру дипло получ этого своих'.split(' '));
const ACR=/[А-ЯЁ]{2,}(?:-\d)?|[A-Z][a-z]{3,}/g;
const stem=s=>{const o=new Map();(s.toLowerCase().replace(/ё/g,'е').match(/[а-я]{4,}/g)||[]).forEach(w=>{const k=w.slice(0,5);o.set(k,GEN.has(k)?.34:1);});(s.match(ACR)||[]).forEach(w=>o.set(w,w==='РБ'||w==='США'||w==='БССР'?.6:1));return o;};
/* сокращение и полное имя — одно и то же: ДКБ и «Договор о коллективной безопасности», ЧАЭС и «Чернобыльская АЭС» */
const ini=s=>(s.match(/[А-Яа-яЁё]{2,}/g)||[]).filter(w=>w.length>2).map(w=>/^[А-ЯЁ]{2,}$/.test(w)?w:w[0].toUpperCase()).join('');
const both=s=>{const m=stem(s);m.ini=ini(s);return m;};
const over=(a,b)=>{let s=0;for(const [k,v] of a)if(b.has(k)||k.length>2&&/^[А-ЯЁ]+$/.test(k)&&b.ini?.includes(k))s+=v;if(a.ini)for(const k of b.keys())if(k.length>2&&/^[А-ЯЁ]+$/.test(k)&&!a.has(k)&&a.ini.includes(k))s+=1;return s;};
const cut=d=>d.split('/').map(s=>s.split('-').map(Number));
/* насколько точно событие стоит на этой дате: 5 — тот же день или тот же промежуток, 4 — тот же месяц, 2 — тот же год, 1 — близко */
function near(date,m){
  const [a,b]=cut(date),s=a[0],e=b?b[0]:a[0];
  if(m.y2)return b&&s===m.y&&e===m.y2?5:b&&(s===m.y||e===m.y2)?1:0;
  if(m.d)return s===m.y&&a[1]===m.mo&&(a[2]===m.d||m.d2&&a[2]===m.d2)?5:b&&b[1]&&s<=m.y&&e>=m.y&&a[1]===m.mo&&a[2]<=m.d&&b[2]>=m.d?5:!a[2]&&!b&&s===m.y&&(!a[1]||a[1]===m.mo)?1:0;
  if(m.mo)return s===m.y&&a[1]===m.mo?4:s===m.y&&!a[1]&&!b?1:0;
  return s===m.y&&!b&&!a[1]?2:s===m.y||b&&e===m.y?1:0;
}
/* имена собственные: слова с большой буквы, кроме своей страны */
const names=s=>new Set((s.match(/(?<=[\s«(–-])(?:[А-ЯЁ][а-яё]{3,}|США|КНР|ФРГ|ОАЭ|ЮАР|КНДР)/g)||[]).map(w=>w.toLowerCase().replace(/ё/g,'е').slice(0,4)).filter(w=>!/^(?:минс|бела|догов|визи|откр|уста|подп|сове|мини|през|прин|согл|всту|перв|втор)/.test(w)));
const p2=n=>String(n).padStart(2,'0');
const LAST=[31,29,31,30,31,30,31,31,30,31,30,31];
const LONG=2.6,CROSS=3.2;
const real=t=>t.y>=800&&t.y<=2100&&(!t.y2||t.y2>t.y&&t.y2<=2100)&&(!t.d||t.d>0&&t.d<=LAST[t.mo-1])&&(!t.mo||t.mo<=12);
const iso=t=>{const a=[String(t.y),t.mo&&p2(t.mo),t.d&&p2(t.d)].filter(Boolean).join('-');return t.y2?`${a}/${t.y2}`:a;};

/* ---- имя события ---- */
const MINOR=/^(?:в|во|с|со|к|ко|на|и|а|но|г|гг|года|году|годы|годов|год|до|от|по|о|об|это|этот|был|была|было|были|уже|ещё|тогда|затем|также|впервые|только|не|его|её|их)$/i;
/* с этих слов фраза опирается на предыдущую: без неё непонятно, о ком речь */
const LEAN=/^(?:он|она|оно|они|это|этот|эта|эти|его|её|их|там|тогда|такой|такая|такое|такие|данн\S+|последн\S+|котор\S+|том)(?=[\s,.]|$)/i;
const HANG=/(?:^|\s)(?:был|была|было|были|в|во|с|со|к|ко|на|и|а|но|до|от|по|о|об|из|для|при|под|над|между|после|за|у|или|как|что|его|её|их|г|гг)$/i;
const tidy=r=>r.replace(/\(\s*(?:с|до|в|к|от|по)\s*\)/g,' ').replace(/\s*[—–]\s*:/g,':').replace(/:\s*[—–]\s*/g,': ').replace(/\(\s*[,;–—-]?\s*\)/g,' ').replace(/\s+([,.;:)])/g,'$1').replace(/\(\s+/g,'(').replace(/([,;:])(?:\s*[,;:])+/g,'$1').replace(/\s{2,}/g,' ').replace(/^[\s,.;:—–-]+|[\s,;:—–-]+$/g,'').replace(/^\)+\s*/,'').replace(/\s*\.$/,'').trim();
const shut=r=>{let n=0;for(const c of r)n+=c==='('?1:c===')'?-1:0;return n>0?r.replace(/\s*\([^()]*$/,''):n<0?r.replace(/\)/g,m=>n++<0?'':m):r;};
/* укоротить по смыслу: сначала по знаку препинания, потом по слову */
function trim(r,max){if(r.length<=max)return r;let c=r.slice(0,max+1),i=Math.max(...[', ','; ',': ',' — ',' – ',' ('].map(x=>c.lastIndexOf(x)));
  c=i>max*.35?c.slice(0,i):c.replace(/\s+\S*$/,'').replace(/(?:\s+[«а-яё-]+(?:ых|их|ой|ого|его|ей|ую|юю|ые|ие|ий|ый|ая|яя|ому|ему|ым|им))+$/i,x=>c.length-x.length>max*.35?'':x);while(HANG.test(c))c=c.replace(/\s*\S+$/,'');return tidy(shut(c));}
const key=r=>r.split(/[^А-Яа-яЁёA-Za-z0-9]+/).filter(w=>w.length>2&&!MINOR.test(w));
/* часть предложения, которая относится именно к этой дате: границы — «;», точка и соседние даты */
function span(txt,t){
  const s=A.sentence(txt,t,true);let from=txt.lastIndexOf(s,t.at);if(from<0)from=0;let to=from+s.length;
  const all=A.dates(txt,true).filter(x=>x.at>=from&&x.end<=to),i=all.findIndex(x=>x.at===t.at),prev=all[i-1],next=all[i+1];
  const lead=txt.slice(from,t.at),rest=txt.slice(t.end,next?next.at:to),paren=/\(\s*$/.test(lead);
  const wordsIn=(a,b)=>key(txt.slice(a,b).replace(/\d+/g,'')).length;
  /* «…в 1997 г. Членом не стала»: точка после «г.» здесь закрывает предложение */
  const ends=/(?:^|\s)гг?\.\s+(?=[«А-ЯЁ])/g;let m;
  if(wordsIn(from,t.at)){const x=txt.slice(t.end,to).match(/^\s*гг?\.\s+(?=[«А-ЯЁ])/);if(x)to=t.end+x[0].length;}
  while((m=ends.exec(txt.slice(0,t.at))))if(m.index>=from&&wordsIn(from,m.index))from=m.index+m[0].length;
  if(next&&next.at<to){
    /* «12 мая — одно, 15 июня — другое»: после даты своя фраза; «одно (1992), другое (1995)»: своя фраза перед датой */
    const gap=txt.slice(t.end,next.at),c=Math.max(gap.lastIndexOf(', '),gap.lastIndexOf(' и '),gap.lastIndexOf('. '),gap.lastIndexOf(' ('));
    if(paren)to=t.end+(gap.startsWith(')')||/^\s*гг?\.\)/.test(gap)?gap.indexOf(')')+1:0);
    else if(wordsIn(t.end,next.at)>1)to=c>=0&&(wordsIn(t.end,t.end+c)>1||wordsIn(from,t.at)>1&&wordsIn(t.end+c,next.at))?t.end+c:next.at;
    else if(!prev&&wordsIn(from,t.at)>1)to=t.end;
  }
  if(prev&&prev.at>=from){
    const gap=txt.slice(prev.end,t.at);
    if(paren){const c=Math.max(gap.indexOf(', '),gap.indexOf(') '),gap.indexOf(' и '));from=c>=0&&wordsIn(prev.end+c+1,t.at)>0?prev.end+c+1:prev.end;}
    else if(wordsIn(t.end,to)>1){const c=Math.max(gap.lastIndexOf(', '),gap.lastIndexOf(' и '));from=c>=0?prev.end+c+(gap[c]===','?1:2):t.at;if(wordsIn(from,t.at)&&/^\s*[—–]/.test(txt.slice(t.end)))from=t.at;}
    else if(wordsIn(prev.end,t.at)>1){const c=gap.search(/, | и (?=[а-яё]+\s)/);from=c>=0&&wordsIn(prev.end+c+1,t.at)>1?prev.end+c+1:prev.end;}
  }
  return {from,to,whole:from<=txt.lastIndexOf(s,t.at)||from===0};
}
function about(txt,t){
  const c=span(txt,t),label=(txt.match(/^([А-ЯЁ][^.:;—\d]{2,40}):\s/)||[])[1],head=txt.slice(c.from,t.at),tail=txt.slice(t.end,c.to);
  let a=head.replace(/(?:^|\s)(?:[Сс] начала|[Вв] конце|[Вв] начале|[Кк] концу|[Дд]о|[Пп]осле|[Пп]еред|[Оо]коло|[Кк]|[Вв]о?|[Сс]о?|[Оо]т|[Пп]о|[Нн]а)\s*$/,' '),b=tail.replace(/^\s*(?:гг?\.?|года?|году|годах|годы|годов|вв?\.)(?=[\s,.;:)—–-]|$)/,' ');
  const done=/[.;!?»)]\s*$/.test(txt.slice(t.end,c.to).trimEnd())||c.to<txt.length;
  let r=tidy(a+' '+b);r=shut(r).replace(/(?:^|\s)(?:гг?|вв?)\.(?=\s|$)/g,' ').replace(/^(?:[Аа]|[Ии]|[Нн]о|[Зз]атем|[Пп]отом|[Тт]акже)[,\s]+(?=\S)/,'');r=tidy(r.replace(/^(?:\d{4}(?:[–-]\d{2,4})?(?:\s*,\s*|\s+и\s+|\s*))+(?:гг?\.?)?\s*[:—–]?\s*/,''));
  r=r.replace(/^(?:гг?|вв?)\.?\s*[:,]\s*/i,'');
  if(label&&c.from>0&&label.split(' ').length<4&&!/[.!?]\s/.test(txt.slice(label.length,c.from).replace(/(?:^|\s)(?:гг?|вв?|[А-ЯЁ]|долл|млн|млрд|тыс)\.\s/g,' '))&&!r.startsWith(label))r=label+': '+(/^[А-ЯЁ][а-яё]+(?:\s|$)/.test(r)&&!/^[А-ЯЁ][а-яё]+\s[А-ЯЁ]/.test(r)?r[0].toLowerCase()+r.slice(1):r);
  while(HANG.test(r))r=tidy(r.replace(/\s*\S+$/,''));
  const w=key(r),ok=w.filter(x=>!/^\d+$/.test(x)).length>=2&&w.some(x=>x.length>4);
  if(!ok)return {text:'',s:'',done,quiet:true,few:true};
  const own=new RegExp(`(?<!\\d)${t.y}(?!\\d)`).test(r),up=x=>x[0].toUpperCase()+x.slice(1);
  const text=up(trim(r,140));
  return {text,s:up(trim(r,46)),done,few:w.length<3,quiet:own||/\d{4}, \d{4}/.test(r)||LEAN.test(r)||/^(?:товарооборот|по \d{4})/i.test(r)||w.length<3||/^[а-яё]/.test(r)&&/^(?:\S+(?:ли|ла|ло|л|лись|лась|лось|лся))\s/.test(r)};
}

/* ---- решение ----
   Событие и фраза сравниваются по смыслу: кто (страны, организации, люди), что произошло, и остальные слова.
   Редкое слово весит больше частого; частота считается по событиям самого предмета, поэтому работает на любом материале */
let freq=null,freqN=0;
function rare(k){if(!freq||freqN!==A.events.length){freq=new Map();freqN=A.events.length;for(const e of A.events)for(const x of sign(e).all)freq.set(x.k,(freq.get(x.k)||0)+1);}
  if(k==='@by')return .12;const v=Math.log((freqN+20)/((freq.get(k)||0)+2))/Math.log((freqN+20)/2);return Math.max(.18,v);}
const sg=new WeakMap();
function sign(e){let r=sg.get(e);if(r&&r.t===e.text&&r.s===e.s)return r;const t=A.words.read(e.text),s=e.s?A.words.read(e.s):t,m=new Map([...t,...s].map(x=>[x.k,x])),head=e.text.replace(/\s*\([^)]*\)/g,'').split(/;|: /)[0];
  r={t:e.text,s0:e.s,s:e.s,all:[...m.values()],sets:[s,t,head.length<e.text.length?A.words.read(head):t]};sg.set(e,r);return r;}
/* какая доля смысла a есть в b */
const meet=(x,B)=>{let m=0;for(const [y,w] of B){if(w<=m)continue;const l=A.words.like(x.k,y);if(l*w>m)m=l*w;}return m;};
function part(a,B){let s=0,z=0;for(const x of a){const w=rare(x.k)*(x.t==='who'||x.t==='name'?1.25:1);z+=w;s+=w*meet(x,B);}return z?s/z:0;}
const sub=(l,t)=>l.filter(x=>x.t===t&&x.k!=='@by').map(x=>x.k);
/* ---- признаки пары «событие — фраза» ----
   Веса W выучены на готовых ответах и тысячах записанных по-разному событий: tools/train.js */
const W=/*W*/[-2.569,0.262,1.233,-0.279,-2.26,-0.343,3.645,-2.461,2.407,0.106,2.74,0.285,-0.695,0.327,0.348,-2.047,0.484,-2.821,0.355,-0.164,-0.896,-1.735,-0.545,-0.399,1.619,1.254,0.416,0.648,0.84,-0.459,-1.412,-0.682]/*W*/;
function frame(txt,t,{q,head='',prev=''}){
  const R=A.words.read,strip=s=>s.replace(/(?<![а-яё])(?:гг?|вв?)\./g,' '),sent=A.sentence(txt,t,true),c=span(txt,t);
  /* соседи даты: до ближайшего знака или другой даты, не дальше трёх-четырёх слов */
  const l=txt.slice(Math.max(c.from,t.at-60),t.at).split(/[,;:(]|\d{4}|\s[—–]\s/).pop(),r=(txt.slice(t.end,Math.min(c.to,t.end+70)).replace(/^\s*(?:гг?\.?|год[а-я]*)?\s*[)]?\s*[—–:]?\s*/,'').split(/[,;:()]|\d{4}|\s[—–]\s/)[0]);
  const no=x=>x.k!=='@by',clause=R(strip(txt.slice(c.from,t.at)+' '+txt.slice(t.end,c.to))).filter(no),S=R(strip(sent)).filter(no),edge=R(strip(l+' · '+r)).filter(no),C=[...R(head),...R(prev),...R(A.questions[q-1]||'')].filter(no);
  const M=l=>new Map([...l.map(x=>[x.k,1]),['@by',1]]);
  return {clause,S,side:edge,C,mc:M(clause),ms:M(S),mn:M(edge),mx:M([...C,...S]),who:side(txt.slice(c.from,c.to)),n:clause.reduce((z,x)=>z+rare(x.k),0),t};
}
const has=(a,b)=>a.some(k=>b.includes(k));
function traits(e,tier,f,many){
  const E=sign(e),own=new Map(E.all.map(x=>[x.k,1]));own.set('@by',1);const cov=B=>Math.max(...E.sets.map(s=>part(s,B)));
  const a=cov(f.mc),s=cov(f.ms),n=cov(f.mn),x=cov(f.mx),b=part(f.clause,own),d=part(f.side,own);
  const g=t=>{const w=sub(E.all,t),c=sub(f.clause,t),z=sub(f.S,t);return [has(c,w)?1:0,c.length&&w.length&&!has(c,w)?has(z,w)?.5:1:0];};
  const [wh,wm]=g('who'),[ah,am]=g('act'),[oh,om]=g('ord'),[nh,nm]=g('name'),lost=f.clause.length?1-Math.max(0,...f.clause.filter(x=>x.t!=='who').map(x=>meet(x,own)*Math.min(1,rare(x.k)*1.4))):0;
  const t5=tier===5?1:0,t4=tier===4?1:0,t2=tier===2?1:0,wide=e.date.includes('/')&&!f.t.y2?1:0;
  return [1,t5,t4,t2,wide,a,s,n,x,b,d,Math.sqrt(a*b),t5*a,t5*b,t5*lost,lost,wh,wm,t5*wm,ah,am,om,nh,nm,1/many,f.n<.6?1:0,Math.min(f.n,4)/4,t5*s,t5*x,t5/many,sub(f.clause,'who').length&&!sub(E.all,'who').length?1:0,sub(f.clause,'name').length&&!nh?1:0];
}
/* кто кого признал: слова одни и те же, а события разные */
const side=txt=>{const i=txt.search(/(?<![а-яё])призна(?!к)/i);if(i<0)return '';const who=s=>A.words.read(s).filter(x=>x.t==='who').map(x=>x.k),all=[...new Set(who(txt))];if(all.length>2)return '';
  const o=txt.match(/(?:независимост|суверенитет)[а-яё]*\s+([А-ЯЁ][а-яё]*(?:\s[А-ЯЁ][а-яё]*)?)/),obj=o&&who(o[1])[0]||(all.length>1?/признан(?!и)/i.test(txt)?all.find(k=>!who(txt.slice(i)).includes(k)):who(txt.slice(i).replace(/независимост.*/i,'')).at(-1):'');
  const to=obj||all.length===1&&all[0]!=='@by'&&'@by',by=all.find(k=>k!==to)||(to&&to!=='@by'?'@by':'');return to&&by?by+'>'+to:'';};
const dot=x=>x.reduce((s,v,i)=>s+v*(W[i]||0),0);
const rate=(l,f)=>{const m=[];for(const e of l){const tier=near(e.date,f.t);if(tier)m.push({e,tier});}
  for(const x of m){x.x=traits(x.e,x.tier,f,m.filter(y=>y.tier>=x.tier).length);x.s=dot(x.x)-(f.who&&(x.w=side(x.e.text))&&x.w!==f.who?4:0);}return m;};
/* несколько событий сразу — только если они подходят почти одинаково */
const best=(l,min)=>{const top=Math.max(-1e9,...l.map(x=>x.s));return top<min?[]:l.filter(x=>x.s>=min&&x.s>=top-1.1).sort((a,b)=>b.s-a.s);};
const BAR={own:0,far:1.2};
function find(txt,t,{q,own,head,prev}){
  /* «1990-е» — десятилетие, а не год */
  if(!real(t)||/^-(?:е|х|м|ми)(?![а-яё])/.test(txt.slice(t.end)))return null;
  const name=about(txt,t),f=frame(txt,t,{q,head,prev}),ids=l=>({ids:l.map(x=>x.e.id)}),mine=rate(own,f),got=best(mine,BAR.own);
  if(got.length)return ids(got);
  /* названа только дата: речь о том, что в этот день уже стоит */
  const exact=mine.filter(x=>x.tier===5),month=mine.filter(x=>x.tier===4);
  if(exact.length&&(!name.text||name.few))return name.done?ids(exact):null;
  if(month.length===1&&!name.text&&name.done)return ids(month);
  /* то же событие уже есть в другом вопросе: берём его, а не заводим второе такое же */
  const mineIds=new Set(own),full=t.y2||t.d?5:t.mo?4:2,here=names(' '+txt+' '+(A.questions[q-1]||'')+' '+(head||'')),alien=e=>{const n=names(' '+e.text+' '+(e.s||''));return n.size>0&&![...n].some(x=>here.has(x));};
  const far=best(rate(A.events.filter(e=>!mineIds.has(e)),f).filter(x=>(x.tier===full||full===2&&x.tier===1&&!x.e.date.includes('/'))&&!alien(x.e)),BAR.far);
  if(far.length)return ids(far.slice(0,3));
  return name.text&&name.done?{make:{text:name.text,s:name.s,quiet:name.quiet}}:null;
}
A.smart={find,about,iso,near,real,span,W,BAR,pairs:(txt,t,o)=>rate(o.own,frame(txt,t,o)),same:(a,b)=>over(both(a),both(b))};
})();
