/* ---------- чужой материал ----------
   Превращает обычный текст в предмет того же вида, что pack.js, data.js, answers.js и links.js: дальше приложение
   работает с ним как со своим. Ничего не сочиняет: всё, что получилось, стоит в исходном тексте.
     A.intake(text) → {questions:[…], answers:{1:'## …'}, events:[{id,date,text,s,q}], links:{1:[[id]…]}, odd:[…]}
     odd — места, где нужен человек: дата есть, а что произошло, из фразы не ясно
   Пока не подключён: экран загрузки ещё не выбран */
(()=>{
const A=window.APP,S=A.smart;
const Q=/^\s*(?:#\s+|(?:вопрос|билет|тема)\s*(?:№\s*)?(\d{1,3})\s*[.:)—–-]?\s*|(\d{1,3})\s*[.)]\s+)(.+)$/i,H=/^\s*#{2,}\s+(.+)$/,LI=/^\s*[-–—•*]\s+/;
/* номера идут подряд с единицы — это вопросы, а не список внутри ответа */
function split(lines){
  const out=[];let want=1;
  for(const l of lines){const m=l.match(Q),n=m&&+(m[1]||m[2]||0),word=m&&/^\s*(?:вопрос|билет|тема|#)/i.test(l);
    if(m&&(word||n===want&&m[3].length<260&&!A.dates(l.slice(0,l.length-m[3].length+12)).length)){out.push({title:m[3].trim(),lines:[]});want=(n||want)+1;continue;}
    if(!out.length){if(!l.trim())continue;out.push({title:'',lines:[]});}
    out.at(-1).lines.push(l);}
  return out;
}
/* короткая строка без точки в конце, после которой идёт текст, — заголовок раздела */
const isHead=(l,next,prev)=>{if(H.test(l))return true;const t=l.trim().replace(/\s(?:гг?|вв?)\.$/,'');
  if(LI.test(l)||t.length>=70||!next?.trim()||/[.;,!?]$/.test(t)||!/^[А-ЯЁA-Z\d«]/.test(t))return false;
  /* дата в строке — заголовок, только если строка стоит отдельно и не рассказывает: «1953–1985 гг.», «Редакция 1994 г.» */
  return !A.dates(t).length||!(prev??'').trim()&&t.split(/\s+/).length<8&&!/\d{4}\)?\s*[—:]\s/.test(t);};
A.intake=text=>{
  const qs=split(text.replace(/\r/g,'').replace(/\u00a0/g,' ').split('\n')),events=[],links={},answers={},questions=[],odd=[];
  qs.forEach((x,i)=>{
    const q=i+1,out=[],L=links[q]=[];if(!x.title)x.title=(x.lines.find(l=>l.trim())||'').trim().slice(0,120);questions.push(x.title);
    x.lines.forEach((l,j)=>{
      if(!l.trim()){out.push('');return;}
      if(isHead(l,x.lines.slice(j+1).find(l=>l.trim()),x.lines[j-1])){out.push('','## '+l.replace(/^\s*#+\s*/,'').replace(/:$/,'').trim(),'');return;}
      const li=LI.test(l),s=l.replace(LI,'').trim(),full=/[.;!?]$/.test(s)?s:s+'.';out.push((li?'- ':'')+s);
      for(const t of A.dates(s)){
        if(!S.real(t)||/^-(?:е|х|м|ми)(?![а-яё])/.test(s.slice(t.end))){L.push([]);continue;}
        const a=S.about(full,t),date=S.iso(t);if(!a?.text||a.text.length<4){L.push([]);odd.push({q,s,at:t.at,end:t.end});continue;}
        /* то же событие, названное в другом вопросе, второй раз не заводится */
        let e=events.find(e=>e.date===date&&(e.text===a.text||S.same(e.text,a.text)>=.7&&S.same(a.text,e.text)>=.7));
        if(!e){e={id:'n'+(events.length+1),date,text:a.text,s:a.s||a.text.slice(0,46),q:[]};events.push(e);}
        if(!e.q.includes(q))e.q.push(q);L.push([e.id]);}
    });
    answers[q]=out.join('\n').replace(/\n{3,}/g,'\n\n').trim();});
  return {questions,answers,events,links,odd};
};
})();
