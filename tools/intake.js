/* Проверка разбора чужого текста: готовые ответы превращаются в обычный текст и собираются заново. node tools/intake.js [w] */
global.window={};global.document={getElementById(){}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const fs=require('fs');for(const f of ['pack','data','answers','links','core','words','smart','intake'])eval(fs.readFileSync(`${__dirname}/../${f}.js`,'utf8'));
const A=window.APP;let src='',heads=0,dates=0;
for(let q=1;q<=54;q++){src+=`${q}. ${A.questions[q-1]}\n\n`;for(const s of A.sheet(q).secs)for(const x of s.items){if(x.t==='h'){heads++;src+=`\n${x.s}\n`;}else{dates+=A.dates(x.s).length;src+=(x.t==='p'?'':'- ')+x.s+'\n';}}src+='\n';}
const t0=Date.now(),r=A.intake(src),ms=Date.now()-t0;
let rh=0;for(const q in r.answers)rh+=(r.answers[q].match(/^## /gm)||[]).length;
console.log('вопросы',r.questions.length,'/ 54, совпали названия',r.questions.filter((t,i)=>t===A.questions[i].trim()).length);
console.log('разделы',rh,'/',heads);console.log('даты с событием',Object.values(r.links).flat().filter(l=>l.length).length,'/',dates,'· неясных',r.odd.length);
console.log('событий',r.events.length,'(в приложении',A.events.length+')','·',ms,'мс');
const near=r.events.filter(e=>A.events.some(x=>x.date.startsWith(e.date)||e.date.startsWith(x.date))).length;console.log('дата есть в приложении',near);
if(process.argv[2])for(const e of r.events.filter((_,i)=>i%19===0))console.log('  ',e.date.padEnd(11),e.s,'||',e.text);
if(process.argv[2]==='h'){const S=new Set(Object.values(r.answers).join('\n').split('\n').filter(l=>l.startsWith('## ')).map(l=>l.slice(3)));for(let q=1;q<=54;q++)for(const s of A.sheet(q).secs)for(const x of s.items)if(x.t==='h'&&!S.has(x.s))console.log(q,x.s);}
