/* Проверка связей: node tools/links.js [w]  — w печатает ошибки.
   links  — как связь находится в готовых ответах (против links.js)
   write  — каждое событие ленты, записанное несколькими способами, должно найтись
   other  — то же, но самого события на ленте нет: ни к чему чужому прилипнуть не должно
   human  — живые фразы из tools/phrases.json */
global.window={};global.document={getElementById(){}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const fs=require('fs'),path=require('path').join(__dirname,'..');for(const f of ['pack','data','answers','links','core',...(fs.existsSync(`${path}/words.js`)?['words']:[]),'smart'])eval(fs.readFileSync(`${path}/${f}.js`,'utf8'));
const A=window.APP;if(A.words){const b=fs.readFileSync(`${path}/words.bin`);A.words.use(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}
const show=process.argv[2],{forms}=require('./forms.js');
const all=A.events,res={write:[0,0],other:[0,0]},bad=[];
res.links=[0,0];res.extra=[0,0];
for(let q=1;q<=54;q++){const own=A.ofQ(q);for(const s of A.sheet(q).secs)s.items.forEach((x,xi)=>{for(const t of A.dates(x.s)){const L=x.links.find(l=>l[0]===t.at),r=A.smart.find(x.s,t,{q,own,head:x.t==='h'||s.brief?'':s.title,prev:x.t==='li'||!xi?'':''});
  const nm=i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,70),c=x.s.slice(Math.max(0,t.at-50),t.end+70);
  if(L){res.links[1]++;const hit=r?.ids?.filter(i=>L[2].includes(i)).length;if(hit&&hit===r.ids.length)res.links[0]++;else bad.push(['LINKS',q,x.s.slice(t.at,t.end),c,'ждали',L[2].map(nm).join(' | '),'→',r?.ids?.map(nm).join(' | ')||r?.make?.text||'—'].join(' · '));}
  else{res.extra[1]++;if(!r?.ids)res.extra[0]++;else bad.push(['EXTRA',q,x.s.slice(t.at,t.end),c,'→',r.ids.map(nm).join(' | ')].join(' · '));}}});}
for(const e of all){const q=e.q[0];if(!q)continue;forms(e).forEach((txt,f)=>{const T=A.dates(txt),t=T[0];if(!t)return;
  const own=A.ofQ(q),r=A.smart.find(txt,t,{q,own});res.write[1]++;
  if(r?.ids?.includes(e.id)&&r.ids.length<3)res.write[0]++;else bad.push(['WRITE'+f,q,txt,'→',r?.ids?r.ids.map(i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,70)).join(' | '):r?.make?'новое: '+r.make.text:'—'].join(' · '));
  /* самого события и его двойников в других вопросах нет */
  A.events=all.filter(x=>x!==e&&!(x.date.slice(0,4)===e.date.slice(0,4)&&A.smart.same(x.text,e.text)>=3));const o=A.smart.find(txt,t,{q,own:own.filter(x=>A.events.includes(x))});A.events=all;
  res.other[1]++;if(!o?.ids)res.other[0]++;else bad.push(['OTHER'+f,q,txt,'→',o.ids.map(i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,70)).join(' | ')].join(' · '));});}
for(const [nm,fl] of [['human','phrases'],['fresh','phrases2']]){const H=`${__dirname}/${fl}.json`;res[nm]=[0,0];for(const [q,txt,want,o={}] of JSON.parse(fs.readFileSync(H))){const t=A.dates(txt)[o.n||0],r=t&&A.smart.find(txt,t,{q,own:A.ofQ(q),...o});res[nm][1]++;
  const got=!t?'нет даты':r?.ids?r.ids.join():r?.make?'new':'—',good=want.split('|').includes(got)||r?.ids&&want.split('|').some(w=>w.split(',').every(i=>r.ids.includes(i)))&&r.ids.length<=want.split('|')[0].split(',').length+1;
  if(good)res[nm][0]++;else bad.push([nm.toUpperCase(),q,txt,'ждали',want,'→',got,r?.make?.text||''].join(' · '));}}
for(const k in res)console.log(k.padEnd(6),res[k].join(' / '),(100*res[k][0]/res[k][1]).toFixed(1)+'%');
if(show)bad.filter(b=>show==='w'||b.startsWith(show)).forEach(b=>console.log(b.slice(0,420)));
