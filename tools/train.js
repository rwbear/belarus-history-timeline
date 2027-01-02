/* Учит веса для app/smart.js: node tools/train.js [cv] — cv проверяет на вопросах, которых обучение не видело.
   Фразы из phrases2.json сюда не входят никогда: они нужны, чтобы честно проверить результат */
global.window={};global.document={getElementById(){}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const fs=require('fs'),P=require('path').join(__dirname,'..')+"/";for(const f of ['pack','data','answers','links','core','words','smart'])eval(fs.readFileSync(P+f+'.js','utf8'));
const A=window.APP,b=fs.readFileSync(P+'words.bin');A.words.use(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const {day,low,forms}=require('./forms.js'),all=A.events,X=[];
/* g — номер вопроса для проверки, w — вес примера, yes — какие события верны */
const add=(g,txt,t,o,yes,w)=>{const l=A.smart.pairs(txt,t,o);for(const p of l){const y=yes.has(p.e.id)?1:0;X.push({g,x:p.x,y,w:y?w*1.2:w/Math.min(3,Math.sqrt(l.length))});}};
for(let q=1;q<=54;q++){const own=A.ofQ(q);for(const s of A.sheet(q).secs)for(const x of s.items)for(const t of A.dates(x.s)){const L=x.links.find(l=>l[0]===t.at);if(L)add(q,x.s,t,{q,own,head:x.t==='h'||s.brief?'':s.title},new Set(L[2]),4);}}
for(const e of all){const q=e.q[0],own=q&&A.ofQ(q);if(!q)continue;const two=new Set(own.filter(x=>x===e||x.date.slice(0,4)===e.date.slice(0,4)&&A.smart.same(x.text,e.text)>=3).map(x=>x.id));
  for(const txt of forms(e)){const t=A.dates(txt)[0];if(!t)continue;add(q,txt,t,{q,own},two,1);
    /* самого события на ленте нет: соседи по дате — не оно */
    add(q,txt,t,{q,own:own.filter(x=>!two.has(x.id))},new Set(),1.6);}}
/* постороннее в те же даты */
const OTHER='в Минске открыли новый стадион;прошёл чемпионат по плаванию;построили мост через Сож;в Гродно открылся театр;запустили новую линию метро;вышел первый номер газеты;белорусский фильм получил приз;открыли музей народной архитектуры;прошёл фестиваль «Славянский базар»;в Бресте построили завод;сборная выиграла матч;случилось наводнение на Припяти;в Полоцке нашли древний клад;открыли университет в Барановичах;начались занятия в новой школе;завершён ремонт дворца в Несвиже;независимость признала Аргентина;подписан договор с Перу;президент посетил Монако;приехал премьер-министр Новой Зеландии;открыто посольство в Мексике;принят закон об охране животных;введены новые правила дорожного движения;прошла перепись населения;подорожал хлеб;построили ледовый дворец;парламент принял бюджет;начался суд над директором завода'.split(';');
let k=0;for(const e of all){const q=e.q[0],d=day(e.date);if(!q||!d||k++%2)continue;const s=OTHER[k%OTHER.length];for(const txt of [`${d[0]} ${d[1]} — ${s}.`,`В ${+e.date.slice(0,4)} году ${s}.`]){const t=A.dates(txt)[0];if(t)add(q,txt,t,{q,own:A.ofQ(q)},new Set(),1.8);}}
for(const [q,txt,want,o={}] of JSON.parse(fs.readFileSync(__dirname+'/phrases.json'))){const t=A.dates(txt)[o.n||0];if(t)add(q,txt,t,{q,own:A.ofQ(q)},new Set(want.split(/[|,]/)),4);}
const n=X[0].x.length,sig=z=>1/(1+Math.exp(-z));
function fit(D,it=700){const w=new Float64Array(n),m=new Float64Array(n),v=new Float64Array(n),W=D.reduce((s,d)=>s+d.w,0);
  for(let i=1;i<=it;i++){const g=new Float64Array(n);for(const d of D){let z=0;for(let j=0;j<n;j++)z+=w[j]*d.x[j];const r=(sig(z)-d.y)*d.w;for(let j=0;j<n;j++)g[j]+=r*d.x[j];}
    for(let j=0;j<n;j++){const G=g[j]/W+(j?.00012*w[j]:0);m[j]=.9*m[j]+.1*G;v[j]=.999*v[j]+.001*G*G;w[j]-=.06*(m[j]/(1-.9**i))/(Math.sqrt(v[j]/(1-.999**i))+1e-8);}}
  return [...w].map(x=>+x.toFixed(3));}
const acc=(w,D)=>{let tp=0,fp=0,fn=0;for(const d of D){const p=d.x.reduce((s,v,j)=>s+v*w[j],0)>0;if(p&&d.y)tp+=d.w;else if(p)fp+=d.w;else if(d.y)fn+=d.w;}return `точность ${(100*tp/(tp+fp)).toFixed(1)}%, полнота ${(100*tp/(tp+fn)).toFixed(1)}%`;};
console.log('пар',X.length,'верных',X.filter(d=>d.y).length);
if(process.argv[2]==='cv')for(let f=0;f<4;f++){const w=fit(X.filter(d=>d.g%4!==f),400);console.log('вопросы',f,'mod 4:',acc(w,X.filter(d=>d.g%4===f)));}
const w=fit(X);console.log('все:',acc(w,X));const F=P+'smart.js';fs.writeFileSync(F,fs.readFileSync(F,'utf8').replace(/\/\*W\*\/.*?\/\*W\*\//,`/*W*/${JSON.stringify(w)}/*W*/`));
