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
const ID="1e76F87_5pAlCEwM2DZJEUPTJ4sw5LZEDmc-j8s5Fwww", jenis=document.body.dataset.jenis, isi=document.getElementById('isi');
const HARI=['Ahad','Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
async function ambil(tab,wajib){
  const r=await fetch(`https://docs.google.com/spreadsheets/d/${ID}/gviz/tq?tqx=out:json&headers=1&sheet=${tab}`,{cache:'no-store'});
  const s=await r.text(), j=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
  const h=(j.table?.cols||[]).map(c=>c.label.trim().toLowerCase());
  if(!wajib.every(w=>h.includes(w))) throw Error(tab);
  return j.table.rows.map(b=>Object.fromEntries(h.map((k,i)=>[k,b.c[i]?.v??''])));
}
function tgl(v){
  let m=String(v).match(/^Date\((\d+),(\d+),(\d+)/); if(m)return new Date(+m[1],+m[2],+m[3]);
  m=String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m?new Date(+m[3],m[2]-1,+m[1]):null;
}
const hari=d=>d?`${HARI[d.getDay()]} malam ${HARI[(d.getDay()+1)%7]}`:'';
const pendek=d=>d?d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):'';
// pergantian hari jadwal pukul 22.00 (waktu HP)
const acuan=()=>{const d=new Date(Date.now()+2*36e5);d.setHours(0,0,0,0);return d};
const malamIni=d=>d&&d.toDateString()===acuan().toDateString();
const sapa=()=>{const j=new Date().getHours();return j>=22||j<4?'Besuk Malam':j<17?'Nanti Malam':'Malam ini'};
try{
  const [imam,regu]=await Promise.all([ambil('ImamTarawih',['tahun','malam','tanggal','imam']),jenis==='tajil'?ambil('TajilTadarus',['tahun','malam','nama_1']):null]);
  const data=regu||imam;
  const tahun=[...new Set(data.map(x=>+x.tahun).filter(Boolean))].sort((a,b)=>b-a);
  const pilih=document.getElementById('tahun');
  tahun.forEach(t=>pilih.add(new Option(t+' H',t)));
  const cari=el('input'); cari.type='search'; cari.placeholder='Cari nama'; cari.setAttribute('aria-label','Cari nama');
  const dekat=el('section'); pilih.after(cari); isi.before(dekat);
  // bulan sesuai umur malam ke-n
  function bulan(n){
    const k=Math.cos(2*Math.PI*n/29.5), rx=Math.max(Math.abs(k)*18,.1).toFixed(1), muda=n<14.75;
    const d=`M20 2A18 18 0 0 1 20 38A${rx} 18 0 0 ${(k>0)?0:1} 20 2Z`;
    const w=el('div','bulan');
    w.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="${d}"${muda?'':' transform="matrix(-1 0 0 1 40 0)"'}/></svg>`;
    w.append(el('b',null,n)); return w;
  }
  function tampil(){
    const th=+pilih.value; isi.textContent=''; dekat.textContent='';
    const tanggal={}; imam.filter(x=>+x.tahun===th).forEach(x=>tanggal[+x.malam]=tgl(x.tanggal));
    const nol=acuan();
    const semua=data.filter(x=>+x.tahun===th).flatMap(x=>{
      const nama=(jenis==='imam'?[x.imam]:[x.nama_1,x.nama_2,x.nama_3]).filter(v=>v&&v!=='-');
      return (jenis==='imam'?[+x.malam]:[+x.malam,+x.malam+15]).map(n=>({n,d:tanggal[n],nama,cer:x.penceramah}));
    }).sort((a,b)=>a.n-b.n);
    const isiKartu=(x,k)=>{
      const b=el('div','badan');
      (x.nama.length?x.nama:['Belum diisi']).forEach(v=>b.append(el('p','nama',v)));
      if(x.cer) b.append(el('p','waktu','Penceramah: '+x.cer));
      b.append(el('p','waktu',x.d?`${hari(x.d)}, ${pendek(x.d)}`:'Tanggal belum diisi'));
      const bl=bulan(x.n);
      // listrik hanya untuk giliran malam ini (?coba di alamat = contoh tampilan)
      if(malamIni(x.d)||(location.search==='?coba'&&x.n===1)){
        bl.classList.add('listrik');
        const kilat=(r)=>'M'+Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,j=r+(i%2?4:-2)+Math.random()*3;return `${(30+j*Math.cos(a)).toFixed(1)} ${(30+j*Math.sin(a)).toFixed(1)}`}).join('L')+'Z';
        bl.insertAdjacentHTML('beforeend',`<svg class="kilat" viewBox="0 0 60 60" aria-hidden="true"><path d="${kilat(24)}"/><path d="${kilat(25)}"/></svg>`);
      }
      k.append(bl,b);
      {
        // satu regu = satu warna, sama untuk malam n dan n+15
        k.classList.add('regu'); k.style.setProperty('--w',(((x.n-1)%15)*137+20)%360);
      }
      return k;
    };
    const next=semua.find(x=>x.d&&x.d>=nol);
    if(next){
      dekat.append(el('h2',null,malamIni(next.d)||location.search==='?coba'?sapa():'Jadwal terdekat'));
      dekat.append(isiKartu(next,el('article','utama')));
    }
    const q=cari.value.trim().toLowerCase();
    let kel=0;
    semua.filter(x=>x.nama.join(' ').toLowerCase().includes(q)).forEach(x=>{
      const g=Math.min(3,Math.ceil(x.n/10));
      if(g!==kel){kel=g; isi.append(el('h2',null,['Sepuluh malam pertama','Sepuluh malam kedua','Sepuluh malam terakhir'][g-1]))}
      isi.append(isiKartu(x,el('article',malamIni(x.d)?'kini':x.d&&x.d<nol?'lewat':'')));
    });
    if(!isi.childElementCount) isi.textContent='Nama tidak ditemukan.';
  }
  cari.oninput=tampil;
  pilih.onchange=tampil;
  let waktu=sapa()+acuan();
  setInterval(()=>{const w=sapa()+acuan(); if(w!==waktu&&tahun.length){waktu=w;tampil()}},30000);
  if(tahun.length)tampil(); else isi.textContent='Belum ada jadwal. Isi tabnya di Google Sheet.';
}catch(e){
  isi.textContent='Jadwal belum bisa dibuka. Periksa internet, tab ImamTarawih dan TajilTadarus beserta judul kolomnya, dan akses berbagi Google Sheet.';
}
})();

// header: kapsul merah 3D mengilap
(()=>{const c=document.createElement('style');c.textContent=`body main .atas{padding:12px 16px 14px;box-shadow:none}
body main .atas::before{content:"";position:absolute;z-index:-1;inset:3px 2px 8px;border-radius:32px;border:2px solid #8e1f1f;background:linear-gradient(180deg,#f4caca 0%,#e37d7d 5%,#da4f4f 22%,#d33232 50%,#bf2a2a 70%,#aa2525 82%,#831d1d 100%);box-shadow:inset 0 2px 0 #ffffffaa,inset 0 -2px 3px #0005,0 5px 0 #6c1616,0 9px 12px #0009}
body main .atas :is(h1,.musholla,p){color:#fff!important;text-shadow:0 1px 2px #5a0f0f!important}`;document.head.append(c)})();

// bingkai header sama persis dengan kartu nama, warna merah
(()=>{const c=document.createElement('style');c.textContent=`body main .atas{padding:14px 16px 16px}
body main .atas::before{inset:3px 3px 9px;border-radius:32px;border:5px solid #ffc9c9;background:linear-gradient(180deg,#b82222 0%,#d93f3f 35%,#f57272 100%);box-shadow:0 0 0 1.5px #751212,inset 0 0 0 1px #751212,inset 0 3px 5px #0004,0 5px 0 1.5px #751212,0 10px 14px #0008}`;document.head.append(c)})();
