/* ---------- даты вопроса на ленте внизу ----------
   Одна дата — один узел. Если в этот день случилось несколько событий, точка вытянута вдоль линии; по нажатию
   узел раздвигает соседей и точка расходится на столько точек, сколько событий, каждая со своей подписью.
   Тот же вид и то же движение у чтения (study.js) и у правки (edit.js).
     A.beads.html(n,i,last)        разметка узла
     A.beads.fill(li,n)            привести узел на экране к данным n
     A.beads.open(tr,li,evs)       раскрыть узел li (null — закрыть все); evs — какие события в нём выбраны
     A.beads.glide(tr,f,{wait,by}) выполнить f, а всё, что от этого сдвинулось, доведёт до нового места
     A.beads.sink(li)              узел уходит в линию
     A.beads.center(li,now)        поставить узел в середину
     A.beads.dot(li,id)            точка события */
(()=>{
const A=window.APP,{esc,tiny,wide,calm}=A,name=e=>e.s||e.text,T=520;
const also=(e,k)=>`<button type="button" class="also" tabindex="-1" data-ev="${esc(e.id)}" style="--k:${k}"><span>${esc(name(e))}</span></button><i class="also" style="--k:${k}"></i>`;
const html=(n,i,last)=>{const c=n.events.length;return `<li class="${i%2?'down':'up'}${c>1?' many':''}${last?' end':''}"${c>1?` style="--c:${Math.min(c,5)-1};--m:${c-1}"`:''}><button type="button" aria-pressed="false" data-n="${n.i??''}" data-ev="${esc(n.events[0].id)}"><b>${tiny(n.date)}</b><span>${esc(name(n.events[0]))}</span></button><i></i>${n.events.slice(1).map((e,k)=>also(e,k+1)).join('')}</li>`;};
const parts=li=>[...li.querySelectorAll('button.also:not(.gone)')];
const make=()=>{const li=document.createElement('li');li.innerHTML='<button type="button" aria-pressed="false"><b></b><span></span></button><i></i>';return li;};
function fill(li,n){
  const es=n.events,c=es.length,b=li.querySelector('b'),s=li.querySelector('span'),d=tiny(n.date),t=name(es[0]);
  if(b.textContent!==d)b.textContent=d;if(s.textContent!==t)s.textContent?A.say(s,t):s.textContent=t;
  li.firstChild.dataset.ev=es[0].id;const have=new Map(parts(li).map(x=>[x.dataset.ev,x]));let fresh=false;
  es.slice(1).forEach((e,k)=>{let x=have.get(e.id);have.delete(e.id);
    if(!x){const h=document.createElement('div');h.innerHTML=also(e,k+1);x=h.firstChild;li.append(...h.childNodes);fresh=true;}
    else{const s=x.firstChild;if(s.textContent!==name(e))A.say(s,name(e));x.style.setProperty('--k',k+1);x.nextSibling.style.setProperty('--k',k+1);}});
  for(const x of have.values()){const i=x.nextSibling;x.classList.add('gone');i.classList.add('gone');setTimeout(()=>{x.remove();i.remove();},calm.matches?0:420);}
  if(c>1){li.style.setProperty('--c',Math.min(c,5)-1);li.style.setProperty('--m',c-1);}
  li.classList.toggle('many',c>1);if(c<2)li.classList.remove('open');
  if(fresh)void li.offsetWidth;
}
const dot=(li,id)=>{const x=parts(li).find(x=>x.dataset.ev===id);return x?x.nextSibling:li.querySelector('i');};
/* положение узлов до и после, остальное — одно движение. Начатое раньше подхватывается с того места, где его застали */
function glide(tr,change,{wait=0,by=null}={}){
  const old=new Map();if(!calm.matches)for(const x of tr.children){const r=x.getBoundingClientRect();old.set(x,[r.left,x.classList.contains('up'),x.firstChild.getBoundingClientRect().top]);}
  change();if(calm.matches)return;
  const list=[...tr.children].filter(x=>!x.classList.contains('bye')),j=by===null?0:by;
  for(const x of tr.querySelectorAll('.bye')){const o=old.get(x);if(o){const d=o[0]-x.getBoundingClientRect().left;if(Math.abs(d)>.5)x.style.left=parseFloat(x.style.left)+d+'px';}}
  for(const x of list)x.getAnimations().forEach(a=>a.id==='glide'&&a.cancel());
  const now=list.map(x=>[x.getBoundingClientRect().left,x.firstChild.getBoundingClientRect().top]);
  list.forEach((x,i)=>{const o=old.get(x);if(!o)return;const [r,y]=now[i],d=o[0]-r;if(Math.min(r,o[0])>innerWidth+200||Math.max(r,o[0])<-400)return;
    if(Math.abs(d)>.5)x.animate([{transform:`translateX(${d}px)`},{transform:'none'}],{duration:T,delay:wait,easing:A.EASE,fill:'backwards',id:'glide'}).id='glide';
    /* сторона сменилась: подпись уходит в линию и вырастает с другой стороны, волной от места правки */
    if(o[1]!==x.classList.contains('up')&&wide.matches){const s=o[1]?1:-1,z=o[2]-y;
      x.firstChild.animate([{opacity:1,transform:`translateY(${z}px)`,easing:'cubic-bezier(.5,0,.8,.5)'},{opacity:0,transform:`translateY(${z+s*14}px)`,offset:.36,easing:'step-end'},{opacity:0,transform:`translateY(${-s*14}px)`,offset:.37,easing:A.EASE},{opacity:1,transform:'none'}],{duration:T+80,delay:wait+Math.min(220,Math.abs(i-j)*26),fill:'backwards'});}
  });
}
function sink(li){
  const l=li.offsetLeft,w=li.offsetWidth,up=li.classList.contains('up')&&wide.matches;li.classList.add('bye');li.classList.remove('end');li.style.position='absolute';Object.assign(li.style,{left:l+'px',top:'0',width:w+'px',height:'100%'});li.style.pointerEvents='none';
  if(calm.matches){li.remove();return;}
  const o={fill:'forwards'};
  for(const b of li.querySelectorAll('button'))b.animate([{},{opacity:0,translate:`0 ${up?14:-14}px`}],{...o,duration:220,easing:'cubic-bezier(.5,0,.8,.5)'});
  const ds=[...li.querySelectorAll('i')].map(i=>i.animate([{},{scale:1.5,background:'var(--t)',offset:.4},{scale:0,background:'var(--t)'}],{...o,duration:440,easing:'cubic-bezier(.4,0,.3,1)'}));
  ds[0].onfinish=()=>li.remove();
}
function open(tr,li,evs=[]){
  const many=li?.classList.contains('many')?li:null,was=[...tr.querySelectorAll('li.open')];
  for(const x of tr.querySelectorAll('.me'))x.classList.remove('me');
  const pick=()=>{if(!many)return;const all=[many.firstChild,...parts(many)],on=all.filter(b=>evs.includes(b.dataset.ev));(on.length?on:all).forEach(b=>b.classList.add('me'));};
  if(was.length===(many?1:0)&&was[0]===(many||undefined)){pick();return;}
  glide(tr,()=>{was.forEach(x=>{if(x!==many){x.classList.remove('open');parts(x).forEach(b=>b.tabIndex=-1);}});
    if(many){many.classList.add('open');parts(many).forEach(b=>b.tabIndex=0);}tr.style.setProperty('--x',many?many.style.getPropertyValue('--m'):0);pick();});
}
function center(li,now){const sc=li.closest('.strip-scroll'),open=li.classList.contains('open'),me=open?[...li.querySelectorAll('.me')]:[];A.ans?.roll.stop();
  /* раскрытый узел: выбрано одно событие — в середину встаёт оно, выбраны все — узел целиком, сколько поместится */
  const w=parseFloat(getComputedStyle(li.parentElement).getPropertyValue('--w'))||148,k=me.length===1?+me[0].style.getPropertyValue('--k')||0:-1;
  const d=!open?0:k>=0?k*w:Math.max(0,Math.min(sc.clientWidth-120,li.offsetWidth-60)/2-30);
  sc.scrollTo({left:li.offsetLeft-sc.clientWidth/2+60+d,behavior:now||calm.matches?'auto':'smooth'});}
A.beads={html,make,fill,dot,glide,sink,open,center};
})();
