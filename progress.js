/* ---------- что человек помнит ----------
   Хранится в самом браузере и записывается сразу после каждого ответа.
     A.store.get(k,d) / set(k,v)     любые настройки; если хранилище закрыто, всё живёт до перезагрузки
     A.mem.level(n)                  дата: 0 не спрашивали, 1 ошибка, 2 вспомнил однажды, 3 помнит твёрдо
     A.mem.mark(n,ok)                записать ответ
     A.mem.ticket(q), setTicket(q,v) билет: 0 не рассказывал, 1 повторить, 2 рассказал
     A.mem.watch(f)                  f() — данные изменились в другой вкладке
   bh.dates = {v:1,d:{id:[уровень,верно,неверно,время в секундах]}}, bh.tickets = {v:1,d:{номер:[уровень,время]}} */
(()=>{
const A=window.APP,P='bh.',spare=new Map();/* то, что не удалось записать */
const raw=k=>{if(spare.has(k))return spare.get(k);try{return localStorage.getItem(P+k);}catch{return null;}};
const store=A.store={
  get(k,d){try{return JSON.parse(raw(k))??d;}catch{return d;}},
  set(k,v){const s=JSON.stringify(v);try{localStorage.setItem(P+k,s);spare.delete(k);return true;}catch{spare.set(k,s);return false;}}
};
const now=()=>Math.round(Date.now()/1000),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
/* чужие и испорченные записи не мешают остальным */
const clean={
  dates:r=>Array.isArray(r)&&int(r[0],1,3)?[r[0],int(r[1],0,1e9)?r[1]:0,int(r[2],0,1e9)?r[2]:0,int(r[3],0,1e11)?r[3]:0]:null,
  tickets:(r,k)=>Array.isArray(r)&&int(r[0],1,2)&&int(+k,1,54)?[r[0],int(r[1],0,1e11)?r[1]:0]:null
};
const cache={};
function read(k){
  const s=raw(k);if(cache[k]&&cache[k].s===s)return cache[k].d;
  const d=Object.create(null);let v=null;try{v=JSON.parse(s);}catch{/* запись оборвана: сохраняем её рядом, а не затираем */try{localStorage.setItem(P+k+'.broken',s);}catch{}}
  if(obj(v)&&obj(v.d))for(const i in v.d){const r=clean[k](v.d[i],i);if(r)d[i]=r;}
  cache[k]={s,d};return d;
}
/* перед записью данные перечитываются: соседняя вкладка могла добавить своё */
function write(k,f){const d=read(k);f(d);store.set(k,{v:1,d});cache[k]={s:raw(k),d};}
/* одна дата — одна запись, с какой бы стороны её ни спросили: в билете может быть лишь часть событий этой даты */
const DAY=new Map();for(const n of A.group(A.events))for(const e of n.events)DAY.set(e.id,n);
const rec=(d,n)=>{for(const e of n.events)if(d[e.id])return d[e.id];return null;};
const watch=[];
A.mem={
  level:n=>rec(read('dates'),DAY.get(n.events[0].id))?.[0]||0,
  mark(x,ok){const n=DAY.get(x.events[0].id);write('dates',d=>{const [l,a,b]=rec(d,n)||[0,0,0];for(const e of n.events)delete d[e.id];d[n.events[0].id]=[ok?Math.min(3,Math.max(1,l)+1):1,a+(ok?1:0),b+(ok?0:1),now()];});},
  ticket:q=>read('tickets')[q]?.[0]||0,
  setTicket(q,v){write('tickets',d=>{d[q]=[v,now()];});},
  watch:f=>watch.push(f)
};
addEventListener('storage',e=>{if(e.key===null||e.key===P+'dates'||e.key===P+'tickets')watch.forEach(f=>f());});
/* ошибки из прежней версии теста переходят в новую */
if(raw('dates')===null){const old=store.get('wrong',[]);if(Array.isArray(old)&&old.length){const s=new Set(old);write('dates',d=>{for(const n of A.group(A.events))if(n.events.some(e=>s.has(e.id)))d[n.events[0].id]=[1,0,1,now()];});}}
})();
