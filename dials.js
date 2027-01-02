/* ---------- внутренние круги колеса ----------
   Рисунок — список колец снаружи внутрь: {m,a,b,svg}
     m    сколько шагов темы проходит кольцо за один шаг обода; минус — навстречу
     a,b  внешний и внутренний радиус: за эту полосу кольцо можно взять
     spokes  [сколько, от, до] — спицы кольца, если они есть
   m=54/n: за одну тему кольцо сдвигается ровно на один из n своих пазов, поэтому на каждой теме пазы стоят в ряд.
   Рисунок только из тонких линий, весь свет остаётся на названиях */
(()=>{
const RAD=Math.PI/180,TAU=Math.PI*2,P=(r,a)=>`${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}`;
const ring=(r,c='')=>`<circle r="${r}" class="${c}"/>`;
const path=(d,c='')=>`<path d="${d}" class="${c}"/>`;
const arc=(r,a,b)=>`M${P(r,a)}A${r} ${r} 0 0 1 ${P(r,b)}`;
const ticks=(n,f,skip=0)=>{let d='';for(let k=0;k<n;k++){if(skip&&k%skip===0)continue;const [x,y]=f(k);d+=`M${P(x,k*TAU/n)}L${P(y,k*TAU/n)}`;}return d;};
/* паз: короткая выемка с острым дном, открыта на кромку */
const slots=(n,r,len=10,w=5)=>{let d='';for(let k=0;k<n;k++){const a=k*TAU/n,h=w/2/r;d+=`M${P(r,a-h)}L${P(r-len,a-h)}L${P(r-len-w*.6,a)}L${P(r-len,a+h)}L${P(r,a+h)}`;}return d;};
/* имена разделов вдоль дуги. Это кольцо всегда идёт вместе с ободом: имя стоит напротив своих номеров */
function names({groups,PITCH,id},q){let s='';groups.forEach((g,k)=>{const n=g.to-g.from+1,m=Math.max(1,Math.round(n/6));
  for(let j=0;j<m;j++){const a=(g.from-.5+n*(j+.5)/m)*PITCH*RAD,d=.36,i=`${id}g${k}_${j}`;s+=`<path id="${i}" d="${arc(q,a-d,a+d)}" stroke="none"/><text data-g="${k}" data-at="${g.from-.5+n*(j+.5)/m}"><textPath href="#${i}" startOffset="50%" text-anchor="middle">${g.name}</textPath></text>`;}});return s;}
const edges=({groups,PITCH},f)=>groups.map(g=>f((g.from-.5)*PITCH*RAD)).join('');

/* разделы идут с номерами, весь внутренний диск — навстречу */
function rings(z){
  const o=z.r-14,i=o-34,b=i-52,c=b-96;
  return [
    {m:1,a:o,b:i,svg:ring(o)+ring(i)+path(ticks(z.groups.at(-1).to+1,()=>[o,o-4]),'fine')+edges(z,a=>path(`M${P(i,a)}L${P(o,a)}`)+`<circle class="full" r="2.5" cx="${o*Math.cos(a)}" cy="${o*Math.sin(a)}"/>`)+names(z,(o+i)/2-4)},
    {m:-1.5,a:b,b:60,spokes:[6,68,c-14],svg:ring(b)+ring(b-6,'fine')+path(slots(36,b,9))+[24,42,60].map(q=>ring(b-q,'dots')).join('')+ring(c,'fine')+path(ticks(36,()=>[c+5,c]),'fine')+ring(c-14)+path(ticks(6,()=>[c-14,68]),'fine')},
  ];
}
/* край кольца разделов для телефона. Крупный слой с полным кругом там слишком дорог, поэтому рисуется только видимая дуга */
function edge({r,PITCH,groups,span}){
  const o=r-8,i=o-26,A=span*RAD,line=q=>path(arc(q,-A,A));let dash='';
  for(let k=-Math.ceil(span/PITCH);k<=span/PITCH;k++)dash+=`M${P(o,k*PITCH*RAD)}L${P(o-4,k*PITCH*RAD)}`;
  const tags=[];groups.forEach((g,k)=>{const c=g.to-g.from+1,q=Math.max(1,Math.round(c/3.4));
    tags.push({at:g.from-.5,q:i,g:k});for(let j=0;j<q;j++)tags.push({at:g.from-.5+c*(j+.5)/q,q:(o+i)/2-.5,g:k,name:g.name});});
  return {a:o,b:i,still:line(o)+line(i),rim:path(dash,'fine'),tags};
}
window.DIALS={rings,edge};
})();
