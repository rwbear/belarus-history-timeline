/* ---------- правки ----------
   Исходные ответы и события не меняются никогда. Правка лежит отдельно, по одной записи на вопрос, и накладывается сверху:
     {at, off, secs:{раздел:[ 'имя исходного абзаца' | {k,t,s,d} ]}, ev:{id:{date,text,s,quiet}}, keep:[id]}
       at    когда изменено, в секундах: при встрече двух записей остаётся более поздняя
       off   1 — показывать исходный текст, правка хранится
       secs  только изменённые разделы: порядок абзацев и то, что в них написано; d — даты: [[начало, конец, [события]]]
       ev    новые события и исходные, у которых поправлена дата
       keep  события, которые остаются в вопросе, хотя текст о них больше не говорит
   Из этого каждый раз заново собирается всё остальное: лента, связи, тесты.
     A.notes.get(q)           запись или null
     A.notes.save(q,rec)      записать правку
     A.notes.flip(q)          исходный текст ↔ правка
     A.notes.put({q:rec})     записи с другого устройства: более поздняя побеждает
     A.notes.watch(f)         f(q) — запись изменилась здесь */
(()=>{
const A=window.APP,S=A.smart,now=()=>Math.round(Date.now()/1000),obj=v=>v&&typeof v==='object'&&!Array.isArray(v),str=(v,n)=>typeof v==='string'&&v.length<=n;
const DATE=/^\d{3,4}(-\d\d){0,2}(\/\d{3,4}(-\d\d){0,2})?$/,TYPE={p:1,ul:1,ol:1,h:1},base=new Map(A.base.map(e=>[e.id,e]));
/* испорченная запись не ломает остальное */
function clean(r,q){
  if(!obj(r)||!(+q>=1&&+q<=A.nq))return null;
  const o={at:Number.isInteger(r.at)?r.at:0};if(r.off)o.off=1;
  o.secs={};for(const i in obj(r.secs)?r.secs:{}){if(!Array.isArray(r.secs[i]))continue;
    o.secs[i]=r.secs[i].map(x=>typeof x==='string'?x:obj(x)&&str(x.k,40)&&TYPE[x.t]&&str(x.s,2e4)?{k:x.k,t:x.t,s:x.s,d:(Array.isArray(x.d)?x.d:[]).filter(l=>Array.isArray(l)&&l[0]>=0&&l[1]>l[0]&&l[1]<=x.s.length&&Array.isArray(l[2]))}:null).filter(Boolean);}
  o.ev={};for(const id in obj(r.ev)?r.ev:{}){const e=r.ev[id];if(!obj(e)||!str(e.date,40)||!DATE.test(e.date))continue;
    if(base.has(id))o.ev[id]={date:e.date};else if(str(e.text,400)&&e.text)o.ev[id]={date:e.date,text:e.text,s:str(e.s,80)&&e.s?e.s:e.text.slice(0,46),...(e.quiet?{quiet:1}:{})};}
  const keep=(Array.isArray(r.keep)?r.keep:[]).filter(i=>typeof i==='string');if(keep.length)o.keep=keep;
  return o;
}
let all={},seen;
function load(){const v=A.store.get('notes',null);all={};if(obj(v)&&obj(v.d))for(const q in v.d){const r=clean(v.d[q],q);if(r)all[q]=r;}}
const write=()=>A.store.set('notes',{v:1,d:all});
const live=q=>{const r=all[q];return r&&!r.off?r:null;};

/* ---- сборка ---- */
const cut=d=>d.split('/')[0].split('-').map(Number),num=d=>{const p=cut(d);return p[0]*10000+(p[1]||0)*100+(p[2]||0);};
const START=A.pack.from.map(num),atDate=new Map(A.base.map(e=>[e.date,e.period]));
const period=d=>{const k=atDate.get(d);if(k)return k;const p=cut(d),n=p[0]*10000+(p[1]||1)*100+(p[2]||1);let i=1;START.forEach((s,j)=>{if(n>=s)i=j+1;});return i;};
const linked=secs=>new Set(secs.flatMap(s=>s.items.flatMap(x=>x.links.flatMap(l=>l[2]))));
let memo=new Map(),olds=new Map();
/* разделы вопроса с правкой, но ещё без учёта перенесённых дат */
function raw(q){
  const secs=A.sheet(q).secs,r=live(q);if(!r)return secs;
  return secs.map(s=>{const l=r.secs[s.i];if(!l)return s;const own=new Map(s.items.map(x=>[x.k,x]));
    return {...s,items:l.map(x=>typeof x==='string'?own.get(x):{k:x.k,t:x.t,s:x.s,links:x.d}).filter(Boolean)};});
}
function derive(){
  memo=new Map();olds=new Map();
  const list=A.base.map(e=>({...e,q:[...e.q]})),by=new Map(list.map(e=>[e.id,e]));
  const qs=Object.keys(all).map(Number).filter(live).sort((a,b)=>all[a].at-all[b].at);
  for(const q of qs)for(const id in all[q].ev){const x=all[q].ev[id];let e=by.get(id);
    if(!e){e={id,q:[],note:'',l:2,mine:true};by.set(id,e);list.push(e);}
    else if(e.date!==x.date){const o=olds.get(id)||new Set();o.add(e.date);olds.set(id,o);}
    Object.assign(e,x);e.period=period(x.date);}
  for(const q of qs){const was=linked(A.sheet(q).secs),is=linked(raw(q)),keep=new Set(all[q].keep||[]);
    for(const id of was)if(!is.has(id)&&!keep.has(id)){const e=by.get(id);if(e)e.q=e.q.filter(x=>x!==q);}
    for(const id of is){const e=by.get(id);if(e&&!e.q.includes(q)){e.q.push(q);e.q.sort((a,b)=>a-b);}}}
  const out=list.filter(e=>e.q.length);if(qs.length)out.sort((a,b)=>a.period-b.period||num(a.date)-num(b.date));
  A.events.length=0;for(const e of out)A.events.push(e);
}
/* ---- дата перенесена: в остальных ответах она переписывается в том же виде, в каком там стояла ---- */
const FORMS=[A.MN.map(m=>m.toLowerCase()),A.MG,'январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре'.split(' ')];
function reword(s,t,to){
  const src=s.slice(t.at,t.end),[a,b]=to.split('/'),p=cut(a);
  if(b)return `${p[0]}–${cut(b)[0]}`;
  if(t.y2||!t.mo||!p[1])return String(p[0]);
  const dd=n=>String(n).padStart(2,'0');if(/^[\d.]+$/.test(src)&&p[2])return `${dd(p[2])}.${dd(p[1])}.${p[0]}`;
  const w=src.match(/[а-яё]+/i)?.[0]||A.MG[t.mo-1],f=FORMS.find(l=>l.includes(w.toLowerCase()))||FORMS[0],m=(l=>/^[А-ЯЁ]/.test(w)?l[0].toUpperCase()+l.slice(1):l);
  if(t.d)return p[2]?`${p[2]} ${A.MG[p[1]-1]}${/\d{4}$/.test(src)||p[0]!==t.y?' '+p[0]:''}`:`${m(FORMS[0][p[1]-1])} ${p[0]}`;
  return `${m(f[p[1]-1])} ${p[0]}`;
}
function renew(x){
  if(!x.links.some(l=>l[2].some(i=>olds.has(i))))return x;
  const T=A.dates(x.s),links=[];let s='',at=0;
  for(const [a,b,ids] of x.links){
    s+=x.s.slice(at,a);let w=x.s.slice(a,b);const t=T.find(t=>t.at===a&&t.end===b),E=ids.map(i=>A.byId.get(i)).filter(Boolean),to=E[0]?.date;
    if(t&&!t.d2&&to&&E.every(e=>e.date===to&&olds.has(e.id))){const is=S.iso(t),fits=d=>d===is||!t.y2&&!t.d&&!d.includes('/')&&d.startsWith(is+'-');
      if(!fits(to)&&[...olds.get(E[0].id)].some(fits))w=reword(x.s,t,to);}
    links.push([s.length,s.length+w.length,ids]);s+=w;at=b;}
  return {...x,s:s+x.s.slice(at),links};
}
A.secs=q=>{let r=memo.get(q);if(!r){r=raw(q);if(olds.size)r=r.map(s=>({...s,items:s.items.map(renew)}));memo.set(q,r);}return r;};

const fs=[],tell=q=>fs.forEach(f=>f(q));
const again=()=>{derive();A.changed();};
A.notes={
  get:q=>all[q]||null,get all(){return all;},period,
  save(q,r){r=clean({...r,at:Math.max(now(),(all[q]?.at||0)+1)},q);if(!r)return;if(!Object.keys(r.secs).length&&!Object.keys(r.ev).length){if(!all[q])return;r={at:r.at,secs:{},ev:{}};}all[q]=r;write();again();tell(q);},
  /* черновик: записан, но лента и тесты пока не пересобираются */
  draft(q,r){r=clean({...r,at:Math.max(now(),(all[q]?.at||0)+1)},q);if(r){all[q]=r;write();}},
  flip(q){const r=all[q];if(!r)return;r.at=Math.max(now(),r.at+1);if(r.off)delete r.off;else r.off=1;write();again();tell(q);},
  put(m){let n=0;for(const q in m){const r=clean(m[q],q);if(r&&(!all[q]||r.at>all[q].at)){all[q]=r;n++;}}if(n){write();again();}return n;},
  /* есть ли что возвращать: пустая запись — это правка, от которой отказались */
  edited:q=>!!all[q]&&Object.keys(all[q].secs).length>0,
  reload(){const was=JSON.stringify(all);load();if(JSON.stringify(all)!==was)again();},
  watch:f=>fs.push(f)
};
addEventListener('storage',e=>{if(e.key===null||e.key===A.store.key('notes'))A.notes.reload();});
load();if(Object.keys(all).length){derive();A.byId=new Map(A.events.map(e=>[e.id,e]));}
})();
