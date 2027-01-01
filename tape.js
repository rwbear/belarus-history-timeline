/* ---------- лента лет ----------
   Шкала, которую тянут пальцем к нужному году. Каждый год — зубец: лента притягивается к нему и слегка щёлкает.
     const t=Tape.mount(host,{from,to,at,label,pick})
       t.at              год под указателем
       t.go(y)           доехать
       t.show(y,marks)   закрыть ленту: доехать до верного года, оставить отметку там, где был ответ */
(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),TAU=Math.PI*2;
function mount(host,o){
  const el=document.createElement('canvas'),c=el.getContext('2d'),{from,to}=o,px=o.px||(to-from<=45?26:to-from<=140?16:11),big=o.big||(px>20?5:10),fmt=o.fmt||(y=>y);
  host.replaceChildren(el);host.classList.add('tape');host.tabIndex=0;host.setAttribute('role','slider');host.setAttribute('aria-label',o.label);host.setAttribute('aria-valuemin',from);host.setAttribute('aria-valuemax',to);
  let W=0,H=0,p=o.at,v=0,raf=0,last=0,aim=null,held=null,now=null,marks=[],guess=null,show=0,dead=false,ink={};
  const colors=()=>{const s=getComputedStyle(host);ink={t:s.getPropertyValue('--t'),t3:s.getPropertyValue('--t3'),rgb:s.getPropertyValue('--bgc').trim()[0]==='1'?'255,255,255':'0,0,0'};};
  function fit(){const r=host.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);W=r.width;H=r.height;el.width=W*d;el.height=H*d;c.setTransform(d,0,0,d,0,0);colors();draw();}
  const run=()=>{if(!raf&&!dead)raf=requestAnimationFrame(tick);};
  function draw(){
    c.clearRect(0,0,W,H);const mid=W/2,base=H-38,a=Math.max(from,Math.floor(p-mid/px)-1),b=Math.min(to,Math.ceil(p+mid/px)+1);
    c.textAlign='center';c.textBaseline='alphabetic';c.font='500 12px Inter';
    for(let y=a;y<=b;y++){
      const x=mid+(y-p)*px,k=Math.abs(x-mid)/mid,fade=Math.pow(Math.max(0,1-k),.8),near=Math.exp(-Math.pow((x-mid)/46,2));
      const h=(o.fmt?18:y%10===0?26:y%5===0?18:11)+near*20;
      c.fillStyle=`rgba(${ink.rgb},${(fade*(.24+.2*(y%10===0)+.46*near)).toFixed(3)})`;c.fillRect(x-.5,base-h,1,h);
      if(y%big===0){c.fillStyle=`rgba(${ink.rgb},${(fade*.6).toFixed(3)})`;c.fillText(fmt(y),x,base+24);}
    }
    /* соседние даты проявляются после ответа */
    for(const m of marks){const x=mid+(m-p)*px;if(x<-8||x>W+8)continue;const f=Math.pow(Math.max(0,1-Math.abs(x-mid)/mid),.8);c.globalAlpha=show*f;c.fillStyle=`rgba(${ink.rgb},.7)`;c.beginPath();c.arc(x,base+7,2*show,0,TAU);c.fill();c.globalAlpha=1;}
    if(guess!==null&&guess!==o.true){const x=mid+(guess-p)*px,e=clamp(x,22,W-22);c.strokeStyle=ink.t;c.lineWidth=1;c.beginPath();c.moveTo(mid,22);c.lineTo(e,22);c.stroke();c.fillStyle=`rgb(${ink.rgb==='0,0,0'?'250,250,250':'10,10,10'})`;c.beginPath();c.arc(e,22,5,0,TAU);c.fill();c.stroke();}
    c.fillStyle=ink.t;c.fillRect(mid-1,guess===null?base-56:22,2,guess===null?56:base-22);
    if(guess!==null){c.beginPath();c.arc(mid,22,5,0,TAU);c.fill();}
    const i=clamp(Math.round(p),from,to);if(i!==now){const first=now===null;now=i;host.setAttribute('aria-valuenow',i);if(!first&&held)navigator.vibrate?.(4);o.pick?.(i);}
  }
  function tick(t){
    raf=0;const dt=last?clamp((t-last)/1000,.001,.05):1/60;last=t;let n=Math.ceil(dt*480),h=dt/n,more=false;
    if(held?.on){p=clamp(held.raw-.4*Math.sin(TAU*held.raw)/TAU,from-1.2,to+1.2);more=true;}
    else{
      for(;n--;){
        if(aim!==null)v+=(-stiff*stiff*(p-aim)-2*.95*stiff*v)*h;
        else if(p<from||p>to){const e=p<from?from:to;v+=(-500*(p-e)-36*v)*h;}
        else{const q=v/7;v+=(-(1.9+11*Math.exp(-q*q))*v-46*Math.sin(TAU*p))*h;}
        p+=v*h;
      }
      const g=aim??clamp(Math.round(p),from,to);
      if(Math.abs(p-g)<.004&&Math.abs(v)<.04){p=g;v=0;aim=null;}else more=true;
    }
    if(guess!==null&&show<1){show=Math.min(1,show+dt*2.4);more=true;}
    draw();if(more)run();else last=0;
  }
  let stiff=10;
  function go(y){y=clamp(y,from,to);if(calm.matches){p=y;v=0;aim=null;show=1;draw();return;}aim=y;stiff=Math.max(5,16/Math.pow(Math.max(1,Math.abs(y-p)),.25));run();}
  const step=d=>{if(guess===null)go((aim??Math.round(p))+d);};
  host.addEventListener('pointerdown',e=>{if(e.button||guess!==null||held)return;e.preventDefault();host.focus({preventScroll:true});held={id:e.pointerId,x:e.clientX,base:p,raw:p,on:true,v:0,t:e.timeStamp};aim=null;v=0;host.classList.add('held');try{host.setPointerCapture(e.pointerId);}catch{}run();});
  const move=e=>{if(!held||e.pointerId!==held.id)return;if(Math.abs(e.clientX-held.x)>4)held.went=true;const r=held.base-(e.clientX-held.x)/px,d=e.timeStamp-held.t;if(d>0)held.v+=((r-held.raw)/d*1000-held.v)*Math.min(1,d/24);held.raw=r;held.t=e.timeStamp;};
  const drop=e=>{if(!held||e.pointerId!==held.id)return;const g=held;held=null;host.classList.remove('held');
    if(!g.went&&e.type==='pointerup'){v=0;go(Math.round(p+(e.clientX-host.getBoundingClientRect().left-W/2)/px));return;}
    /* быстрый жест может уложиться в один кадр, поэтому место и скорость берутся у пальца, а не у кадра */
    p=clamp(g.raw,from-1.2,to+1.2);v=e.timeStamp-g.t>90?0:clamp(g.v,-420,420);if(calm.matches)go(Math.round(p));else run();};
  host.addEventListener('pointermove',move);host.addEventListener('pointerup',drop);host.addEventListener('pointercancel',drop);
  host.addEventListener('wheel',e=>{if(e.ctrlKey||guess!==null)return;e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(e.deltaMode||Math.abs(d)>=90)step(Math.sign(d));else{aim=null;v=clamp(v+d*1.1,-160,160);run();}},{passive:false});
  host.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10}[e.key];if(d){e.preventDefault();step(d);}else if(guess===null&&(e.key==='Home'||e.key==='End')){e.preventDefault();go(e.key==='Home'?from:to);}});
  const ro=new ResizeObserver(fit);ro.observe(host);const dark=matchMedia('(prefers-color-scheme:dark)');dark.addEventListener('change',fit);
  fit();
  return {get at(){return clamp(aim??Math.round(p),from,to);},go,
    enter(d=8){if(calm.matches)return;const y=p;p=clamp(y-d,from,to);aim=y;stiff=7;run();},
    show(y,m){guess=this.at;held=null;v=0;o.true=y;marks=m;host.classList.add('off');host.classList.remove('held');go(y);run();},
    drop(){dead=true;cancelAnimationFrame(raf);ro.disconnect();dark.removeEventListener('change',fit);}};
}
window.Tape={mount};
})();
