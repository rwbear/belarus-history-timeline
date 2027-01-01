/* ---------- разряд ----------
   Живой электрический разряд на узком холсте. Модуль ничего не знает о приложении:
     const a=Bolt.run({x,y,w,h,ms,draw(q,pen){...}})
       x,y,w,h  место холста на экране      ms  длительность
       draw     вызывается каждый кадр, q — доля времени от 0 до 1
     pen.line(x0,x1,y,o)        разряд по прямой      pen.arc(cx,cy,r,a0,a1,o)  разряд по дуге, углы в радианах
       o: amp — размах изломов, o — яркость, k — густота зарядов, dir — куда бегут заряды, pin — закреплены ли концы
     pen.move(y)                сдвинуть холст по вертикали
     a — обычная анимация браузера: её можно ускорить, ждать и отменить; a.end() убирает холст сразу.
   Координаты экранные. Излом меняется рывками, примерно 28 раз в секунду, — поэтому это ток, а не волна.
   Свечение сделано тремя обводками одной линии: размытие на холсте в Safari слишком дорогое */
(()=>{
const TAU=Math.PI*2,hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967295*2-1;};
/* ломаный шум: прямые отрезки между случайными точками, три масштаба */
const jag=(s,step,seed)=>{const i=Math.floor(s/step),f=s/step-i;return hash(i,seed)*(1-f)+hash(i+1,seed)*f;};
const bend=(s,seed)=>jag(s,41,seed)*.95+jag(s,15,seed+7)*.5+jag(s,6,seed+13)*.24;
function run({x=0,y=0,w=innerWidth,h=140,ms,draw}){
  const el=document.createElement('canvas'),dpr=Math.min(devicePixelRatio||1,2.5),g=el.getContext('2d');
  el.className='bolt';el.width=Math.ceil(w*dpr);el.height=Math.ceil(h*dpr);el.style.cssText=`left:${x}px;width:${w}px;height:${h}px;transform:translate3d(0,${y}px,0)`;
  document.body.append(el);const ink=getComputedStyle(el).color;
  let top=y,now=0,calls=0;
  const stroke=(p,o)=>{for(const [wd,al] of [[10,.07],[4.5,.2],[1.5,1]]){g.globalAlpha=al*o;g.lineWidth=wd;g.stroke(p);}};
  /* at(s) — точка на пути через s пикселей от начала и нормаль к нему */
  function strand(at,len,{amp=5,o=1,k=1,dir=1,pin=true}){
    if(len<1||o<=0)return;const id=++calls*97,beat=Math.floor(now/36),seed=beat*31+id;
    const hold=s=>pin?Math.min(1,s/26,(len-s)/26):1,pt=(s,a,z)=>{const [px,py,nx,ny]=at(s),d=bend(s,z)*a*hold(s);return [px+nx*d,py+ny*d];};
    const trace=(a,z,from=0,to=len)=>{const p=new Path2D();let s=from;p.moveTo(...pt(s,a,z));while(s<to){s=Math.min(to,s+5);p.lineTo(...pt(s,a,z));}return p;};
    stroke(trace(amp,seed),o);
    if(amp>1&&len>40){
      /* тонкий спутник и короткие отростки */
      g.globalAlpha=.34*o;g.lineWidth=.8;g.stroke(trace(amp*2.1,seed+50));
      const n=Math.min(7,Math.round(len/120*k));g.globalAlpha=.6*o;
      for(let i=0;i<n;i++){const s=(hash(i,seed+3)*.5+.5)*len*.9+len*.05,side=Math.sign(hash(i,seed+4)),L=(10+14*Math.abs(hash(i,seed+5)))*Math.min(1,amp/5),[px,py]=pt(s,amp,seed),[,,nx,ny]=at(s),tx=ny*dir,ty=-nx*dir;
        const p=new Path2D();p.moveTo(px,py);for(let j=1;j<4;j++){const q=j/3*L,e=hash(i*9+j,seed+6)*3.5;p.lineTo(px-tx*q*.9+nx*(side*q*.75+e),py-ty*q*.9+ny*(side*q*.75+e));}g.stroke(p);}
    }
    /* сами заряды: яркие точки, которые мчатся по линии */
    const n=Math.round(len/70*k);
    for(let i=0;i<n;i++){const u=((i+.5*hash(i,id))/n+now*.0021*(1+.35*hash(i,id+1))*Math.min(1,420/len))%1,s=(dir>0?(u+1)%1:1-(u+1)%1)*len,[px,py]=pt(s,amp,seed),z=1.5+.9*Math.abs(hash(i,id+2));
      for(const [rr,al] of [[z*3.2,.14],[z,1]]){g.globalAlpha=al*o;g.beginPath();g.arc(px,py,rr,0,TAU);g.fill();}}
  }
  const pen={
    get y(){return top;},
    move(v){top=v;el.style.transform=`translate3d(0,${v.toFixed(1)}px,0)`;},
    line(x0,x1,yy,o={}){strand(s=>[x0-x+s,yy-top,0,1],x1-x0,o);},
    arc(cx,cy,r,a0,a1,o={}){const d=Math.sign(a1-a0)||1;strand(s=>{const a=a0+d*s/r,c=Math.cos(a),n=Math.sin(a);return [cx+r*c-x,cy+r*n-top,c,n];},Math.abs(a1-a0)*r,o);},
  };
  const an=el.animate([{opacity:1},{opacity:1}],{duration:ms}),off=()=>{cancelAnimationFrame(raf);el.remove();};
  let raf=0;const f=t=>{
    const q=an.effect.getComputedTiming().progress;if(q===null){if(an.playState!=='running')return;}
    now=t;calls=0;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.strokeStyle=g.fillStyle=ink;g.lineJoin='round';g.lineCap='round';draw(q||0,pen);raf=requestAnimationFrame(f);
  };
  f(performance.now());/* первый кадр сразу: между двумя разрядами нет пустого места */
  an.addEventListener('finish',off);an.addEventListener('cancel',off);an.end=()=>{an.cancel();off();};
  return an;
}
window.Bolt={run};
})();
