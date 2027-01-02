/* ---------- правка ответа на месте ----------
   Правая кнопка или долгое нажатие — и текст меняется прямо там, где стоит. Сохраняется само.
   Дата в тексте проходит три ступени: замечена → понятно, о чём она (smart.js) → стоит на ленте и в тесте (notes.js).
   Абзацы — это p, li и h3 с постоянным именем data-k; у даты data-e — её события. Остальное из текста восстанавливается */
(()=>{
const A=window.APP,C=window.C,N=A.notes,S=A.smart,va=A.ans.root,esc=A.esc;
const BLOCK='p,li,h3',IN='.editing :is(p,li,h3)';
let ed=null,cur=null,timer=0,typing=false;
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const box=()=>va.querySelector(`${A.ans.brief?'.short':'.full'} [data-text]`);
const el=n=>n?.nodeType===1?n:n?.parentElement,blockOf=n=>el(n)?.closest?.(IN),blocks=()=>[...ed.querySelectorAll(BLOCK)];
const idsOf=e=>(e.dataset.e||'').split(' ').filter(Boolean),inText=b=>new Set([...b.querySelectorAll('.dt[data-e]')].flatMap(idsOf));
/* событие таким, какое оно сейчас: с тем, что уже поправлено, но ещё не записано */
const ev=id=>{const e=A.byId.get(id),x=ed.ev[id];return x?{l:2,...e,id,...x}:e;};

/* телефон и планшет: лента уходит, под текстом сразу клавиатура. То же условие — в notes.css */
const small=matchMedia('not all and (min-width:900px) and (min-height:520px), (hover:none)'),vv=window.visualViewport;

/* ---- каретка: номер знака внутри абзаца ---- */
function caret(block,end=true){const s=getSelection();if(!s.rangeCount)return -1;const r=s.getRangeAt(0),c=end?r.endContainer:r.startContainer,o=end?r.endOffset:r.startOffset;if(!block.contains(c))return -1;const q=document.createRange();q.selectNodeContents(block);q.setEnd(c,o);return q.toString().length;}
function place(block,n){const w=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);let t,last=null;while((t=w.nextNode())){last=t;if(n<=t.length){getSelection().collapse(t,n);return;}n-=t.length;}if(last)getSelection().collapse(last,last.length);else getSelection().collapse(block,0);}

/* ---- текст абзаца как данные ---- */
function readBlock(b){
  let s='';const d=[];
  const add=t=>{for(let c of t){if(/[\s\u00a0]/.test(c)){c=' ';if(!s||s.endsWith(' '))continue;}s+=c;}};
  (function walk(n){for(const c of n.childNodes){if(c.nodeType===3)add(c.data);else if(c.nodeType===1){const e=c.matches('.dt[data-e]')&&b.tagName!=='H3',at=s.length;walk(c);if(e&&s.length>at&&idsOf(c).length)d.push([at,s.length,idsOf(c)]);}}})(b);
  s=s.replace(/ $/,'');return {t:b.tagName==='H3'?'h':b.tagName==='LI'?b.parentElement.tagName.toLowerCase():'p',s,d:d.filter(l=>l[1]<=s.length)};
}
const sign=x=>x.t+'|'+x.s+'|'+x.d.map(l=>`${l[0]}-${l[1]}:${l[2]}`).join();

/* ---- начало и конец ---- */
va.addEventListener('keydown',e=>{if(!ed&&(e.key==='Enter'||e.key===' ')&&e.target.matches('span.dt')){e.preventDefault();e.target.click();}});
function enter(x,y){
  if(ed)return;const b=box();if(!b||!b.querySelector(BLOCK))return;
  const q=A.ans.q,rec=N.get(q),on=rec&&!rec.off?rec:null;
  for(const d of b.querySelectorAll('.dt')){d.dataset.o=d.textContent;d.removeAttribute('role');d.removeAttribute('tabindex');}
  va.querySelectorAll('.on').forEach(e=>e.classList.remove('on'));
  b.contentEditable='true';b.spellcheck=false;b.classList.add('editing');ed=b;A.held=true;va.dataset.look='focus';va.classList.add('edits','low');document.body.classList.add('quiet');clearTimeout(lowT);
  /* что было в начале: с этим сравнивается всё, что изменится */
  ed.q=q;ed.ev={};for(const id in on?.ev||{})ed.ev[id]={...on.ev[id]};ed.keep=new Set(on?.keep||[]);ed.rec=on;
  ed.was=new Map();ed.old=new Set();
  for(const e of blocks()){const r=readBlock(e);ed.was.set(e.dataset.k,{sig:sign(r),s:r.s});
    const l=new Set(r.d.map(d=>d[0]));for(const t of A.dates(r.s,true))if(!l.has(t.at))ed.old.add(e.dataset.k+'|'+r.s.slice(t.at,t.end));}
  const other=[...va.querySelectorAll('[data-text]')].filter(x=>x!==b);ed.other=new Set(other.flatMap(x=>[...inText(x)]));
  const linked=new Set([...ed.other,...inText(b)]);ed.free=A.ofQ(q).map(e=>e.id).filter(id=>!linked.has(id)&&!ed.keep.has(id));
  const nodes=A.ans.nodes;for(const li of track().children)li._ids=new Set(nodes[+li.firstChild.dataset.n].events.map(e=>e.id));
  ed.undo=[];ed.redo=[];ed.stamp=0;ed.dirty=false;ed.hushed=new Set();
  const line=document.createElement('i');line.className='ed-line';va.querySelector('.ans').append(line);ed.line=line;
  const r=x===undefined?null:document.caretRangeFromPoint?.(x,y);b.focus({preventScroll:true});
  if(r&&b.contains(r.startContainer)){getSelection().removeAllRanges();getSelection().addRange(r);}else place(b.querySelector(BLOCK),0);
  focus();A.words.load();room();
}
function leave(){
  if(!ed)return;halt();A.beads.open(track(),null);clearTimeout(timer);hint(null);typing=false;
  if(ed.dirty)for(const b of blocks())if(changed(b))scan(b,true);
  const b=ed,q=b.q,rec=b.dirty?collect():null;ed=null;cur=null;
  b.removeAttribute('contenteditable');b.classList.remove('editing');va.classList.remove('edits');if(!carry){va.classList.remove('low');document.body.classList.remove('quiet');}
  b.querySelectorAll('.cur').forEach(e=>e.classList.remove('cur'));const l=b.line;l.style.opacity=0;setTimeout(()=>l.remove(),250);
  b.querySelectorAll('.dt.seed').forEach(e=>e.replaceWith(...e.childNodes));b.normalize();
  for(const s of b.querySelectorAll('span.dt')){s.setAttribute('role','button');s.tabIndex=0;}
  getSelection().removeAllRanges();b.blur();A.held=false;
  if(rec)N.save(q,rec);
}
const changed=b=>{const w=ed.was.get(b.dataset.k);return !w||w.sig!==sign(readBlock(b));};
/* запись для хранения: нетронутый абзац остаётся ссылкой на исходный */
function collect(){
  const secs={...(ed.rec?.secs||{})},stored=new Map(Object.values(secs).flat().map(x=>[typeof x==='string'?x:x.k,x])),sheet=A.sheet(ed.q).secs;
  for(const root of ed.dataset.s!==undefined?[ed]:ed.querySelectorAll('section[data-s]')){
    const i=root.dataset.s,list=[];
    for(const b of root.querySelectorAll(BLOCK)){const k=b.dataset.k,r=readBlock(b),w=ed.was.get(k);if(!r.s)continue;list.push(w&&w.sig===sign(r)&&stored.has(k)?stored.get(k):w&&w.sig===sign(r)&&same(sheet,i,k,r)?k:{k,...r});}
    const own=sheet.find(s=>s.i===+i)?.items.map(x=>x.k)||[];
    if(list.length===own.length&&list.every((x,j)=>x===own[j]))delete secs[i];else secs[i]=list;}
  const used=new Set([...ed.other,...inText(ed),...ed.keep]),e={};
  for(const id in ed.ev){const x=ed.ev[id],o=A.base.find(b=>b.id===id);if(o?o.date!==x.date:used.has(id))e[id]=o?{date:x.date}:x;}
  return {secs,ev:e,keep:[...ed.keep]};
}
/* абзац не тронут, но мог быть показан с перенесённой датой: исходным он считается и тогда */
const same=(sheet,i,k)=>!!sheet.find(s=>s.i===+i)?.items.some(x=>x.k===k);

/* к исходному тексту и обратно: тихая строка в самом низу, появляется с первой правкой */
function trace(){for(const s of ['.short','.full']){const h=va.querySelector(s);if(!h||h.querySelector(':scope>.orig'))continue;const t=document.createElement('button');t.type='button';t.className='orig';t.textContent='Вернуть исходный текст';h.append(t);A.move(t,{opacity:0,filter:'blur(4px)'},{duration:420});}
  if(ed.rec===null&&N.get(ed.q)?.off)va.querySelectorAll('.orig').forEach(t=>A.say(t,'Вернуть исходный текст'));}
function focus(){
  const b=blockOf(getSelection().anchorNode);if(!ed||!b||b===cur&&ed.line.style.height)return;
  const from=cur;cur?.classList.remove('cur');cur=b;b.classList.add('cur');lineUp();
  if(from?.isConnected&&ed.dirty&&changed(from))scan(from,true);
}
function lineUp(){if(!ed||!cur?.isConnected)return;const o=va.querySelector('.ans').getBoundingClientRect(),r=cur.getBoundingClientRect(),q=ed.getBoundingClientRect(),l=ed.line;l.style.cssText=`left:${q.left-o.left-(innerWidth<900?12:22)}px;height:${r.height-6}px;transform:translateY(${r.top-o.top+3}px)`;hint();}
document.addEventListener('selectionchange',()=>{if(ed)focus();});
addEventListener('resize',lineUp);

/* ---- разбор абзаца ---- */
function moveTo(t,ids){
  /* строка могла называть событие грубее, чем оно известно: «в 1991 г.» о 25 августа. Меняется только то, что написано */
  const d=ev(ids[0]).date,[y,m,day]=d.split('-');
  return !t.y2&&!t.mo&&m&&!d.includes('/')?[t.y,m,day].filter(Boolean).join('-'):S.iso(t);
}
function scan(b,final){
  if(!ed||!b?.isConnected||typing||b.tagName==='H3')return;
  const txt=b.textContent.replace(/\u00a0/g,' '),spans=[];let at=0,wait=false;
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const d=n.parentElement.closest('.dt');if(d){const p=spans.at(-1);if(p?.el===d)p.end=at+n.length;else spans.push({at,end:at+n.length,ids:idsOf(d),el:d});}at+=n.length;}
  const was=ed.was.get(b.dataset.k),had=b._ids||=new Set(was?spansAt(was):[]),own=[...new Set([...A.ofQ(ed.q).map(e=>e.id),...Object.keys(ed.ev)])].map(ev).filter(Boolean);
  const sec=A.sheet(ed.q).secs.find(s=>s.i===+(b.closest('section[data-s]')||ed).dataset.s),head=sec&&!sec.brief?sec.title:'';
  const T=A.dates(txt,true).filter(S.real),out=[],lost=new Set(had);
  for(const s of spans)if(s.ids.length&&T.some(t=>t.at===s.at&&t.end===s.end&&s.el.dataset.o===txt.slice(t.at,t.end)))s.ids.forEach(i=>lost.delete(i));
  for(const t of T){
    const word=txt.slice(t.at,t.end),s=spans.find(s=>s.at<t.end&&s.end>t.at),about=()=>S.find(txt,t,{q:ed.q,own,head});
    if(s?.ids.length&&s.at===t.at&&s.end===t.end&&s.el.dataset.o===word){
      /* дата та же, а предложение вокруг неё уже о другом */
      const sent=A.sentence(txt,t,true),be=s.el._s??=was?sentOf(was.s,word):sent;
      if(sent!==be){const es=s.ids.map(ev).filter(Boolean),fit=x=>Math.max(0,...es.map(e=>S.same(e.text+' '+(e.s||''),x)));
        if(es.length===1&&es[0].mine||ed.ev[s.ids[0]]?.text){const a=S.about(txt,t);if(a.text&&(a.done||final)){const e=ed.ev[s.ids[0]];if(e?.text){e.text=a.text;e.s=a.s;a.quiet?e.quiet=1:delete e.quiet;}}}
        else if(s.el._auto){const r=about();
          if(r&&String(r.ids)!==String(s.ids)){s.ids.forEach(i=>{if(!r.ids?.includes(i))lost.add(i);});out.push({...born(t,r),auto:true});continue;}}
        else if(fit(sent)<.34&&fit(be)>=.34){const r=about();if(r?.make||r?.ids&&!r.ids.some(i=>s.ids.includes(i))){s.ids.forEach(i=>lost.add(i));out.push(born(t,r));continue;}}}
      out.push({...t,ids:s.ids,el:s.el});continue;}
    /* дату поправили */
    let from=s?.ids.length?s.ids:null;
    if(!from&&lost.size&&T.filter(x=>!spans.some(s=>s.at===x.at&&s.ids.length)).length===1){const sent=A.sentence(txt,t,true),l=[...lost].filter(i=>{const e=ev(i);return e&&S.same(e.text+' '+(e.s||''),sent)>=.9;});if(l.length)from=l;}
    if(from&&(from=from.filter(ev)).length){
      const r=about(),to=from.every(i=>ev(i).date===ev(from[0]).date);
      if(r?.ids?.some(i=>from.includes(i))){out.push({...t,ids:r.ids.filter(i=>from.includes(i)),fresh:true});continue;}
      if(to&&!r?.ids){
        const sent=A.sentence(txt,t,true),hit=from.length>1?from.filter(i=>S.same(ev(i).text+' '+(ev(i).s||''),sent)>=.9):from,go=hit.length?hit:from,d=moveTo(t,go);
        for(const i of from){if(go.includes(i)){const e=ev(i);ed.ev[i]=e.mine||ed.ev[i]?.text?{date:d,text:e.text,s:e.s,...(e.quiet?{quiet:1}:{})}:{date:d};lost.delete(i);}else ed.keep.add(i);}
        out.push({...t,ids:go,fresh:true});continue;}
      if(r?.ids){out.push({...t,ids:r.ids,fresh:true});continue;}
    }
    if(!s&&ed.old.has(b.dataset.k+'|'+word)&&!final)continue;
    /* число без года стояло здесь и раньше и ни с чем не связано: год, вписанный рядом, к нему не относится */
    if(!s&&ed.old.has(b.dataset.k+'|'+word)&&!/\d{4}/.test(word))continue;
    if(!s&&ed.old.has(b.dataset.k+'|'+word)&&was&&sentOf(was.s,word)===A.sentence(txt,t,true).trim())continue;
    out.push({...born(t,S.find(final&&!/[.;!?]\s*$/.test(txt)?txt.trimEnd()+'.':txt,t,{q:ed.q,own,head})),auto:true});
  }
  /* дату ещё набирают: пока она не дописана, ничего не уходит */
  if(!final)for(const s of spans)if(s.ids.length&&/\d/.test(s.el.textContent)&&!T.some(t=>t.at<s.end&&t.end>s.at))wait=true;
  if(wait)return;
  for(const t of out)for(const i of t.ids||[]){const e=A.byId.get(i);if(e?.mine&&!ed.ev[i])ed.ev[i]={date:e.date,text:e.text,s:e.s,...(e.quiet?{quiet:1}:{})};}
  const key=l=>l.map(t=>`${t.at}:${t.end}:${t.ids?.length?t.ids.join(' '):'?'}`).join();
  if(key(out)!==key(spans)){
    const c=b===cur?caret(b):-1,f=document.createDocumentFragment();let last=0;
    for(const t of out){f.append(txt.slice(last,t.at));const s=document.createElement('span');s.className='dt'+(t.ids?'':' seed');if(t.ids)s.dataset.e=t.ids.join(' ');s.dataset.o=s.textContent=txt.slice(t.at,t.end);s._s=A.sentence(txt,t,true);s._auto=t.auto||t.el?._auto;f.append(s);t.node=s;last=t.end;}
    f.append(txt.slice(last));if(txt.endsWith(' ')){const l=f.lastChild;if(l?.nodeType===3)l.data=l.data.replace(/ $/,'\u00a0');}
    b.replaceChildren(f);if(!b.textContent)b.append(document.createElement('br'));if(c>=0)place(b,c);
  }else for(const t of out)t.node=t.el||spans.find(s=>s.at===t.at)?.el;
  for(const s of b.querySelectorAll('.dt'))s.dataset.o=s.textContent;
  b._ids=inText(b);
  strip(out.filter(t=>t.fresh&&t.ids&&t.node));
  lineUp();
}
const sentOf=(s,word)=>{const t=A.dates(s,true).find(t=>s.slice(t.at,t.end)===word);return t?A.sentence(s,t,true).trim():'';};
const spansAt=w=>w.sig.split('|').at(-1).split(/,(?=\d+-\d+:)/).flatMap(x=>(x.split(':')[1]||'').split(',')).filter(Boolean);
function born(t,r){
  if(!r)return {...t};if(r.ids)return {...t,ids:r.ids,fresh:true};
  const id=uid('u');ed.ev[id]={date:S.iso(t),text:r.make.text,s:r.make.s,...(r.make.quiet?{quiet:1}:{})};return {...t,ids:[id],fresh:true};
}

/* ---- лента внизу ----
   Какой она должна быть, считается заново, а на экране меняется только разница */
const track=()=>va.querySelector('.strip-track');
function want(){
  const ids=[...new Set([...ed.free,...ed.keep,...ed.other,...inText(ed)])].map(ev).filter(Boolean).map(e=>({...e,period:N.period(e.date)}));
  const n=d=>{const p=d.split('/')[0].split('-').map(Number);return p[0]*10000+(p[1]||0)*100+(p[2]||0);},pos=new Map(A.events.map((e,i)=>[e.id,i]));
  return A.group(ids.sort((a,b)=>a.period-b.period||n(a.date)-n(b.date)||(pos.get(a.id)??1e9)-(pos.get(b.id)??1e9)));
}
function strip(fresh=[]){
  if(!va.contains(ed))return;const tr=track(),W=want(),L=[...tr.children].filter(x=>!x.classList.contains('bye')),used=new Set(),seats=[];
  for(const w of W){const ids=new Set(w.events.map(e=>e.id));let li=L.find(x=>!used.has(x)&&[...x._ids].some(i=>ids.has(i))),isNew=false;
    if(!li){li=A.beads.make();isNew=true;}
    used.add(li);seats.push({li,w,ids,isNew});}
  const gone=L.filter(x=>!used.has(x)),big=gone.filter(x=>[...x._ids].some(i=>(ev(i)||{}).l>=3)&&!x._pass);
  for(const x of used)calmDown(x);
  const leaving=gone.filter(x=>!big.includes(x)),joined=new Map();
  /* важная дата не исчезает молча: точка предупреждает и даёт вернуть */
  for(const x of big)if(!x._warn){const sp=x.querySelector('span');x._was=sp.textContent;x.classList.add('warn');A.say(sp,'Важная дата. Вернуть');x._warn=setTimeout(()=>{x._pass=true;calmDown(x,true);if(ed)strip();},7000);x.onclick=e=>{e.stopPropagation();restore(x);};center(x);}
  const order=[...seats];for(const x of big){const i=L.indexOf(x),next=L.slice(i+1).find(y=>used.has(y)),k=next?order.findIndex(s=>s.li===next):order.length;order.splice(k<0?order.length:k,0,{li:x});}
  /* событие встало к тому, что уже было в этот день: узел раскрывается и показывает оба */
  for(const t of fresh){const s=seats.find(s=>t.ids.some(i=>s.ids.has(i)));if(s&&!joined.has(s.li))joined.set(s.li,{t,s,id:t.ids.find(i=>s.ids.has(i))});}
  const by=leaving.length?L.indexOf(leaving[0]):order.findIndex(s=>s.isNew);
  A.beads.glide(tr,()=>{
    for(const x of leaving)A.beads.sink(x);
    order.forEach(({li,w,ids},k)=>{const at=tr.children[k];
      if(w){li._ids=ids;A.beads.fill(li,w);}
      li.classList.toggle('up',k%2===0);li.classList.toggle('down',k%2===1);li.classList.toggle('end',k===order.length-1);if(at!==li)tr.insertBefore(li,at||null);});
    for(const x of tr.querySelectorAll('.bye'))tr.append(x);
    tr.style.setProperty('--n',order.length);tr.style.setProperty('--x',tr.querySelector('li.open:not(.bye)')?.style.getPropertyValue('--m')||0);
  },{wait:leaving.length?130:0,by:by<0?0:by});
  hint(order.map(o=>o.li).filter(x=>x._warn));
  for(const [li,{t,s,id}] of joined){if(li.classList.contains('many'))A.beads.open(tr,li,[id]);light(t.node,li,s.isNew,A.beads.dot(li,id));}
}
function calmDown(x,stay){if(!x._warn)return;clearTimeout(x._warn);x._warn=0;x.onclick=null;x.classList.remove('warn');if(tip?.of.includes(x))hint(tip.of.filter(y=>y!==x));if(!stay){x._pass=false;A.say(x.querySelector('span'),x._was);}}
/* ленты на телефоне не видно, поэтому о важной дате говорит строка под абзацем, из которого она ушла */
let tip=null;
function hint(of=tip?.of){
  if(!of?.length||!small.matches){const t=tip;tip=null;if(t){t.style.pointerEvents='none';A.calm.matches?t.remove():t.animate([{},{opacity:0,filter:'blur(4px)'}],{duration:200,fill:'forwards'}).onfinish=()=>t.remove();}return;}
  if(!tip){tip=document.createElement('button');tip.type='button';tip.className='ed-tip';tip.tabIndex=-1;tip.textContent='Важная дата. Вернуть';const t=tip;t.onclick=e=>{e.stopPropagation();for(const x of t.of)restore(x);};va.querySelector('.ans').append(t);
    if(!A.calm.matches)t.animate([{opacity:0,filter:'blur(4px)',translate:'0 -6px'},{}],{duration:280,easing:'ease-out'});}
  tip.of=of;if(!cur?.isConnected)return;const o=va.querySelector('.ans').getBoundingClientRect(),r=cur.getBoundingClientRect();tip.style.transform=`translateY(${(r.bottom-o.top+4).toFixed(1)}px)`;
}
const center=li=>A.beads.center(li);
/* дата понята: свет проходит по ней в тексте, уходит вниз и зажигает точку на ленте */
function light(s,e,isNew,dot){
  if(!small.matches)center(e);if(A.calm.matches)return;
  s.classList.add('glow');setTimeout(()=>s.classList.remove('glow'),1100);
  if(isNew){e.firstChild.animate([{opacity:0,filter:'blur(6px)'},{opacity:0,filter:'blur(6px)',offset:.62},{}],{duration:1250,easing:'ease-out'});dot.animate([{transform:'scale(0)'},{transform:'scale(0)',offset:.6},{transform:'scale(2.1)',background:'var(--t)',offset:.74},{}],{duration:1250});}
  const r=s.getBoundingClientRect(),y=r.bottom-1,T=900,line=va.querySelector('.strip-line');if(y<0||y>document.documentElement.clientHeight)return;
  /* ленты не видно: свет проходит под датой и гаснет на ней же */
  if(small.matches){Light.run({y:y-50,h:100,ms:640,draw:(q,p)=>{if(!s.isConnected)return;const a=Math.min(1,q/.5),e=1-(1-a)**3,f=Math.max(0,(q-.5)/.5),b=s.getBoundingClientRect();p.move(b.bottom-51);p.beam(b.left,b.left+b.width*e,b.bottom-1,{o:.9*(1-f)**2,from:.15+.5*f,w:1.6,glow:.7});}});return;}
  Light.run({y:y-120,h:240,ms:T,draw:(q,p)=>{
    if(!dot.isConnected)return;
    const a=Math.min(1,q/.3),z=Math.max(0,(q-.3)/.5),m=z<1?z*z*(3-2*z):1,f=Math.max(0,(q-.8)/.2),L=line.getBoundingClientRect().top+.5,d=dot.getBoundingClientRect(),X=d.left+d.width/2;
    /* отрезок под датой стягивается к точке, пока опускается */
    const yy=y+(L-y)*m,c=(r.left+r.right)/2+(X-(r.left+r.right)/2)*m,h=(r.width/2)*(1-m*.55)*a;
    p.move(yy-120);if(f<1)p.beam(z?c-h:r.left,z?c+h:r.left+r.width*a,yy,{o:.95*(1-f),from:z?.25:.1,w:1.8,glow:.6+m*.4});
    if(m>.9)p.spot(X,L,54,.9*(1-f)*Math.min(1,(m-.9)*10));
  }});
}

/* ---- шаг назад ----
   Разметка дат меняет текст из кода, поэтому своя память: снимок перед каждым новым действием */
const shot=()=>{const b=blockOf(getSelection().anchorNode);return {html:ed.innerHTML,ev:JSON.stringify(ed.ev),keep:[...ed.keep],i:b?blocks().indexOf(b):-1,c:b?caret(b):0};};
function snap(kind){const t=performance.now();if(kind!==ed.kind||t-ed.stamp>900){ed.undo.push(shot());if(ed.undo.length>120)ed.undo.shift();}ed.kind=kind;ed.stamp=t;ed.redo.length=0;}
function back(from,to){const s=from.pop();if(!s)return;mark();to.push(shot());ed.kind='';ed.innerHTML=s.html;ed.querySelectorAll('.cur,.glow').forEach(e=>e.classList.remove('cur','glow'));ed.ev=JSON.parse(s.ev);ed.keep=new Set(s.keep);cur=null;
  const b=blocks()[s.i]||blocks()[0];if(b){place(b,s.c);focus();}part();strip();touched(true);}
/* вернуть важную дату: её абзац становится таким, каким был в последний раз с ней */
function restore(li){
  const ids=[...li._ids];calmDown(li);const s=[...ed.undo].reverse().map(s=>{const d=document.createElement('div');d.innerHTML=s.html;return d;}).find(d=>ids.some(i=>inText(d).has(i)));if(!s)return;
  ed.undo.push(shot());ed.kind='';
  const from=[...s.querySelectorAll(BLOCK)],b=from.find(x=>ids.some(i=>inText(x).has(i))),now=blocks().find(x=>x.dataset.k===b.dataset.k);b.classList.remove('cur');
  for(const i of ids){const e=A.base.find(e=>e.id===i);if(e)delete ed.ev[i];if(ed.rec?.ev[i])ed.ev[i]={...ed.rec.ev[i]};}
  if(now)now.replaceWith(b);
  else{const prev=from[from.indexOf(b)-1],p=prev&&blocks().find(x=>x.dataset.k===prev.dataset.k);
    if(p&&p.parentElement.tagName===(b.tagName==='LI'?p.parentElement.tagName:'SECTION'))p.after(b);else if(p)(p.tagName==='LI'?p.parentElement:p).after(b.tagName==='LI'?wrap(b):b);else (ed.querySelector('section')||ed).prepend(b.tagName==='LI'?wrap(b):b);}
  cur=null;place(b,b.textContent.length);focus();strip();touched();
}
const wrap=li=>{const u=document.createElement('ul');u.append(li);return u;};

/* ---- ввод ----
   Буквы ставит браузер; всё, что меняет сами абзацы, делается здесь, одинаково во всех браузерах */
const empty=b=>{if(!b.textContent&&!b.querySelector('br'))b.replaceChildren(document.createElement('br'));};
function drop(b){const p=b.parentElement;b.remove();if(/^[UO]L$/.test(p.tagName)&&!p.children.length)p.remove();}
function cutRange(r){/* выделение через несколько абзацев */
  const l=blocks(),a=blockOf(r.startContainer)||l.find(b=>r.intersectsNode(b)),z=blockOf(r.endContainer)||l.filter(b=>r.intersectsNode(b)).at(-1);if(!a||!z)return;
  const at=a.contains(r.startContainer)?caret(a,false):0,i=l.indexOf(a),j=l.indexOf(z);
  if(a===z){r.deleteContents();empty(a);place(a,at);return;}
  const h=document.createRange();h.selectNodeContents(a);if(a.contains(r.startContainer))h.setStart(r.startContainer,r.startOffset);const t=document.createRange();t.selectNodeContents(z);if(z.contains(r.endContainer))t.setStart(r.endContainer,r.endOffset);
  const tail=t.extractContents();h.deleteContents();a.append(tail);for(let k=i+1;k<=j;k++)drop(l[k]);a.normalize();empty(a);place(a,at);
}
function split(){
  const r=getSelection().getRangeAt(0),b=blockOf(r.startContainer);if(!b)return;
  if(b.tagName==='LI'&&!b.textContent.trim()){const u=b.parentElement,p=document.createElement('p'),rest=[...u.children].slice([...u.children].indexOf(b)+1);p.dataset.k=uid('n');p.append(document.createElement('br'));u.after(p);if(rest.length){const v=document.createElement(u.tagName);v.append(...rest);p.after(v);}drop(b);place(p,0);return;}
  const t=document.createRange();t.selectNodeContents(b);t.setStart(r.startContainer,r.startOffset);const n=document.createElement(b.tagName==='LI'?'li':'p');n.dataset.k=uid('n');n.append(t.extractContents());
  n.querySelectorAll('.dt:empty').forEach(e=>e.remove());b.querySelectorAll('.dt:empty').forEach(e=>e.remove());b.after(n);b.normalize();n.normalize();empty(b);empty(n);place(n,0);
}
function join(a,b){/* b приклеивается к a */
  if(!a||!b||a.closest('section')!==b.closest('section'))return;
  if(!b.textContent.trim()){const n=a.textContent.length;drop(b);place(a,n);return;}
  if(!a.textContent.trim()&&a.tagName!=='H3'){drop(a);place(b,0);return;}
  if(a.tagName==='H3'||b.tagName==='H3')return;
  a.querySelector('br')?.remove();b.querySelector('br')?.remove();const n=a.textContent.length;a.append(...b.childNodes);drop(b);a.normalize();place(a,n);
}
function type(text){const s=getSelection(),r=s.getRangeAt(0);if(!r.collapsed)cutRange(r);const b=blockOf(s.anchorNode);if(!b||!text)return;const c=caret(b),x=document.createTextNode(text);b.querySelector('br')?.remove();
  const d=el(s.anchorNode).closest('.dt'),at=s.getRangeAt(0);if(d&&caret(d)===d.textContent.length)d.after(x);else if(d&&!caret(d))d.before(x);else at.insertNode(x);b.normalize();place(b,c+text.length);}
/* абзац вырос, разделился или исчез — текст под ним отъезжает, а не перескакивает. Тот, где каретка, не трогается */
let spot=null;
const around_=()=>[...blocks().map(b=>[b.dataset.k,b]),...[...(ed.closest('.short,.full')?.children||[])].filter(x=>x!==ed&&!x.contains(ed)).map(x=>[x,x])];
function mark(){if(!ed||A.calm.matches)return;const y=ed.getBoundingClientRect().top;spot=new Map(around_().map(([k,b])=>[k,b.getBoundingClientRect().top-y]));}
function part(){const was=spot;spot=null;if(!ed||!was)return;const l=around_(),me=blockOf(getSelection().anchorNode);for(const [,b] of l)for(const a of b.getAnimations())if(a.id==='slide')a.cancel();
  const y=ed.getBoundingClientRect().top,H=innerHeight;
  for(const [b,d,t] of l.filter(([k,b])=>was.has(k)&&b!==me).map(([k,b])=>{const t=b.getBoundingClientRect().top;return [b,was.get(k)-(t-y),t];}))if(Math.abs(d)>.5&&Math.min(t,t+d)<H+100&&Math.max(t,t+d)>-400)b.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:340,easing:A.EASE}).id='slide';}
va.addEventListener('beforeinput',e=>{
  if(!ed)return;const k=e.inputType,s=getSelection(),r=s.rangeCount&&s.getRangeAt(0);if(!r)return;mark();
  if(k==='historyUndo'||k==='historyRedo'){e.preventDefault();k==='historyUndo'?back(ed.undo,ed.redo):back(ed.redo,ed.undo);return;}
  if(/^(format|insertFromDrop|deleteByDrag|insertOrdered|insertUnordered|insertHorizontal)/.test(k)){e.preventDefault();return;}
  if(k==='insertFromPaste'||e.isComposing&&!e.cancelable)return;
  const del=k.startsWith('delete'),many=!r.collapsed&&blockOf(r.startContainer)!==blockOf(r.endContainer),own=f=>{e.preventDefault();snap('cut');f();part();touched();};
  if(k==='insertParagraph'||k==='insertLineBreak')return own(()=>{if(!r.collapsed)cutRange(r);split();});
  if(many)return own(()=>{cutRange(r);if(!del)type(e.data||'');});
  if(del&&r.collapsed){const b=blockOf(r.startContainer);if(!b)return;const c=caret(b),l=blocks(),i=l.indexOf(b),fwd=/Forward/.test(k);
    if(!fwd&&!c)return own(()=>join(l[i-1],b));
    if(fwd&&c>=b.textContent.length)return own(()=>join(b,l[i+1]));}
  snap(del?'del':'ins');
});
/* то, что дописано сразу за датой, датой не становится */
function spill(){const s=el(getSelection().anchorNode)?.closest('.editing .dt');if(!s)return;const o=s.dataset.o||'',t=s.textContent;
  if(t.length<=o.length||!t.startsWith(o)||/^\d/.test(t.slice(o.length)))return;const x=document.createTextNode(t.slice(o.length)),c=caret(cur);s.textContent=o;s.after(x);if(c>=0)place(cur,c);}
function touched(quick){
  if(!ed)return;ed.dirty=true;focus();trace();lineUp();reveal();clearTimeout(timer);
  timer=setTimeout(()=>{if(!ed)return;if(typing){touched();return;}for(const b of blocks())if(b===cur||!ed.was.has(b.dataset.k)&&!b._ids)scan(b,b!==cur);strip();draft();},quick?900:650);
}
/* пауза — и набранное уже записано, даже если вкладку закроют */
function draft(){if(ed?.dirty)N.draft(ed.q,collect());}
addEventListener('pagehide',draft);document.addEventListener('visibilitychange',()=>{if(document.hidden)draft();});
va.addEventListener('compositionstart',()=>{typing=true;});va.addEventListener('compositionend',()=>{typing=false;});
va.addEventListener('input',()=>{if(!ed)return;part();focus();if(cur&&!typing)spill();touched();});
va.addEventListener('paste',e=>{if(!ed)return;e.preventDefault();const l=e.clipboardData.getData('text/plain').split(/\r?\n+/).map(s=>s.replace(/\s+/g,' ')).filter((s,i,a)=>s.trim()||a.length===1);if(!l.length)return;mark();snap('paste');ed.kind='';
  l.forEach((s,i)=>{if(i)split();type(l.length>1?s.trim():s);});part();touched();});
for(const t of ['dragover','drop'])va.addEventListener(t,e=>{if(ed)e.preventDefault();});

/* ---- клавиатура телефона ----
   Как в обычном блокноте: пока строке есть куда опускаться, страница стоит; дошла до нижней границы — страница поднимается ровно на строку,
   и граница остаётся на месте. Граница на строку выше края: каретка никогда не уходит под клавиатуру, и Safari незачем двигать страницу самому.
   Положение считается в координатах документа (visualViewport.pageTop): когда открыта клавиатура, Safari сдвигает видимую часть внутри окна,
   и координаты окна с экраном не совпадают.
   Под текстом добавляется столько места, сколько закрыла клавиатура: последние строки тоже можно поднять */
let roomT=0,pad=0,lowT=0;
const shut=()=>vv?Math.max(0,Math.round(document.documentElement.clientHeight-vv.height)):0;
const pageTop=()=>vv?vv.pageTop:scrollY,docTop=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y;};
function caretBox(){
  const s=getSelection();if(!s.rangeCount)return null;const r=s.getRangeAt(0).cloneRange();r.collapse(false);let b=[...r.getClientRects()].at(-1);if(b?.height)return b;
  if(r.startContainer.nodeType===3&&r.startOffset){r.setStart(r.startContainer,r.startOffset-1);b=[...r.getClientRects()].at(-1);if(b?.height)return b;}
  return cur?.getBoundingClientRect()||null;
}
/* доводка: пружина без отскока. Новая строка на ходу лишь переставляет цель, скорость сохраняется */
const ride={raf:0,left:0,v:0,last:0};
function halt(){cancelAnimationFrame(ride.raf);ride.raf=0;ride.left=ride.v=0;}
function glide(by){
  ride.left=by;if(ride.raf)return;ride.last=0;ride.v=0;
  ride.raf=requestAnimationFrame(function f(t){
    const dt=Math.min(.04,ride.last?(t-ride.last)/1000:.016),w=26;ride.last=t;
    /* left — сколько осталось, v — скорость; точное решение, от частоты кадров не зависит */
    const c=-ride.v+w*ride.left,e=Math.exp(-w*dt),left=(ride.left+c*dt)*e,v=-(c-w*(ride.left+c*dt))*e;
    const end=Math.abs(left)<.4&&Math.abs(v)<14,y=scrollY;scrollTo(0,y+ride.left-(end?0:left)+(ride.part||0));
    ride.part=end?0:y+ride.left-left+(ride.part||0)-scrollY;if(Math.abs(ride.part)>2)ride.part=0;
    ride.left=end?0:left;ride.v=end?0:v;ride.raf=end?0:requestAnimationFrame(f);
  });
}
for(const e of ['touchstart','wheel'])addEventListener(e,halt,{passive:true});
function reveal(){
  if(!ed||!small.matches||vv&&vv.scale>1.05)return;const c=caretBox(),a=va.querySelector('.ans');if(!c)return;
  const y=docTop(a)+c.top-a.getBoundingClientRect().top-pageTop(),z=y+c.height,H=vv?vv.height:innerHeight,line=Math.min(40,H*.12);
  const low=H-16-line,top=16+line,by=z>low?z-low:y<top?y-top:0;
  if(!by){if(ride.raf)halt();return;}
  /* за самый край — сразу, в том же кадре; остальное плавно */
  const now=A.calm.matches?by:z>H-12?z-(H-12):y<8?y-8:0;
  if(now)scrollBy(0,now);if(Math.abs(by-now)>.5)glide(by-now);else halt();
}
function room(){
  clearTimeout(roomT);if(!small.matches&&!pad)return;
  /* клавиатура выезжает в несколько шагов: место даётся сразу, а строка подводится, когда она встала */
  const k=ed&&!(vv?.scale>1.05)?shut():0;
  if(k>pad&&k>100){pad=k;va.style.setProperty('--kb',k+'px');}
  roomT=setTimeout(()=>{
    if(ed){if(shut()>100)reveal();return;}if(!pad||shut()>100)return;
    /* место под клавиатурой больше не нужно; если страница стоит в нём, сначала она плавно возвращается */
    const max=document.documentElement.scrollHeight-pad-innerHeight,off=()=>{if(ed)return;pad=0;va.style.removeProperty('--kb');};
    if(scrollY>max&&document.body.dataset.view==='a'){A.scroll(Math.max(0,max),true);roomT=setTimeout(off,A.calm.matches?0:560);}else off();
  },ed?140:260);
}
vv?.addEventListener('resize',room);
/* клавиатуру убрали галочкой — правка окончена, лента возвращается */
va.addEventListener('focusout',()=>{const b=ed;if(!b||!small.matches)return;setTimeout(()=>{if(ed===b&&document.hasFocus()&&!document.hidden&&document.activeElement!==b&&!document.querySelector('.mpan.on'))leave();},120);});
/* пока меняются версии ответа, клавиатуру держит незаметное поле: иначе она закрылась бы и открылась снова */
let keep=null;
function hold(){
  if(!small.matches)return;keep=document.createElement('input');keep.className='ed-keep';keep.tabIndex=-1;keep.setAttribute('aria-hidden','true');keep.autocomplete='off';keep.style.top=pageTop()+(vv?vv.height:innerHeight)*.4+'px';document.body.append(keep);keep.focus({preventScroll:true});
  clearTimeout(lowT);lowT=setTimeout(free,2200);
}
function free(){clearTimeout(lowT);keep?.remove();keep=null;if(!ed){va.classList.remove('low');document.body.classList.remove('quiet');}}

/* ---- жесты ---- */
addEventListener('contextmenu',e=>{
  if(document.body.dataset.view!=='a'||e.target.closest('.menu,.mpan,a[href^="http"]'))return;e.preventDefault();e.stopImmediatePropagation();
  if(lp||performance.now()<mute)return;ed?leave():start(e.clientX,e.clientY);
},true);
let lp=null,mute=0;
va.addEventListener('touchstart',e=>{lp=null;if(ed||e.touches.length!==1||e.target.closest('.strip,a,.back,.orig'))return;const t=e.touches[0],me=lp={x:t.clientX,y:t.clientY,on:false};me.t=setTimeout(()=>{if(lp===me){me.on=true;A.held=true;navigator.vibrate?.(10);va.classList.add('near');}},360);},{passive:true});
va.addEventListener('touchmove',e=>{const t=e.touches[0];if(lp&&!lp.on&&Math.hypot(t.clientX-lp.x,t.clientY-lp.y)>9){clearTimeout(lp.t);lp=null;}},{passive:true});
va.addEventListener('touchend',e=>{const m=lp;if(!m)return;clearTimeout(m.t);lp=null;va.classList.remove('near');if(m.on){e.preventDefault();mute=performance.now()+500;start(m.x,m.y);if(!ed)A.held=false;}},{passive:false});
va.addEventListener('touchcancel',()=>{if(lp){clearTimeout(lp.t);if(lp.on)A.held=false;}lp=null;va.classList.remove('near');});
/* нажали на заголовок посреди правки: текст сменяется другой версией, и правка продолжается в ней */
let carry=false;
addEventListener('pointerdown',e=>{carry=false;if(ed&&!e.button&&!e.target.closest('.editing,.strip,.menu,.ed-tip')){carry=!!e.target.closest('#flip');if(carry)hold();leave();}},true);
va.addEventListener('click',e=>{if(carry)e.target.closest('#flip')?start():free();carry=false;});
/* пока версии сменяются, правка ждёт: она относится к той, что появится */
function start(x,y){const f=A.ans.turned;if(f)f.then(()=>start(x,y));else{enter(x,y);if(keep)free();}}
/* лента под рукой, а каретка остаётся в тексте */
va.addEventListener('mousedown',e=>{if(ed&&e.target.closest('.strip,.ed-tip'))e.preventDefault();});
addEventListener('keydown',e=>{if(!ed)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave();return;}
  if((e.ctrlKey||e.metaKey)&&!e.altKey){const k=e.code;if(k==='KeyZ'||k==='KeyY'){e.preventDefault();k==='KeyY'||e.shiftKey?back(ed.redo,ed.undo):back(ed.undo,ed.redo);}else if(k==='KeyB'||k==='KeyI'||k==='KeyU')e.preventDefault();}
  e.stopPropagation();},true);
addEventListener('hashchange',()=>{leave();if(keep)free();});
C.editing=()=>!!ed;C.leave=leave;
})();
