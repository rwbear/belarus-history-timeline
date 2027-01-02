/* одно событие, записанное по-разному */
const MG='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' '),MP='январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре'.split(' ');
const low=s=>/^[А-ЯЁ][а-яё]/.test(s)?s[0].toLowerCase()+s.slice(1):s;
const day=d=>{const [a,b]=d.split('/');if(b)return b.includes('-')?null:[`${+a.slice(0,4)}–${+b.slice(0,4)}`,'гг.'];const p=a.split('-').map(Number);return p.length===3?[`${p[2]} ${MG[p[1]-1]} ${p[0]}`,'г.']:p.length===2?[`${MP[p[1]-1]} ${p[0]}`,'г.']:[String(p[0]),'г.'];};
const forms=e=>{const d=day(e.date);if(!d)return [];const y=String(+e.date.slice(0,4)),s=e.s||e.text,t=e.text.replace(/\s*\([^)]*\)/g,'').split(';')[0];
  return [`${d[0]} ${d[1]} — ${low(s)}.`,`${t} (${d[0]}).`,d[0].includes('–')?`${d[0]} — ${low(t)}.`:`В ${y} году ${low(t)}.`];};
module.exports={day,low,forms};
