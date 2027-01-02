/* ---------- вход и общие данные ----------
   Без входа всё хранится только в этом браузере. После входа то же самое лежит ещё и в облаке, по одной папке на человека:
     users/{uid}/packs/{предмет}        {v, dates, tickets, wipe, notes} — отметки и список правок: вопрос → время
     users/{uid}/packs/{предмет}/q/{n}  {at, r} — сама правка вопроса
   Браузер всегда работает со своей копией и не ждёт сети. Обмен: при входе, при возвращении во вкладку и через паузу после изменений.
   Побеждает более поздняя запись. Сам код облака загружается только тем, кто вошёл или открыл меню.
     A.cloud.user   {uid,email} или null
     A.cloud.ready() загрузить заранее, чтобы окно входа открылось сразу по нажатию
     A.cloud.in(), out(), sync() */
(()=>{
const A=window.APP,S=A.store,N=A.notes,M=A.mem,HERE=document.currentScript?.src||'sync.js';
const CFG={apiKey:'AIzaSyB2qSEdinqdPXpWTqrXr62M6goMPrjCsus',authDomain:'exam-timeline.firebaseapp.com',projectId:'exam-timeline',storageBucket:'exam-timeline.firebasestorage.app',messagingSenderId:'856259273650',appId:'1:856259273650:web:fd53c8280362d64232baab'};
const WAIT=12000,MAX=90000,REST=45000;/* пауза после изменения, предел ожидания, не чаще чем читать при возвращении */
let F=null,auth=null,db=null,loading=null,timer=0,since=0,last=0,job=null,again=false,leaving=false;
const who=()=>A.menu?.who(),note=t=>A.menu?.note(t);

/* ---- загрузка ---- */
const load=()=>loading||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=HERE.replace(/sync\.js/,'cloud.js');s.onload=ok;s.onerror=()=>{s.remove();no(Error('offline'));};document.head.append(s);}).then(()=>{
  F=window.FB;const app=F.initializeApp(CFG);
  auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],popupRedirectResolver:F.browserPopupRedirectResolver});auth.languageCode='ru';db=F.getFirestore(app);
  F.onAuthStateChanged(auth,u=>u?enter(u):S.me&&!leaving&&gone());
  return auth.authStateReady();
}).catch(e=>{loading=null;throw e;});

/* ---- вход и выход ---- */
function enter(u){
  const me={uid:u.uid,email:u.email||u.displayName||''};
  if(S.me?.uid!==me.uid){
    /* то, что человек успел сделать без входа, переходит к нему */
    const guest=!S.me&&M.data(),mine=!S.me&&JSON.parse(JSON.stringify(N.all));S.use(me,!!guest);
    if(guest){guest.wipe=0;M.take(guest);N.put(mine);}
  }
  who();sync();
}
/* вход закончился не здесь: данные остаются в браузере до следующего входа */
function gone(){S.use(null);who();}
async function signIn(){
  try{if(!auth)await load();await F.signInWithPopup(auth,new F.GoogleAuthProvider());}
  catch(e){const c=String(e?.code||e?.message);if(/popup-closed|cancelled|user-cancel/.test(c))return;note(/blocked/.test(c)?'Нажмите ещё раз':/offline|network/.test(c)?'Нет сети':'Не получилось войти');}
}
async function signOut(){
  if(leaving)return;leaving=true;clearTimeout(timer);
  try{
    if(!auth)await load();
    if(S.get('dirty',0)||job)await Promise.race([sync(),new Promise(r=>setTimeout(r,5000))]);
    await F.signOut(auth);const safe=!S.get('dirty',0);S.use(null,safe);who();
  }catch{note('Нет сети');}
  leaving=false;
}

/* ---- обмен ---- */
const json=(s,d)=>{try{const v=JSON.parse(s);return v&&typeof v==='object'?v:d;}catch{return d;}};
const stable=d=>JSON.stringify(Object.keys(d).sort().map(k=>[k,d[k]]));
async function once(){
  const uid=S.me?.uid;if(!uid||auth?.currentUser?.uid!==uid)return;
  const root=F.doc(db,'users',uid,'packs',A.pack.id),page=q=>F.doc(root,'q',String(q));
  S.set('dirty',0);
  const got=await F.runTransaction(db,async t=>{
    const snap=await t.get(root),c=snap.exists()?snap.data():{},far={wipe:c.wipe||0,dates:json(c.dates,{}),tickets:json(c.tickets,{})},list=json(c.notes,{});
    const sum=M.blend(M.data(),far),mine=N.all,pull={},push=[];
    for(const q in list)if(!(mine[q]?.at>=list[q])){const s=await t.get(page(q));if(s.exists())pull[q]=json(s.data().r,null);}
    for(const q in mine)if(mine[q].at>(list[q]||0))push.push(q);
    if(push.length||sum.wipe!==far.wipe||stable(sum.dates)!==stable(far.dates)||stable(sum.tickets)!==stable(far.tickets)){
      for(const q of push){list[q]=mine[q].at;t.set(page(q),{at:mine[q].at,r:JSON.stringify(mine[q])});}
      t.set(root,{v:1,dates:JSON.stringify(sum.dates),tickets:JSON.stringify(sum.tickets),wipe:sum.wipe,notes:JSON.stringify(list)});}
    return {sum,pull};
  });
  if(S.me?.uid!==uid)return;
  const busy=window.C?.editing?.();quiet=true;try{M.take(got.sum);if(!busy)N.put(got.pull);}finally{quiet=false;}
  if(busy&&Object.keys(got.pull).length)later();
  last=Date.now();
}
/* один обмен за раз; пока правят текст, он ждёт */
function sync(){
  if(job){again=true;return job;}if(!S.me||!auth?.currentUser)return Promise.resolve();
  if(window.C?.editing?.()){later();return Promise.resolve();}
  clearTimeout(timer);timer=0;since=0;
  return job=once().catch(()=>{S.set('dirty',1);}).then(()=>{job=null;if(again){again=false;if(S.get('dirty',0))later();}});
}
let quiet=false;
function later(){if(!S.me)return;const n=Date.now();since||=n;clearTimeout(timer);timer=setTimeout(sync,Math.max(0,Math.min(WAIT,since+MAX-n)));}
S.on(()=>{if(quiet||!S.me)return;S.set('dirty',1);later();});
/* вкладку закрывают или сворачивают: отправляем сразу; не успело — уйдёт при следующем открытии */
const hide=()=>{if(S.me&&S.get('dirty',0))sync();},back=()=>{if(!S.me||document.hidden)return;if(!auth){load().catch(()=>{});return;}if(S.get('dirty',0)||Date.now()-last>REST)sync();};
document.addEventListener('visibilitychange',()=>document.hidden?hide():back());addEventListener('pagehide',hide);addEventListener('focus',back);addEventListener('online',back);

A.cloud={get user(){return S.me;},ready:()=>{load().catch(()=>{});},in:signIn,out:signOut,sync,seen:who};
who();
/* вошедшего узнаём сразу, а облако подключаем, когда страница уже собрана */
if(S.me)setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>load().catch(()=>{})),1500);
})();
