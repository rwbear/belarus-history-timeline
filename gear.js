/* ---------- шестерня ----------
   Положение с зубцами: тянется пальцем, крутится по инерции и садится в ближайший зубец.
     const g=Gear({n,at,wrap,change(i),draw()})
       g.p, g.v          положение и скорость в зубцах
       g.at              номер под указателем (от 0)
       g.grab() g.pull(d,t) g.release(t)   палец: d — сдвиг в зубцах от места захвата
       g.go(i)           доехать; g.step(d) — на зубец; g.roll(v) — подтолкнуть
       g.hold()          остановить на том, что сейчас под указателем
       g.enter(d,ms)     вход: приехать к своему номеру издалека; сам номер при этом не меняется
       g.spin(i,ms)      прокрутить на несколько оборотов и остановиться на i; возвращает обещание
   ---------- свет на холсте ----------
     Lum.ink(el)         цвета темы
     Lum.line(c,k,x0,y0,x1,y1,o)   светящаяся линия
     Lum.ring(c,k,x,y,r,a0,a1,o)   светящаяся дуга
     Lum.spot(c,k,x,y,r,o)         пятно */
(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)'),TAU=Math.PI*2,mod=(a,n)=>((a%n)+n)%n,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
window.Gear=({n,at=0,wrap=true,change,draw})=>{
  let p=at,v=0,raf=0,last=0,aim=null,stiff=12,held=null,now=at,roll=null,dead=false;
  const edge=x=>wrap?x:clamp(x,0,n-1);
  const kick=()=>{if(!raf&&!dead)raf=requestAnimationFrame(tick);};
  function paint(){const i=mod(clamp(Math.round(p),wrap?-1e9:0,wrap?1e9:n-1),n);if(i!==now&&!roll?.mute){now=i;if(held)navigator.vibrate?.(4);change?.(i);}draw?.();}
  function tick(t){
    raf=0;const dt=last?clamp((t-last)/1000,.001,.05):1/60;last=t;let more=false;
    if(roll){
      const q=Math.min(1,(roll.t+=dt*1000)/roll.ms),k=1-(1-q)**3.4,was=p;p=roll.a+(roll.b-roll.a)*k;v=(p-was)/dt;
      if(q===1){const d=roll.done;roll=null;p=mod(p,n);v=0;paint();d(true);}else more=true;
    }else if(held){
      const want=edge(held.raw)+(wrap?0:(held.raw-edge(held.raw))*.3);p=want-.4*Math.sin(TAU*want)/TAU;more=true;v=held.v;
    }else{
      let m=Math.ceil(dt*480),h=dt/m;
      for(;m--;){
        if(aim!==null)v+=(-stiff*stiff*(p-aim)-2*.95*stiff*v)*h;
        else if(!wrap&&(p<0||p>n-1)){v+=(-500*(p-edge(p))-36*v)*h;}
        else{const q=v/7;v+=(-(1.9+11*Math.exp(-q*q))*v-46*Math.sin(TAU*p))*h;}
        p+=v*h;
      }
      const g=aim??edge(Math.round(p));if(Math.abs(p-g)<.003&&Math.abs(v)<.03){p=wrap?mod(g,n):g;v=0;aim=null;}else more=true;
    }
    paint();if(more)kick();else last=0;
  }
  const stop=()=>{if(roll){const d=roll.done;roll=null;d(false);}aim=null;};
  const me={
    get p(){return p;},get v(){return v;},get at(){return roll?mod(Math.round(roll.b),n):aim===null?now:mod(aim,n);},get busy(){return !!(raf||held);},get rolling(){return !!roll;},n,
    grab(t){stop();v=0;held={base:p,raw:p,v:0,t};kick();},
    pull(d,t){if(!held)return;const r=held.base+d,dt=t-held.t;if(dt>0)held.v+=((r-held.raw)/dt*1000-held.v)*Math.min(1,dt/24);held.raw=r;held.t=t;},
    release(t){if(!held)return;const h=held;held=null;p=wrap?h.raw:clamp(h.raw,-.4,n-.6);v=t-h.t>90?0:clamp(h.v,-260,260);if(calm.matches)me.go(Math.round(p));else kick();},
    go(i){stop();let b=i;if(wrap){b=mod(i,n);b+=Math.round((p-b)/n)*n;}else b=clamp(i,0,n-1);
      if(calm.matches){p=b;v=0;paint();return;}aim=b;stiff=Math.max(7,15/Math.pow(Math.max(1,Math.abs(b-p)),.2));kick();},
    step(d){const b=(roll?Math.round(roll.b):aim??Math.round(p))+d;if(wrap)me.go(mod(b,n));else me.go(b);},
    roll(x){stop();v=clamp(v+x,-150,150);if(calm.matches)me.step(Math.sign(x));else kick();},
    spin(i,ms=900,turns=1){stop();held=null;if(calm.matches){p=i;v=0;paint();return Promise.resolve(true);}
      return new Promise(done=>{const a=p;let b=i;if(wrap){b=mod(i-a,n)+a+turns*n;}roll={a,b,ms,t:0,done};kick();});},
    finish(){if(roll)roll.t=roll.ms;},
    enter(d,ms=900){if(calm.matches)return;const i=me.at;p=i-d;v=0;roll={a:p,b:i,ms,t:0,mute:true,done(){}};kick();},
    hold(){if(roll)return;const i=me.at;held=null;v=0;me.go(i);},
    poke:kick,drop(){dead=true;stop();cancelAnimationFrame(raf);}
  };
  return me;
};
/* один разговор с пальцем, колесом и клавишами на все виды.
   unit(e0,e) — сдвиг в зубцах; tap(e) — короткое касание; gear() — какая шестерня сейчас под рукой;
   down(e) — шестерня под пальцем, null — здесь крутить нечего, и жест достаётся странице */
window.Hand=(el,{gear,down,unit,tap,turned,axis='x'})=>{
  let h=null,acc=0;
  el.addEventListener('pointerdown',e=>{if(e.button||h)return;h={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,px:e.clientX,py:e.clientY,g:down?down(e):gear()};if(h.g)el.classList.add('grip');});
  const mv=e=>{if(!h||e.pointerId!==h.id)return;
    if(!h.on){if(Math.hypot(e.clientX-h.x,e.clientY-h.y)<5)return;if(!h.g){h=null;return;}h.on=true;h.g.grab(e.timeStamp);try{el.setPointerCapture(h.id);}catch{}el.classList.add('held');turned?.(h.g);h.px=e.clientX;h.py=e.clientY;return;}
    for(const c of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){h.d+=unit(h.px,h.py,c.clientX,c.clientY,h.g);h.px=c.clientX;h.py=c.clientY;}h.g.pull(h.d,e.timeStamp);};
  const up=e=>{if(!h||e.pointerId!==h.id)return;const k=h;h=null;el.classList.remove('held','grip');if(k.on)k.g.release(e.timeStamp);else if(e.type==='pointerup')tap?.(e,k.g);};
  el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const g=down?.(e)||gear(),d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;turned?.(g);
    if(e.deltaMode||Math.abs(d)>=90)g.step(Math.sign(d));else if(g.n<12){acc+=d;if(Math.abs(acc)>46){g.step(Math.sign(acc));acc=0;}}else g.roll(d*.55);},{passive:false});
};
const BLOOM=[[30,.03],[17,.06],[8,.13],[3.5,.3],[0,1]];
window.Lum={
  ink(el){const s=getComputedStyle(el),d=s.getPropertyValue('--bgc').trim()[0]==='1';return {d,rgb:d?'255,255,255':'0,0,0',t:s.getPropertyValue('--t').trim(),inv:s.getPropertyValue('--inv').trim(),bg:s.getPropertyValue('--bg').trim(),g:d?1:.5};},
  path(c,k,o,w,f){for(const [b,a] of BLOOM){const s=a*o*(b?k.g:1);if(s<.004)continue;c.strokeStyle=`rgba(${k.rgb},${Math.min(1,s)})`;c.lineWidth=w+b;c.beginPath();f();c.stroke();}},
  line(c,k,x0,y0,x1,y1,o,w=1.6){if(o>.01)Lum.path(c,k,o,w,()=>{c.moveTo(x0,y0);c.lineTo(x1,y1);});},
  ring(c,k,x,y,r,a0,a1,o,w=1.6){if(o>.01&&r>1)Lum.path(c,k,o,w,()=>c.arc(x,y,r,a0,a1));},
  spot(c,k,x,y,r,o){if(o<=.01||r<1)return;o*=k.d?1:.3;const g=c.createRadialGradient(x,y,0,x,y,r);for(const [s,a] of [[0,1],[.08,.74],[.2,.42],[.38,.18],[.62,.055],[1,0]])g.addColorStop(s,`rgba(${k.rgb},${o*a})`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
};
})();
