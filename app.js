(()=>{
const A=window.APP,{$,esc,wide,calm,periods,events,questions,SHORT,RANGE,plural,label,one}=A;
const stage=$('stage'),track=$('track');
const nodes=A.group(events);
const count=p=>events.filter(e=>e.period===p).length;

let html='',x=48,lastY=null,lastP=0,side=0;const periodX=[];
for(const n of nodes){
  if(n.period!==lastP){
    if(lastP)x+=120;
    const c=count(n.period);periodX[n.period-1]=x;
    html+=`<li class="period" style="--x:${x}px" data-x="${x}" id="p${n.period}"><div><small>Этап ${n.period} из 7</small><h2>${esc(periods[n.period-1])}</h2><p>${RANGE[n.period-1]}, ${c} ${plural(c,'событие','события','событий')}</p></div></li>`;
    x+=330;lastP=n.period;lastY=null;
  }
  if(n.year!==lastY){if(lastY!==null)x+=64;html+=`<li class="year" style="--x:${x-44}px" data-x="${x-44}" aria-label="${n.year} год">${n.year}</li>`;lastY=n.year;}
  const c=n.events.length;
  const more=c>1?`<span class="m">ещё ${c-1} ${plural(c-1,'событие','события','событий')}</span>`:'';
  html+=`<li class="node ${side?'down':'up'}" style="--x:${x}px" data-x="${x}" data-i="${n.i}" data-d="${label(n.date)}"><button type="button" aria-expanded="false"><span class="d">${label(n.date)}</span><span class="x">${esc(n.events[0].text)}</span>${more}</button><span class="dot" aria-hidden="true"></span></li>`;
  n.x=x;side^=1;x+=118;
}
track.innerHTML=html;
const width=x+320;
track.style.setProperty('--w',width+'px');
const items=[...track.children];
const years=items.filter(e=>e.classList.contains('year')),pin=$('pin');
const els=items.filter(e=>e.classList.contains('node'));
const periodEls=periods.map((_,i)=>$('p'+(i+1)));
els.forEach((el,i)=>nodes[i].el=el);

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
  const v0=anim?vel:0;cancelAnimationFrame(anim);anim=0;gear=false;if(fin){const f=fin;fin=null;f(false);}
  target=null;to=heading=Math.max(0,Math.min(maxPos(),to));fin=done||null;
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
  let v=anim?vel:0,p=pos(),lt=0;cancelAnimationFrame(anim);target=null;chase.on=true;
  const step=t=>{const s=wideNow?len:innerHeight,top=s*.05;let dt=lt?Math.min(34,t-lt):16;lt=t;
    for(;dt>0;dt-=8){const h=Math.min(8,dt);v+=(.000196*(goal-p)-.028*v)*h;v=Math.max(-top,Math.min(top,v));p+=v*h;}
    if(Math.abs(goal-p)<.6&&Math.abs(v)<.02){p=goal;v=0;}
    setPos(p);vel=v;rush(v);
    if(v||p!==goal||scrub)anim=requestAnimationFrame(step);else{anim=0;chase.on=false;gear=false;}};
  anim=requestAnimationFrame(step);
}
['wheel','touchstart','pointerdown'].forEach(ev=>addEventListener(ev,()=>{chase.on=false;stop();},{passive:true}));
function goPeriod(i){
  if(dirty||wideNow!==wide.matches)measure();
  travel(wideNow?periodX[i]-48:P[periodK[i]]-head);
}
const topH=()=>document.querySelector('.top').offsetHeight;
/* ---------- этапы как шестерня ----------
   щелчок по чужому этапу — к его началу, по своему — в указанное место;
   долгое нажатие и протяжка ведут точно за указателем, на границе этапа есть усилие */
let atNow=0,frac=0,scrub=null,maxP=0;
const S=i=>i<=0?(wideNow?len:innerHeight)*.35:i>=periods.length?maxP+(wideNow?len:innerHeight)*.35:P[periodK[i]];
const spot=(i,f)=>S(i)+f*(S(i+1)-S(i))-(wideNow?len:innerHeight)*.35;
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
const axis=$('axis'),N=items.length;
const P=new Float64Array(N),E=new Float64Array(N),KEEP={period:160,year:10,node:-16};
const kind=items.map(e=>e.classList[0]);
items.forEach((el,k)=>{if(el.dataset.i)nodes[+el.dataset.i].k=k;});
const yearK=years.map(e=>items.indexOf(e)),periodK=periodEls.map(e=>items.indexOf(e));
const first=periods.map((_,i)=>nodes.findIndex(n=>n.period===i+1)),size=periods.map((_,i)=>nodes.filter(n=>n.period===i+1).length);
let live=false,dirty=true,lastP2=0,lastT=0,gap=0,wideNow=true,len=0,head=0,dT=0;
function measure(){
  dirty=false;wideNow=wide.matches;head=topH();maxP=maxPos();
  if(wideNow){len=stage.clientWidth;items.forEach((el,k)=>{P[k]=+el.dataset.x;E[k]=P[k]+KEEP[kind[k]];});}
  else{const base=track.getBoundingClientRect().top+scrollY;items.forEach((el,k)=>{P[k]=base+el.offsetTop;E[k]=P[k]+el.offsetHeight;});}
}
const off=k=>wideNow&&cur&&k>cur.k?gap:0;
const firstAfter=v=>{let a=0,b=N;while(a<b){const m=(a+b)>>1;if(E[m]+off(m)>v)b=m;else a=m+1;}return a;};
const lastBefore=v=>{let a=-1,b=N-1;while(a<b){const m=(a+b+1)>>1;if(P[m]+off(m)<v)a=m;else b=m-1;}return a;};
const edges=p=>wideNow?[p+24,p+len-130]:[p+head+44,p+innerHeight-100];
/* свёрнутое состояние есть только у дат рядом с экраном: остальные браузеру ничего не стоят.
   При раскрытой дате сдвигаются тоже только они */
let n0=0,n1=-1;
const shift=k=>{const t=wideNow&&cur&&k>cur.k?gap+'px 0':'',s=items[k].style;if(s.translate!==t)s.translate=t;};
const isNear=new Uint8Array(N),isIn=new Uint8Array(N);
function set(k,on){
  if(isIn[k]===on)return;isIn[k]=on;
  if(on)items[k].classList.add('in');else{items[k].classList.remove('in');items[k].style.removeProperty('--d');}
}
function near(a,b){
  for(let k=n0;k<=n1;k++)if((k<a||k>b)&&isNear[k]){isNear[k]=0;set(k,0);items[k].classList.remove('near','slide');items[k].style.translate='';}
  for(let k=a;k<=b;k++)if(!isNear[k]){isNear[k]=1;if(ring<1&&kind[k]==='year')set(k,1);items[k].classList.add('near');if(gap)shift(k);}
  n0=a;n1=b;
}
const around=(p,a,b)=>{const m=(wideNow?len:innerHeight)*1.5;
  /* окно двигается рывками, а не на каждом кадре */
  if(n1<0||n0>a||n1<b||(n0>0&&E[n0]+off(n0)>p-m*.5)||(n1<N-1&&P[n1]+off(n1)<p+m*1.1)||n1-n0>(b-a+8)*7)near(Math.min(a,firstAfter(p-m)),Math.max(b,lastBefore(p+m*1.67)));};
function put(a,b){for(let k=n0;k<=n1;k++)set(k,k>=a&&k<=b||items[k]===cur?.el?1:0);}
/* ---------- скорость ----------
   Одно правило для любого движения: колеса, протяжки, шкалы, поиска и пальца.
   Разогналась — даты втягиваются в линию от краёв экрана к середине, на линии остаются точки и годы.
   Замедлилась — вырастают обратно кругом от места остановки. ring — насколько круг раскрыт (0…1);
   его можно развернуть в любой момент, поэтому рывки туда-сюда не дают скачков.
   Между порогами есть зазор: на границе скорости ничего не мигает */
let ring=1,spun=false,F=0,pace=0,dirn=1,b0=0,b1=-1,frozen=false,nowT=0,heading=0,finY=0;
const span=()=>wideNow?len:innerHeight;
const mid=()=>wideNow?len*.5:head+(innerHeight-100-head)*.46;
const at_=k=>P[k]+off(k)+(wideNow?0:Math.min(90,E[k]-P[k])*.5);
/* где лента остановится: у полёта цель известна, у инерции она считается по скорости */
function focus(p,v){
  const s=span();
  if(!anim&&drag&&dragged)return p+drag.at;
  if(!anim&&finY)return p+finY;
  const d=anim?(chase.on?goal:heading)-p:target!==null?target-p:dirn*v*350;
  return p+mid()+Math.max(-s*.3,Math.min(s*.3,d));
}
function calmDown(){ring=1;spun=false;pace=0;b1=-1;main.classList.remove('spun');lastP2=pos();lastT=performance.now();}
function grow(p){
  if(frozen)return;
  const now=performance.now(),dt=now-lastT,by=p-lastP2,s=span(),leap=!anim&&Math.abs(by)>s*1.2;
  /* на ходу скорость известна точно; длинный кадр не должен выглядеть как остановка */
  const v=anim?Math.abs(vel):dt>0&&dt<250&&!leap?Math.abs(by)/dt:0;
  lastT=now;lastP2=p;if(by)dirn=by>0?1:-1;
  pace=leap?0:Math.max(v,pace*Math.exp(-dt/60));
  const q=cur&&wideNow?0:pace/s;/* раскрытая дата на компьютере и так прячет тексты */
  if(!calm.matches){
    if(!spun&&q>(gear?.0018:wideNow?.0019:.0019)){spun=true;if(ring===1){ring=.999;main.classList.add('spun');for(let k=n0;k<=n1;k++)if(kind[k]==='year')set(k,1);}}
    else if(spun&&q<(wideNow?.0009:.001)){spun=false;F=focus(p,v);}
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
  const lead=wideNow?Math.min(len,v*180):Math.min(s*1.2,pace*(140+420*Math.min(1,q/.0015))),[L,R]=edges(p);
  let a=firstAfter(L-(by<0||!wideNow?lead:0)),b=lastBefore(R+(by>0||!wideNow?lead:0));
  if(by>=0&&b1>=a)b=Math.max(b,b1);
  if(by<=0&&b1>=0&&b0<=b)a=Math.min(a,b0);
  b0=a;b1=b;around(p,a,b);put(a,b);
  if(pace>.05)queue();
}
/* кривая рисования линии и обратная к ней: дата растёт, когда до неё дошла линия */
const DRAW=1000,bez=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
const reach=y=>{let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;if(bez(m,.1,1)<y)a=m;else b=m;}return bez(a,.45,.25);};
const calmDelays=()=>{clearTimeout(dT);dT=0;for(let k=n0;k<=n1;k++)items[k].style.removeProperty('--d');};
/* что сделать, когда лента появится */
let after=null;
function enter(quick){
  live=true;frozen=false;main.classList.remove('away');
  if(dirty||wideNow!==wide.matches)measure();
  const p=pos(),[L,R]=edges(p),a=firstAfter(L),b=lastBefore(R),span=wideNow?len:innerHeight;
  calmDown();b0=a;b1=b;
  main.classList.add('set');around(p,a,b);axis.classList.add('bare');rail.classList.add('bare');void axis.offsetWidth;
  if(!quick&&!calm.matches){
    for(let k=a;k<=b;k++){const f=Math.min(1,Math.max(0,(P[k]+off(k)-p)/span));items[k].style.setProperty('--d',Math.round(DRAW*reach(f))+'ms');}
    clearTimeout(dT);dT=setTimeout(calmDelays,DRAW+100);
  }
  main.classList.remove('set');axis.classList.remove('bare');rail.classList.remove('bare');put(a,b);
  if(after){const f=after;after=null;f();}
}
/* уход: даты прячутся в линию, линия стирается вслед за ними */
function out(){
  frozen=true;
  clearTimeout(dT);dT=0;const p=pos(),span=wideNow?len:innerHeight;
  for(let k=n0;k<=n1;k++)if(isIn[k])items[k].style.setProperty('--d',Math.round(80*Math.min(1,Math.max(0,(P[k]+off(k)-p)/span)))+'ms');
  main.classList.add('away');return 270;
}
function stay(){frozen=false;queue();calmDelays();main.classList.remove('away');}
new ResizeObserver(()=>{dirty=true;if(live)queue();}).observe(track);

/* где мы */
let queued=false,nowText='',railAt='',seenI=0;
function update(){
  queued=false;
  if(document.body.dataset.view!=='line')return;
  if(dirty||wideNow!==wide.matches)measure();
  const W=wideNow,p=pos(),mark=p+(W?len:innerHeight)*.35;
  if(live)grow(p);
  let k;
  if(cur&&W)k=cur.i;
  else{let lo=0,hi=nodes.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[nodes[m].k]<=mark)lo=m;else hi=m-1;}k=lo;}
  if(!W){
    /* один закреплённый год вместо двухсот */
    const line=p+head+4;let a=-1,b=years.length-1;
    while(a<b){const m=(a+b+1)>>1;if(P[yearK[m]]<=line)a=m;else b=m-1;}
    const t=a<0?'':years[a].textContent;if(pin.textContent!==t)pin.textContent=t;
    let h=0;periodK.forEach((q,i)=>{if(P[q]<=mark)h=i+1;});
    if(h>nodes[k].period)k=first[h-1];
  }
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
let target=null,wr=0;
stage.addEventListener('wheel',e=>{
  if(!wide.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const box=e.target.closest('.panel-in');
  if(box&&box.scrollHeight>box.clientHeight+1)return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?32:1);
  target=Math.max(0,Math.min(maxPos(),(target??stage.scrollLeft)+d*1.25));
  if(calm.matches){stage.scrollLeft=target;target=null;return;}
  if(!wr){const f=()=>{if(target===null){wr=0;return;}const c=stage.scrollLeft,diff=target-c;
    if(Math.abs(diff)<1.5){stage.scrollLeft=target;target=null;wr=0;return;}
    stage.scrollLeft=c+Math.sign(diff)*Math.max(1,Math.abs(diff)*.22);wr=requestAnimationFrame(f);};wr=requestAnimationFrame(f);}
},{passive:false});
let drag=null,dragged=false;
stage.addEventListener('pointerdown',e=>{dragged=false;if(wide.matches&&e.pointerType==='mouse'&&e.button===0&&!e.target.closest('.panel')){drag={x:e.clientX,at:e.clientX,s:stage.scrollLeft};target=null;}});
addEventListener('pointermove',e=>{if(!drag)return;const dx=(drag.at=e.clientX)-drag.x;if(Math.abs(dx)>5){dragged=true;stage.classList.add('drag');}if(dragged)stage.scrollLeft=drag.s-dx;});
addEventListener('pointerup',()=>{drag=null;stage.classList.remove('drag');});

/* палец на экране: даты вырастают из-под него */
addEventListener('touchstart',e=>{finY=e.touches[0].clientY;},{passive:true});
addEventListener('touchmove',e=>{finY=e.touches[0].clientY;},{passive:true});
['touchend','touchcancel'].forEach(t=>addEventListener(t,()=>{finY=0;},{passive:true}));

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
/* телефон: страница сразу встаёт на новое место, а всё видимое доезжает до него одним движением.
   На каждом кадре ничего не прокручивается и не раскладывается: двигает только видеокарта,
   и палец может перехватить ленту в любой момент */
let flips=[];
const tell=(el,from,o)=>{const a=el.animate(from,o);flips.push(a);return a;};
function flip(change,to){
  const H=innerHeight,was=new Map();
  for(let k=n0;k<=n1;k++)was.set(k,items[k].getBoundingClientRect().top);
  flips.forEach(a=>a.cancel());flips=[];
  change();
  const y=to();if(y!==null)scrollTo(0,y);
  measure();lastP2=pos();lastT=performance.now();if(ring===1)grow(lastP2);
  const o={duration:500,easing:A.EASE},p=pos(),now=[];
  was.forEach((t,k)=>{const n=P[k]-p,h=E[k]-P[k];if(Math.abs(t-n)>.5&&(t<H&&t+h>0||n<H&&n+h>0))now.push([k,t-n]);});
  /* появившиеся в окне идут вместе с соседом, которого уже двигают */
  now.forEach(([k,d])=>tell(items[k],[{translate:`0 ${d}px`},{translate:'0 0'}],o));
}
/* панель выдвигается из-под своей даты: рамка и содержимое едут навстречу, край совпадает со следующей датой */
function unroll(p,on){
  const h=p.offsetHeight,o={duration:500,easing:A.EASE,fill:on?'none':'forwards'},f=a=>on?a:a.reverse(),c=p.firstElementChild;
  p.style.overflow='hidden';
  const a=p.animate(f([{transform:`translateY(${-h}px)`},{transform:'translateY(0)'}]),o);
  c.animate(f([{transform:`translateY(${h}px)`},{transform:'translateY(0)'}]),o);
  c.animate(on?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration:on?360:260,easing:'ease-out',fill:on?'none':'forwards'});
  a.onfinish=()=>{if(on)p.style.overflow='';else p.remove();};
}
/* закрытая панель больше не занимает места и сворачивается поверх */
function shed(p){
  p.style.cssText=`position:absolute;left:0;right:0;top:${p.offsetTop}px;pointer-events:none`;
  unroll(p,false);
}
function open(i,instant){
  const n=nodes[i];if(!n)return;
  if(sk)endSearch();
  const soft=!wide.matches&&!instant&&!calm.matches;if(soft){stop();chase.on=false;if(dirty||wideNow)measure();}
  if(cur){cur.el.classList.remove('sel');cur.el.firstElementChild.setAttribute('aria-expanded','false');}
  const old=panel;if(old&&!soft)old.remove();panel=null;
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
    const put=()=>{if(old&&soft)shed(old);n.el.appendChild(panel);};
    const to=()=>Math.max(0,Math.min(maxPos(),scrollY+n.el.getBoundingClientRect().top-topH()-36));
    if(soft){flip(put,to);unroll(panel,true);}
    else{put();(instant?setPos:glide)(to());}
  }
  try{history.replaceState(null,'','#/e/'+n.events[0].id);}catch{}
  queue();
}
/* далёкая дата: сначала лента докручивается до неё, потом дата раскрывается */
const placeOf=n=>{if(dirty||wideNow!==wide.matches)measure();return wideNow?n.x-28-(len-Math.min(760,len-64))/2:P[n.k]-head-36;};
function go(n){
  if(cur&&cur!==n)close();
  const to=placeOf(n),far=Math.abs(to-pos())>(wideNow?len:innerHeight)*.8;
  if(!far||calm.matches){open(n.i);return;}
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
    flip(()=>shed(p),()=>{const t=el.getBoundingClientRect().top;return t<topH()?Math.max(0,scrollY+t-topH()-36):null;});
  }
  el.firstElementChild.focus({preventScroll:true});
  try{history.replaceState(null,'',location.pathname+location.search+'#/');}catch{}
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
  hint.textContent=note;
  list.innerHTML=res.slice(0,40).map((r,i)=>`<li><button type="button" data-k="${i}" tabindex="-1" class="${i?'':'cur'}"><b>${longOf(r.n)}</b><span>${esc(r.e.text)}</span></button></li>`).join('');
  list.scrollTop=0;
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
let sT=0;
/* клавиатура телефона не должна закрывать результаты */
const vv=window.visualViewport;
const fit=()=>{if(!vv||box.hidden)return;box.style.setProperty('--vh',vv.height+'px');box.style.top=vv.offsetTop+'px';};
vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
function openSearch(text='',ret=''){
  if(sk)return;
  /* на компьютере поиск живёт в самой ленте */
  if(wide.matches&&document.body.dataset.view!=='line'){const h=location.hash;after=()=>openSearch(text,h);location.hash='#/';return;}
  if(cur&&document.body.dataset.view==='line')close();
  clearTimeout(sT);sk={from:pos(),ret,n:null};
  document.body.classList.add('seeking');
  box.hidden=false;box.classList.remove('fly');fit();void box.offsetWidth;box.classList.add('open');
  input.value=text;find();input.focus({preventScroll:true});
}
function endSearch(){
  if(!sk)return;clearTimeout(aimT);hit(null);sk=null;
  document.body.classList.remove('seeking');box.classList.remove('open');input.blur();
  sT=setTimeout(()=>{box.hidden=true;box.classList.remove('fly');},calm.matches?0:420);
}
/* отмена возвращает туда, откуда начали */
function cancelSearch(){if(!sk)return;const {from,ret}=sk;endSearch();if(ret)location.hash=ret;else if(wide.matches)travel(from);}
function pick(k){
  const r=res[k];if(!r||!sk)return;const n=r.n;
  if(wide.matches){endSearch();go(n);return;}
  /* телефон: список растворяется, лента докручивается под строкой поиска, затем гаснет и строка */
  const mine=sk;input.value=longOf(n);input.blur();box.classList.add('fly');list.children[k]?.classList.add('kept');
  const run=()=>setTimeout(()=>{if(sk!==mine)return;hit(n);travel(placeOf(n),{done:ok=>{if(sk!==mine)return;const still=ok&&here();
    setTimeout(()=>{if(sk!==mine)return;endSearch();if(still)open(n.i);},still&&!calm.matches?160:0);}});},calm.matches?0:240);
  if(document.body.dataset.view==='line')run();else{after=run;location.hash='#/';}
}
$('qclose').onclick=cancelSearch;
input.addEventListener('input',find);
list.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.k);});
box.addEventListener('click',e=>{if(!wide.matches&&!e.target.closest('input,button')&&!box.classList.contains('fly'))cancelSearch();});
stage.addEventListener('click',e=>{if(sk&&wide.matches&&!dragged&&!e.target.closest('.node'))endSearch();});
addEventListener('hashchange',()=>{if(sk&&!after&&!here())endSearch();});

/* правая кнопка мыши — поиск. Выделенный текст, поля и внешние ссылки сохраняют обычное меню */
let chosen='',finger=false;
addEventListener('pointerdown',e=>{finger=e.pointerType==='touch';chosen=String(getSelection());},{capture:true,passive:true});
addEventListener('contextmenu',e=>{
  if(e.target.closest?.('input,textarea'))return;
  if(finger){e.preventDefault();return;}
  if(chosen||e.target.closest?.('a[href^="http"]'))return;
  e.preventDefault();getSelection().removeAllRanges();sk?endSearch():openSearch();
});
/* долгое нажатие пальцем — тоже поиск; экран темнеет уже во время нажатия */
const press=$('press');let lp=null;
const unpress=()=>{if(lp){clearTimeout(lp.t);if(!lp.fired)lp=null;}press.classList.remove('on');};
addEventListener('touchstart',e=>{
  unpress();lp=null;
  if(e.touches.length!==1||sk||anim||e.target.closest('.rail,.search,input'))return;
  const t=e.touches[0],me=lp={x:t.clientX,y:t.clientY,fired:false,t:0};press.classList.add('on');
  me.t=setTimeout(()=>{if(lp!==me)return;me.fired=true;navigator.vibrate?.(10);A.held=true;openSearch();press.classList.remove('on');},440);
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

const relayout=()=>{if(cur&&wide.matches&&document.body.dataset.view==='line')open(cur.i);queue();};
wide.addEventListener('change',()=>{railLabels();const i=cur?.i;close();if(document.body.dataset.view==='line'){
  if(i!=null)open(i);
  /* поворот планшета меняет раскладку, но не место в ленте */
  else if(seenI>=0){measure();setPos(P[nodes[seenI].k]-(wideNow?len:innerHeight)*.35+1);}
}queue();});
let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(wide.matches)relayout();else queue();},150);});

history.scrollRestoration='manual';
addEventListener('pagehide',()=>{try{sessionStorage.setItem('bh.y',Math.round(document.body.dataset.view==='line'?pos():A.line.saved));}catch{}});
A.line={
  show(id,smooth){
    const hit=id&&nodes.find(n=>n.events.some(e=>e.id===id));
    if(hit)smooth?go(hit):open(hit.i,true);
    queue();
  },
  saved:0,
  /* подпись ленты известна ещё до того, как лента появится */
  caption(id){const n=id&&nodes.find(n=>n.events.some(e=>e.id===id));return n?`${n.year} · ${SHORT[n.period-1]}`:nowText;},
  /* Safari выгружает вкладки: место в ленте возвращаем после перезагрузки */
  get live(){return live;},enter,out,stay,
  /* видимые части ленты: за пальцем при перелистывании идут только они */
  pieces(){return [...items.slice(n0,n1+1),axis,pin,rail];},
  boot(){try{this.saved=+sessionStorage.getItem('bh.y')||0;}catch{}if(this.saved)this.back();},
  leave(){stop();chase.on=false;this.saved=pos();near(0,-1);calmDown();live=false;main.classList.remove('away');},
  back(){setPos(this.saved);if(cur&&wide.matches)open(cur.i,true);queue();}
};
})();
