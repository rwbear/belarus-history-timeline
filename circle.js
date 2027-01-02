/* ---------- круг ----------
   Circle(host,S,H) — одна деталь на весь выбор: билеты, периоды, количество и способ.
     S: {src:'q'|'p', q, era, how, n, two, step}
     H: {say(), turned(), open(), level(q), part(era), total(), pinned(key)}
     → {q,p,how,n — шестерни; enter(), sync(), src(), step(), fire(), pulse(), rest(), beam(), flash(i), drop()}
   Один экран: снаружи билеты, внутри периоды, у ступицы — количество.
   Два шага: те же два кольца сначала выбирают «что», потом «сколько» и «как». */
(()=>{
const A=window.APP,TAU=Math.PI*2,UP=-Math.PI/2,N=A.nq,NP=A.np+1,mod=(a,n)=>((a%n)+n)%n,near=(a,n)=>mod(a+n/2,n)-n/2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),soft=v=>v*v*(3-2*v);
const calm=()=>A.calm.matches;
const ERA=['Вся история',...A.SHORT],HOW=['Рассказать','Найти на шкале','Выбрать','Вписать','Расставить'];
/* количество: до 60 дат зубец — одна дата, дальше зубец — пять или десять */
const scale=t=>{const st=t<=60?1:t<=150?5:10;return {st,k:Math.max(1,Math.ceil(t/st))};};
const play=(ms,f)=>new Promise(r=>{if(calm()){f(1);return r();}const t0=performance.now(),s=t=>{const q=clamp((t-t0)/ms,0,1);f(q);if(q<1)requestAnimationFrame(s);else r();};requestAnimationFrame(s);});
window.Circle=(host,S,H)=>{
  const el=document.createElement('canvas'),c=el.getContext('2d');host.append(el);
  let k=null,w=0,h=0,cx=0,cy=0,R=0,r2=0,rh=0,ra=0,dead=false;
  let born=calm()?1:0,mix=S.src==='p'?1:0,two=S.step?1:0,ch=0,pu=0,fl=0,fq=-1,press=0,hov='',hv=0,raf=0,total=0,am=scale(1);
  /* дуга количества: shown — длина, sv — её скорость, pres — насколько она видна, away — убрана на время быстрой прокрутки */
  let shown=0,va=0,pres=1,away=false,moved=0,lt=0,dm=am,nd=0;
  const draw=()=>{if(!raf&&!dead)raf=requestAnimationFrame(paint);};
  const T=Gear({n:N,at:S.q,change:i=>{S.q=i;sync();},draw}),D=Gear({n:NP,at:S.era,change:i=>{S.era=i;sync();},draw}),M=Gear({n:5,at:S.how,change:i=>{S.how=i;},draw});
  let C=null;
  const val=i=>Math.min(total,(i+1)*am.st);
  /* набор сменился: желаемое количество остаётся, шкала строится под новый размер */
  function sync(){
    const t=H.total();if(t===total&&C){draw();return;}
    total=t;am=scale(t);moved=performance.now();C?.drop();C=null;if(!t){draw();return;}
    C=Gear({n:am.k,at:clamp(Math.round(Math.min(S.n,t)/am.st)-1,0,am.k-1),wrap:false,change:i=>{if(C)S.n=i===am.k-1?1e4:val(i);},draw});draw();
  }
  const amount=()=>C?val(clamp(Math.round(C.p),0,am.k-1)):0;
  function fit(){const r=host.getBoundingClientRect(),d=Math.min(2.5,devicePixelRatio||1);if(!r.width||r.height<90)return;w=r.width;h=r.height;el.width=Math.round(w*d);el.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);k=Lum.ink(host);
    R=Math.min(w/2-28,(h-52)/2,290);cx=w/2;cy=h/2+8;r2=Math.min(R*.66,R-52);rh=Math.max(8,Math.min(R*.33,r2-34));ra=rh+(r2-rh)*.34;draw();}
  const ink=a=>`rgba(${k.rgb},${a})`;
  function arcText(s,r,mid,o,size){c.font=`500 ${size}px Inter`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink(o);
    const ws=[...s].map(x=>c.measureText(x).width+.15),sum=ws.reduce((a,b)=>a+b,0);let a=mid-sum/2/r;
    /* в нижней половине буквы стоят ногами к центру наружу, чтобы не читать вверх ногами */
    const flip=Math.sin(mid)>.35,q=flip?-1:1;if(flip)a=mid+sum/2/r;
    [...s].forEach((x,i)=>{a+=q*ws[i]/2/r;c.save();c.rotate(a+Math.PI/2);c.translate(0,-r);if(flip)c.rotate(Math.PI);c.fillText(x,0,0);c.restore();a+=q*ws[i]/2/r;});}
  function band(names,g,r,al,part,b){ /* внутреннее кольцо из долей */
    const n=names.length;
    for(let i=0;i<n;i++){const d=near(i-g.p,n),e=Math.exp(-(d*d)/.18),mid=UP+d*TAU/n,half=TAU/n/2-.045,sh=clamp(b*1.8-Math.abs(d)/(n/2)*.8,0,1)*al;if(sh<.01)continue;
      c.lineWidth=2+1.5*e;c.strokeStyle=ink((.17+.1*e)*sh);c.beginPath();c.arc(0,0,r,mid-half,mid+half);c.stroke();
      const p=part?part(i):e;if(p>.02){c.strokeStyle=ink((.55+.45*e)*sh);c.beginPath();part?c.arc(0,0,r,mid-half,mid-half+2*half*p):c.arc(0,0,r,mid-half*p,mid+half*p);c.stroke();}
      arcText(names[i],r+14,mid,(.48+.52*e)*sh,R>200?12.5:R>145?11.5:10);}
  }
  function paint(){
    raf=0;if(!k||dead)return;let more=false;
    const b=soft(born),t2=soft(two),t1=1-t2,ro=R*(.9+.1*b),r=r2*(.86+.14*b),one=!S.two;
    const now=performance.now(),dt=clamp((now-lt)/1000,.001,.034);lt=now;
    /* доля у каждого билета своя. На ходу дуга не гонится за ней: она уходит в ступицу, а когда круг почти встал,
       вырастает сразу до новой длины. При спокойном шаге просто перетекает. Прервать можно в любой миг */
    const aim=C?(clamp(C.p,-.9,am.k-1)+1)/am.k:0,run=Math.abs(S.src==='q'?T.v:D.v),other=t2>.01&&dm.k!==am.k;
    if(calm()){shown=aim;pres=1;away=false;dm=am;}
    else{
      if(other||!S.step&&run>8&&now-moved<140)away=true;else if(away&&(S.step||run<5&&now-moved>70))away=false;
      pres=clamp(pres+(away?-dt/.13:dt/.26),0,1);
      if(pres===0){shown=va=0;dm=am;}
      if(!other&&t2<.01)dm=am;
      if(!away){const s=C?.busy?34:15;for(let i=0;i<4;i++){va+=(s*s*(aim-shown)-2*s*va)*dt/4;shown+=va*dt/4;}}
      if(Math.abs(aim-shown)<.0006&&Math.abs(va)<.004){shown=aim;va=0;}else more=true;
      if(away||pres<1)more=true;
    }
    const pq=soft(pres);
    const hw=hov==='n'?1:0;if(Math.abs(hw-hv)>.01){hv+=(hw-hv)*.2;more=true;}else hv=hw;
    c.clearRect(0,0,w,h);c.save();c.translate(cx,cy);
    const ta=(1-.5*mix),da=.42+.58*mix,sv=Math.abs(T.v),bl=clamp((sv-26)/70,0,1)*t1,st=TAU/N;
    c.strokeStyle=ink(.14*b);c.lineWidth=1;c.beginPath();c.arc(0,0,ro+5,0,TAU);c.stroke();
    /* билеты */
    if(t1>.01){
      if(bl>0){c.strokeStyle=ink(.13*bl*ta*b*t1);c.lineWidth=14;c.beginPath();c.arc(0,0,ro-7,0,TAU);c.stroke();}
      for(let i=0;i<N;i++){
        const d=near(i-T.p,N),a=UP+d*st+t2*.5*Math.sign(d||1)*(1-Math.abs(d)/(N/2)),n=Math.exp(-(d*d)/2.6),l=H.level(i),len=13+n*11,show=clamp(born*1.7-Math.abs(d)/(N/2)*.7,0,1)*t1;
        const o=(l===2?.95:l===1?.62:.24)+n*.25,al=Math.min(1,o)*ta*show*(1-.72*bl);
        c.save();c.rotate(a-UP);c.fillStyle=ink(al);const tw=l===2?2:1.3;
        if(l===1){const g=len*.34;c.fillRect(-tw/2,-ro,tw,g);c.fillRect(-tw/2,-ro+len-g,tw,g);}else c.fillRect(-tw/2,-ro,tw,len);
        if(H.pinned('q'+(i+1))){c.fillStyle=ink(show);c.beginPath();c.arc(0,-ro-13,2.6,0,TAU);c.fill();}
        if(R>145&&(i+1)%5===0){c.font='500 11.5px Inter';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink(.55*ta*show*(1-bl)*(1-n));c.fillText(i+1,0,-ro+28);}
        c.restore();
      }
      band(ERA,D,r,da*t1,H.part,born);
      for(let i=1;i<NP;i++)if(H.pinned('p'+i)){const a=UP+near(i-D.p,NP)*TAU/NP;c.fillStyle=ink(t1);c.beginPath();c.arc(Math.cos(a)*(r-9),Math.sin(a)*(r-9),2.6,0,TAU);c.fill();}
    }
    /* второй шаг: зубцы обода становятся датами, горят те, что войдут в тест */
    if(t2>.01&&C){
      const n=dm.k,q=TAU/n,last=shown*n-1;
      for(let i=0;i<n;i++){const e=Math.exp(-((i-last)**2)/1.6),on=clamp(last-i+1,0,1),show=clamp(t2*1.8-i/n*.8,0,1)*pq,len=13+e*11;
        c.save();c.rotate((i+.5)*q);c.fillStyle=ink((.2+.75*on)*show);c.fillRect(-(on?1:.65),-ro,on?2:1.3,len);
        if(R>145&&((i+1)%5===0&&n>8||n<=8)){c.font='500 11.5px Inter';c.textAlign='center';c.textBaseline='middle';const s=Math.min(total,(i+1)*dm.st);c.translate(0,-ro+(R>200?32:25));c.rotate(-(i+.5)*q);c.fillStyle=ink(.55*show*(1-e));c.fillText(s,0,0);}
        c.restore();}
      band(HOW,M,r,t2,null,t2);
      const e=UP+shown*TAU*t2;c.lineWidth=2;c.strokeStyle=ink(.95*t2*pq);c.beginPath();c.arc(0,0,ro+5,UP,e);c.stroke();
      c.fillStyle=k.t;c.globalAlpha=t2*pq;c.beginPath();c.arc(Math.cos(e)*(ro+5),Math.sin(e)*(ro+5),5+2*hv,0,TAU);c.fill();c.globalAlpha=1;
    }
    /* указатель идёт от ступицы к выбранному */
    const lo=(.5+.5*ch)*b,seg=(a,z,o)=>{if(a>z+6)Lum.line(c,{...k,g:k.g*(.12+ch)},0,a,0,z,o,1.4);};
    seg(one?-ra-7:-rh-7,-r+8,lo);if(mix<.98)seg(-r-26,-ro+29,lo*(1-mix)*t1);
    /* один экран: количество — дуга вокруг ступицы, её тянут за бусину */
    if(one&&C){const e=UP+shown*TAU,rr=rh+2+(ra-rh-2)*pq;c.lineWidth=1+hv;c.strokeStyle=ink((.2+.1*hv)*b);c.beginPath();c.arc(0,0,ra,0,TAU);c.stroke();
      c.lineWidth=2+hv;c.strokeStyle=ink(.95*b*pq);c.beginPath();c.arc(0,0,rr,UP,UP+(e-UP)*b);c.stroke();
      const q=UP+(e-UP)*b;c.fillStyle=k.t;c.beginPath();c.arc(Math.cos(q)*rr,Math.sin(q)*rr,Math.max(0,(4.5+2*hv)*b*pq),0,TAU);c.fill();}
    /* свет: стягивается к ступице и выстреливает по указателю */
    if(ch>0&&pu<1)Lum.ring(c,k,0,0,rh+7+30*(1-soft(ch)),0,TAU,.8*ch*(1-pu),1);
    const end=mix>.5||t2>.5?r:ro;
    if(pu>0){const y=-rh-(end-rh)*pu*pu,s=pu*.5;Lum.spot(c,k,0,y,54,.95*Math.min(1,pu*3));Lum.ring(c,k,0,0,end,UP-s,UP+s,pu*(1-.3*pu),1.4);}
    if(fl>0&&fq>=0){const a=UP+near(fq-T.p,N)*st;Lum.spot(c,k,Math.cos(a)*(ro-8),Math.sin(a)*(ro-8),16+34*fl,fl);Lum.ring(c,k,0,0,ro,a-.5*(1-fl)-.03,a+.5*(1-fl)+.03,fl*.8,1.2);}
    const sweep=(v,o)=>{const a=UP+(1-soft(v))*5.2;for(const q of [[ro,1],[r,-1]])Lum.ring(c,k,0,0,q[0],UP+(a-UP)*q[1]-.34,UP+(a-UP)*q[1]+.34,o*.75,1.2);};
    if(born<1)sweep(born,Math.sin(Math.PI*born));
    /* ступица — она же кнопка: что в ней написано, то и начнётся */
    const hs=(1-.05*press)*(.8+.2*b);c.globalAlpha=Math.min(1,born*2.2);c.fillStyle=k.t;c.beginPath();c.arc(0,0,rh*hs,0,TAU);c.fill();
    c.fillStyle=k.inv;c.textAlign='center';c.textBaseline='alphabetic';
    const num=(s,o,sub)=>{if(o<.02)return;s=String(s);const fs=rh*(s.length>2?.74:.9);c.globalAlpha=o*Math.min(1,born*2);c.font=`600 ${fs}px Inter`;c.letterSpacing=`${-fs*.045}px`;c.fillText(s,-fs*.02,fs*.35-(sub?rh*.1:0));c.letterSpacing='0px';
      if(sub){c.globalAlpha*=.72;c.font=`500 ${Math.max(11,rh*.15)}px Inter`;c.fillText(sub,0,rh*.56);}};
    const n=amount();if(!away)nd=n;const word=A.plural(nd,'дата','даты','дат');
    if(one)num(nd,pq,word);else{num(mod(Math.round(T.p),N)+1,clamp(1-mix*2,0,1)*(1-.55*bl)*clamp(1-t2*2,0,1),'билет');num(total,clamp(mix*2-1,0,1)*clamp(1-t2*2,0,1),A.plural(total,'дата','даты','дат'));num(nd,clamp(t2*2-1,0,1)*pq,word);}
    c.globalAlpha=1;
    /* на одном экране номер билета стоит над указателем */
    if(one&&mix<.98){c.font='600 15px Inter';c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=ink((1-mix)*b*(1-.6*bl));c.fillText(mod(Math.round(T.p),N)+1,0,-ro-(H.pinned('q'+(S.q+1))?22:13));}
    c.restore();H.say(n);if(more)draw();
  }
  const at=(x,y)=>{const b=el.getBoundingClientRect();return [x-b.left-cx,y-b.top-cy];};
  const zone=e=>{const [x,y]=at(e.clientX,e.clientY),r=Math.hypot(x,y);if(r<rh+3)return 'hub';if(r>R+34)return '';const out=r>(r2+14+R-14)/2;
    if(S.step)return out?'n':'how';if(!S.two&&r<(ra+r2)/2)return 'n';return out?'q':'p';};
  const gear=z=>z==='q'?T:z==='p'?D:z==='how'?M:z==='n'?C||T:S.step?C||M:S.src==='q'?T:D,name=g=>g===T?'q':g===D?'p':g===M?'how':'n';
  const turned=g=>H.turned(name(g));
  const ang=(x,y)=>{const [a,b]=at(x,y);return Math.atan2(b,a);};
  Hand(host,{gear:()=>gear('hub'),down:e=>{const z=zone(e);return !z||z==='hub'&&e.pointerType==='touch'?null:gear(z);},turned,
    unit(x0,y0,x1,y1,g){const d=near(ang(x1,y1)-ang(x0,y0),TAU)/(TAU/g.n);return g===C?d:-d;},
    tap(e,g){const z=zone(e);if(z==='hub'){H.open();return;}if(!z||!g)return;const a=ang(e.clientX,e.clientY)-UP;turned(g);
      if(g===C)g.go(clamp(Math.ceil(mod(a,TAU)/(TAU/g.n)-.15)-1,0,g.n-1));else g.go(Math.round(g.p+near(a,TAU)/(TAU/g.n)));}});
  host.addEventListener('pointermove',e=>{const z=zone(e);if(z!==hov){hov=z;host.style.cursor=z==='hub'?'pointer':z?'':'default';host.classList.toggle('idle',!z);draw();}});
  host.addEventListener('pointerleave',()=>{hov='';draw();});
  host.addEventListener('pointerdown',e=>{if(zone(e)==='hub'){press=1;draw();}});for(const t of ['pointerup','pointercancel'])host.addEventListener(t,()=>{if(press){press=0;draw();}});
  const ro=new ResizeObserver(fit),dk=matchMedia('(prefers-color-scheme:dark)');fit();ro.observe(host);dk.addEventListener('change',fit);document.fonts?.ready.then(draw);sync();
  const enter=()=>{if(calm())return;born=0;if(!S.step){T.enter(20,1050);D.enter(-2,1050);}else M.enter(2,700);const my=++births;play(900,q=>{if(my===births){born=q;draw();}});};let births=0;
  /* один ход на одно свойство: новый отменяет прежний с того места, где тот был */
  const ids={},tween=(key,get,set,to,ms)=>{const a=get(),my=ids[key]=(ids[key]||0)+1;return play(ms,q=>{if(my===ids[key]){set(a+(to-a)*q);draw();}});};
  if(!host.closest('[hidden]'))enter();else born=1;
  return {q:T,p:D,how:M,enter,get shown(){return {shown,pres,away};},get n(){return C;},amount,get speed(){return S.src==='q'?Math.abs(T.v)/16:Math.abs(D.v)/5;},sync,draw,
    src(){tween('mix',()=>mix,v=>mix=v,S.src==='p'?1:0,300);},
    step(){if(!S.step){M.finish();}else M.enter(1.4,620);return tween('two',()=>two,v=>two=v,S.step?1:0,460);},
    async fire(){await play(200,q=>{ch=q;draw();});await play(140,q=>{pu=q;draw();});},
    rest(){ch=pu=0;draw();},
    /* репетиция, пока круга не видно: те же фазы появления и разряда, что будут потом, и снова покой */
    warm(){const off=()=>{cancelAnimationFrame(raf);raf=0;};for(const [b,x] of [[.3,0],[.7,.5],[1,0]]){off();born=b;ch=pu=x;paint();}off();draw();},
    async pulse(){await play(150,q=>{ch=q;draw();});play(260,q=>{ch=1-q;draw();});},
    beam(){const b=el.getBoundingClientRect(),e=S.step||S.src==='p'?r2:R;return {x:b.left+cx,y0:b.top+cy-e,y1:b.top+cy-rh};},
    flash(i){fq=i;play(900,q=>{fl=1-q;draw();});},
    drop(){dead=true;cancelAnimationFrame(raf);T.drop();D.drop();M.drop();C?.drop();ro.disconnect();dk.removeEventListener('change',fit);}};
};
window.Circle.ERA=ERA;window.Circle.HOW=HOW;
})();
