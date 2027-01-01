/* ---------- колесо ----------
   Большое колесо с темами по ободу. Модуль ничего не знает о приложении:
     const w=Wheel.mount(host,{items,groups,start,label,open,pick,busy});
       items   [{title,note}]            темы по порядку
       groups  [{name,from,to}]          сектора, номера с нуля
       open(i) выбранную тему нажали     pick(i) под указателем новая тема
       busy()  true — палец занят другим жестом, колесо не трогать
     w.go(i)  докрутить   w.set(i)  поставить сразу   w.enter()  появиться с поворотом
     w.at  номер под указателем
     w.fire()  имя раздела встаёт напротив номера, и от него к номеру бьёт луч
     w.hold()  то же положение сразу, без движения   w.loose()  кольцо разделов возвращается к своим номерам
     w.rise()  темы проступают на своих местах, без поворота
   Устройство: обод с выемкой у каждой темы и подпружиненный указатель, который в неё падает.
   Внутри стоят кольца (dials.js): на большом экране целиком, каждое можно взять и вращать; на телефоне виден край кольца разделов. Тема удерживается так же, как в настоящей трещотке:
   у каждой выемки есть своя притягивающая сила, и разогнанное колесо перескакивает их, пока не замедлится.
   На экране живёт только видимый сектор; каждый кадр меняет лишь transform и opacity */
(()=>{
const RAD=Math.PI/180,TAU=Math.PI*2;
const unit=v=>v<0?0:v>1?1:v,soft=v=>v*v*(3-2*v),mod=(a,n)=>((a%n)+n)%n;
const tag=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p?.append(e);return e;};
const polar=(r,a)=>`${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}`;

/* обод: линия с выемкой у каждой темы, деления и внутренняя кромка */
function rim(R,r,pitch,from,to){
  const a=pitch*RAD,cut=7/R;let edge='',tick='',low='';
  for(let i=from;i<=to;i++){
    const c=i*a;edge+=`${i===from?'M':'A'+R+' '+R+' 0 0 1 '}${polar(R,c-cut)}L${polar(R-6,c)}L${polar(R,c+cut)}`;
    for(let k=1;k<10;k++)tick+=`M${polar(R-(k===5?7:4),c+a*k/10)}L${polar(R,c+a*k/10)}`;
    low+=`${low?'A'+r+' '+r+' 0 0 1 ':'M'}${polar(r,c)}`;
  }
  return `<path d="${edge}"/><path class="fine" d="${tick}"/><path d="${low}"/>`;
}

function mount(host,o){
  const {items,groups}=o,N=items.length,PITCH=360/N;
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  host.classList.add('wheel');
  host.innerHTML='<div class="wh-core" aria-hidden="true"></div><div class="wh-rim" aria-hidden="true"></div><i class="wh-slot" aria-hidden="true"></i><div class="wh-rows"></div><i class="wh-pawl" aria-hidden="true"></i>';
  const [core,body,slot,list,pawl]=host.children;
  host.tabIndex=0;host.setAttribute('role','listbox');host.setAttribute('aria-label',o.label||'');
  const ids='wh'+Math.random().toString(36).slice(2,7);
  const rows=items.map((t,i)=>{
    const e=tag('div','wh-row',list),n=tag('b','',e),x=tag('div','wh-text',e);e.id=ids+i;e.hidden=true;e.dataset.i=i;
    e.setAttribute('role','option');e.setAttribute('aria-selected','false');e.setAttribute('aria-label',`${i+1}. ${t.title}`);
    n.textContent=i+1;const s=tag('span','wh-name',x),b=tag('span','wh-name wh-haze',x);/* годы и века не разрываются переносом */
    for(const el of [s,b])for(const m of t.title.split(/(\S*[\dIVX]\S*(?: гг?\.| в\.| вв\.)?)/))if(m){if(/[\dIVX]/.test(m))tag('span','wh-solid',el).textContent=m;else el.append(m);}
    const k=tag('small','',x);k.textContent=t.note||'';
    return {e,n,s,b,k,on:false,o:'',h:''};
  });

  /* ---- размеры ---- */
  let discs=[];/* внутренние кольца, см. dials.js */
  let W=0,H=0,R=0,r=0,cx=0,cy=0,reach=0,roomy=false;
  const IN=46;let secs=[],tags=[],band=null;/* band — кольцо разделов: его радиусы */
  function fit(){
    const w=innerWidth,h=innerHeight;if(w===W&&h===H)return;W=w;H=h;roomy=w>=900&&h>=520;
    const top=o.top?.()||0;
    R=Math.round(roomy?Math.max(600,Math.min(820,h*.74)):Math.max(w<600?870:720,Math.min(900,h*1.05)));
    r=R-52;const edge=roomy?Math.round(Math.max(w*.46,Math.min(w*.53,R+76))):84;cx=edge-R;cy=Math.round(top+(h-top)/2);
    const half=Math.max(cy,h-cy);reach=Math.min(N/2-1,Math.ceil(Math.asin(Math.min(1,(half+50)/R))/RAD/PITCH));
    for(const [k,v] of Object.entries({'--R':R,'--cx':cx,'--cy':cy,'--in':IN}))host.style.setProperty(k,v+'px');
    host.classList.toggle('roomy',roomy);
    body.innerHTML=`<svg width="1" height="1">${rim(R,r,PITCH,-reach-2,reach+2)}</svg>`;
    core.innerHTML='';discs=[];secs=[];tags=[];
    if(roomy){
      const L=R+4;discs=DIALS.rings({R,r,N,PITCH,groups,id:ids});
      core.innerHTML=discs.map(d=>`<svg class="disc" width="${2*L}" height="${2*L}" viewBox="${-L} ${-L} ${2*L} ${2*L}" style="left:${cx-L}px;top:${cy-L}px">${d.svg}</svg>`).join('')+'<b class="wh-hub"></b>';
      discs.forEach((d,i)=>{d.el=core.children[i];});secs=[...core.querySelectorAll('[data-g]')].map(e=>({e,g:+e.dataset.g,at:+e.dataset.at,name:true}));band=discs[0];
    }else{
      /* на телефоне виден только край кольца: окружности стоят, движутся засечки вместе с ободом и имена разделов */
      band=DIALS.edge({r,N,PITCH,groups,span:(reach+2)*PITCH});
      core.innerHTML=`<svg width="1" height="1" class="still">${band.still}</svg>`;body.firstChild.insertAdjacentHTML('beforeend',band.rim);
      tags=band.tags.map(t=>{const e=tag(t.name?'b':'i',t.name?'wh-sec':'wh-edge',core);e.textContent=t.name||'';e.hidden=true;return {...t,e,on:false};});
      secs=tags.filter(t=>t.name);
    }
    shown='';paint(true);
  }

  /* ---- рисунок одного положения ---- */
  /* slip — на сколько тем кольцо разделов сдвинуто относительно обода. Это отдельная добавка: обод может крутиться, пока она уходит */
  let slip=0,slipR=0,stuck=false;
  const away=at=>{let d=mod(at-p,N);return d>N/2?d-N:d;};
  function rings(){
    const rot=-p*PITCH;
    for(const d of discs)d.el.style.transform=`rotate(${mod(rot*d.m+(d===band?slip*PITCH:0),360).toFixed(3)}deg)`;
    for(const t of tags){
      const d=away(t.at)+slip,on=Math.abs(d)<reach+1.5;if(on!==t.on){t.on=on;t.e.hidden=!on;}
      if(on)t.e.style.transform=`rotate(${(d*PITCH).toFixed(3)}deg) translate3d(${t.q}px,0,0) ${t.name?'rotate(90deg) translate(-50%,-50%)':'translate(0,-50%)'}`;
    }
  }
  function slide(to,ms){
    cancelAnimationFrame(slipR);slipR=0;if(slip===to)return;if(!ms||calm.matches){slip=to;rings();return;}
    const from=slip;let t0=0;
    slipR=requestAnimationFrame(function f(t){t0=t0||t-8;const x=unit((t-t0)/ms),e=x<.5?4*x*x*x:1-4*(1-x)**3;slip=x<1?from+(to-from)*e:to;rings();slipR=x<1?requestAnimationFrame(f):0;});
  }
  /* ближайшее имя своего раздела */
  const mine=()=>secs.filter(t=>{const g=groups[t.g];return now>=g.from&&now<=g.to;}).reduce((a,b)=>Math.abs(away(b.at)+slip)<Math.abs(away(a.at)+slip)?b:a);
  function loose(ms=420){stuck=false;for(const t of secs)t.e.classList.remove('mid');slide(0,ms);}
  let p=mod(o.start||0,N),v=0,now=-1,lo=0,hi=-1,shown='';
  function paint(force){
    const c=Math.round(p),f=p-c,fast=soft(unit((Math.abs(v)-16)/26))*.85;
    /* на остановке строка либо чёткая, либо размытая; переход между ними проходит на ходу */
    const a=c-reach-1,b=c+reach+1,far=Math.max(2.15,Math.floor(reach*.5)+.15);
    for(let i=lo;i<=hi;i++)if(i<a||i>b){const w=rows[mod(i,N)];if(w.on){w.on=false;w.e.hidden=true;}}
    for(let i=a;i<=b;i++){
      const w=rows[mod(i,N)],d=i-p,m=Math.abs(d),deg=d*PITCH;
      if(!w.on){w.on=true;w.e.hidden=false;}
      w.e.style.transform=`rotate(${deg.toFixed(3)}deg)`;
      const near=1-soft(unit(m)),end=1-soft(unit((m-reach*.45)/(reach*.62))),lit=(.2+.38*end+.42*near)*soft(unit((reach+.9-m)/1.6)),haze=Math.max(soft(unit((m-far)/.7)),fast*(1-near*.35));
      const s=(lit*(1-haze)).toFixed(3),h=(lit*haze).toFixed(3),k=(near*near*(1-fast)).toFixed(3);
      if(w.o!==s){w.o=s;w.s.style.opacity=s;}if(w.h!==h){w.h=h;w.b.style.opacity=h;}
      if(w.k0!==k){w.k0=k;w.k.style.opacity=k;}
      const q=Math.max(.3*lit/.58,lit).toFixed(3);if(w.q!==q){w.q=q;w.n.style.opacity=q;}
    }
    lo=a;hi=b;
    body.firstChild.style.transform=`rotate(${(-f*PITCH).toFixed(3)}deg)`;
    rings();
    /* указатель идёт по краю обода: в выемке опущен, между выемками поднят */
    const gap=Math.abs(f)*PITCH*RAD*R,up=6*unit(gap/8);
    pawl.style.transform=`translateX(${up.toFixed(2)}px)`;
    const i=mod(c,N);
    if(i!==now||force){
      const old=rows[now],cur=rows[i];old?.e.setAttribute('aria-selected','false');old?.e.classList.remove('on');cur.e.setAttribute('aria-selected','true');cur.e.classList.add('on');
      host.setAttribute('aria-activedescendant',cur.e.id);if(core.lastChild?.matches?.('.wh-hub'))core.lastChild.textContent=i+1;
      for(const t of secs){const g=groups[t.g];t.e.classList.toggle('on',i>=g.from&&i<=g.to);}
      const first=now<0;now=i;if(!first&&!force){if(held)navigator.vibrate?.(5);o.pick?.(i);}
    }
  }

  /* ---- движение ---- */
  let raf=0,last=0,aim=null,stiff=0,held=null,idle=0;
  const K=42;
  function run(){if(stuck)loose(320);o.stir?.();if(!raf){last=0;raf=requestAnimationFrame(tick);}}
  function halt(){cancelAnimationFrame(raf);raf=0;}
  function tick(t){
    raf=0;const dt=last?Math.max(.001,Math.min(.12,(t-last)/1000)):1/60;last=t;let n=Math.max(1,Math.ceil(dt*480)),h=dt/n;
    if(held){if(held.on){const was=p;p=grip(held.raw);v+=((p-was)/dt-v)*.45;paint();}raf=requestAnimationFrame(tick);return;}
    for(;n--;){
      if(aim!==null)v+=(-stiff*stiff*(p-aim)-2*.86*stiff*v)*h;
      else{
        /* трение обода и притяжение выемки; пойманное колесо гасит качание быстрее, чем катящееся */
        const q=v/5;v+=(-(1.15+13*Math.exp(-q*q))*v-K*Math.sin(TAU*p))*h;
      }
      p+=v*h;
    }
    const to=aim!==null?aim:Math.round(p);
    if(Math.abs(p-to)<.0012&&Math.abs(v)<.02){p=mod(to,N);v=0;aim=null;lo=hi+1;rows.forEach(w=>{if(w.on){w.on=false;w.e.hidden=true;}});paint();o.rest?.(now);return;}
    paint();raf=requestAnimationFrame(tick);
  }
  /* палец ведёт колесо через ту же трещотку: у выемки туже, между ними проскальзывает */
  const grip=x=>x-.62*Math.sin(TAU*x)/TAU;
  const ungrip=y=>{let x=y;for(let i=0;i<24;i++)x=y+.62*Math.sin(TAU*x)/TAU;return x;};
  const angle=e=>Math.atan2(e.clientY-cy,Math.max(40,e.clientX-cx))/RAD/PITCH;
  function go(i,quick){
    let d=mod(i-(aim??p),N);if(d>N/2)d-=N;aim=Math.round((aim??p)+d);const far=Math.abs(aim-p);
    if(calm.matches||quick){loose(0);p=mod(aim,N);v=0;aim=null;halt();lo=hi+1;rows.forEach(w=>{w.on=false;w.e.hidden=true;});paint();o.rest?.(now);return;}
    stiff=Math.max(6.5,24/Math.pow(Math.max(1,far),.42));run();
  }
  /* внутреннее кольцо берут за него самого: рука ведёт кольцо, а колесо идёт туда, куда его повернёт передача */
  const discAt=e=>{if(!discs.length||e.target.closest('.wh-row'))return null;const q=Math.hypot(e.clientX-cx,e.clientY-cy);return discs.find(d=>q<=d.a&&q>d.b)||null;};
  const bearing=e=>Math.atan2(e.clientY-cy,e.clientX-cx)/RAD;
  /* одно кольцо может состоять из нескольких полос */
  let hot=0;const heat=d=>{const m=d?.m||0;if(m===hot)return;hot=m;for(const x of discs)x.el.classList.toggle('hot',x.m===m);};
  const step=d=>{const b=aim??Math.round(p);go(b+d);};

  let mute=0;
  host.addEventListener('pointerdown',e=>{
    if(e.button||held||o.busy?.())return;
    const moving=Math.abs(v)>1.2;held={id:e.pointerId,x:e.clientX,y:e.clientY,on:false,moving,raw:0,a:0,touch:e.pointerType!=='mouse',disc:discAt(e)};
    if(moving){aim=null;take(e);}
  });
  function take(e){
    const g=held;g.on=true;aim=null;g.a=g.disc?bearing(e):angle(e);g.turn=0;heat(g.disc);g.base=g.raw=ungrip(p);v=Math.abs(v)>1.2?0:v;host.classList.add('held');
    try{host.setPointerCapture(g.id);}catch{}o.grab?.();run();
  }
  addEventListener('pointermove',e=>{
    const g=held;if(!g||e.pointerId!==g.id)return;
    if(!g.on){
      if(o.busy?.()){held=null;return;}
      const x=Math.abs(e.clientX-g.x),y=Math.abs(e.clientY-g.y);
      if(g.disc){if(Math.hypot(x,y)<(g.touch?7:4))return;}
      else if(g.touch){if(x>11&&x>y*1.6){held=null;return;}if(y<6||y<x*.7)return;}else if(Math.hypot(x,y)<4)return;
      take(e);g.went=true;
    }
    if(Math.abs(e.clientY-g.y)>5||g.disc&&Math.abs(e.clientX-g.x)>5)g.went=true;
    if(g.disc){const a=bearing(e);g.turn+=mod(a-g.a+180,360)-180;g.a=a;g.raw=g.base-g.turn/PITCH/g.disc.m;}
    else g.raw=g.base-(angle(e)-g.a);g.t=e.timeStamp;
  },{passive:true});
  const drop=e=>{
    const g=held;if(!g||e.pointerId!==g.id)return;held=null;host.classList.remove('held');if(!g.on)return;
    if(g.went||g.moving)mute=performance.now()+80;
    if(e.timeStamp-(g.t||0)>90)v=0;v=Math.max(-70,Math.min(70,v));
    if(calm.matches){go(Math.round(p),true);return;}
    run();
  };
  addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
  /* под курсором кольцо чуть светлее: видно, что его можно взять */
  host.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!held)heat(discAt(e));},{passive:true});host.addEventListener('pointerleave',()=>{if(!held)heat(null);});
  host.addEventListener('dragstart',e=>e.preventDefault());
  host.addEventListener('click',e=>{
    if(performance.now()<mute)return;const w=e.target.closest('.wh-row');if(!w)return;
    const i=+w.dataset.i;if(i===now&&(aim===null||mod(aim,N)===i))o.open?.(i);else go(i);
  });
  /* колесо мыши щёлкает по одной теме, тачпад крутит плавно */
  let sum=0;
  host.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;e.preventDefault();const dy=e.deltaMode?e.deltaY*34:e.deltaY;if(!dy)return;
    if(e.deltaMode||Math.abs(dy)>=90&&Number.isInteger(dy)){step(Math.sign(dy)*Math.max(1,Math.round(Math.abs(dy)/120)));return;}
    clearTimeout(idle);if(!sum){sum=1;aim=null;held={id:-1,on:true,raw:ungrip(p)};run();}
    if(held?.id===-1)held.raw+=dy/86;
    idle=setTimeout(()=>{sum=0;if(held?.id===-1){held=null;v*=.3;run();}},70);
  },{passive:false});
  /* стрелки работают и без фокуса, пока колесо на экране */
  addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||host.closest('[hidden]')||!(e.target===host||e.target===document.body)||o.busy?.())return;
    const d={ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5}[e.key];
    if(d){e.preventDefault();step(d);}
    else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:N-1);}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();o.open?.(aim!==null?mod(aim,N):now);}
  });
  addEventListener('resize',()=>{if(!host.closest('[hidden]'))fit();else W=0;});
  fit();

  return {
    get at(){return now;},get held(){return !!held?.on;},fit,
    go,set:i=>go(i,true),
    get still(){return !raf&&!held;},
    /* луч: кольцо разделов доворачивается, имя загорается и отдаёт луч номеру; на большом экране сначала его зажигает центр.
       Возвращает анимацию последнего отрезка и его место */
    fire(){
      const t=mine(),d=-away(t.at),ms=Math.abs(d-slip)<.02?0:150+Math.min(1,Math.abs(d-slip)/2)*110,y=cy,x0=cx+band.a,x1=cx+R-42,hub=core.querySelector('.wh-hub'),timers=[],bits=[];
      const ray=(a,b,delay,duration,easing)=>{const e=tag('i','wh-beam',host);bits.push(e);e.style.cssText=`left:${a}px;top:${y-1}px;width:${b-a}px`;return e.animate([{transform:'scaleX(0)'},{transform:'none'}],{delay,duration,easing,fill:'both'});};
      stuck=true;slide(d,ms);let at=ms*.8;const later=(f,w)=>timers.push(setTimeout(f,w));
      if(hub){
        hub.animate([{transform:'none'},{transform:'scale(.93)',offset:.35},{transform:'none'}],{delay:at,duration:320,easing:'ease-out'});
        ray(cx+46,cx+band.b,at,150,'cubic-bezier(.5,0,.7,.6)');at+=140;
      }
      later(()=>t.e.classList.add('mid'),at-30);at+=40;
      const an=ray(x0,x1,at,90,'cubic-bezier(.4,.2,.4,1)');later(()=>{slot.classList.add('lit');host.classList.add('hit');},at+65);
      an.clear=()=>{timers.forEach(clearTimeout);bits.forEach(e=>e.remove());slot.classList.remove('lit');host.classList.remove('hit');loose(host.closest('[hidden]')?0:320);};
      return {an,x0,x1,y,name:rows[now].s};
    },
    hold(){const t=mine();stuck=true;slide(-away(t.at),0);t.e.classList.add('mid');return {x0:cx+band.a,x1:cx+R-42,y:cy,name:rows[now].s};},
    loose,
    /* темы проступают от выбранной к краям; название выбранной оживляет тот, кто позвал */
    rise(delay=0){
      const ease='cubic-bezier(.2,.6,.2,1)',out=[],put=(e,w,f)=>out.push(e.animate([{opacity:0,...(f&&{filter:'blur(6px)'})},{...(f&&{filter:'blur(0)'})}],{duration:340,delay:delay+w,easing:ease,fill:'backwards'}));
      for(const e of [core,body,slot,pawl])put(e,0);
      for(let i=lo;i<=hi;i++){const w=rows[mod(i,N)],m=Math.abs(i-Math.round(p));if(m)put(w.e,m*22,true);else{put(w.n,0);put(w.k,120);}}
      return out;
    },
    stop(){halt();held=null;host.classList.remove('held');if(v||aim!==null||p!==now){aim=null;v=0;p=now;paint();}},
    /* появление: колесо докручивается до своей темы */
    enter(d=1){if(calm.matches)return;const to=now;p=to-3.2*d;aim=to;v=0;stiff=8;paint();run();
      host.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});},
  };
}
window.Wheel={mount};
})();
