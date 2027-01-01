/* ---------- лист ----------
   Страница, которую можно перевернуть пальцем. Модуль ничего не знает о приложении:
     const leaf=Turn.leaf({host,page,base,t});   page — что на листе, base — что под ним
     leaf.set(t)                                 0 — лежит ровно, 1 — ушёл за левый край
     leaf.at(s,x)                                при каком t точка листа s окажется под пальцем x
     leaf.fly(to,v).then(…)                      долетает сам, подхватывая скорость пальца
     Turn.freeze(el)                             неподвижный снимок видимой части страницы
   Лист собран из узких полос, стоящих дугой: он гнётся, а не открывается, как дверь. Свободный край
   теряет чёткость, как матовое стекло, и уходит в тень. Размытие и тень нарисованы заранее,
   движутся только transform и opacity, а полёт целиком отдан браузеру — страница может быть занята */
(()=>{
const N=12,DIST=3.2,OPEN=1.7,BEND=1.5,BLUR=9;
const unit=v=>v<0?0:v>1?1:v,soft=v=>v*v*(3-2*v);
/* дуга: чем дальше от корешка, тем раньше поднимается */
function arc(t,W){
  const w=W/N,A=OPEN*t,B=BEND*Math.pow(Math.sin(Math.PI*unit(t)),.85),o=[];let x=0,z=0;
  for(let i=0;i<N;i++){const a=Math.max(0,A+B*((i+.5)/N-.5));o.push([x,z,a]);x+=w*Math.cos(a);z+=w*Math.sin(a);}
  o.push([x,z,0]);return o;
}
const see=(x,z,W)=>W/2+(x-W/2)*DIST*W/(DIST*W-z);
function spot(t,s,W){const a=arc(t,W),f=unit(s/W)*N,i=Math.min(N-1,f|0),k=f-i,p=a[i],q=a[i+1];return see(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,W);}
const pose=p=>`translate3d(${p[0].toFixed(2)}px,0,${p[1].toFixed(2)}px) rotateY(${(-p[2]).toFixed(4)}rad)`;
/* не ровно 1: на единице Safari пересобирает слой и перерисовывает его */
const veil=t=>.999*soft(unit(t/.55)),gloom=t=>1-soft(unit(t*1.05)),cast=t=>Math.sin(Math.PI*unit(t*1.1));
/* размытые буквы — это их же тени: рисуются один раз. filter Safari пересчитывает в каждом кадре.
   Сила размытия вдоль листа: у корешка чисто, дальше нарастает без ступеньки */
const haze=g=>g<=.2?0:BLUR*Math.pow((g-.2)/.8,1.25);
/* размытому не нужна полная чёткость экрана: слой рисуется мельче и растягивается */
const coarse=r=>r<.9?1:Math.min(devicePixelRatio||1,r<2?1.5:3);
const div=(c,css='')=>{const d=document.createElement('div');d.className=c;d.style.cssText=css;return d;};

/* из чего складывается размытая страница: слова и закрашенные пятна, каждое на своём месте.
   Полоса берёт только те, что на неё попадают, — иначе каждая рисовала бы всю страницу заново */
const CLEAR=/^transparent$|^rgba\(.*[,/] ?0\)$/;
function spill(pane){
  const o=pane.getBoundingClientRect(),out=[],r=document.createRange();
  /* наклонённый блок (data-tilt="градусы x y" — угол и точка вращения) измеряется ровным, а слова наклоняются по одному */
  let tilt=null;
  const put=(b,e,css)=>{
    let x=b.left-o.left,y=b.top-o.top,w=b.width;
    e.style.cssText=`position:absolute;transform:none;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;${css}`;
    if(tilt){const [a,cx,cy]=tilt,c=Math.cos(a),s=Math.sin(a),mx=x+w/2-cx,my=y+b.height/2-cy;
      e.style.transformOrigin=`${(cx-x).toFixed(1)}px ${(cy-y).toFixed(1)}px`;e.style.transform=`rotate(${a.toFixed(5)}rad)`;
      const half=(w*Math.abs(c)+b.height*Math.abs(s))/2;x=cx+mx*c-my*s-half;w=half*2;}
    out.push({x,w,e});};
  const level=[...pane.querySelectorAll('[data-tilt]')].map(e=>[e,e.style.transform]);level.forEach(([e])=>{e.style.transform='none';});
  (function go(el,alpha){
    if(el.dataset?.tilt){const [a,x,y]=el.dataset.tilt.split(' ').map(Number);tilt=[a*Math.PI/180,x,y];tree(el,alpha);tilt=null;}else tree(el,alpha);
    function tree(el,alpha){
    const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden')return;
    alpha*=+s.opacity;if(alpha<.02)return;
    const b=el.getBoundingClientRect();
    if(el.matches('.veil,.sheet-top')){const e=el.cloneNode(false);put(b,e,`width:${b.width}px;height:${b.height}px;inset-inline-end:auto;bottom:auto;z-index:0;--to:${s.getPropertyValue('--to')}`);return;}
    /* поле или картинка — целиком, с угасанием */
    if(el.matches('input,img,canvas')||el.tagName==='svg'){const e=el.cloneNode(true);e.classList.add('fading');put(b,e,`width:${b.width}px;height:${b.height}px;margin:0;--k:${alpha}`);return;}
    const c=s.backgroundColor,lit=!CLEAR.test(c),rim=parseFloat(s.borderTopWidth)+parseFloat(s.borderBottomWidth)+parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth)>0;
    if(el!==pane&&b.width&&b.height&&(lit||rim)){
      const size=`box-sizing:border-box;width:${b.width}px;height:${b.height}px;border-radius:${s.borderRadius};`;
      /* фигурное пятно тень не повторит: оно просто угасает */
      if(lit&&s.clipPath!=='none')put(b,div('fading'),`${size}background:${c};clip-path:${s.clipPath};--k:${alpha}`);
      else if(lit)put(b,div('blot'),`${size}background:${c};--ink:${c};opacity:${alpha}`);
      if(rim)put(b,div('fading'),`${size}border-style:${s.borderStyle};border-width:${s.borderWidth};border-color:${s.borderColor};--k:${alpha}`);
    }
    for(const n of el.childNodes){
      if(n.nodeType===1)go(n,alpha);
      else if(n.nodeType===3&&n.data.trim())for(const m of n.data.matchAll(/[^\s\u2013-]+[\u2013-]*|[\u2013-]+/g)){
        r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const q=r.getClientRects()[0];if(!q||q.bottom<o.top||q.top>o.top+innerHeight)continue;
        const e=div('word');e.textContent=m[0];
        put(q,e,`font:${s.fontStyle} ${s.fontWeight} ${s.fontSize}/${q.height}px ${s.fontFamily};letter-spacing:${s.letterSpacing};font-variant-numeric:${s.fontVariantNumeric};font-feature-settings:${s.fontFeatureSettings};text-transform:${s.textTransform};--ink:${CLEAR.test(s.color)?s.getPropertyValue('--ink'):s.color};opacity:${alpha}`);
      }
    }
    }
  })(pane,1);
  level.forEach(([e,t])=>{e.style.transform=t;});
  return out;
}

function leaf({host,page,base=null,t=0,below=null}){
  const W=innerWidth,w=W/N,box=div('leaf'),slats=[],todo=[];let now=t,ink=[];
  const floor=div('leaf-base'),dim=div('leaf-dim'),edge=div('leaf-cast');
  if(base){floor.append(base);box.append(floor);}box.append(dim,edge);
  for(let i=0;i<N;i++){
    const g0=i/N,g1=(i+1)/N,s=div('slat',`width:${w+(i<N-1?.8:0)}px`);
    const pane=r=>{const p=div('pane',`left:${-i*w}px;width:${W}px`);
      if(r){p.style.setProperty('--r',(r*2).toFixed(1)+'px');p.style.setProperty('--f',Math.max(0,1-r/6).toFixed(2));const a=i*w-r*2.5,b=i*w+w+r*2.5;for(const o of ink)if(o.x<b&&o.x+o.w>a)p.append(o.e.cloneNode(true));}
      else p.append(page.cloneNode(true));return p;};
    s.append(pane(0));
    const tone=div('tone',`--a:${Math.pow(g0,1.5).toFixed(3)};--b:${Math.pow(g1,1.5).toFixed(3)}`);s.append(tone);
    if(i===N-1)s.append(div('tone rim'));
    box.append(s);slats.push({s,tone,rim:i===N-1?s.lastChild:null});
    /* размытие растёт непрерывно: внутри полосы одна его сила плавно переходит в следующую.
       В первый миг оно ещё невидимо, поэтому достраивается в следующих кадрах, от свободного края к корешку */
    const r0=haze(g0),r1=haze(g1);
    if(r1)todo.unshift(()=>{const k=coarse(r0||r1*.5),f=div('frost',`width:${100/k}%;height:${100/k}%;transform:scale(${k})`),full=div('full-size',`width:${k*100}%;height:${k*100}%;transform:scale(${1/k})`),more=div('more');
      if(r0>4)full.append(pane((r0+r1)/2));else{more.append(pane(r1));if(r0)full.append(pane(r0));full.append(more);}
      f.append(full);f.style.opacity=veil(now);tone.before(f);fade.push(f);fl?.join(f);});
  }
  host.insertBefore(box,below);ink=spill(box.querySelector('.pane'));
  let fl=null,dead=false;
  const fade=slats.flatMap(o=>[o.tone,o.rim]).filter(Boolean);
  const grow=()=>{if(dead)return;todo.splice(0,1).forEach(f=>f());if(todo.length)requestAnimationFrame(grow);};
  const edgeAt=t=>`translateX(${spot(t,W,W).toFixed(1)}px)`;
  const me={
    box,
    get t(){return fl?fl.at(performance.now()-fl.t0):now;},
    set(t){now=unit(t);const a=arc(now,W),v=veil(now);slats.forEach((o,i)=>{o.s.style.transform=pose(a[i]);});fade.forEach(e=>{e.style.opacity=v;});
      dim.style.opacity=gloom(now);edge.style.opacity=cast(now);edge.style.transform=edgeAt(now);},
    at(s,x){let a=0,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;if(spot(m,s,W)>x)a=m;else b=m;}return (a+b)/2;},
    /* нижняя страница стала настоящей: снимок больше не нужен */
    bare(){floor.remove();},
    under(el){floor.replaceChildren(el);if(!floor.parentNode)box.prepend(floor);},
    /* пружина без отскока; весь путь считается сразу и отдаётся браузеру готовым */
    fly(to,v=0){
      const k=.0125,dt=1000/60,path=[now];let p=now,u=v;
      for(let i=0;i<70;i++){for(let j=0;j<4;j++){const h=dt/4;u+=(-k*k*(p-to)-2*k*u)*h;p+=u*h;}
        p=unit(p);path.push(p);if(Math.abs(p-to)<.0015||(to===1&&spot(p,W,W)<-W*.06))break;}
      if(to===0)path.push(0);
      const T=(path.length-1)*dt,o={duration:T,easing:'linear',fill:'forwards'},arcs=path.map(t=>arc(t,W)),run=[];
      slats.forEach((x,i)=>run.push(x.s.animate(arcs.map(a=>({transform:pose(a[i])})),o)));
      const dims=path.map(t=>({opacity:veil(t)}));fade.forEach(e=>run.push(e.animate(dims,o)));
      run.push(dim.animate(path.map(t=>({opacity:gloom(t)})),o),edge.animate(path.map(t=>({opacity:cast(t),transform:edgeAt(t)})),o));
      /* размытие, достроенное уже в полёте, подхватывает общий ход */
      const join=e=>{const a=e.animate(dims,o);if(run[0].startTime!==null)a.startTime=run[0].startTime;};
      const f=fl={join,t0:performance.now(),at:ms=>{const q=unit(ms/T)*(path.length-1),i=Math.min(path.length-2,q|0);return path[i]+(path[i+1]-path[i])*(q-i);}};
      return new Promise(ok=>{run[0].onfinish=()=>ok(fl===f);me.end=()=>ok(true);});
    },
    end(){},
    remove(){if(dead)return;dead=true;box.remove();}
  };
  me.set(t);let wait=4;const rest=()=>wait--?requestAnimationFrame(rest):grow();rest();return me;
}

/* снимок страницы: только то, что видно, и каждый блок стоит ровно там, где стоял.
   Поэтому его можно показать двенадцать раз, и это дёшево */
const BRANCH='section,article,ul,.page-in,.ans,#body,.full,.short,[data-text],.test,.strip,.strip-scroll,.strip-track,[data-branch]';
function pin(d,r,o){d.removeAttribute('hidden');d.style.cssText+=`;position:absolute;left:${r.left-o.left}px;top:${r.top-o.top}px;width:${r.width}px;height:${r.height}px;margin:0;right:auto;bottom:auto;translate:none;transform:none;transition:none`;}
function walk(src,dst,o,H){
  for(const e of src.children){
    const r=e.getBoundingClientRect();if(!r.height||!r.width&&e.tagName!=='I'||r.bottom<-30||r.top>H+30||r.right<-30||r.left>innerWidth+30)continue;
    if(e.matches('.fold')&&!e.matches('.open,.open>*'))continue;
    const twig=!e.matches(BRANCH),c=e.cloneNode(twig);
    if(twig){
      /* значения полей и свёрнутые части копия сама не переносит */
      const a=[...e.querySelectorAll('input')],b=c.querySelectorAll('input');a.forEach((x,i)=>b[i].setAttribute('value',x.value));
      c.querySelectorAll('.fold:not(.open)').forEach(f=>{if(!f.parentElement.classList.contains('open'))f.replaceChildren();});
    }
    pin(c,r,o);dst.append(c);if(!twig)walk(e,c,r,H);
  }
}
function sheet(el){const s=el.cloneNode(false);s.removeAttribute('id');s.removeAttribute('hidden');s.removeAttribute('style');s.classList.add('sheet');s.style.height=innerHeight+'px';return s;}
function tidy(s){s.querySelectorAll('.veil>i').forEach(i=>i.remove());s.querySelectorAll('[id]').forEach(e=>{if(e.id!=='mode')e.removeAttribute('id');});return s;}
function freeze(el,shift=0){const s=sheet(el),o={left:0,top:shift};walk(el,s,o,innerHeight+shift);return tidy(s);}

window.Turn={leaf,freeze,sheet,tidy,spot};
})();
