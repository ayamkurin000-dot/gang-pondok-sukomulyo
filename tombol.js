// Tombol Kembali / Menu model "bingkai emas": kapsul berlabel + bulat ^ (ke atas)
(()=>{
if(!document.getElementById('kb-css')){const c=document.createElement('style');c.id='kb-css';c.textContent=`
.kb{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-bottom:5px}
.kb .kb-o,.kb .kb-k{box-sizing:border-box;background:#a67c18;border:1px solid #3f2e05;box-shadow:inset 0 1px 0 #d9b24a,0 4px 0 #5c4308,0 7px 9px #0006}
.kb .kb-o{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:4px;margin:0;border-radius:50%;cursor:pointer}
.kb .kb-o i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:linear-gradient(#e8cf8a,#a87d17 48%,#5f4506);box-shadow:0 0 0 1px #6b4e0a,0 2px 3px #0007}
.kb svg{width:14px;height:14px;fill:none;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
.kb .kb-k{display:flex;align-items:center;height:36px;padding:3px;border-radius:999px}
.kb .kb-t{display:flex;align-items:center;justify-content:center;align-self:stretch;min-width:92px;padding:0 8px 0 12px;margin-right:-28px;padding-right:36px;border-radius:999px;background:linear-gradient(#8a7c62,#b7aa8f);box-shadow:inset 0 2px 4px #0006,0 1px 0 #e6cd86;color:#2a1d02;text-decoration:none;text-shadow:0 1px 0 #ffffffaa;font:900 13px/1 Montserrat,system-ui,sans-serif;letter-spacing:.06em}
.kb .kb-k .kb-o{position:relative;width:30px;height:30px;padding:0;border:0;box-shadow:none;background:none}
.kb a:active,.kb button:active{filter:brightness(1.2);transform:translateY(2px)}
.kb a:focus-visible,.kb button:focus-visible{outline:3px solid #6cb0ff;outline-offset:2px}
.kb:not(.kemenu){position:fixed;z-index:60;zoom:.75;margin:0;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px))}
body:has(.kb:not(.kemenu)){padding-bottom:calc(56px + env(safe-area-inset-bottom,0px))!important}
@media print{.kb{display:none!important}}`;document.head.append(c)}
const ikon=d=>`<i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg></i>`;
document.querySelectorAll('a[data-kb]').forEach(a=>{
  const label=a.dataset.kb, href=a.getAttribute('href'), w=document.createElement('div');
  w.className='kb '+a.className;
  w.innerHTML=`<div class="kb-k"><a class="kb-t"></a><button type="button" class="kb-o" aria-label="Ke atas">${ikon('M3 10l5-5 5 5')}</button></div>`;
  w.querySelectorAll('a').forEach(x=>x.href=href);
  w.querySelector('.kb-t').textContent=label;
  w.querySelector('button').onclick=()=>scrollTo({top:0,behavior:'smooth'});
  a.replaceWith(w);
});
})();
