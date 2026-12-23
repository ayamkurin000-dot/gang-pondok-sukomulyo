// judul, nama musholla, dan alamat: rapat serta tetap tampak saat digulir
(()=>{const h=document.querySelector('h1'),p=document.querySelector('header p');if(!h||!p)return;
const atas=document.createElement('div');atas.className='atas';h.closest('header').before(atas);
const t=p.textContent,i=t.indexOf(', ');const nama=document.createElement('div');nama.className='musholla';
if(i>0){nama.textContent=t.slice(0,i);p.textContent=t.slice(i+2)}
atas.append(h,nama,p);
const c=document.createElement('style');c.textContent=`main{overflow:visible!important}
.atas{position:sticky;top:env(safe-area-inset-top,0px);z-index:20;text-align:center;padding:4px 0 6px;background:${'#081030'};box-shadow:0 8px 12px #0008}
.atas h1{margin:0!important;font-size:21px!important;line-height:1.2!important}
.atas .musholla{margin:0;font:400 16px/1.2 Anton,Impact,sans-serif;color:#fff0a0}
.atas p{margin:0!important;font-size:11px!important;line-height:1.3!important;color:#b9d3c2}`;document.head.append(c)})();
(async()=>{
// ID Google Sheet: bagian di antara /d/ dan /edit pada alamatnya
const ID="1e76F87_5pAlCEwM2DZJEUPTJ4sw5LZEDmc-j8s5Fwww";
const isi=document.getElementById('isi'),pilih=document.getElementById('tahun');
const HARI=['Ahad','Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const tambah=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
// pergantian hari jadwal pukul 22.00 (waktu HP)
const acuan=()=>{const d=new Date(Date.now()+2*36e5);d.setHours(0,0,0,0);return d};
async function ambil(tab,wajib){
  const r=await fetch(`https://docs.google.com/spreadsheets/d/${ID}/gviz/tq?tqx=out:json&headers=1&sheet=${tab}`,{cache:'no-store'});
  const t=await r.text(),j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
  const h=(j.table?.cols||[]).map(c=>c.label.trim().toLowerCase());
  if(!wajib.every(w=>h.includes(w)))throw Error(tab);
  return j.table.rows.map(b=>Object.fromEntries(h.map((k,i)=>[k,b.c[i]?.v??''])));
}
function tgl(v){
  let m=String(v).match(/^Date\((\d+),(\d+),(\d+)/);if(m)return new Date(+m[1],+m[2],+m[3]);
  m=String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return new Date(+m[1],m[2]-1,+m[3]);
  m=String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m?new Date(+m[3],m[2]-1,+m[1]):null;
}
const JADWAL_TAJIL={};
try{
  const [regu,awal]=await Promise.all([ambil('TajilTadarus',['tahun','masjid','malam','nama_1']),ambil('TajilMulai',['tahun','mulai'])]);
  awal.forEach(a=>{const d=tgl(a.mulai);if(d)JADWAL_TAJIL[+a.tahun]={mulai:d,masjid:{}}});
  regu.forEach(x=>{const t=JADWAL_TAJIL[+x.tahun];if(t)(t.masjid[String(x.masjid).trim()]??=[])[x.malam-1]=Object.keys(x).filter(k=>k.startsWith('nama_')).map(k=>String(x[k]).trim()).filter(v=>v&&v!=='-')});
}catch(e){}
const thn=Object.keys(JADWAL_TAJIL);
if(!thn.length){isi.textContent='Jadwal belum bisa dibuka. Periksa internet, tab TajilTadarus dan TajilMulai, dan akses berbagi Google Sheet.';return}
thn.forEach(t=>pilih.add(new Option(t+' H',t)));
pilih.value=thn.find(t=>tambah(JADWAL_TAJIL[t].mulai,29)>=acuan())||thn.at(-1);
const masjid=el('select');masjid.setAttribute('aria-label','Pilih masjid');
['Sukomulyo','Ar-Ridwan'].forEach(m=>masjid.add(new Option('Masjid '+m,m)));
const cari=el('input');cari.type='search';cari.placeholder='Cari nama';cari.setAttribute('aria-label','Cari nama');
pilih.after(' ',masjid,cari);
function bulan(n){
  const k=Math.cos(2*Math.PI*n/29.5),rx=Math.max(Math.abs(k)*18,.1).toFixed(1),w=el('div','bulan');
  w.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="M20 2A18 18 0 0 1 20 38A${rx} 18 0 0 ${k>0?0:1} 20 2Z"${n<14.75?'':' transform="matrix(-1 0 0 1 40 0)"'}/></svg>`;
  w.append(el('b',null,n));return w;
}
// animasi huruf jatuh untuk nama tertentu
const JATUH=/putri\s*akbar/i;
document.head.append(el('style',null,'.huruf{display:inline-block;white-space:pre;animation:jatuh 3s infinite both}@keyframes jatuh{0%{transform:translateY(-1.2em);opacity:0}15%{transform:translateY(.15em);opacity:1}22%{transform:translateY(-.08em)}28%,85%{transform:none;opacity:1}100%{transform:none;opacity:0}}@media (prefers-reduced-motion:reduce){.huruf{animation:none}}'));
function namaEl(v){
  if(!JATUH.test(v))return el('p','nama',v);
  const p=el('p','nama');p.setAttribute('aria-label',v);
  [...v].forEach((h,i)=>{const s=el('span','huruf',h);s.style.animationDelay=i*.07+'s';s.setAttribute('aria-hidden','true');p.append(s)});
  return p;
}
function tampil(){
  const th=JADWAL_TAJIL[pilih.value],nol=acuan(),q=cari.value.trim().toLowerCase();
  isi.textContent='';
  const semua=Array.from({length:30},(_,i)=>({n:i+1,d:tambah(th.mulai,i),nama:th.masjid[masjid.value]?.[i%15]||['Belum diisi']}));
  const kartu=(x,c)=>{
    const k=el('article','regu '+c),b=el('div','badan');
    k.style.setProperty('--w',((x.n-1)%15*137+20)%360);
    // Sukomulyo selalu 6 baris, Ar-Ridwan 3 baris: yang kurang diisi tanda -
    const min=masjid.value==='Ar-Ridwan'?3:6;
    const baris=[...x.nama,...Array(Math.max(0,min-x.nama.length)).fill('-')];
    baris.forEach(v=>b.append(namaEl(v)));
    b.append(el('p','waktu',`${HARI[x.d.getDay()]} malam ${HARI[(x.d.getDay()+1)%7]}, ${x.d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}${pilih.value>1447?' (perkiraan)':''}`));
    k.append(bulan(x.n),b);return k;
  };
  const next=semua.find(x=>x.d>=nol);
  if(next&&!q)isi.append(el('h2',null,'Jadwal terdekat'),kartu(next,'utama'));
  let kel=0,ada=0;
  semua.filter(x=>x.nama.join(' ').toLowerCase().includes(q)).forEach(x=>{
    const g=Math.ceil(x.n/10);ada++;
    if(g!==kel){kel=g;isi.append(el('h2',null,['Sepuluh malam pertama','Sepuluh malam kedua','Sepuluh malam terakhir'][g-1]))}
    isi.append(kartu(x,+x.d===+nol?'kini':x.d<nol?'lewat':''));
  });
  if(!ada)isi.append(el('p',null,'Nama tidak ditemukan di masjid ini.'));
}
cari.oninput=pilih.onchange=masjid.onchange=tampil;
let hariIni=+acuan();setInterval(()=>{if(+acuan()!==hariIni){hariIni=+acuan();tampil()}},30000);
tampil();
})();

// header: kapsul merah 3D mengilap
(()=>{const c=document.createElement('style');c.textContent=`body main .atas{padding:12px 16px 14px;box-shadow:none}
body main .atas::before{content:"";position:absolute;z-index:-1;inset:3px 2px 8px;border-radius:32px;border:2px solid #8e1f1f;background:linear-gradient(180deg,#f4caca 0%,#e37d7d 5%,#da4f4f 22%,#d33232 50%,#bf2a2a 70%,#aa2525 82%,#831d1d 100%);box-shadow:inset 0 2px 0 #ffffffaa,inset 0 -2px 3px #0005,0 5px 0 #6c1616,0 9px 12px #0009}
body main .atas :is(h1,.musholla,p){color:#fff!important;text-shadow:0 1px 2px #5a0f0f!important}`;document.head.append(c)})();

// bingkai header sama persis dengan kartu nama, warna merah
(()=>{const c=document.createElement('style');c.textContent=`body main .atas{padding:14px 16px 16px}
body main .atas::before{inset:3px 3px 9px;border-radius:32px;border:5px solid #ffc9c9;background:linear-gradient(180deg,#b82222 0%,#d93f3f 35%,#f57272 100%);box-shadow:0 0 0 1.5px #751212,inset 0 0 0 1px #751212,inset 0 3px 5px #0004,0 5px 0 1.5px #751212,0 10px 14px #0008}`;document.head.append(c)})();
