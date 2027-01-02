/* ---------- свет ----------
   Прямой луч и свет на уже нарисованных линиях. Модуль ничего не знает о приложении.
     const a=Light.run({x,y,w,h,ms,draw(q,pen){...}})     q — доля времени от 0 до 1
     pen.beam(a,b,y,{w,o,from,glow,gap})   прямой луч: ярче к концу b (b может быть и левее a); from — яркость начала; gap — промежуток, где луч не виден
     pen.spot(x,y,r,o)                     мягкое пятно света
     pen.ring(cx,cy,r,{o,at,rad,w})        окружность; если задано at — освещён только участок рядом с этой точкой
     pen.move(y)                           сдвинуть холст
   a — обычная анимация браузера: её можно ускорить, ждать и отменить; a.end() убирает холст сразу */
(()=>{
const TAU=Math.PI*2,unit=v=>v<0?0:v>1?1:v,soft=v=>v*v*(3-2*v),out=v=>1-(1-v)**3;
const BLOOM=[[46,.022],[28,.04],[16,.07],[8,.14],[3.5,.3],[0,1]];
function run({x=0,y=0,w=innerWidth,h=160,ms,draw,unseen}){
  const big=w*h>420000,el=document.createElement('canvas'),dpr=Math.min(devicePixelRatio||1,big?1.5:2.5),g=el.getContext('2d');
  el.className='light';el.width=Math.ceil(w*dpr);el.height=Math.ceil(h*dpr);el.style.cssText=`left:${x}px;width:${w}px;height:${h}px;transform:translate3d(0,${y}px,0)`;
  if(unseen)el.style.visibility='hidden';document.body.append(el);const rgb=getComputedStyle(el).color.match(/[\d.]+/g).slice(0,3),dark=+rgb[0]>128,ink=o=>`rgba(${rgb},${unit(o).toFixed(4)})`,k=dark?1:.62;
  let top=y;
  const pen={
    move(v){top=v;el.style.transform=`translate3d(0,${v.toFixed(2)}px,0)`;},
    beam(a,b,yy,{w:bw=1.5,o=1,from=1,glow=1,gap=null}={}){
      const len=Math.abs(b-a);if(len<.5||b<a&&gap||o<=.003)return;const A=a-x,B=b-x,Y=yy-top,tip=Math.min(14,len*.3);
      const parts=gap&&a<gap[1]&&b>gap[0]?[[A,Math.min(B,gap[0]-x)],[Math.max(A,gap[1]-x),B]]:[[A,B]];
      for(const [wd,al] of BLOOM){
        const s=al*o*(wd?glow*k:1);if(s<.003)continue;const gr=g.createLinearGradient(A,0,B,0),L=len,p=v=>ink(v*s);
        gr.addColorStop(0,p(from));gr.addColorStop(.5,p(from+(1-from)*.3));gr.addColorStop(Math.max(.5,1-tip/L),p(1));gr.addColorStop(1,p(wd?.0:1));
        g.strokeStyle=gr;g.lineWidth=bw+wd;for(const [u,v] of parts)if(v>u||b<a){g.beginPath();g.moveTo(u,Y);g.lineTo(v,Y);g.stroke();}
      }
    },
    spot(px,py,r,o){
      if(o<=.003||r<1)return;const X=px-x,Y=py-top,gr=g.createRadialGradient(X,Y,0,X,Y,r);o*=dark?1:.34;
      for(const [s,a] of [[0,1],[.08,.74],[.2,.42],[.38,.18],[.62,.055],[1,0]])gr.addColorStop(s,ink(o*a));
      g.fillStyle=gr;g.fillRect(X-r,Y-r,2*r,2*r);
    },
    ring(cx,cy,r,{o=1,at=null,rad=160,w:rw=1.4,glow=1}={}){
      if(o<=.003||r<2)return;
      for(const [wd,al] of BLOOM){
        const s=al*o*(wd?glow*k:1);if(s<.003)continue;
        if(at){const X=at[0]-x,Y=at[1]-top,gr=g.createRadialGradient(X,Y,0,X,Y,rad);gr.addColorStop(0,ink(s));gr.addColorStop(.3,ink(s*.55));gr.addColorStop(.65,ink(s*.14));gr.addColorStop(1,ink(0));g.strokeStyle=gr;}else g.strokeStyle=ink(s);
        g.lineWidth=rw+wd;g.beginPath();if(at){const c=Math.atan2(at[1]-cy,at[0]-cx),d=Math.min(Math.PI,rad/r*1.2);g.arc(cx-x,cy-top,r,c-d,c+d);}else g.arc(cx-x,cy-top,r,0,TAU);g.stroke();
      }
    },
  };
  const an=el.animate([{opacity:1},{opacity:1}],{duration:ms}),off=()=>{cancelAnimationFrame(raf);el.remove();};let raf=0;
  const f=()=>{
    const q=an.effect.getComputedTiming().progress;if(q===null&&an.playState!=='running')return;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);draw(q||0,pen);raf=requestAnimationFrame(f);
  };
  f();an.addEventListener('finish',off);an.addEventListener('cancel',off);an.end=()=>{an.cancel();off();};
  return an;
}

/* ---------- сцены ----------
   G: {hub,cx,cy,hx,x0,x1,band,R,rings:[радиусы изнутри наружу]}
   Время открытия: луч показался (до S) → набирает заряд (до C) → толчок доходит до номера (до H) */
const on=(G,r)=>[G.cx+r,G.cy],polar=(G,r,a)=>[G.cx+r*Math.cos(a),G.cy+r*Math.sin(a)];
const gapOf=G=>G.hub?[G.cx+G.band.b+1,G.cx+G.band.a-1]:null;
const start=G=>G.hub?G.hx:G.x0;
/* Тонкая наводка, свет стягивается в центр, и по наводке пролетает короткий сгусток света */
const scene={
  S:80,C:250,
  fire(ms,p,G,T){
    const s=out(unit(ms/T.S)),c=unit((ms-T.S*.4)/(T.C-T.S*.4)),h=unit((ms-T.C)/(T.H-T.C)),a=start(G),gap=gapOf(G),y=G.cy;
    p.beam(a,a+(G.x1-a)*s,y,{w:1,o:.3+.15*c,glow:.3,gap});
    if(G.hub){p.ring(G.cx,y,53+34*(1-soft(c)),{o:.75*c*(1-h),w:1});p.spot(G.hx-4,y,40+90*(1-c*.4),c*c*.7*(1-h));}
    else for(const d of [-1,1]){const q=polar(G,G.band.a,d*(1-soft(c))*170/G.band.a);p.ring(G.cx,y,G.band.a,{o:.9*unit(c*3)*(1-h),at:q,rad:60});}
    if(!G.hub)p.spot(a,y,56,c*c*.6*(1-h));
    if(h>0){const e=h*h*(1.6-.6*h),x=a+(G.x1-a)*e,L=G.hub?190:40;p.beam(Math.max(a,x-L),x,y,{w:2.5,from:0,glow:1.5,gap});p.spot(x,y,46,.9);for(const r of G.rings){const k=Math.max(0,1-Math.abs(G.cx+r-x)/90);p.ring(G.cx,y,r,{o:k*.8,at:on(G,r),rad:110,w:1});}}
  },
  spread(q,p,G){
    const e=unit(q/.36),x=G.x1+(G.w+160-G.x1)*e*(.55+.45*e),d=soft(unit((q-.3)/.58)),y=G.y+(G.to()-G.y)*d,o=1-unit((q-.86)/.14);
    p.move(y-140);p.beam(G.x0*(1-e),Math.min(x,G.w),y,{w:1.2,o:o*(.55+.45*d),from:.8,glow:.9*(1-d)+.15});
    if(e<1){p.beam(Math.max(0,x-240),x,y,{w:2.5,from:0,glow:1.6});p.spot(x,y,70,.9);}
  },
};
/* возврат: линия дат наливается светом, поднимается, стягивается к номеру и уходит в имя раздела */
const home=(q,p,G)=>{const e=unit(q/.74),d=soft(e),z=unit((q-.74)/.26),y=G.from+(G.y-G.from)*d,b=(G.b0+(G.x1-G.b0)*d)*(1-z)+G.x0*z,a=G.a0+(G.x0-G.a0)*d;p.move(y-140);p.beam(a,b,y,{w:1+1.2*d,o:.45+.55*unit(e*2.5),from:1,glow:.1+1.1*Math.sin(Math.PI*Math.min(1,.15+e*.6))*(1-z*.5)});p.spot(a,y,50,.7*d*(1-z));};

/* появление. L — моменты замков: внутренний диск, кольцо разделов, обод; A — угол, где обод уходит за экран */
const fall=(ms,t,up,down)=>ms<t?soft(unit((ms-t+up)/up)):(1-unit((ms-t)/down))**2;
/* Блик обегает центр, а с каждым замком скользит по вставшему кольцу и гаснет */
const enter=(ms,p,G,L)=>{
  if(G.hub){const q=unit(ms/L[1]),a=-2.6+G.d*(1-(1-q)**2)*5.4;p.ring(G.cx,G.cy,54,{o:fall(ms,L[1]*.5,160,L[1]*.5),at:polar(G,54,a),rad:80,w:2});}
  G.locks.forEach((rs,i)=>{for(const r of rs){const t=unit((ms-L[i]+(G.hub?0:60))/(i===2?460:340)),o=Math.sin(Math.PI*Math.min(1,t*1.15+.08))*(t>0&&t<1);for(const d of i===2?[-1,1]:[G.d*(i?-1:1)]){const A=i===2?d*G.A*1.15*out(t):d*G.A*(2.2*t-1.1);p.ring(G.cx,G.cy,r,{o:o*(i===2?1:.7),at:polar(G,r,A),rad:i===2?190:230,w:i===2?1.8:1.2});}}});
  p.spot(G.x1+16,G.cy,80,.5*fall(ms,L[2],60,260));
};
/* репетиция на невидимом холсте: первый настоящий луч не ждёт подготовки */
const warm=()=>run({h:280,ms:40,unseen:true,draw(q,p){p.beam(20,innerWidth-20,90,{w:2,from:0});p.spot(90,90,50,.9);p.ring(-700,140,800,{at:[100,140]});}});
window.Light={run,scene,enter,home,warm};
})();
