global.window={};global.document={getElementById(){}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const fs=require('fs');for(const f of ['pack','data','answers','links','core','words','smart'])eval(fs.readFileSync(`${f}.js`,'utf8'));
const A=window.APP;{const b=fs.readFileSync("words.bin");A.words.use(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}const A0=0,mode=process.argv[2];let n=0,ok=0,part=0,miss=0,wrong=0,extra=0,mk=0,non=0;const W=[],M=[];
for(let q=1;q<=54;q++){const own=A.ofQ(q);for(const s of A.sheet(q).secs)for(const x of s.items)for(const t of A.dates(x.s)){
  const L=x.links.find(l=>l[0]===t.at),truth=new Set(L?L[2]:[]),r=A.smart.find(x.s,t,{q,own});
  if(truth.size){n++;const got=r?.ids||[];const hit=got.filter(i=>truth.has(i)).length;
    if(!got.length){miss++;W.push(['MISS',q,x.s.slice(t.at,t.end),A.smart.span(x.s,t)&&x.s.slice(Math.max(0,t.at-60),t.end+70),[...truth].map(i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,60)).join(' | '),r?.make?.text]);}
    else if(hit===got.length)ok++;else if(hit)part++;else{wrong++;W.push(['WRONG',q,x.s.slice(t.at,t.end),x.s.slice(Math.max(0,t.at-60),t.end+70),[...truth].map(i=>A.byId.get(i).text.slice(0,60)).join(' | '),got.map(i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,70)).join(' | ')]);}
    /* как назвали бы событие, если бы его не было */
    const e=A.byId.get([...truth][0]);const nm=A.smart.about(x.s,t);M.push([q,x.s.slice(t.at,t.end),nm.quiet?'~':' ',nm.text,'||',nm.s,'<<',e.text]);}
  else{non++;if(r?.ids){extra++;W.push(['EXTRA',q,x.s.slice(t.at,t.end),x.s.slice(Math.max(0,t.at-60),t.end+70),'',r.ids.map(i=>A.byId.get(i).date+' '+A.byId.get(i).text.slice(0,70)).join(' | ')]);}else if(r?.make){mk++;M.push([q,x.s.slice(t.at,t.end),'N',r.make.text,'||',r.make.s,r.make.quiet?'quiet':'']);}}}}
console.log({n,ok,part,miss,wrong,non,extra,mk});
if(mode==='w')W.forEach(w=>console.log(w.join(' · ')));
if(mode==='m')M.filter((_,i)=>i%(+process.argv[3]||6)===(+process.argv[4]||0)).forEach(m=>console.log(m.join(' ')));
