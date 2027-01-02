(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,SHORT,RANGE,plural,label,one}=A;
const stage=$('stage'),track=$('track');
const count=p=>events.filter(e=>e.period===p).length;

/* ---------- сборка ----------
   Всё, что зависит от списка событий, собирается здесь и может быть собрано заново: после правок список другой.
   На каждую деталь ленты (этап, год, дата) — одно место в каждом из массивов */
let nodes,items,years,els,periodEls,width,N,P,E,kind,periodK,first,isNear,isIn,O,Y,G,V,J,bit,core,Dy,Hy,KNOB,low,high,held,L0,L1,W0,W1;const periodX=[];
function build(){
let html='',x=48,lastY=null,lastP=0,side=0;nodes=A.group(events);
/* этап стоит на своём месте, даже если событий в нём не осталось */
const upto=p=>{while(lastP<p){
  if(lastP)x+=120;
  const i=lastP++,c=count(lastP);periodX[i]=x;
  html+=`<li class="period" style="--x:${x}px" data-x="${x}" id="p${lastP}"><div><div class="w"><small>Этап ${lastP} из ${periods.length}</small><h2>${esc(periods[i])}</h2><p>${RANGE[i]}, ${c} ${plural(c,'событие','события','событий')}</p></div></div></li>`;
  x+=330;lastY=null;}};
for(const n of nodes){
  upto(n.period);
  if(n.year!==lastY){if(lastY!==null)x+=64;html+=`<li class="year" style="--x:${x-44}px" data-x="${x-44}" aria-label="${n.year} год"><span class="w">${n.year}</span></li>`;lastY=n.year;}
  const c=n.events.length;
  const more=c>1?`<span class="m">ещё ${c-1} ${plural(c-1,'событие','события','событий')}</span>`:'';
  html+=`<li class="node ${side?'down':'up'}${c>1?' many':''}" style="--x:${x}px${c>1?`;--c:${Math.min(c,5)-1}`:''}" data-x="${x}" data-i="${n.i}" data-d="${label(n.date)}"><button type="button" aria-expanded="false"><span class="w"><span class="d">${label(n.date)}</span><span class="x">${esc(n.events[0].text)}</span>${more}</span></button><i class="st" aria-hidden="true"></i><span class="dot" aria-hidden="true"></span></li>`;
  n.x=x;side^=1;x+=118+(c>1?Math.min(c,5)*6-6:0);
}
upto(periods.length);
track.innerHTML=html;
width=x+320;
track.style.setProperty('--w',width+'px');
items=[...track.children];
years=items.filter(e=>e.classList.contains('year'));
els=items.filter(e=>e.classList.contains('node'));
periodEls=periods.map((_,i)=>$('p'+(i+1)));
els.forEach((el,i)=>nodes[i].el=el);
N=items.length;const flat=v=>{const a=new Float32Array(N);return v?a.fill(v):a;};
P=new Float64Array(N);E=new Float64Array(N);kind=items.map(e=>e.classList[0]);
items.forEach((el,k)=>{if(el.dataset.i)nodes[+el.dataset.i].k=k;});
periodK=periodEls.map(e=>items.indexOf(e));first=periods.map((_,i)=>nodes.findIndex(n=>n.period===i+1));
isNear=new Uint8Array(N);isIn=new Uint8Array(N);held=new Uint8Array(N);
O=flat();Y=flat();G=flat(-1);V=flat(-1);J=flat(-1);Dy=flat();Hy=flat();low=flat();high=flat();L0=flat();L1=flat();W0=flat();W1=flat(1);
KNOB=kind.map(t=>t==='node'?23:t==='year'?13:60);
bit=items.map((el,k)=>kind[k]==='node'?[el.firstElementChild,el.querySelector('.st'),el.querySelector('.dot')]:kind[k]==='period'?[el.firstElementChild]:null);
core=items.map(el=>el.querySelector('.w'));
}
build();

/* этапы внизу */
const rail=$('rail');
rail.innerHTML=periods.map((p,i)=>`<button type="button" data-p="${i}" title="${esc(p)}" aria-label="Этап ${i+1}: ${esc(p)}"><i><b></b></i><span></span></button>`).join('');
const railB=[...rail.children];
const railLabels=()=>railB.forEach((b,i)=>b.querySelector('span').textContent=wide.matches?SHORT[i]:i+1);
railLabels();

/* адрес уже сменился, а лента ещё уходит: её нажатия больше не считаются */
const here=()=>!/^#\/(q|test)/.test(location.hash);

/* прокрутка */
let anim=0;
const pos=()=>wide.matches?stage.scrollLeft:scrollY;
const setPos=v=>wide.matches?(stage.scrollLeft=v):scrollTo(0,v);
const maxPos=()=>wide.matches?stage.scrollWidth-stage.clientWidth:document.documentElement.scrollHeight-innerHeight;
const main=$('v-line'),spin=$('spin');
let vel=0,fin=null,rushed=0;
const roll=A.coast({get:()=>stage.scrollLeft,set:v=>{stage.scrollLeft=v;},max:()=>maxPos()});
function stop(){cancelAnimationFrame(anim);anim=0;vel=0;gear=false;rush(0);if(fin){const f=fin;fin=null;f(false);}}
/* крупный счётчик лет — только на компьютере и только пока шкалу тянут мышью */
let gear=false;
function rush(v){
  const s=stage.clientWidth||innerWidth,k=gear?Math.min(1,Math.max(0,(Math.abs(v)/s-.0022)/.0085)):0,u=k*k*(3-2*k);
  if(u===rushed)return;rushed=u;
  spin.style.opacity=u;spin.style.transform=`translate(-50%,-50%) scale(${.9+.1*u})`;
}
/* маховик: чем дальше дата, тем дольше путь; разгон короткий, торможение длинное.
   Новая цель подхватывает текущую скорость, рывка нет */
const sway=x=>1-Math.pow(1-x,4)*(1+4*x);
function travel(to,{k=1,done}={}){
  const v0=anim?vel:roll.stop();cancelAnimationFrame(anim);anim=0;gear=false;if(fin){const f=fin;fin=null;f(false);}
  to=heading=Math.max(0,Math.min(maxPos(),to));fin=done||null;
  const from=pos(),D=to-from,s=wide.matches?stage.clientWidth:innerHeight;
  const end=()=>{anim=0;vel=0;rush(0);const f=fin;fin=null;if(f)f(true);};
  if(calm.matches||Math.abs(D)<2){setPos(to);end();return;}
  const T=k*(400+400*Math.log2(1+Math.abs(D)/s)),kick=Math.sign(v0)*Math.min(Math.abs(v0)*T,Math.abs(D)*.6+s*.4);
  let t0=0,last=from,lt=0;
  const step=t=>{if(!t0){t0=t-8;lt=t0;}
    const x=Math.min(1,(t-t0)/T),p=from+D*sway(x)+kick*x*Math.pow(1-x,3);
    setPos(p);vel=(p-last)/Math.max(4,t-lt);last=p;lt=t;rush(vel);
    if(x<1)anim=requestAnimationFrame(step);else end();};
  anim=requestAnimationFrame(step);
}
const glide=travel;
/* погоня за пальцем: пружина без отскока */
let goal=0;
function chase(to){
  goal=Math.max(0,Math.min(maxP,to));if(calm.matches){setPos(goal);return;}
  if(chase.on&&anim)return;
  if(fin){const f=fin;fin=null;f(false);}
  let v=anim?vel:roll.stop(),p=pos(),lt=0;cancelAnimationFrame(anim);chase.on=true;
  const step=t=>{const s=wideNow?len:innerHeight,top=s*.05;let dt=lt?Math.min(34,t-lt):16;lt=t;
    for(;dt>0;dt-=8){const h=Math.min(8,dt);v+=(.000196*(goal-p)-.028*v)*h;v=Math.max(-top,Math.min(top,v));p+=v*h;}
    if(Math.abs(goal-p)<.6&&Math.abs(v)<.02){p=goal;v=0;}
    setPos(p);vel=v;rush(v);
    if(v||p!==goal||scrub)anim=requestAnimationFrame(step);else{anim=0;chase.on=false;gear=false;}};
  anim=requestAnimationFrame(step);
}
['wheel','touchstart','pointerdown'].forEach(ev=>addEventListener(ev,e=>{chase.on=false;if(ev!=='wheel'||!e.defaultPrevented)roll.stop();stop();},{passive:true}));
function goPeriod(i){
  if(dirty||wideNow!==wide.matches)measure();
  travel(wideNow?periodX[i]-48:P[periodK[i]]-head);
}
const topH=()=>document.querySelector('.top').offsetHeight;
/* ---------- этапы как шестерня ----------
   щелчок по чужому этапу — к его началу, по своему — в указанное место;
   долгое нажатие и протяжка ведут точно за указателем, на границе этапа есть усилие */
/* высота окна без учёта панелей Safari: они то прячутся, то выезжают, а лента от этого прыгать не должна */
let atNow=0,frac=0,scrub=null,maxP=0,docH=0,VH=innerHeight;
const S=i=>i<=0?(wideNow?len:VH)*.35:i>=periods.length?maxP+(wideNow?len:VH)*.35:P[periodK[i]];
const spot=(i,f)=>S(i)+f*(S(i+1)-S(i))-(wideNow?len:VH)*.35;
const HOLD=wide.matches?22:26,REACH=150;
const segOf=x=>{let i=railB.findIndex(b=>x<b.getBoundingClientRect().right+1.5);return i<0?railB.length-1:i;};
const inSeg=(i,x)=>{const b=railB[i].firstChild.getBoundingClientRect();return (x-b.left)/b.width;};
const clamp=v=>Math.max(0,Math.min(1,v));
function strain(i,px){railB.forEach((b,k)=>{const e=b.firstChild;e.style.transform=k===i&&px?`translateX(${px*.22}px)`:'';});}
function tooth(i){
  navigator.vibrate?.(8);
  if(!calm.matches)railB[i].firstChild.animate([{scale:'1 1'},{scale:'1 2.6',offset:.3},{scale:'1 1'}],{duration:340,easing:'ease-out'});
}
rail.addEventListener('pointerdown',e=>{
  if(e.button||!here())return;
  if(cur)close();
  if(dirty||wideNow!==wide.matches)measure();
  const seg=segOf(e.clientX);
  scrub={id:e.pointerId,x:e.clientX,seg,f:0,moved:false,held:false,touch:e.pointerType!=='mouse',t:0};
  try{rail.setPointerCapture(e.pointerId);}catch{}
  const s=scrub;s.t=setTimeout(()=>{if(scrub!==s||s.moved)return;s.held=true;s.f=clamp(inSeg(s.seg,s.x));grab(true);tooth(s.seg);
    if(dirty)measure();travel(spot(s.seg,s.f));},340);
});
const grab=on=>{rail.classList.toggle('grab',on);};
rail.addEventListener('pointermove',e=>{
  const s=scrub;if(!s||e.pointerId!==s.id)return;const x=e.clientX;
  if(!s.moved){
    if(Math.abs(x-s.x)<(s.touch?7:4))return;
    s.moved=true;gear=!s.touch&&wideNow;clearTimeout(s.t);if(dirty)measure();
    if(s.touch&&!s.held){s.seg=atNow;s.f=frac;}
    s.x=x;grab(true);
  }
  let over=0;const n=railB.length-1;
  if(s.touch){
    /* палец ведёт этап с увеличением: на весь этап нужно 150 точек хода */
    let f=s.f+(x-s.x)/REACH;
    if(f>1){over=(f-1)*REACH;if(over>HOLD&&s.seg<n){s.seg++;s.f=0;s.x=x;f=0;over=0;tooth(s.seg);}else if(s.seg===n)s.x=x-(1-s.f)*REACH;}
    else if(f<0){over=f*REACH;if(-over>HOLD&&s.seg>0){s.seg--;s.f=1;s.x=x;f=1;over=0;tooth(s.seg);}else if(s.seg===0)s.x=x+s.f*REACH;}
    s.at=clamp(f);
  }else{
    for(;;){
      const b=railB[s.seg].firstChild.getBoundingClientRect();
      if(x>b.right+HOLD&&s.seg<n){s.seg++;tooth(s.seg);continue;}
      if(x<b.left-HOLD&&s.seg>0){s.seg--;tooth(s.seg);continue;}
      over=x>b.right?x-b.right:x<b.left?x-b.left:0;s.at=clamp((x-b.left)/b.width);break;
    }
  }
  over=Math.max(-HOLD,Math.min(HOLD,over));strain(s.seg,over);
  chase(spot(s.seg,s.at)+over*2.4);
});
function drop(e){
  const s=scrub;if(!s||e.pointerId!==s.id)return;
  scrub=null;clearTimeout(s.t);grab(false);strain(-1,0);
  if(e.type==='pointercancel')return;
  if(s.moved){chase(spot(s.seg,s.at));return;}
  if(s.held)return;
  if(dirty)measure();
  if(!s.touch&&s.seg===atNow)travel(spot(s.seg,clamp(inSeg(s.seg,s.x))));else goPeriod(s.seg);
}
rail.addEventListener('pointerup',drop);rail.addEventListener('pointercancel',drop);
/* с клавиатуры — к началу этапа */
rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0&&here()){if(cur)close();goPeriod(+b.dataset.p);}});

/* ---------- рост от линии ----------
   Даты вырастают из линии у одного края экрана и уходят в неё у другого.
   Здесь только решается, какие даты сейчас «выросли»: само движение ведут переходы CSS
   (transform и opacity), поэтому оно не зависит от занятости страницы.
   Координаты посчитаны заранее, при прокрутке страница ничего не измеряет. */
const axis=$('axis'),KEEP={period:160,year:10,node:-16};
let live=false,ready=false,dirty=true,lastP2=0,lastT=0,gap=0,wideNow=true,len=0,head=0,dT=0;
function measure(){
  dirty=false;ready=true;wideNow=wide.matches;head=topH();VH=axis.offsetHeight||VH;docH=document.documentElement.scrollHeight;maxP=wideNow?maxPos():docH-VH;
  if(wideNow){len=stage.clientWidth;items.forEach((el,k)=>{P[k]=+el.dataset.x;E[k]=P[k]+KEEP[kind[k]];});}
  else{const base=track.getBoundingClientRect().top+scrollY;items.forEach((el,k)=>{P[k]=base+el.offsetTop;E[k]=P[k]+el.offsetHeight;});shores();}
}
const off=k=>wideNow&&cur&&k>cur.k?gap:0;
const firstAfter=v=>{let a=0,b=N;while(a<b){const m=(a+b)>>1;if(E[m]+off(m)>v)b=m;else a=m+1;}return a;};
const lastBefore=v=>{let a=-1,b=N-1;while(a<b){const m=(a+b+1)>>1;if(P[m]+off(m)<v)a=m;else b=m-1;}return a;};
const edges=p=>wideNow?[p+24,p+len-130]:[p+head+44,p+VH-100];
/* свёрнутое состояние есть только у дат рядом с экраном: остальные браузеру ничего не стоят.
   При раскрытой дате сдвигаются тоже только они */
let n0=0,n1=-1;
const shift=k=>{const t=wideNow&&cur&&k>cur.k?gap+'px 0':'',s=items[k].style;if(s.translate!==t)s.translate=t;};
function set(k,on){
  if(isIn[k]===on)return;isIn[k]=on;
  if(on)items[k].classList.add('in');else{items[k].classList.remove('in');items[k].style.removeProperty('--d');}
}
function near(a,b){
  if(!wideNow)nearPhone(a,b);
  for(let k=n0;k<=n1;k++)if((k<a||k>b)&&isNear[k]){isNear[k]=0;if(wideNow)set(k,0);else held[k]=0;items[k].classList.remove('near','slide','glued');items[k].style.translate='';}
  for(let k=a;k<=b;k++)if(!isNear[k]){isNear[k]=1;if(wideNow&&ring<1&&kind[k]==='year')set(k,1);items[k].classList.add('near');if(gap)shift(k);}
  n0=a;n1=b;
}
const around=(p,a,b)=>{const m=wideNow?len*1.5:VH*.75;
  /* окно двигается рывками, а не на каждом кадре */
  if(n1<0||n0>a||n1<b||(n0>0&&E[n0]+off(n0)>p-m*.5)||(n1<N-1&&P[n1]+off(n1)<p+m*1.1)||n1-n0>(b-a+8)*7)near(Math.min(a,firstAfter(p-m)),Math.max(b,lastBefore(p+m*1.67)));};
function put(a,b){if(!wideNow)return;for(let k=n0;k<=n1;k++)set(k,k>=a&&k<=b||items[k]===cur?.el?1:0);}
/* ---------- скорость ----------
   Одно правило для любого движения: колеса, протяжки, шкалы, поиска и пальца.
   Разогналась — даты втягиваются в линию от краёв экрана к середине, на линии остаются точки и годы.
   Замедлилась — вырастают обратно кругом от места остановки. ring — насколько круг раскрыт (0…1);
   его можно развернуть в любой момент, поэтому рывки туда-сюда не дают скачков.
   Между порогами есть зазор: на границе скорости ничего не мигает */
let ring=1,spun=false,F=0,pace=0,dirn=1,b0=0,b1=-1,frozen=false,nowT=0,heading=0,finY=0;
const span=()=>len;
const mid=()=>len*.5;
const at_=k=>P[k]+off(k);
/* где лента остановится: у полёта цель известна, у инерции она считается по скорости */
function focus(p,v){
  const s=span();
  if(!anim&&drag&&dragged)return p+drag.at;
  const d=anim?(chase.on?goal:heading)-p:roll.on?roll.goal-p:dirn*v*350;
  return p+mid()+Math.max(-s*.3,Math.min(s*.3,d));
}
function calmDown(){ring=1;spun=false;pace=0;b1=-1;main.classList.remove('spun');lastP2=pos();lastT=performance.now();}
function grow(p){
  if(frozen)return;
  if(!wideNow){tide(p);return;}
  const now=performance.now(),dt=now-lastT,by=p-lastP2,s=span(),leap=!anim&&Math.abs(by)>s*1.2;
  /* на ходу скорость известна точно; длинный кадр не должен выглядеть как остановка */
  const v=anim?Math.abs(vel):dt>0&&dt<250&&!leap?Math.abs(by)/dt:0;
  lastT=now;lastP2=p;if(by)dirn=by>0?1:-1;
  pace=leap?0:Math.max(v,pace*Math.exp(-dt/60));
  const q=cur&&wideNow?0:pace/s;/* раскрытая дата на компьютере и так прячет тексты */
  if(!calm.matches){
    if(!spun&&q>(gear?.0022:.0025)){spun=true;if(ring===1){ring=.999;main.classList.add('spun');for(let k=n0;k<=n1;k++)if(kind[k]==='year')set(k,1);}}
    else if(spun&&q<.0012){spun=false;F=focus(p,v);}
  }
  if(ring<1){
    /* на самой большой скорости точек уже не разобрать: остаются линия и годы */
    if(q<.012)around(p,firstAfter(p),lastBefore(p+s));
    const d=Math.min(50,dt);
    if(spun){
      ring=Math.max(0,ring-d/170);const c=p+mid(),D=s*.62*ring;
      for(let k=n0;k<=n1;k++)if(isIn[k]&&kind[k]!=='year'&&items[k]!==cur?.el&&Math.abs(at_(k)-c)>=D)set(k,0);
    }else{
      ring=Math.min(1,ring+d/430);
      const [L,R]=edges(p),D=(Math.max(F-L,R-F)+s*.15)*(1-(1-ring)*(1-ring));
      for(let k=n0;k<=n1;k++)if(!isIn[k]&&P[k]+off(k)<R&&E[k]+off(k)>L&&Math.abs(at_(k)-F)<=D)set(k,1);
      if(ring===1){main.classList.remove('spun');b0=firstAfter(L);b1=lastBefore(R);}
    }
    if(ring<1){queue();return;}
  }
  /* обычное чтение: даты растут у одного края и уходят у другого; чем быстрее листают, тем раньше растут */
  const lead=Math.min(len,v*180),[L,R]=edges(p);
  let a=firstAfter(L-(by<0?lead:0)),b=lastBefore(R+(by>0?lead:0));
  if(by>=0&&b1>=a)b=Math.max(b,b1);
  if(by<=0&&b1>=0&&b0<=b)a=Math.min(a,b0);
  b0=a;b1=b;around(p,a,b);put(a,b);
  if(pace>.05)queue();
}
/* ---------- телефон: лента под пальцем ----------
   Вид даты складывается из двух независимых движений, и у каждого свой элемент:
   край  — у краёв экрана дата вырастает из линии и уходит в неё. Это делает сама прокрутка
           (view-timeline в style.css, класс .glued): браузер двигает даты вместе со страницей, без кода,
           поэтому медленная прокрутка идёт с полной частотой экрана. Где этого нет, край считает tide;
   складка — насколько дату раскрывает скорость: разгон складывает от краёв к середине, торможение
           раскрывает от середины к краям. Её считает tide, и при спокойной прокрутке ему нечего менять.
   hold — та же складка по команде: долгое нажатие, поиск, смена раздела;
   hush — вместе с датами уходят годы и точки, остаётся одна линия */
let hold=0,holdT=0,holdMs=300,hush=0,hushT=0,hushMs=260,eye=0,eyeT=null,mv=null,busy=false;
const unit=v=>v<0?0:v>1?1:v,soft=v=>v*v*(3-2*v);
function nearPhone(a,b){for(let k=a;k<=b;k++)if(!isNear[k]){O[k]=Y[k]=-1;G[k]=V[k]=J[k]=-1;}}
/* кривая движения как функция: нужна и анимации, и расчёту того, что сейчас на экране */
const ease=(x1,y1,x2,y2)=>{const f=x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1;for(let i=0;i<16;i++){const m=(a+b)/2;if(bez(m,x1,x2)<x)a=m;else b=m;}return bez(a,y1,y2);};f.css=`cubic-bezier(${x1},${y1},${x2},${y2})`;return f;};
const GLIDE=ease(.45,.02,.16,1),CATCH=ease(.2,.55,.2,1),LAND=ease(.1,.55,.16,1);
const rest_=now=>mv?[1-mv.e((now-mv.t)/mv.T),1-GLIDE((now-mv.t-mv.w)/mv.T2)]:[0,0];
/* полосы роста: внизу 130 точек, вверху 70. Первая и последняя даты до края экрана не доезжают,
   поэтому их полоса кончается там, где они останавливаются */
let b0y=0,t1y=0,zone='';
function shores(){
  b0y=VH-92;t1y=head-4;const b=b0y-130,t=t1y+70,z=b0y+'/'+t1y;
  if(z!==zone){zone=z;track.style.setProperty('--b0',b0y+'px');track.style.setProperty('--b1',b+'px');track.style.setProperty('--t0',t+'px');track.style.setProperty('--t1',t1y+'px');}
  for(let k=0;k<N;k++){
    const a=Math.min(b0y-12,Math.max(b,P[k]+KNOB[k]-maxP)),c=Math.max(t1y+12,Math.min(t,P[k]+KNOB[k]));
    if(a!==b)items[k].style.setProperty('--b1',a+'px');else if(low[k]&&low[k]!==b)items[k].style.removeProperty('--b1');
    if(c!==t)items[k].style.setProperty('--t0',c+'px');else if(high[k]&&high[k]!==t)items[k].style.removeProperty('--t0');
    low[k]=a;high[k]=c;
  }
}
const NATIVE=CSS.supports('animation-timeline: view()')&&CSS.supports('animation-range: exit-crossing 0px exit-crossing 1px');
/* переход «край ведёт код ↔ край ведёт прокрутка» делается по нескольку дат за кадр: вид у них в этот миг
   одинаковый, поэтому его не видно, а кадр не тяжелеет */
function glue(k,on){if(held[k]===on)return;held[k]=on;items[k].classList.toggle('glued',!!on);}
function unglue(){for(let k=0;k<N;k++)glue(k,0);}
/* f — складка, v — точки и годы, e — край; e=1, когда край ведёт сама прокрутка */
function paint(k,f,v,e){
  if(!f&&bit[k]&&!held[k])e=0;/* сложенная дата не видна: её край не перерисовывается */
  const same=Math.abs(e-J[k])<.004&&(e!==1||J[k]===1);
  if(same&&Math.abs(f-G[k])<.004&&Math.abs(v-V[k])<.004&&(f!==1||G[k]===1)&&(v!==1||V[k]===1))return;
  const b=bit[k],w=core[k].style;
  if(!b){
    const s=items[k].style;if(v!==V[k]){s.scale=.55+.45*v;s.opacity=unit(v*1.5-.1);}
    if(!same){const m=Math.min(1,e*1.3);w.scale=e===1?'':.55+.45*m;w.opacity=e===1?'':unit(m*1.5-.1);}
  }else{
    if(f!==G[k]){const s=b[0].style;s.translate=`${-40*(1-f)}px 0`;s.opacity=unit(f*1.35-.12);}
    if(!same){w.translate=e===1?'':`${-40*(1-e)}px 0`;w.opacity=e===1?'':unit(e*1.35-.12);}
    if(b[1])b[1].style.scale=`${f*e} 1`;
    if(b[2])b[2].style.scale=(.5+.5*f*e)*v;
  }
  G[k]=f;V[k]=v;J[k]=e;
}
function plain(){unglue();for(let k=0;k<N;k++){const b=bit[k];if(b)b.forEach(e=>{e.style.translate=e.style.scale=e.style.opacity='';});else items[k].style.scale=items[k].style.opacity='';const w=core[k].style;w.translate=w.scale=w.opacity='';G[k]=V[k]=J[k]=-1;}}
/* запас дат за краем экрана пополняется по одной-две за кадр: медленная прокрутка не спотыкается
   о пачку новых слоёв. На полном ходу и при прыжке — сразу весь */
function drift(p,quick){
  const a=firstAfter(p),b=lastBefore(p+VH),m=VH*.45;
  const A_=Math.min(a,firstAfter(p-m)),B_=Math.max(b,lastBefore(p+VH+m));
  if(n1<0||a>n1||b<n0||quick){if(n1<0||n0>a||n1<b||n0<A_-24||n1>B_+24||(n0>A_&&n0>=a-3)||(n1<B_&&n1<=b+3))near(A_,B_);return false;}
  const lo=n0>A_?Math.min(a,Math.max(A_,n0-1)):n0<A_-8?n0+1:n0,hi=n1<B_?Math.max(b,Math.min(B_,n1+1)):n1>B_+8?n1-1:n1;
  if(lo!==n0||hi!==n1)near(lo,hi);
  return n0>A_||n1<B_;
}
/* скорость прокрутки. Safari присылает положение страницы неровно, а пока прячется или выезжает
   его панель — раз в 100 мс. Поэтому путь делится на время с прошлого сдвига, а не на длину кадра:
   иначе спокойный ход выглядит как череда рывков, и даты начинают складываться посреди экрана */
let movedT=0,gait=0,gap_=16;
function stride(p,now,dt,H){
  const by=Math.abs(p-lastP2);
  if(by>H*1.2){movedT=now;gait=0;return 0;}
  if(by){const d=now-movedT;gap_=d>190?dt:d;gait=by/Math.max(4,gap_);movedT=now;}
  else if(now-movedT>Math.min(130,gap_*1.6+6))gait=0;
  return gait;
}
function tide(p){
  const now=performance.now(),dt=Math.min(64,Math.max(1,now-lastT)),H=VH;
  p=Math.max(0,Math.min(Math.max(maxP,docH-innerHeight),p));
  let v=stride(p,now,dt,H);lastT=now;lastP2=p;
  const [ra,rb]=mv?.soft?[0,0]:rest_(now);
  if(mv){if(mv.fly)v=Math.abs(mv.last-ra)*mv.fly/dt;mv.last=ra;if(now>mv.end){mv=null;Dy.fill(0);Hy.fill(0);}}
  pace+=(v-pace)*(1-Math.exp(-dt/(v>pace?45:95)));if(pace<.004)pace=0;
  const q=pace/H,fast=mv?.fly?unit((ra*mv.fly-10)/70):unit((q-.0021)/.0027);
  const go=(x,t,ms)=>x<t?Math.min(t,x+dt/ms):Math.max(t,x-dt/ms);
  hold=go(hold,holdT,holdMs);hush=go(hush,hushT,hushMs);
  /* под пальцем, иначе — в середине */
  const want=eyeT??(finY&&pace?Math.max(H*.25,Math.min(H*.72,finY)):H*.45);eye+=(want-eye)*(1-Math.exp(-dt/120));
  const more=!mv&&q<.02&&drift(p,q>.0021||hold>0);
  const u=Math.max(fast,hold),far=H*.62,c=mv?.c,cy=c?c.y+c.by*GLIDE((now-mv.t)/c.T)+23:0;
  /* пока страница едет к дате, её части стоят не там, где думает браузер, — край считается здесь.
     На большой скорости тексты сложены, и вести их край нечему: браузер не тратит силы на невидимое */
  const native=NATIVE&&(!mv||mv.soft)&&!calm.matches,rapid=q>.0042;let few=mv?N:rapid?3:10;
  let wait=more;
  for(let k=n0;k<=n1;k++){
    if(!isNear[k])continue;
    const t=kind[k],y=P[k]-p+Dy[k]*ra+Hy[k]*rb+KNOB[k],own=cur&&k===cur.k;let a=1,b=1;
    if(!own){
      const w=mv?.fly&&cur&&k>cur.k?Math.max(u,unit(rb*4)):u;
      if(w||hush){const d=unit(Math.abs(y-eye)/far)*.85;if(w)a=1-soft(unit(w*1.85-.85+d));if(hush)b=1-soft(unit(hush*1.85-.85+d));}
    }
    if(O[k]<0){O[k]=a;Y[k]=b;}
    else if(O[k]!==a||Y[k]!==b){O[k]=go(O[k],a,a<O[k]?150:300);Y[k]=go(Y[k],b,b<Y[k]?130:260);if(O[k]!==a||Y[k]!==b)wait=true;}
    if(calm.matches)continue;
    /* выбранная в поиске дата летит поверх: остальные рядом с ней не раскрываются */
    const z=c&&!own?unit((Math.abs(y-cy)-34)/46):1;let e=1;
    if(native&&!rapid!==!!held[k]&&few>0||!native&&held[k]){few--;glue(k,native&&!rapid?1:0);}
    if(!held[k]&&native&&!rapid)wait=true;
    if(!held[k]&&!own){const x=Math.min(unit((b0y-y)/(b0y-low[k])),unit((y-t1y)/(high[k]-t1y)));e=1-(1-x)*(1-x);}
    if(own&&k===mute)paint(k,0,0,1);else paint(k,t==='year'?1:z*O[k],z*Y[k],e);
  }
  busy=wait||!!mv||pace>0||hold!==holdT||hush!==hushT||Math.abs(want-eye)>1;
  if(busy)queue();
}
/* сложить ленту в линию или раскрыть обратно; y — откуда и куда идёт волна */
let mute=-1;
function fold(on,{y=null,all=on,ms=300}={}){eyeT=y;if(y!==null&&(hold===0||hold===1))eye=y;holdT=on?1:0;hushT=all?1:0;holdMs=ms;hushMs=ms*.9;lastT=performance.now();queue();}

/* кривая рисования линии и обратная к ней: дата растёт, когда до неё дошла линия */
const DRAW=1000,bez=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
const reach=y=>{let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;if(bez(m,.1,1)<y)a=m;else b=m;}return bez(a,.45,.25);};
const calmDelays=()=>{clearTimeout(dT);dT=0;for(let k=n0;k<=n1;k++)items[k].style.removeProperty('--d');};
/* что сделать, когда лента появится */
let after=null;
function enter(ms=820){
  live=true;frozen=false;main.classList.remove('away');
  if(dirty||wideNow!==wide.matches)measure();
  const p=pos(),[L,R]=edges(p),a=firstAfter(L),b=lastBefore(R),span=wideNow?len:VH;
  calmDown();b0=a;b1=b;
  if(!wideNow){Dy.fill(0);Hy.fill(0);mv=null;mute=-1;maxP=maxPos();}
  main.classList.add('set');around(p,a,b);axis.classList.add('bare');rail.classList.add('bare');void axis.offsetWidth;
  if(!wideNow){
    /* линия рисуется сверху вниз, даты растут за ней */
    G.fill(-1);J.fill(-1);O.fill(-1);hold=hush=calm.matches?0:1;fold(!!after,{y:0,all:false,ms:after?300:ms});tide(p);
  }else if(!calm.matches){
    for(let k=a;k<=b;k++){const f=Math.min(1,Math.max(0,(P[k]+off(k)-p)/span));items[k].style.setProperty('--d',Math.round(DRAW*reach(f))+'ms');}
    clearTimeout(dT);dT=setTimeout(calmDelays,DRAW+100);
  }
  main.classList.remove('set');axis.classList.remove('bare');rail.classList.remove('bare');put(a,b);
  if(after){const f=after;after=null;f();}
}
/* уход: даты прячутся в линию, линия стирается вслед за ними */
function out(){
  if(!wideNow){if(!calm.matches)fold(true,{y:0,ms:200});main.classList.add('away');return 270;}
  frozen=true;
  clearTimeout(dT);dT=0;const p=pos(),span=wideNow?len:innerHeight;
  for(let k=n0;k<=n1;k++)if(isIn[k])items[k].style.setProperty('--d',Math.round(80*Math.min(1,Math.max(0,(P[k]+off(k)-p)/span)))+'ms');
  main.classList.add('away');return 270;
}
function stay(){frozen=false;if(!wideNow&&!sk)fold(false,{y:0});queue();calmDelays();main.classList.remove('away');}
new ResizeObserver(()=>{dirty=true;ready=false;if(live)queue();}).observe(track);

/* где мы */
let queued=false,nowText='',railAt='',seenI=0;
function update(){
  queued=false;
  if(document.body.dataset.view!=='line')return;
  if(dirty||wideNow!==wide.matches)measure();
  const W=wideNow,p=pos(),mark=p+(W?len:VH)*.35;
  if(live)grow(p);
  let k;
  if(cur&&W)k=cur.i;
  else{let lo=0,hi=nodes.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[nodes[m].k]<=mark)lo=m;else hi=m-1;}k=lo;}
  if(!W){let h=0;periodK.forEach((q,i)=>{if(P[q]<=mark)h=i+1;});if(h>nodes[k].period&&first[h-1]>=0)k=first[h-1];}
  seenI=p>4?k:-1;
  const n=nodes[k],at=n.period-1;
  const text=`${n.year} · ${SHORT[at]}`;/* на полном ходу подпись меняется реже: каждый кадр её всё равно не прочесть */
  const t1=performance.now();
  if((ring===1||t1-nowT>130)&&A.dest==='line'&&(text!==nowText||$('now').textContent!==text)){$('now').textContent=nowText=text;nowT=t1;}
  if(rushed&&spin.textContent!==''+n.year)spin.textContent=n.year;
  const m=cur?P[cur.k]:mark,fill=p>=maxP-2&&!cur&&at===periods.length-1?1:clamp((m-S(at))/(S(at+1)-S(at)));
  atNow=at;frac=fill;
  const key=at+'/'+fill.toFixed(4);
  if(railAt!==key){const was=parseInt(railAt);railAt=key;
    if(was===at)railB[at].firstChild.firstChild.style.transform=`scaleX(${fill})`;
    else railB.forEach((b,i)=>{b.classList.toggle('on',i===at);b.firstChild.firstChild.style.transform=`scaleX(${i<at?1:i>at?0:fill})`;});}
}
const queue=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
addEventListener('scroll',queue,{passive:true});stage.addEventListener('scroll',queue,{passive:true});

/* колесо и перетаскивание */
stage.addEventListener('wheel',e=>{
  if(!wide.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const box=e.target.closest('.panel-in');
  if(box&&box.scrollHeight>box.clientHeight+1)return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?32:1),notch=e.deltaMode===1||Math.abs(d)>=80;roll.push(d*(notch?1.5:1.25),notch);
},{passive:false});
let drag=null,dragged=false;
stage.addEventListener('pointerdown',e=>{
  if(!wide.matches||e.pointerType!=='mouse'||e.button!==0||e.target.closest('.panel')){dragged=false;return;}
  /* нажатие на катящуюся ленту её останавливает и ничего не открывает */
  dragged=Math.abs(roll.stop())>.25;drag={x:e.clientX,at:e.clientX,s:stage.scrollLeft,on:false,h:A.hand(e.clientX,e.timeStamp)};});
addEventListener('pointermove',e=>{const g=drag;if(!g)return;g.at=e.clientX;g.h.move(e.clientX,e.timeStamp);
  if(!g.on){if(Math.abs(e.clientX-g.x)<=5)return;g.on=dragged=true;g.x=e.clientX;stage.classList.add('drag');}
  stage.scrollLeft=g.s-(e.clientX-g.x);});
for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{const g=drag;if(!g)return;drag=null;stage.classList.remove('drag');if(g.on)roll.toss(-g.h.end(e.timeStamp));});

/* палец на экране: при торможении даты раскрываются от него */
addEventListener('touchstart',e=>{finY=e.touches[0].clientY;},{passive:true});
addEventListener('touchmove',e=>{finY=e.touches[0].clientY;},{passive:true});

/* раскрытие даты прямо в ленте */
let cur=null,panel=null;
function content(n){
  const long=n.date.includes('/')?label(n.date):one(n.date,true);
  const ex=A.excerpts(n),qs=[...new Set(n.events.flatMap(e=>e.q))];
  const at='/'+n.events[0].id;
  return `<div class="panel-in"><div class="panel-head"><p class="s-era">${esc(periods[n.period-1])}</p><h2 class="s-date">${long}</h2></div>
    <div class="cols"><div>${n.events.map(e=>`<article class="ev"><p>${esc(e.text)}</p>${e.note?`<p class="note">${esc(e.note)}</p>`:''}</article>`).join('')}
      ${ex.length?`<h3>Из ответа</h3>${ex.map(f=>`<a class="quote" href="#/q/${f.q}${at}">${esc(f.text)}<small>Вопрос ${f.q}</small></a>`).join('')}`:''}</div>
    <div><h3>${qs.length>1?'Входит в вопросы':'Входит в вопрос'}</h3>${qs.map(q=>`<a class="ask" href="#/q/${q}${at}"><strong>Вопрос ${q}</strong><span>${esc(questions[q-1])}</span></a>`).join('')}</div></div></div>`;
}
function part(from,by){
  gap=from===null?0:by;calmDelays();
  for(let k=n0;k<=n1;k++){items[k].classList.add('slide');shift(k);}
}
/* телефон: страница сразу встаёт на новое место, а всё видимое доезжает до него.
   Пути два и они сложены: прокрутка к дате и место под панель. Двигает только видеокарта,
   а tide в это время знает, где каждая дата на самом деле, и складывает её у краёв */
let flips=[];
/* раскрытие и сворачивание — одно движение на каждую дату: из того места, где её видно, прямо в новое.
   Прокрутка и место под панель в нём уже сложены, поэтому дата не идёт сначала вверх, а потом вниз.
   Так же и с ростом у краёв: вид меняется один раз и плавно, за время пути. Всё ведёт видеокарта:
   от занятости страницы движение не зависит, а tide в это время считает, что лента уже на месте */
const edge=(k,y)=>{const x=Math.min(unit((b0y-y)/(b0y-low[k])),unit((y-t1y)/(high[k]-t1y)));return 1-(1-x)*(1-x);};
const MOVE=NATIVE?['transform',x=>`translateX(${x}px)`]:['translate',x=>`${x}px 0`],SIZE=NATIVE?['transform',(x,y=x)=>`scale(${x},${y})`]:['scale',(x,y=x)=>`${x} ${y}`];
function looks(k,was){
  const b=bit[k],a=L0[k],z=L1[k],o={duration:mv.T,fill:'backwards'};
  const run=(el,f)=>{if(!el)return;const A=f(a),Z=f(z);flips.push(el.animate([{...A,offset:0},{...A,offset:W0[k],easing:'cubic-bezier(.35,0,.3,1)'},{...Z,offset:W1[k]},{...Z,offset:1}],o));};
  if(kind[k]==='year')run(core[k],e=>{const m=Math.min(1,e*1.3);return {[SIZE[0]]:SIZE[1](.55+.45*m),opacity:unit(m*1.5-.1)};});
  else{run(core[k],e=>({[MOVE[0]]:MOVE[1](-40*(1-e)),opacity:unit(e*1.35-.12)}));
    if(k!==was&&!(cur&&k===cur.k)){run(b[1],e=>({[SIZE[0]]:SIZE[1](e,1)}));run(b[2],e=>({[SIZE[0]]:SIZE[1](.5+.5*e)}));}}
}
function settle(change,to,was){
  const H=innerHeight,now=performance.now(),[ra,rb]=rest_(now),p0=pos(),again=!!mv&&ra>.02,q=again&&mv.soft?unit((now-mv.t)/mv.T):0;
  const y0=new Float64Array(N);
  for(let k=0;k<N;k++){y0[k]=P[k]-p0+Dy[k]*ra+Hy[k]*rb;
    L0[k]=again&&mv.soft?L0[k]+(L1[k]-L0[k])*unit((q-W0[k])/Math.max(.01,W1[k]-W0[k])):k===was?1:isNear[k]&&!held[k]&&J[k]>=0?J[k]:edge(k,y0[k]+KNOB[k]);}
  const o0=n0,o1=n1;flips.forEach(a=>a.cancel());flips=[];
  change();const y=to();if(y!==null)scrollTo(0,y);
  measure();const p=pos();lastP2=p;lastT=now;Hy.fill(0);
  const ref=cur?cur.k:Math.max(0,was);let far=0;
  for(let k=0;k<N;k++){Dy[k]=y0[k]-(P[k]-p);}
  for(let k=o0;k<=o1;k++)if(k>=0&&y0[k]<H&&y0[k]>0)far=Math.max(far,Math.min(H,Math.abs(Dy[k])));
  far=Math.max(far,Math.min(H,Math.abs(Dy[ref])));
  const a=Math.max(0,Math.min(firstAfter(p-60),o0<0?N:o0)),b=Math.min(N-1,Math.max(lastBefore(p+H+60),o1));near(a,b);
  const T=Math.min(620,400+far*.45),e=again?CATCH:GLIDE;
  mv={t:now,T,T2:T,w:0,e,soft:1,end:now+T};
  for(let k=0;k<N;k++){
    const y1=P[k]-p,d=Dy[k],own=cur&&k===cur.k;L1[k]=own?1:edge(k,y1+KNOB[k]);W0[k]=0;W1[k]=1;
    if(k<a||k>b)continue;const z=E[k]-P[k];if(Math.max(y1,y0[k])+z<-40||Math.min(y1,y0[k])>H+40)continue;
    /* уходящая дата успевает скрыться до края, приходящая проявляется, когда уже вошла в экран */
    if(Math.abs(d)>1){const u=x=>{let lo=0,hi=1;const g=unit((x-KNOB[k]-y0[k])/-d);for(let i=0;i<12;i++){const m=(lo+hi)/2;if(e(m)<g)lo=m;else hi=m;}return lo;};
      if(L1[k]<L0[k])W1[k]=Math.max(.42,Math.min(1,u(d>0?t1y:b0y)));else if(L1[k]>L0[k])W0[k]=Math.min(.5,u(d>0?b0y:t1y));}
    if(Math.abs(d)>.5)flips.push(items[k].animate([{translate:`0 ${d}px`},{translate:'0 0'}],{duration:T,easing:e.css}));
    looks(k,was);
  }
  tide(p);
}
function flip(change,to,{n=-1,was=-1,fly=0}={}){
  if(!fly){settle(change,to,was);return;}
  const H=innerHeight,now=performance.now(),[ra,rb]=rest_(now),p0=pos(),run=!!mv&&!mv.fly&&ra>.02,hOld=was>=0&&panelOf?panelOf.offsetHeight:0;
  const before=new Float64Array(N);for(let k=0;k<N;k++)before[k]=P[k]-p0+Dy[k]*ra+Hy[k]*rb;
  const o0=n0,o1=n1;
  flips.forEach(a=>a.cancel());flips=[];
  const h=change()||0,y=to();if(y!==null)scrollTo(0,y);
  measure();const p=pos();lastP2=p;lastT=now;
  let far=0;const push=k=>(n>=0&&k>n?-h:0)+(was>=0&&k>was?hOld:0);
  for(let k=0;k<N;k++){Hy[k]=push(k);Dy[k]=fly||before[k]-(P[k]-p)-Hy[k];}
  far=Math.abs(Dy[Math.max(0,n>=0?n:was)]);
  const a=Math.max(0,Math.min(firstAfter(p-60),fly?firstAfter(p-Math.max(0,fly)-60):o0)),b=Math.min(N-1,Math.max(lastBefore(p+H+60),fly?lastBefore(p+H-Math.min(0,fly)+60):o1));
  near(a,b);
  const T=fly?Math.min(1400,760+Math.abs(fly)*.25):Math.min(880,460+far*.62),e=fly?LAND:run?CATCH:GLIDE,w=fly?T*.5:n>=0?Math.min(150,far*.25):0,T2=fly?620:n>=0?Math.max(520,T-w):480;
  mv={t:now,T,T2,w,e,fly:Math.abs(fly),last:1,end:now+Math.max(T,w+T2)};
  for(let k=a;k<=b;k++){
    const d=Dy[k],g=Hy[k],n=P[k]-p,t=n+d+g,z=E[k]-P[k];
    if(Math.max(n,t)+z<-40||Math.min(n,t)>H+40)continue;
    if(Math.abs(d)>.5)flips.push(items[k].animate([{translate:`0 ${d}px`},{translate:'0 0'}],{duration:T,easing:e.css}));
    if(Math.abs(g)>.5)flips.push(items[k].animate([{transform:`translateY(${g}px)`},{transform:'translateY(0)'}],{duration:T2,delay:w,easing:GLIDE.css,fill:'backwards'}));
  }
  tide(p);
}
let panelOf=null;
/* панель выдвигается из-под своей даты: рамка и содержимое едут навстречу, край совпадает со следующей датой */
function unroll(p,on){
  const h=p.offsetHeight,o={duration:mv.T2,delay:mv.w,easing:mv.e.css,fill:'both'},f=a=>on?a:a.reverse(),c=p.firstElementChild;
  p.style.overflow='hidden';
  const a=p.animate(f([{transform:`translateY(${-h}px)`},{transform:'translateY(0)'}]),o);
  const b=c.animate(f([{transform:`translateY(${h}px)`},{transform:'translateY(0)'}]),o);
  const d=c.animate(on?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration:mv.T2*(on?.8:.6),delay:mv.w,easing:'ease-out',fill:'both'});
  a.onfinish=()=>{if(on){p.style.overflow='';a.cancel();b.cancel();d.cancel();}else p.remove();};
}
/* закрытая панель больше не занимает места и сворачивается поверх */
function shed(p){
  p.style.cssText=`position:absolute;left:0;right:0;top:${p.offsetTop}px;pointer-events:none`;
}
/* адрес меняем, только пока он принадлежит ленте: человек мог уже уйти в другой раздел */
const mineUrl=()=>/^(#\/?(e\/.*)?)?$/.test(location.hash);
function open(i,instant,fly=0){
  const n=nodes[i];if(!n)return;
  undue();if(sk)endSearch();
  const slow=!wide.matches&&!instant&&!calm.matches;if(slow){stop();chase.on=false;if(dirty||wideNow)measure();}
  if(cur){cur.el.classList.remove('sel');cur.el.firstElementChild.setAttribute('aria-expanded','false');}
  const old=panel,was=cur?cur.k:-1;if(old&&!slow)old.remove();panel=null;
  cur=n;n.el.classList.add('sel');n.el.firstElementChild.setAttribute('aria-expanded','true');
  panel=document.createElement(wide.matches?'li':'div');
  panel.className='panel';panel.innerHTML=content(n);
  if(wide.matches){
    const W=Math.min(760,stage.clientWidth-64);
    panel.style.cssText=`left:${n.x-28}px;width:${W}px;max-height:${stage.clientHeight-124}px`;
    track.appendChild(panel);
    stage.classList.add('opened');
    part(n.x,W-70);
    track.style.width=(width+W)+'px';
    void panel.offsetWidth;panel.classList.add('open');
    (instant?setPos:glide)(n.x-28-(stage.clientWidth-W)/2);
  }else{
    const put=()=>{if(old&&slow)shed(old);n.el.appendChild(panel);return panel.offsetHeight;};
    const to=()=>Math.max(0,Math.min(maxPos(),scrollY+n.el.getBoundingClientRect().top-topH()-36));
    if(slow){panelOf=old;flip(put,to,{n:n.k,was:old?was:-1,fly});unroll(panel,true);if(old)unroll(old,false);}
    else{put();(instant?setPos:glide)(to());}
  }
  if(mineUrl())try{history.replaceState(null,'','#/e/'+n.events[0].id);}catch{}
  queue();
}
/* далёкая дата: сначала лента докручивается до неё, потом дата раскрывается */
const placeOf=n=>{if(dirty||wideNow!==wide.matches)measure();return wideNow?n.x-28-(len-Math.min(760,len-64))/2:P[n.k]-head-36;};
/* телефон: весь путь не проматывается. Лента влетает с той стороны, где лежит дата,
   и тормозит на ней: чем дальше дата, тем длиннее и дольше пролёт */
const flyBy=by=>Math.sign(by||1)*innerHeight*Math.min(3.6,1+.5*Math.log2(1+Math.abs(by)/innerHeight));
/* телефон: сначала только пролёт, и лишь когда лента встала, дата раскрывается.
   Тронули ленту и увели её или выбрали другое — раскрытие отменяется */
let due=null;
function undue(){if(!due)return;clearTimeout(due.t);if(due.n!==cur)due.n.el.classList.remove('sel');due=null;}
function arrive(n){
  undue();stop();chase.on=false;if(dirty||wideNow)measure();
  const by=flyBy(placeOf(n)-pos());n.el.classList.add('sel');
  flip(()=>0,()=>Math.max(0,Math.min(maxPos(),placeOf(n))),{fly:by});
  const at=pos();due={n,t:setTimeout(()=>{const ok=here()&&!sk&&!cur&&Math.abs(pos()-at)<90;undue();if(ok)open(n.i);},mv.T+20)};
}
function go(n){
  if(cur&&cur!==n)close();
  const to=placeOf(n),by=to-pos(),far=Math.abs(by)>(wideNow?len:innerHeight)*.8;
  if(!far||calm.matches){open(n.i);return;}
  if(!wideNow){arrive(n);return;}
  travel(to,{done:ok=>{if(ok&&here())open(n.i);}});
}
function close(){
  if(!cur)return;
  const el=cur.el,p=panel;
  el.classList.remove('sel');el.firstElementChild.setAttribute('aria-expanded','false');
  cur=null;panel=null;
  stage.classList.remove('opened');part(null);track.style.width='';
  p.classList.remove('open');
  if(p.tagName!=='DIV')setTimeout(()=>p.remove(),calm.matches?0:300);
  else if(calm.matches||!live||document.body.dataset.view!=='line')p.remove();
  else{
    /* если начало даты осталось выше экрана, лента возвращается к ней */
    if(dirty)measure();
    const k=items.indexOf(el);panelOf=p;
    flip(()=>shed(p),()=>{const t=el.getBoundingClientRect().top;return t<topH()?Math.max(0,scrollY+t-topH()-36):null;},{was:k});unroll(p,false);
  }
  el.firstElementChild.focus({preventScroll:true});
  if(mineUrl())try{history.replaceState(null,'',location.pathname+location.search+'#/');}catch{}
  queue();
}
track.addEventListener('click',e=>{
  if(!here())return;
  if(e.target.closest('.panel-head')){close();return;}
  if(e.target.closest('.panel'))return;
  const li=e.target.closest('.node');if(!li||dragged){dragged=false;return;}
  const i=+li.dataset.i;cur&&cur.i===i?close():open(i);
});

/* щелчок по пустому месту сворачивает дату */
stage.addEventListener('click',e=>{if(cur&&here()&&wide.matches&&!dragged&&!e.target.closest('.node,.panel'))close();});

/* поиск */
const box=$('search'),input=$('q'),list=$('results'),hint=$('hint');
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const STEMS=['янв','фев','мар','апр','ма[йя]','июн','июл','авг','сен','окт','ноя','дек'];
function parse(q){
  q=norm(q).trim().replace(/\s*(года|год|г\.?)$/,'');let m;
  if(m=q.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{3,4})$/))return{d:+m[1],m:+m[2],y:+m[3]};
  if(m=q.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/))return{y:+m[1],m:+m[2],d:m[3]?+m[3]:0};
  if(m=q.match(/^(\d{1,2})[./](\d{3,4})$/))return{m:+m[1],y:+m[2]};
  if(m=q.match(/^(\d{1,4})$/))return{ys:m[1]};
  if((m=q.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{0,2}))?$/))&&+m[2]<=12)return{d:+m[1],m:+m[2],ys:m[3]||''};
  if(m=q.match(/^(?:(\d{1,2})\s+)?([а-я]+)(?:\s+(\d{3,4}))?$/)){const i=STEMS.findIndex(s=>new RegExp('^'+s+'[а-я]{0,5}$').test(m[2]));
    if(i>=0)return{d:m[1]?+m[1]:0,m:i+1,y:m[3]?+m[3]:0};}
  return null;
}
const match=(n,w)=>{const [a,b]=n.date.split('/');const p=a.split('-').map(Number);
  if(b)return w.ys?!w.m&&a.startsWith(w.ys):!!w.y&&!w.m&&w.y>=p[0]&&w.y<=A.yr(b);
  return(!w.ys||String(p[0]).startsWith(w.ys))&&(!w.y||p[0]===w.y)&&(!w.m||p[1]===w.m)&&(!w.d||p[2]===w.d);};
let res=[],at=0,sk=null,aimT=0;
const longOf=n=>n.date.includes('/')?label(n.date):one(n.date,true);
function find(e){
  const q=input.value.trim(),del=!!e?.inputType?.startsWith('delete');res=[];at=0;let note='';
  if(q){
    let w=parse(q);
    if(w){
      let ns=nodes.filter(n=>match(n,w));
      /* «27.12.91» — если такого начала года нет, это сокращённый год */
      if(!ns.length&&w.m&&w.ys?.length===2){w={...w,ys:'',y:+w.ys+(+w.ys>26?1900:2000)};ns=nodes.filter(n=>match(n,w));}
      const exact=n=>w.ys&&String(n.year)===w.ys?0:1;
      ns.sort((a,b)=>exact(a)-exact(b)||a.date.includes('/')-b.date.includes('/')).forEach(n=>n.events.forEach(e=>res.push({n,e})));
      const y=w.y||(w.ys?.length>2?+w.ys:0);
      if(!res.length&&y){
        const t=y+((w.m||6)-1)/12+(w.d||15)/372;
        const key=n=>{const p=n.date.split('/')[0].split('-').map(Number);return p[0]+((p[1]||6)-1)/12+(p[2]||15)/372;};
        [...nodes].sort((a,b)=>Math.abs(key(a)-t)-Math.abs(key(b)-t)).slice(0,5).forEach(n=>res.push({n,e:n.events[0]}));
        note='Точной даты нет. Ближайшие:';
      }
    }else{
      const words=norm(q).split(/\s+/),head=words.map(x=>new RegExp('(^|[^а-яёa-z0-9])'+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      nodes.forEach(n=>n.events.forEach(e=>{const t=norm(e.text),all=t+' '+norm(e.note);
        if(words.every(s=>all.includes(s)))res.push({n,e,r:(head.every(h=>h.test(t))?8:0)+(words.every(s=>t.includes(s))?4:0)+e.l});}));
      res.sort((a,b)=>b.r-a.r);
    }
    /* стирают символы: дата, на которой стоит лента, остаётся первой, и лента никуда не едет */
    if(del&&sk?.n){const i=res.findIndex(r=>r.n===sk.n);if(i>0)res.unshift(...res.splice(i,1));}
    if(!note)note=res.length?`Найдено: ${res.length}`:'Ничего не найдено';
  }else note='Год, дата или слово';
  /* счёт просто меняется, другая фраза сменяет прежнюю */
  const kind=s=>s.replace(/\d+/g,'');if(e&&kind(hint.textContent)!==kind(note))A.say(hint,note);else hint.textContent=note;
  /* строка, которая нашлась и теперь, остаётся той же строкой и переезжает на своё новое место */
  const have=new Map(e?[...list.children].filter(l=>!l.matches('.ghost')).map(l=>[l.dataset.id,l]):[]);
  const rows=res.slice(0,40).map((r,i)=>{let l=have.get(r.e.id);if(!l){l=document.createElement('li');l.dataset.id=r.e.id;l.innerHTML=`<button type="button" tabindex="-1"><b>${longOf(r.n)}</b><span>${esc(r.e.text)}</span></button>`;}l.firstChild.dataset.k=i;l.firstChild.className=i?'':'cur';return l;});
  const lay=()=>{list.replaceChildren(...rows);list.scrollTop=0;};e?A.flow(list,lay,{come:wide.matches}):lay();
  /* новые строки вырастают из линии, как даты; те, что уже были, не дёргаются */
  if(!wide.matches&&!calm.matches){let i=0;const next=new Set();res.slice(0,12).forEach((r,k)=>{const id=r.e.id;next.add(id);if(shown.has(id))return;const b=list.children[k].firstChild,o={duration:420,delay:Math.min(260,i++*38),easing:A.EASE,fill:'backwards'};b.animate([{transform:'translateX(-34px)',opacity:0},{transform:'none',opacity:1}],o);});shown=next;}
  if(q.length>1)aimAt(110);else rest(q);
}
/* на компьютере лента едет к лучшему совпадению, пока человек печатает */
function hit(n){if(sk?.n===n)return false;sk?.n?.el.classList.remove('hit');if(sk)sk.n=n;n?.el.classList.add('hit');return true;}
function aimAt(ms){
  clearTimeout(aimT);const n=res[at]?.n||null;if(!sk||!wide.matches)return;
  aimT=setTimeout(()=>{if(!sk||!hit(n)||!n)return;if(dirty)measure();travel(n.x-len/2+80,{k:.85});},ms);
}
/* пусто или один знак — цели ещё нет: лента остаётся там, где стоит, а на ходу мягко останавливается */
function rest(q){
  clearTimeout(aimT);if(!sk||!wide.matches)return;
  if(!q)hit(null);
  if(anim)travel(pos()+vel*60,{k:.6});
}
function choose(k){at=Math.max(0,Math.min(Math.min(res.length,40)-1,k));const bs=list.querySelectorAll('button');bs.forEach((b,i)=>b.classList.toggle('cur',i===at));bs[at]?.scrollIntoView({block:'nearest'});aimAt(0);}
let sT=0,bloomT=0,carry=null,shown=new Set();
/* клавиатура телефона не должна закрывать результаты */
const vv=window.visualViewport;
const fit=()=>{if(!vv||box.hidden)return;box.style.setProperty('--vh',vv.height+'px');box.style.top=vv.offsetTop+'px';};
vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
function openSearch(text='',ret=''){
  if(sk)return;undue();
  /* на компьютере поиск живёт в самой ленте */
  if(wide.matches&&document.body.dataset.view!=='line'){const h=location.hash;after=()=>openSearch(text,h);location.hash='#/';return;}
  if(cur&&document.body.dataset.view==='line')close();
  clearTimeout(sT);clearTimeout(bloomT);carry?.remove();carry=null;sk={from:pos(),ret,n:null};shown=new Set();
  if(!wide.matches){const on=document.body.dataset.view==='line';if(on&&!calm.matches)fold(true,{y:eyeT,ms:260});else press.className='press full';box.classList.toggle('own',!on||calm.matches);}
  document.body.classList.add('seeking');
  box.hidden=false;fit();void box.offsetWidth;box.classList.add('open');
  input.value=text;find();input.focus({preventScroll:true});
}
function endSearch(){
  if(!sk)return;clearTimeout(aimT);hit(null);sk=null;
  document.body.classList.remove('seeking');box.classList.remove('open');input.blur();
  press.className='press';if(!wide.matches&&!carry&&document.body.dataset.view==='line')bloomT=setTimeout(()=>{if(!sk&&here())fold(false,{y:innerHeight*.4,ms:460});},calm.matches?0:190);
  sT=setTimeout(()=>{box.hidden=true;},calm.matches?0:420);
}
/* отмена возвращает туда, откуда начали */
function cancelSearch(){if(!sk)return;const {from,ret}=sk;endSearch();if(ret)location.hash=ret;else if(wide.matches)travel(from);}
function pick(k){
  const r=res[k];if(!r||!sk)return;const n=r.n;
  if(wide.matches){endSearch();go(n);return;}
  /* телефон: выбранная дата остаётся на экране и поднимается на своё место, остальные уходят в линию,
     а лента тем временем пролетает под ней и раскрывает её */
  const row=list.children[k],top=row?.querySelector('b').getBoundingClientRect().top??innerHeight*.3,line=document.body.dataset.view==='line';
  row?.classList.add('kept');
  if(!calm.matches){
    const whole=longOf(n),short=n.el.querySelector('.d').innerHTML;carry=document.createElement('div');carry.className='node near carry sel';carry.style.top=top-14+'px';
    carry.innerHTML=`<button type="button" tabindex="-1"><span class="d">${whole.startsWith(short)?short+`<i class="yr">${whole.slice(short.length)}</i>`:whole}</span><span class="x">${esc(n.events[0].text)}</span></button><i class="st"></i><span class="dot"></span>`;
    document.body.appendChild(carry);
  }
  const c=carry,run=()=>{
    if(!here()||c!==carry){c?.remove();return;}
    if(calm.matches){open(n.i,true);return;}
    if(dirty)measure();
    fold(false,{all:false,ms:1});hold=0;mute=n.k;hush=1;hushMs=240;
    arrive(n);
    const T=mv.T,by=P[n.k]-pos()-(top-14);mv.c={y:top-14,by,T:Math.min(900,T*.7)};
    c.animate([{translate:'0 0'},{translate:`0 ${by}px`}],{duration:mv.c.T,easing:GLIDE.css,fill:'forwards'});
    /* год в подписи больше не нужен: он уже есть на ленте */
    const yr=c.querySelector('.yr');yr?.animate([{width:yr.offsetWidth+'px',opacity:1},{width:0,opacity:0}],{duration:320,delay:Math.max(0,T*.9-340),easing:GLIDE.css,fill:'both'});
    setTimeout(()=>{if(carry===c)carry=null;mute=-1;G[n.k]=-1;queue();
      c.animate([{opacity:1},{opacity:0}],{duration:200,easing:'ease-in',fill:'forwards'}).onfinish=()=>c.remove();
      bit[n.k][0].animate([{opacity:0},{opacity:1}],{duration:160,easing:'ease-out'});},T*.9);
  };
  endSearch();
  if(line)setTimeout(run,calm.matches?0:140);else{after=run;location.hash='#/';}
}
$('qclose').onclick=cancelSearch;
input.addEventListener('input',find);
list.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.k);});
box.addEventListener('click',e=>{if(!wide.matches&&!e.target.closest('input,button'))cancelSearch();});
stage.addEventListener('click',e=>{if(sk&&wide.matches&&!dragged&&!e.target.closest('.node'))endSearch();});
addEventListener('hashchange',()=>{
  /* ушли в другой раздел раньше, чем открылась лента: отложенный поиск отменяется вместе с затемнением */
  if(after&&!mineUrl()){after=null;carry?.remove();carry=null;press.className='press';}
  if(sk&&!after&&!here())endSearch();
});

/* правая кнопка мыши — поиск. Выделенный текст, поля и внешние ссылки сохраняют обычное меню */
let chosen='',finger=false;
addEventListener('pointerdown',e=>{finger=e.pointerType==='touch';chosen=String(getSelection());},{capture:true,passive:true});
addEventListener('contextmenu',e=>{
  if(document.body.dataset.view!=='line'||e.target.closest?.('input,textarea'))return;
  if(finger){e.preventDefault();return;}
  if(chosen||e.target.closest?.('a[href^="http"]'))return;
  e.preventDefault();getSelection().removeAllRanges();sk?endSearch():openSearch();
});
/* элемент под пальцем могут перерисовать посреди жеста. Касание остаётся за ним, но до окна уже не доходит,
   и жест повис бы до следующего касания. Поэтому за убранный элемент события передаются окну отсюда */
addEventListener('touchstart',e=>{
  const el=e.target,off=new AbortController();
  for(const k of ['touchmove','touchend','touchcancel'])el.addEventListener(k,e=>{
    if(!el.isConnected){const c=new Event(k,{cancelable:true});c.touches=e.touches;c.changedTouches=e.changedTouches;dispatchEvent(c);if(c.defaultPrevented)e.preventDefault();}
    if(k!=='touchmove'&&!e.touches.length)off.abort();
  },{passive:k!=='touchend',signal:off.signal});
},{passive:true});
/* долгое нажатие пальцем — тоже поиск. Это одно движение: пока палец держат, даты складываются
   в линию к нему, и на той же линии открывается поиск. Отпустили раньше — раскрываются обратно */
const press=$('press');let lp=null;
const unpress=()=>{if(!lp||lp.fired)return;clearTimeout(lp.t);if(lp.on){press.className='press';if(document.body.dataset.view==='line'&&!wide.matches)fold(false,{y:lp.y,ms:320});}lp=null;};
addEventListener('touchstart',e=>{
  unpress();lp=null;
  if(document.body.dataset.view!=='line'||e.touches.length!==1||sk||carry||anim||mv||pace>.05||e.target.closest('.rail,.search,input,.tape,.sort'))return;
  const t=e.touches[0],me=lp={x:t.clientX,y:t.clientY,fired:false,on:false,t:0};
  me.t=setTimeout(()=>{if(lp!==me)return;me.on=true;
    if(document.body.dataset.view==='line'&&!wide.matches&&!calm.matches)fold(true,{y:me.y,all:false,ms:330});else press.className='press on';
    me.t=setTimeout(()=>{if(lp!==me)return;me.fired=true;navigator.vibrate?.(10);A.held=true;openSearch();},310);},150);
},{passive:true});
addEventListener('touchmove',e=>{const t=e.touches[0];if(lp&&!lp.fired&&Math.hypot(t.clientX-lp.x,t.clientY-lp.y)>9)unpress();},{passive:true});
addEventListener('scroll',()=>{if(lp&&!lp.fired)unpress();},{passive:true});
/* Safari показывает клавиатуру только в ответ на само касание, поэтому фокус ставится в момент отпускания */
addEventListener('touchend',e=>{if(lp?.fired){e.preventDefault();input.focus({preventScroll:true});lp=null;setTimeout(()=>A.held=false,50);}else unpress();},{passive:false});
addEventListener('touchcancel',()=>{unpress();lp=null;A.held=false;},{passive:true});

addEventListener('keydown',e=>{
  if(sk){
    if(e.key==='Escape'){e.preventDefault();cancelSearch();}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();choose(at+(e.key==='ArrowDown'?1:-1));}
    else if(e.key==='Enter'&&document.activeElement===input){e.preventDefault();pick(at);}
    return;
  }
  if(e.target.matches('input,textarea,select'))return;
  if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();openSearch();return;}
  if(document.body.dataset.view==='line'&&/^\d$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();openSearch(e.key);return;}
  if(document.body.dataset.view!=='line')return;
  if(cur){
    if(e.key==='Escape')close();
    else if(e.key==='ArrowLeft'){e.preventDefault();open(cur.i-1);}
    else if(e.key==='ArrowRight'){e.preventDefault();open(cur.i+1);}
  }else if(wide.matches){
    if(e.key==='ArrowRight'){e.preventDefault();glide(stage.scrollLeft+stage.clientWidth*.6);}
    else if(e.key==='ArrowLeft'){e.preventDefault();glide(stage.scrollLeft-stage.clientWidth*.6);}
    else if(e.key==='Home')glide(0);else if(e.key==='End')glide(maxPos());
  }
});

const relayout=()=>{if(cur&&wide.matches&&document.body.dataset.view==='line'){measure();open(cur.i,true);}queue();};
wide.addEventListener('change',()=>{undue();railLabels();near(0,-1);plain();items.forEach(e=>e.classList.remove('in'));isIn.fill(0);hold=holdT=hush=hushT=0;mv=null;flips.forEach(a=>a.cancel());flips=[];calmDown();const i=cur?.i;close();measure();plain();if(document.body.dataset.view==='line'){
  if(i!=null)open(i,true);
  /* поворот планшета меняет раскладку, но не место в ленте */
  else if(seenI>=0){measure();setPos(P[nodes[seenI].k]-(wideNow?len:innerHeight)*.35+1);}
}queue();});
let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(wide.matches)relayout();else queue();},150);});

history.scrollRestoration='manual';
addEventListener('pagehide',()=>{try{sessionStorage.setItem('bh.y',Math.round(document.body.dataset.view==='line'?pos():A.line.saved));}catch{}});
/* ---- события изменились ----
   Пока ленты не видно, она собирается заново в свободную минуту. Место в ней держится за ту же дату, а не за число точек */
let stale=false,pin=null,redo=0,fresh_=false;
function rebuild(){
  clearTimeout(redo);if(!stale)return;stale=false;
  const open=cur?.events[0].id;if(live)spot_();
  undue();if(panel)panel.remove();panel=cur=null;gap=0;stage.classList.remove('opened');track.style.width='';
  flips.forEach(a=>a.cancel());flips=[];mv=null;mute=-1;n0=0;n1=-1;b0=0;b1=-1;railAt='';zone='';
  build();dirty=true;ready=false;res=[];fresh_=!live;
  const n=open&&nodes.find(n=>n.events.some(e=>e.id===open));if(n){cur=n;cur.again=1;}
  if(live){hold_();if(n)reopen();queue();}
}
/* запомнить дату под указателем и вернуться к ней же, когда раскладка уже новая */
function spot_(){const n=seenI>=0&&nodes[seenI],y=pos();pin=n&&y>4?{ids:n.events.map(e=>e.id),date:n.date,by:P[n.k]-y,y}:null;}
function hold_(){const p=pin;pin=null;if(!p)return;measure();
  const n=nodes.find(n=>n.events.some(e=>p.ids.includes(e.id)))||nodes.find(n=>n.date>=p.date)||nodes.at(-1);
  if(n)setPos(A.line.saved=Math.max(0,P[n.k]-p.by));}
function reopen(){const i=cur.i;cur=null;open(i,true);}
A.changed(()=>{stale=true;clearTimeout(redo);const go=()=>{
  if(live&&document.body.dataset.view==='line'&&(anim||roll.on||mv||sk||drag||scrub||pace>0||lp||carry||due)){redo=setTimeout(go,400);return;}rebuild();};redo=setTimeout(go,live?60:1700);});
A.line={
  /* лента сейчас понадобится: собрать, не откладывая */
  settle(){rebuild();},
  fresh(){G.fill(-1);V.fill(-1);J.fill(-1);queue();},
  show(id,smooth){
    rebuild();
    const hit=id&&nodes.find(n=>n.events.some(e=>e.id===id));
    if(hit)smooth?go(hit):open(hit.i,true);
    queue();
  },
  saved:0,
  /* подпись ленты известна ещё до того, как лента появится */
  caption(id){const n=id&&nodes.find(n=>n.events.some(e=>e.id===id));return n?`${n.year} · ${SHORT[n.period-1]}`:nowText;},
  /* Safari выгружает вкладки: место в ленте возвращаем после перезагрузки */
  get live(){return live;},enter,out,stay,
  boot(){try{this.saved=+sessionStorage.getItem('bh.y')||0;}catch{}if(this.saved)this.back();},
  leave(){undue();roll.stop();stop();chase.on=false;this.saved=pos();spot_();near(0,-1);calmDown();mv=null;Dy.fill(0);Hy.fill(0);flips.forEach(a=>a.cancel());flips=[];live=false;main.classList.remove('away');},
  back(){const was=stale||fresh_;rebuild();fresh_=false;setPos(this.saved);if(was)hold_();pin=null;if(cur&&(wide.matches||cur.again))reopen();queue();}
};
})();
