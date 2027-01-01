/* ---------- свежая версия ----------
   Хостинг разрешает браузеру держать старые файлы десять минут. Страница сама сверяет свою сборку с опубликованной
   и обновляется: сразу при открытии или когда к ней возвращаются. Начатый тест не прерывается, место сохраняется. */
(()=>{
const mine=document.querySelector('meta[name=build]')?.content;if(!mine||mine==='dev')return;
const KEY='bh.fresh',born=performance.now();let touched=false,last=-1e9,busy=false;
const tried=v=>{try{if(sessionStorage.getItem(KEY)===v)return true;sessionStorage.setItem(KEY,v);return false;}catch{return true;}};
const free=()=>document.body.dataset.view!=='test'&&!document.body.classList.contains('seeking');
async function check(back){
  if(busy||performance.now()-last<20000)return;busy=true;last=performance.now();
  try{
    const r=await fetch('version.txt?'+Date.now(),{cache:'no-store'}),v=r.ok?(await r.text()).trim():'';
    if(/^[\da-f]{10}$/.test(v)&&v!==mine){
      /* сначала новая страница кладётся в кэш, и только потом открывается */
      const p=await fetch(location.pathname,{cache:'reload'}),ok=p.ok&&(await p.text()).includes(`content="${v}"`);
      const calm=document.hidden||(back?!touched:!touched&&performance.now()-born<4000);
      if(ok&&calm&&free()&&!tried(v)){location.reload();return;}
      last=-1e9;
    }
  }catch{}
  busy=false;
}
for(const e of ['pointerdown','keydown','wheel'])addEventListener(e,()=>{touched=true;},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{touched=false;check(true);});
addEventListener('pageshow',e=>{if(e.persisted){touched=false;check(true);}});
check();
})();
