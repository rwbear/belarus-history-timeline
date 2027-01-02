/* ---------- отметки на колесе ----------
   0 не трогал, 1 в работе, 2 знаю. Отметка видна на ободе; ставится на линии, которая ведёт к номеру:
   линия делится на три отрезка, выбранный светится */
(()=>{
const A=window.APP,RAD=Math.PI/180,NS='http://www.w3.org/2000/svg';
const C=window.C={wheel:null,host:null},st=q=>A.mem.ticket(q);
const P=(r,a)=>`${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}`;
const el=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p?.append(e);return e;};

/* рисунок отметки в системе строки: центр колеса лежит в (46−R, 48).
   В работе — три штриха с каждой стороны от выемки; знаю — обод целиком, соседние сливаются в одну линию */
function shape(v,{R,PITCH}){
  if(!v)return '';const h=PITCH/2*RAD,cut=7/R;let d='';
  if(v===1){const n=3,q=h-cut,u=q/(n+(n-1)*.7+.35);for(const z of [-1,1])for(let k=0;k<n;k++){const a0=cut+k*u*1.7,a1=a0+u,[x,y]=z<0?[-a1,-a0]:[a0,a1];d+=`M${P(R,x)}A${R} ${R} 0 0 1 ${P(R,y)}`;}}
  else d=`M${P(R,-h)}A${R} ${R} 0 0 1 ${P(R,-cut)}L${P(R-6,0)}L${P(R,cut)}A${R} ${R} 0 0 1 ${P(R,h)}`;
  return `<path class="m m${v}" transform="translate(${46-R} 48)" d="${d}"/>`;
}
const slot=i=>{const row=C.wheel.geo.rows[i];let s=row.e.querySelector('.mark');
  if(!s){s=document.createElementNS(NS,'svg');s.classList.add('mark');s.setAttribute('width',1);s.setAttribute('height',1);row.e.prepend(s);}return s;};
function draw(i){const s=slot(i),v=st(i+1),k=v+'|'+C.wheel.geo.R;s._grow=null;if(s._k===k)return;s._k=k;s.innerHTML=shape(v,C.wheel.geo);}
/* отметка раскрывается от точки, куда пришёл свет, в обе стороны по ободу; прежняя уходит из-под неё.
   Возвращает шаг: f(0…1) — насколько далеко раскрылась */
function grow(i,v0){
  const s=slot(i),g=C.wheel.geo,H=g.R*Math.sin(g.PITCH/2*RAD)+3,n='mk'+i;s._k='';
  s.innerHTML=`<clipPath id="${n}a"><rect x="-30" width="120"/></clipPath><clipPath id="${n}b"><rect x="-30" y="${48-H}" width="120"/><rect x="-30" width="120"/></clipPath><g clip-path="url(#${n}b)">${shape(v0,g)}</g><g clip-path="url(#${n}a)">${shape(st(i+1),g)}</g>`;
  const [a,b,c]=s.querySelectorAll('rect'),me=s._grow={};
  const f=q=>{if(s._grow!==me)return;const e=H*q;a.setAttribute('y',48-e);a.setAttribute('height',2*e);b.setAttribute('height',H-e);c.setAttribute('y',48+e);c.setAttribute('height',H-e);};
  f(0);return f;
}
const all=C.redraw=()=>{if(C.wheel)for(let i=0;i<C.wheel.geo.rows.length;i++)draw(i);};
addEventListener('resize',()=>{close();setTimeout(all);});

/* ---- выбор ---- */
let set=null,quiet=0,lp=null;
const mount=Wheel.mount;
Wheel.mount=(host,o)=>{
  const stir=o.stir,busy=o.busy,rest=o.rest;
  o.stir=()=>{if(set)close();stir?.();};o.busy=()=>!!set||busy();o.rest=i=>{rest(i);if(next&&next.i===i){const n=next;next=null;requestAnimationFrame(()=>open(n.touch));}};
  const w=C.wheel=mount(host,o);C.host=host;host.append(Object.assign(el('div','set'),{hidden:true}));all();
  host.addEventListener('pointerdown',down,true);
  host.addEventListener('click',e=>{if(performance.now()<quiet||set){e.stopImmediatePropagation();e.preventDefault();if(set&&performance.now()>=quiet){const k=at(e.clientX,e.clientY);k<0?close():pick(k);}}},true);
  host.addEventListener('pointermove',e=>{if(!set||set.done)return;const k=at(e.clientX,e.clientY);if(e.pointerType==='mouse'&&k!==set.hot){if(k>=0||set.hot>=0){set.hot=k;if(set.ready)glide(k>=0?k:Math.round(set.at));}}host.style.cursor=e.pointerType==='mouse'?(k>=0?'pointer':'default'):'';});
  return w;
};
let next=null;
function open(touch){
  const w=C.wheel,g=w.geo;if(set||A.dest!=='q'||!w.still&&!touch)return;
  const box=C.host.querySelector('.set'),row=g.rows[g.now],v=st(g.now+1);let a,b,y=g.cy;
  if(!g.roomy){const r=row.s.getBoundingClientRect();a=r.left;b=Math.min(innerWidth-26,a+264);y=r.bottom+17;}
  box.getAnimations().forEach(x=>x.cancel());box.style.transform='';
  /* линия не берётся ниоткуда: колесо подводит сюда свою спицу (на телефоне — границу раздела), и выбор вырастает из неё */
  const from0=w.line(y,t=>{box.style.transform=t?`rotate(${t.toFixed(3)}deg)`:'';});
  if(g.roomy){a=Math.max(from0.x0,28);b=from0.x1;}
  const gap=g.roomy?14:10,L=(b-a-2*gap)/3;
  box.hidden=false;box.classList.remove('chosen');Object.assign(box.style,{left:a+'px',top:y+'px',width:b-a+'px',transformOrigin:`${g.cx-a}px 0`});
  /* кусочки трёх отрезков: [начало, длина, толщина, начало и длина, пока линия цельная] */
  const S=L+gap,W=b-a,c1=L+gap/2,c2=2*L+gap*1.5,d=(c2-c1)/3,pc=[[0,L,1,0,c1],...[[0,.26],[.37,.26],[.74,.26]].map(([x,z],k)=>[S+x*L,z*L,1.5,c1+k*d,d]),[2*S,L,3,c2,W-c2]];
  const draw3=c=>pc.map(([x,z,h],k)=>`<i class="sg s${k<1?0:k<4?1:2}${c}" style="left:${x}px;width:${z}px;height:${h}px;margin-top:${.5-h/2}px"></i>`).join('');
  /* остальной путь до номера; на телефоне — от границы раздела до названия */
  const lead=g.roomy?[[b,g.cx+g.band.b],[g.cx+g.band.a,g.cx+g.R-43]]:[[from0.x0,a]],x0=g.roomy?Math.max(0,g.cx+52):from0.x0,ray=g.roomy?from0.x0:a;
  box.innerHTML=(g.roomy?`<i class="ray dim" style="left:${ray-a}px;width:${b-ray}px"></i>`:'')+`<i class="ray" style="left:${ray-a}px;width:${b-ray}px"></i>`+draw3('')+lead.map(([x,z])=>`<i class="lead" style="left:${x-a}px;width:${z-x}px"></i>`).join('')+`<div class="win" style="left:${-gap}px;width:${L+2*gap}px"><b></b><div class="lit" style="left:${gap}px">${draw3('')}</div></div>`;
  set={box,a,b,y,L,gap,v,i:g.now,at:v,hot:-1,ready:false,done:false,roomy:g.roomy,touch};C.host.classList.add('setting');
  const win=box.querySelector('.win'),lit=win.lastChild,s=set;s.win=win;s.lit=lit;
  if(A.calm.matches){s.ready=true;bead(v);return;}
  /* спица загорается, пока встаёт; луч проходит по ней и продлевает её до номера; за лучом линия расходится на три, последним приходит свет */
  const x1=g.roomy?g.cx+g.R-43:b,T0=Math.round(from0.ms*.9),B=g.roomy?230:250,hit=x=>T0+B*(x-x0)/(x1-x0),T=hit(b)+30,U=320,E='cubic-bezier(.3,0,.1,1)';
  win.style.transition=lit.style.transition='none';glide(-.55);win.style.opacity=0;void win.offsetWidth;win.style.transition=lit.style.transition='';
  const [dim,full]=g.roomy?box.querySelectorAll('.ray'):[null,box.querySelector('.ray')],grow1=(e,x,z)=>e.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:hit(z)-hit(x),delay:hit(x),fill:'backwards'});
  dim?.animate([{opacity:0},{opacity:.5}],{duration:Math.max(90,T0),easing:'ease-in',fill:'forwards'});
  dim?.animate([{opacity:.5},{opacity:0}],{duration:180,delay:T,fill:'forwards'});
  grow1(full,ray,b);full.animate([{opacity:.95},{opacity:.95}],{duration:T});
  box.querySelectorAll('.lead').forEach((e,k)=>{const [x,z]=lead[k];grow1(e,x,z);e.animate([{background:'var(--t)'},{}],{duration:420,delay:hit(z),easing:'ease-out',fill:'backwards'});});
  const from=pc.map(([x,z,h,p,q])=>`translateX(${p-x}px) scale(${(q+.5)/z},${1/h})`);
  box.querySelectorAll(':scope>.sg').forEach((e,k)=>{e.animate([{transform:from[k]},{transform:'none'}],{duration:U,delay:T,easing:E,fill:'backwards'});e.animate([{opacity:0},{opacity:0}],{duration:T});e.animate([{opacity:.95},{}],{duration:U,delay:T,easing:'ease-out'});});
  [...lit.children].forEach((e,k)=>e.animate([{transform:from[k]},{transform:'none'}],{duration:U,delay:T,easing:E,fill:'backwards'}));
  s.light=Light.run({y:y-90,h:180,w:Math.min(innerWidth,x1+110),ms:T0+B+170,draw:(q,pen)=>{const t=q*(T0+B+170)-T0;if(t<=0||set!==s)return;
    const e=Math.min(1,t/B),z=Math.max(0,(t-B)/170),h=x0+(x1-x0)*e,o=(1-z)**2,tail=Math.max(x0,h-190*(1-z*.7));
    pen.beam(tail,h,y,{o:.9*o,from:0,w:1.5,gap:g.roomy?[g.cx+g.band.b+1,g.cx+g.band.a-1]:null});if(z)pen.spot(h,y,44+20*z,.5*o);}});
  s.show=win.animate([],{duration:T+70});s.show.onfinish=()=>{if(set!==s)return;s.ready=true;win.style.opacity='';glide(s.hot>=0?s.hot:Math.round(s.at));};
}
const mid=k=>k*(set.L+set.gap)+set.L/2;
/* свет стоит на выбранном отрезке и переезжает к другому по самой линии: окно едет вперёд, рисунок под ним остаётся на месте */
function glide(k){const x=k*(set.L+set.gap);set.win.style.transform=`translateX(${x}px)`;set.lit.style.transform=`translateX(${-x}px)`;}
function bead(k){set.at=k;set.hot=-1;if(set.ready)glide(Math.round(k));}
/* выбирать можно сразу: то, что ещё не доиграло, проходит быстрее */
function wake(){const s=set;if(s.ready||s.fast)return;s.fast=true;C.wheel.hurry(3);for(const a of [...s.box.getAnimations({subtree:true}),s.light])if(a&&a.playState==='running')a.updatePlaybackRate(3);}
/* какой отрезок под указателем; промах — мимо */
const at=(x,y)=>{if(!set||Math.abs(y-set.y)>(set.touch?30:26)||x<set.a-16||x>set.b+16)return -1;return Math.max(0,Math.min(2,Math.floor((x-set.a)/(set.L+set.gap))));};
const FILL=620,open3=q=>1-(1-q)**3;
function pick(k){
  if(!set||set.done)return;const s=set;s.done=true;const same=k===s.v,was=st(s.i+1);wake();bead(k);s.box.classList.add('chosen');
  const g=C.wheel.geo,x0=s.a+mid(k),x1=g.cx+g.R-42,R=g.R,half=g.PITCH/2*RAD,p=[.5,.78,1][k];
  if(same){setTimeout(()=>set===s&&close(),140);return;}
  const f=A.calm.matches?null:grow;let go=null;if(f){A.mem.setTicket(s.i+1,k);go=f(s.i,was);}else{A.mem.setTicket(s.i+1,k);draw(s.i);setTimeout(()=>set===s&&close(),140);return;}
  /* свет пришёл в выемку и расходится от неё двумя концами; за ними остаётся отметка */
  const spread=(pen,q)=>{go(open3(q));if(C.wheel.geo.now!==s.i||q<=0||q>=1)return;const e=half*open3(q),o=p*(1-q)**1.4;
    for(const z of [-1,1]){const at=[g.cx+R*Math.cos(z*e),g.cy+R*Math.sin(z*e)];pen.ring(g.cx,g.cy,R,{o:o*.95,at,rad:26+14*q,w:1.6});pen.spot(at[0],at[1],20+16*(1-q),o*.55);}
    if(q<.4)pen.spot(g.cx+R-5,g.cy,46,p*.8*(1-q/.4));};
  const T=s.roomy?260:360,all=T+FILL,lead=s.roomy?150:130;
  const a0=s.roomy?0:Math.asin(Math.max(-1,Math.min(1,(s.y-g.cy)/R))),xr=g.cx+R*Math.cos(a0),T1=230,U=T-T1;
  setTimeout(()=>{
    const a=Light.run({y:g.cy-150,h:s.roomy?300:s.y-g.cy+230,w:s.roomy?x1+150:Math.min(innerWidth,Math.max(x0+40,g.cx+R+90)),ms:all,draw:(q,pen)=>{const t=q*all;
      if(s.roomy){
        /* от отрезка к номеру уходит короткий луч; чем больше знаешь, тем он ярче */
        const e=Math.min(1,t/T)**2,h=x0+(g.cx+R-6-x0)*e,tail=Math.max(0,1-(t-T)/90);if(tail>0)pen.beam(Math.max(x0,h-150*(t>T?tail:1)),h,s.y,{o:p*(t>T?tail:1),from:0,w:1.6});
      }else if(t<T){
        /* телефон: луч уходит по линии влево, доходит до обода и проходит по нему к выемке */
        const e=Math.min(1,t/T1),u=Math.max(0,(t-T1)/U),h=x0+(xr-x0)*e*e*(1.6-.6*e),tail=Math.min(x0,h+120);
        pen.beam(u?xr+(tail-xr)*(1-u):tail,h,s.y,{o:p*(1-u),from:0,w:1.6});
        if(u){const a=a0*(1-u*(2-u));pen.ring(g.cx,g.cy,R,{o:p*.95,at:[g.cx+R*Math.cos(a),g.cy+R*Math.sin(a)],rad:46,w:1.6});pen.spot(g.cx+R*Math.cos(a),g.cy+R*Math.sin(a),34+12*u,p*.8);}
      }
      if(t>=T)spread(pen,(t-T)/FILL);
    }});
    const fin=()=>draw(s.i);a.addEventListener('finish',fin);a.addEventListener('cancel',fin);setTimeout(()=>{if(set===s)close();},s.roomy?T+110:120);
  },lead);
}
function close(){
  if(!set)return;const s=set;s.light?.end?.();set=null;C.host.classList.remove('setting');C.host.style.cursor='';
  const a=s.box.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(4px)'}],{duration:190,easing:'ease-in',fill:'forwards'});
  a.onfinish=()=>{if(!set)s.box.hidden=true;a.cancel();};if(!C.wheel.held)C.wheel.loose(420);
}
C.closeSet=close;
/* отметки поменялись в другой вкладке, в тесте или пришли с другого устройства */
A.mem.watch(all);

addEventListener('contextmenu',e=>{
  if(document.body.dataset.view!=='q'||e.target.closest('.menu,.mpan'))return;e.preventDefault();e.stopImmediatePropagation();
  if(lp||performance.now()<quiet)return;if(set){close();return;}
  const r=e.target.closest('.wh-row'),w=C.wheel;
  if(r&&+r.dataset.i!==w.at){next={i:+r.dataset.i};w.go(next.i);}else open();
},true);
addEventListener('keydown',e=>{if(!set)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}else if(/^[123]$/.test(e.key))pick(e.key-1);else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();wake();bead(Math.max(0,Math.min(2,Math.round(set.at)+(e.key==='ArrowRight'?1:-1))));}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();pick(Math.round(set.at));}},true);

/* палец: держат — появляется линия, ведут — загорается следующий отрезок, отпускают — готово. Отпустили, не сдвинув, — линия ждёт касания */
function down(e){
  if(e.pointerType==='mouse'||set){return;}
  const row=e.target.closest('.wh-row'),me=lp={id:e.pointerId,x:e.clientX,y:e.clientY,on:false,t:0};
  me.t=setTimeout(()=>{
    if(lp!==me||C.wheel.held)return;
    const i=row?+row.dataset.i:C.wheel.at;
    const start=()=>{if(lp!==me){return;}me.on=true;A.held=true;navigator.vibrate?.(10);open(true);if(!set)return;me.from=set.v;};
    if(i===C.wheel.at)start();else{C.wheel.free();C.wheel.go(i,false);const w=()=>{if(lp!==me)return;C.wheel.still&&C.wheel.at===i?start():requestAnimationFrame(w);};w();}
  },330);
}
addEventListener('pointermove',e=>{
  const m=lp;if(!m||e.pointerId!==m.id)return;
  if(!m.on){if(Math.hypot(e.clientX-m.x,e.clientY-m.y)>9){clearTimeout(m.t);lp=null;}return;}
  if(!set)return;const d=(e.clientX-m.x)/62;if(Math.abs(d)>.25)m.moved=true;if(!m.moved)return;
  const k=Math.max(0,Math.min(2,m.from+d)),was=Math.round(set.at);wake();bead(k);if(Math.round(k)!==was)navigator.vibrate?.(6);
},{passive:true});
const up=e=>{const m=lp;if(!m||e.pointerId!==m.id)return;clearTimeout(m.t);lp=null;if(!m.on)return;quiet=performance.now()+350;setTimeout(()=>A.held=false,60);if(set&&m.moved)pick(Math.round(set.at));};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('hashchange',()=>{close();next=null;});
})();
