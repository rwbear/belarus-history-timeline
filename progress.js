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
/* отметки, память на даты и правки принадлежат человеку: у вошедшего свои, у гостя свои. Остальное — настройки этого браузера */
const MINE=new Set(['dates','tickets','notes','wipe','dirty']),hooks=[];
const first=()=>{try{const v=JSON.parse(localStorage.getItem(P+'me'));return v&&typeof v.uid==='string'&&/^[\w-]{1,128}$/.test(v.uid)?v:null;}catch{return null;}};
let me=first();
const key=k=>P+(me&&MINE.has(k)?`u.${me.uid}.`:'')+k;
const raw=k=>{const n=key(k);if(spare.has(n))return spare.get(n);try{return localStorage.getItem(n);}catch{return null;}};
const store=A.store={
  key,get me(){return me;},on:f=>hooks.push(f),
  get(k,d){try{return JSON.parse(raw(k))??d;}catch{return d;}},
  set(k,v){const s=JSON.stringify(v),n=key(k);let ok=true;try{localStorage.setItem(n,s);spare.delete(n);}catch{spare.set(n,s);ok=false;}if(MINE.has(k)&&k!=='dirty')hooks.forEach(f=>f(k));return ok;},
  /* чьи данные показывать: {uid,email} или null — гость; drop — стереть то, что было до этого */
  use(who,drop){if(drop)for(const k of MINE){const n=key(k);spare.delete(n);try{localStorage.removeItem(n);}catch{}}
    me=who;try{who?localStorage.setItem(P+'me',JSON.stringify(who)):localStorage.removeItem(P+'me');}catch{}fresh();}
};
const now=()=>Math.round(Date.now()/1000),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
/* чужие и испорченные записи не мешают остальным */
const clean={
  dates:r=>Array.isArray(r)&&int(r[0],1,3)?[r[0],int(r[1],0,1e9)?r[1]:0,int(r[2],0,1e9)?r[2]:0,int(r[3],0,1e11)?r[3]:0]:null,
  tickets:(r,k)=>Array.isArray(r)&&int(r[0],0,2)&&int(+k,1,A.questions.length)?[r[0],int(r[1],0,1e11)?r[1]:0]:null
};
const cache={};
function read(k){
  const s=raw(k);if(cache[k]&&cache[k].s===s)return cache[k].d;
  const d=Object.create(null);let v=null;try{v=JSON.parse(s);}catch{/* запись оборвана: сохраняем её рядом, а не затираем */try{localStorage.setItem(key(k)+'.broken',s);}catch{}}
  if(obj(v)&&obj(v.d))for(const i in v.d){const r=clean[k](v.d[i],i);if(r)d[i]=r;}
  cache[k]={s,d};return d;
}
/* перед записью данные перечитываются: соседняя вкладка могла добавить своё */
function write(k,f){const d=read(k);f(d);store.set(k,{v:1,d});cache[k]={s:raw(k),d};}
/* одна дата — одна запись, с какой бы стороны её ни спросили: в билете может быть лишь часть событий этой даты */
let days=null;A.changed(()=>{days=null;});
const DAY={get(id){if(!days){days=new Map();for(const n of A.group(A.events))for(const e of n.events)days.set(e.id,n);}return days.get(id);}},day=n=>DAY.get(n.events[0].id)||n;
const rec=(d,n)=>{let r=null;for(const e of n.events){const x=d[e.id];if(x&&(!r||x[3]>r[3]))r=x;}return r;};
const same=(a,b)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(i=>b[i]&&a[i].join()===b[i].join());};
const watch=[],tell=()=>watch.forEach(f=>f());
const fresh=()=>{for(const k in cache)delete cache[k];tell();A.notes?.reload();};
const time={dates:3,tickets:1},wiped=()=>{const w=store.get('wipe',0);return int(w,0,1e11)?w:0;};
/* встреча двух наборов: по каждой дате и каждому билету остаётся более поздняя запись, всё до «Начать заново» отпадает */
function blend(a,b){
  const out={wipe:Math.max(a.wipe||0,b.wipe||0)};
  for(const k in time){const o=out[k]={};for(const d of [a[k],b[k]])for(const i in d||{}){const r=clean[k](d[i],i),t=time[k];if(r&&r[t]>out.wipe&&(!o[i]||r[t]>o[i][t]))o[i]=r;}}
  return out;}
A.mem={
  level:n=>rec(read('dates'),day(n))?.[0]||0,
  mark(x,ok){const n=day(x);write('dates',d=>{const [l,a,b]=rec(d,n)||[0,0,0];for(const e of n.events)delete d[e.id];d[n.events[0].id]=[ok?Math.min(3,Math.max(1,l)+1):1,a+(ok?1:0),b+(ok?0:1),now()];});},
  ticket:q=>read('tickets')[q]?.[0]||0,
  setTicket(q,v){write('tickets',d=>{d[q]=[v,now()];});tell();},
  wipe(){store.set('wipe',now());for(const k in time)write(k,d=>{for(const i in d)delete d[i];});tell();},
  blend,data:()=>({wipe:wiped(),dates:{...read('dates')},tickets:{...read('tickets')}}),
  /* принять то, что пришло с другого устройства */
  take(x){const m=blend(A.mem.data(),x);if(m.wipe!==wiped())store.set('wipe',m.wipe);
    let n=false;for(const k in time){if(same(read(k),m[k]))continue;n=true;write(k,d=>{for(const i in d)delete d[i];Object.assign(d,m[k]);});}if(n)tell();return n;},
  watch:f=>watch.push(f)
};
addEventListener('storage',e=>{if(e.key===null||e.key===P+'me'){me=first();fresh();A.cloud?.seen();}else if(e.key===key('dates')||e.key===key('tickets'))tell();});
/* ошибки из прежней версии теста переходят в новую */
if(!me&&raw('dates')===null){const old=store.get('wrong',[]);if(Array.isArray(old)&&old.length){const s=new Set(old);write('dates',d=>{for(const n of A.group(A.events))if(n.events.some(e=>s.has(e.id)))d[n.events[0].id]=[1,0,1,now()];});}}
})();
