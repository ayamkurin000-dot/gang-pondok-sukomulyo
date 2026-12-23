// Tampilan futuristik halaman ta'jil: kartu timbul; bumi berputar dan petir hanya untuk jadwal hari ini.
(()=>{
const css=document.createElement('style');
css.textContent=`
body{background:radial-gradient(120% 500px at 50% 0,#14265c,#040713 70%) no-repeat #040713!important;color:#e8f6ff}
h1,h2{color:#8fe9ff!important;text-shadow:0 0 12px #00b7ff}
#isi{perspective:none}
article.regu,article.regu.utama{position:relative;overflow:hidden;border:1.5px solid hsl(var(--w) 100% 65%)!important;border-radius:18px!important;margin-bottom:18px!important;padding:14px 12px!important;color:#eef9ff!important;opacity:1!important;outline:0!important;
background:linear-gradient(145deg,hsl(var(--w) 60% 20%),#0a1026 55%,hsl(var(--w) 70% 11%))!important;
box-shadow:0 1px 0 #ffffff55 inset,0 -10px 20px #0008 inset,0 7px 0 hsl(var(--w) 70% 20%),0 16px 24px #000c,0 0 14px hsl(var(--w) 100% 55%/.45);transition:box-shadow .12s,filter .12s}
article.regu.sambar{filter:brightness(1.35);box-shadow:0 0 0 1px #dff6ff inset,0 0 34px #38bdf8 inset,0 7px 0 hsl(var(--w) 70% 25%),0 0 30px #38bdf8,0 0 60px hsl(var(--w) 100% 60%/.6)}
.regu .nama{background:#ffffff14!important;border:1px solid #ffffff33;box-shadow:0 3px 8px #0006}
.regu .waktu{color:#a9dcff!important}
.regu .badan{position:relative;z-index:1;flex:1}
.regu .bulan{flex:0 0 78px;position:relative;z-index:1}
.regu .bulan svg{display:none!important}
.regu .bulan canvas.bola{width:76px;height:76px;display:block;margin:auto;filter:drop-shadow(0 0 9px #9fd8ff)}
.regu .bulan b{color:#8fe9ff;margin-top:4px!important;display:block}
#isi,article.regu{font-family:system-ui,-apple-system,Roboto,sans-serif}
.tbl{display:inline-flex;align-items:center;gap:7px;padding:5px 14px 5px 9px;border-radius:12px;background:linear-gradient(#1b2b55,#0b1430);border:1px solid #38bdf888;color:#e8f6ff!important;text-decoration:none;font:600 14px system-ui,sans-serif;box-shadow:0 4px 0 #050a1c,0 7px 12px #000a}
select,input{font-size:13px!important;padding-top:7px!important;padding-bottom:7px!important}
footer,footer p,header p{font-family:system-ui,-apple-system,Roboto,sans-serif!important;font-weight:400!important}
footer p{font-size:12px!important;line-height:1.6}
h1{font-size:24px!important}header p{font-size:12px!important}h2{font-size:16px!important}
article.regu,article.regu.utama{margin-bottom:11px!important;padding:7px 10px!important;gap:9px;border-radius:13px!important}
.regu .nama{font-size:13px!important;font-weight:600;padding:3px 8px!important;margin:2px 0!important;letter-spacing:.3px}
.regu .waktu{font-size:11px!important;line-height:1.55;margin:3px 0 0!important;white-space:pre-line}
.regu .bulan{flex:0 0 52px!important}
.regu .bulan canvas.bola{width:48px!important;height:48px!important}
.regu .bulan b{font-family:Orbitron,sans-serif;font-weight:700;font-size:13px!important;margin-top:2px!important}
.regu .bulan.listrik canvas.bola{width:52px!important;height:52px!important;filter:drop-shadow(0 0 10px #38bdf8)}
canvas.petir{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}`;
document.head.append(css);
const huruf=document.createElement('link');huruf.rel='stylesheet';huruf.href='https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&display=swap';document.head.append(huruf);

// sudut sama untuk semua kartu; yang terjadwal berwarna hijau
(()=>{const c=document.createElement('style');c.textContent=`body main article.regu.regu.regu{border-radius:32px!important;padding:10px 16px!important}
body main article.regu.utama,body main article.regu:has(.listrik){--w:135!important}`;document.head.append(c)})();

// bumi: benua sederhana [bujur, lintang, lebar, tinggi] dalam derajat
const BENUA=[[20,5,22,30],[15,22,30,13],[45,50,55,20],[95,55,65,18],[105,32,28,18],[78,22,10,15],[-100,48,32,18],[-90,32,16,12],[-85,14,6,9],[-60,-8,20,22],[-66,-33,9,20],[134,-25,20,13],[113,-1,7,6],[102,0,4,7],[121,-2,3,5],[141,-5,9,4],[111,-7,7,1.6],[-42,73,15,11]];
function warnaBumi(lon,lat){const x=lon*360-180,y=90-lat*180,g=peta[Math.min(H-1,lat*H|0)*W+(lon*W|0)]-.78;
 const darat=BENUA.some(([a,b,c,d])=>{const dx=((x-a+540)%360)-180;return (dx/c)**2+((y-b)/d)**2<1+g*2.2});
 let w=Math.abs(y)>72+g*20?[235,245,250]:darat?(Math.abs(y-22)<9&&x>-20&&x<60?[201,170,105]:[52+g*90,140+g*80,62]):[18,82+g*40,170+g*60];
 const awan=Math.max(0,peta[((lat*H*1.7|0)%H)*W+((lon*W*1.3+80|0)%W)]-.84)*2.6;return w.map(v=>v+(250-v)*Math.min(.8,awan))}

// permukaan bulan: bercak "maria" + kawah dengan bibir terang
const W=256,H=128,peta=new Float32Array(W*H);let z=7;const acak=()=>(z=z*16807%2147483647)/2147483647;
peta.fill(.78);
function noda(r,isi,bibir){const cx=acak()*W,cy=10+acak()*(H-20);
 for(let y=Math.max(0,cy-r*1.4|0);y<Math.min(H,cy+r*1.4);y++)for(let dx=-r*1.4|0;dx<r*1.4;dx++){const d=Math.hypot(dx,y-cy)/r,i=y*W+((cx+dx+W)%W|0);
  if(d<1)peta[i]+=isi*(bibir?1:1-d*d);else if(d<1.4)peta[i]+=bibir*(1.4-d)*2.5}}
for(let i=0;i<14;i++)noda(9+acak()*18,-.17,0);
for(let i=0;i<150;i++)noda(1.5+acak()**3*9,-.12,.2);
for(let i=0;i<W*H;i++)peta[i]+=(acak()-.5)*.09;

const S=114;
function bola(c,n,t,bumi){const g=c.getContext('2d'),im=g.createImageData(S,S),p=im.data,a=2*Math.PI*n/29.5,lx=Math.sin(a),lz=-Math.cos(a),R=S/2-1;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=(x-S/2)/R,v=(y-S/2)/R,q=u*u+v*v;if(q>1)continue;const w=Math.sqrt(1-q);
  const lon=((Math.atan2(u,w)/6.2832+t)%1+1)%1,lat=Math.asin(v)/3.1416+.5;
  const alb=peta[Math.min(H-1,lat*H|0)*W+(lon*W|0)],terang=.55+.75*Math.pow(Math.max(0,u*lx+w*lz),.6),k=alb*terang*(.65+.35*w)*255,i=(y*S+x)*4;
  if(bumi){const e=warnaBumi(lon,lat),c2=.3+.85*Math.max(0,-.45*u-.3*v+.84*w),tepi=(1-w)**3*150;
   p[i]=e[0]*c2+tepi*.3;p[i+1]=e[1]*c2+tepi*.8;p[i+2]=e[2]*c2+tepi}else{p[i]=k*1.04;p[i+1]=k*1.02;p[i+2]=k*.96+14}p[i+3]=Math.min(1,(1-q)*30)*255}
 g.putImageData(im,0,0)}

function petir(g,x1,y1,x2,y2){const t=[[x1,y1]];for(let i=1;i<10;i++)t.push([x1+(x2-x1)*i/10+(Math.random()-.5)*22,y1+(y2-y1)*i/10+(Math.random()-.5)*22]);t.push([x2,y2]);
 for(const[l,w]of[[7,'#1d9bf055'],[3,'#5fd4ffcc'],[1.1,'#fff']]){g.lineWidth=l;g.strokeStyle=w;g.beginPath();t.forEach(q=>g.lineTo(...q));g.stroke()}}

const tampak=new Set(),diam=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lihat=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting?tampak.add(x.target):tampak.delete(x.target)));
// bulan baru digambar saat kartunya mendekati layar
const nanti=new IntersectionObserver((e,o)=>e.forEach(x=>{if(!x.isIntersecting)return;const k=x.target;o.unobserve(k);bola(k.bola,k.n,k.kini?.82:k.n/30,k.kini)}),{rootMargin:'150px'});
function pasang(){document.querySelectorAll('article.regu:not([data-f])').forEach(k=>{k.dataset.f=1;
 const b=k.querySelector('.bulan'),c=document.createElement('canvas'),p=document.createElement('canvas');
 c.className='bola';c.width=c.height=S;p.className='petir';b.prepend(c);k.append(p);
 k.n=+b.querySelector('b').textContent;k.kini=b.classList.contains('listrik');k.classList.toggle('mati',!k.kini&&!k.classList.contains('utama'));
 const wk=k.querySelector('.waktu:last-child');wk.textContent=wk.textContent.replace(', ','\n');k.bola=c;k.petir=p;k.jadwal=performance.now()+Math.random()*1800;k.sampai=0;
 nanti.observe(k);if(k.kini)lihat.observe(k)})}
new MutationObserver(pasang).observe(document.getElementById('isi').parentNode,{childList:true,subtree:true});pasang();

let lalu=0;
function jalan(now){requestAnimationFrame(jalan);if(now-lalu<120)return;lalu=now;
 tampak.forEach(k=>{if(!k.isConnected)return tampak.delete(k);
  bola(k.bola,k.n,.82+now/9000,true);
  const p=k.petir,w=k.clientWidth,h=k.clientHeight;if(p.width!==w||p.height!==h){p.width=w;p.height=h}
  const g=p.getContext('2d');g.clearRect(0,0,w,h);g.lineJoin='round';
  if(now>k.jadwal){k.sampai=now+320;k.jadwal=now+1400+Math.random()*2600}
  const nyala=now<k.sampai;k.classList.toggle('sambar',nyala);if(!nyala)return;
  // sambaran dari bulan ke tepi bingkai, lalu merambat mengelilinginya
  const r=k.bola.getBoundingClientRect(),o=k.getBoundingClientRect(),x=r.left-o.left+r.width/2,y=r.top-o.top+r.height/2;
  petir(g,x,y,w-3,Math.random()*h);petir(g,x,y,Math.random()*w,Math.random()<.5?3:h-3);
  const s=[[3,3],[w-3,3],[w-3,h-3],[3,h-3]];s.forEach((q,i)=>petir(g,...q,...s[(i+1)%4]))})}
if(!diam)requestAnimationFrame(jalan);
})();

// kartu di luar jadwal hari ini: padam dan seragam
(()=>{const c=document.createElement('style');c.textContent=`article.regu.mati{background:#111522!important;border:1.5px solid #333a4d!important;color:#aab2c4!important;box-shadow:0 5px 0 #080a12,0 10px 16px #0009!important;filter:none}
.regu.mati .nama{background:#ffffff0a!important;border-color:#ffffff14;box-shadow:none}
.regu.mati .waktu,.regu.mati .bulan b{color:#8a93a8!important}
.regu.mati .bulan canvas.bola{filter:grayscale(1) brightness(.75)}`;document.head.append(c)})();

// kartu tidak aktif: gradasi krem-abu seperti kapsul contoh
(()=>{const c=document.createElement('style'),M='body main article.regu.mati';c.textContent=`${M}{background:linear-gradient(180deg,#969390 0%,#aca8a5 35%,#c1bdba 100%)!important;border:5px solid #e9dcc0!important;color:#2b2820!important;box-shadow:0 0 0 1.5px #87806f,inset 0 0 0 1px #87806f,inset 0 3px 5px #0004,0 5px 0 1.5px #87806f,0 10px 14px #0008!important}
${M} .nama{background:#ffffff59!important;border-color:#e9dcc0!important;color:#2b2820!important}
${M} .waktu,${M} .bulan b{color:#2b2820!important;text-shadow:0 1px 0 #fff8}`;document.head.append(c)})();

// kartu aktif: bentuk sama dengan yang tidak aktif, warna hijau cerah
(()=>{const c=document.createElement('style'),A='body main article.regu:not(.mati)';c.textContent=`${A}{background:linear-gradient(180deg,#22b83a 0%,#3fd955 35%,#72f57f 100%)!important;border:5px solid #c9ffc4!important;color:#06300f!important;box-shadow:0 0 0 1.5px #12752a,inset 0 0 0 1px #12752a,inset 0 3px 5px #0004,0 5px 0 1.5px #12752a,0 10px 14px #0008,0 0 18px #4dff6a88!important}
${A} .nama{background:#ffffff73!important;border-color:#c9ffc4!important;color:#06300f!important}
${A} .waktu,${A} .bulan b{color:#06300f!important;text-shadow:0 1px 0 #fff8}`;document.head.append(c)})();
