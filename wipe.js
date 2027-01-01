/* ---------- волна ----------
   Мягкая полоса, которая проходит по экрану: передний край размывает и стирает одну страницу,
   задний открывает другую. Модуль ничего не знает о приложении:
     const w=Wipe.start(d)      d=1 — слева направо, d=-1 — справа налево
     w.set(q)                   0 — волны ещё нет, 1 — экран закрыт целиком; так её ведёт палец
     w.cover(v)                 дойти до конца самой, подхватив скорость пальца (px/мс)
     w.done                     обещание: экран закрыт, страницу можно менять
     w.reveal()                 пройти дальше и открыть новую страницу
     w.back()                   палец передумал — волна уходит туда, откуда пришла
     w.rush()                   закрыть экран немедленно
   Двигается один слой и только через transform; размытие живёт лишь на двух узких краях */
(()=>{
const host=document.getElementById('wipes');
/* у самой середины край уже непрозрачен, поэтому экран закрыт чуть раньше, чем полоса дойдёт до конца */
const FULL=.96;
const edge=()=>Math.round(Math.min(300,innerWidth*.62));
function start(d){
  const W=innerWidth,E=edge(),el=document.createElement('div');el.className='wipe';
  el.style.cssText=`width:${W+2*E}px;--e:${E}px`;el.innerHTML='<s><i></i><i></i><i></i></s><b></b><s><i></i><i></i><i></i></s>';host.append(el);
  /* q: 0 — перед экраном, 1 — закрывает его, 2 — позади */
  const at=q=>`translate3d(${(d<0?W-q*(W+E):-(W+2*E)+q*(W+E)).toFixed(1)}px,0,0)`;
  let q=0,an=null,covered=false,ok;const done=new Promise(f=>ok=f);
  /* размывает всегда только тот край, который на экране */
  const [lead,tail]=d<0?[el.firstChild,el.lastChild]:[el.lastChild,el.firstChild];tail.hidden=true;
  const gone=()=>el.remove();
  const now=()=>{const x=new DOMMatrix(getComputedStyle(el).transform).e;return d<0?(W-x)/(W+E):(x+W+2*E)/(W+E);};
  const run=(to,ms,ease,end)=>{const from=an?now():q;an?.cancel();q=to;el.style.transform=at(to);const a=an=el.animate([{transform:at(from)},{transform:at(to)}],{duration:ms,easing:ease});a.onfinish=()=>{if(an===a){an=null;end();}};};
  const shut=()=>{if(covered)return;covered=true;an?.cancel();an=null;q=1;el.style.transform=at(1);lead.hidden=true;tail.hidden=false;ok();};
  el.style.transform=at(0);
  return {
    done,
    set(x){q=x;el.style.transform=at(x);},
    cover(v=0){const px=(FULL-q)*(W+E);run(FULL,Math.max(90,Math.min(260,px/Math.max(1.7,v))),'cubic-bezier(.3,.3,.7,.9)',shut);},
    rush:shut,drop:gone,
    /* один кадр на то, чтобы новая страница успела нарисоваться под закрытым экраном */
    reveal(){shut();requestAnimationFrame(()=>requestAnimationFrame(()=>{q=2-FULL;run(2,620,'cubic-bezier(.16,.5,.3,1)',gone);}));},
    back(){run(0,Math.max(140,q*420),'cubic-bezier(.3,.6,.3,1)',gone);}
  };
}
/* репетиция: волна на два кадра встаёт у самого края, где она ещё полностью прозрачна */
const warm=()=>{const w=start(1);w.set(.002);requestAnimationFrame(()=>requestAnimationFrame(()=>w.drop()));};
window.Wipe={start,warm};
})();
