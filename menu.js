/* ---------- три линии ----------
   Кнопка в правом верхнем углу. Линии не сменяются крестиком: они растягиваются и становятся строками */
(()=>{
const A=window.APP,C=window.C,top=document.querySelector('.top');
const btn=document.createElement('button');btn.type='button';btn.className='menu';btn.setAttribute('aria-label','Настройки');btn.setAttribute('aria-expanded','false');btn.innerHTML='<i></i><i></i><i></i>';top.append(btn);
const veil=document.createElement('div');veil.className='mveil';veil.hidden=true;
const pan=document.createElement('div');pan.className='panel';pan.hidden=true;
pan.innerHTML=['<button type="button" data-a="in"><span>Войти через Google</span></button>','<button type="button" data-a="wipe"><span>Начать заново</span></button>'].map(s=>`<div>${s}</div>`).join('');
document.body.append(veil,pan);
let on=false,step=0;
/* широкий экран: три линии поворачиваются на 90°, затем расходятся по шапке, и строки выезжают из них. Узкий: линии ложатся между строками */
const ends=()=>{const o=btn.getBoundingClientRect(),r=[...pan.children].map(x=>x.getBoundingClientRect());
  return [...btn.children].map((b,k)=>{const cx=o.left+b.offsetLeft+b.offsetWidth/2,cy=o.top+b.offsetTop+b.offsetHeight/2,mid=o.top+o.height/2,len=b.offsetWidth,q=r[k]||r.at(-1);
    return A.wide.matches?[`translate(${(k-1)*7}px,${mid-cy}px) rotate(90deg)`,`translate(${(r[k]?q.left:q.right)-cx}px,${mid-cy}px) rotate(90deg) scale(${30/len},.66)`]:['',`translate(${q.left+q.width/2-cx}px,${(r[k]?q.top:q.bottom)-cy}px) scale(${q.width/len},.66)`];});};
const lay=(n,ms,ease)=>{const p=ends();[...btn.children].forEach((b,k)=>{b.style.transitionDuration=ms+'ms';b.style.transitionTimingFunction=ease;b.style.transitionDelay=A.wide.matches?'0ms':(on?k:2-k)*35+'ms';b.style.transform=n<0?'':p[k][n];});};
const SLOW='cubic-bezier(.22,1,.36,1)',TURN='cubic-bezier(.4,0,.2,1)';
function toggle(v=!on){
  if(v===on)return;on=v;clearTimeout(step);btn.setAttribute('aria-expanded',on);const rows=[...pan.children],wide=A.wide.matches;
  if(on){C.closeSet?.();C.leave?.();who(true);veil.hidden=pan.hidden=false;void pan.offsetWidth;}
  veil.classList.toggle('on',on);btn.classList.toggle('on',on);
  rows.forEach((r,k)=>{r.style.transitionDelay=on&&!wide?120+k*45+'ms':'';r.firstChild.style.setProperty('--w',(rows.length-1-k)*40+'ms');});
  if(!wide){pan.classList.toggle('on',on);lay(on?1:-1,460,SLOW);}
  else if(on){lay(0,210,TURN);step=setTimeout(()=>{lay(1,520,SLOW);pan.classList.add('on');},200);}
  else{pan.classList.remove('on');lay(0,300,TURN);step=setTimeout(()=>lay(-1,240,TURN),280);}
  if(!on)setTimeout(()=>{if(!on)veil.hidden=pan.hidden=true;},560);
}
const say=(s,t)=>{A.say(s,t);if(A.wide.matches)requestAnimationFrame(()=>on&&lay(1,420,SLOW));};
btn.onclick=()=>toggle();veil.onclick=()=>toggle(false);A.wide.addEventListener('change',()=>{on=true;toggle(false);});
addEventListener('pointerdown',e=>{if(on&&A.wide.matches&&!e.target.closest('.panel button,.menu'))toggle(false);},true);
addEventListener('keydown',e=>{if(on&&e.key==='Escape'){e.stopImmediatePropagation();toggle(false);}},true);addEventListener('hashchange',()=>toggle(false));
/* вход нужен только для того, чтобы отметки и правки были на всех устройствах: без него всё работает так же */
const acc=pan.querySelector('[data-a=in]'),wipe=pan.querySelector('[data-a=wipe]');let sure=0;
const SIGN='Войти через Google',WIPE='Начать заново';
function who(now){const c=A.cloud,t=c?.user?c.user.email||c.user.name:SIGN;c?.user?acc.dataset.sub='Выйти':delete acc.dataset.sub;now?acc.firstChild.textContent=t:say(acc.firstChild,t);}
A.menu={who,note(t){say(acc.firstChild,t);setTimeout(()=>who(),3200);}};
const calm=()=>{clearTimeout(sure);sure=0;};
pan.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b===acc){calm();A.cloud?.user?A.cloud.out():A.cloud?.in();}
  else if(!sure){say(wipe.firstChild,'Стереть отметки?');sure=setTimeout(()=>{sure=0;say(wipe.firstChild,WIPE);},3000);}
  else{calm();A.mem.wipe();toggle(false);setTimeout(()=>{wipe.firstChild.textContent=WIPE;},560);}};
who(true);
/* первое открытие ничем не отличается от следующих: слои меню собраны и один раз нарисованы заранее */
const warm=()=>{if(on)return;veil.hidden=pan.hidden=false;let n=3;requestAnimationFrame(function f(){if(on)return;if(--n)requestAnimationFrame(f);else veil.hidden=pan.hidden=true;});};
setTimeout(()=>(window.requestIdleCallback||setTimeout)(warm),1800);
btn.addEventListener('pointerenter',()=>A.cloud?.ready());btn.addEventListener('pointerdown',()=>A.cloud?.ready());
})();
