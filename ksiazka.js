'use strict';
const paper=$('#paper'),scan=$('#paper img'),jump=$('#jump input'),find=$('#findPage');
const text=strony.map(normalize);
const label=n=>n<=13?'Skan '+n:n>488?'Skan '+n:'Str. '+(n-13);
let page,zoom=100;
function contents(){
  const tokens=find.value.split(/\s+/).map(normalize).filter(Boolean);
  function entry(i,title){
    return `<a href="${bookURL(i)}" data-s="${i}" ${i===page?'aria-current="page"':''}><span>${escapeHTML(title)}</span><b>${label(i)}</b></a>`;
  }
  $('#contents').innerHTML=tokens.length?
    text.map((s,i)=>tokens.every(t=>s.includes(t))?entry(i+1,towary.find(p=>p[3]===i+1&&tokens.every(t=>normalize(p[0]+p[1].join('')).includes(t)))?.[0]||grupy[zakresy.filter(n=>n<=i+1).length-1]||'Indeks'):'').join('')||'<p>Brak wyników</p>':
    entry(1,'Okładka')+entry(2,'Spis treści')+entry(10,'Indeks kodów')+grupy.map((t,i)=>entry(zakresy[i],t)).join('');
}
function resize(n){
  zoom=Math.max(75,Math.min(350,n));
  scan.style.width=zoom+'%';
  $('#in').disabled=zoom===350;$('#out').disabled=zoom===75;
}
function go(n,update=true){
  page=Math.min(490,Math.max(1,parseInt(n)||1));
  jump.value=page;scan.src=PLX.media(PLX.data['scan:'+page]?.file,'assets/ksiazka/'+page+'.jpg');scan.alt='Katalog PLX – '+label(page);
  $('#download').href=scan.src;$('#download').download='PLX-skan-'+page+'.'+(PLX.data['scan:'+page]?.file?.split('.').pop()||'jpg');
  $('#prev').disabled=page===1;$('#next').disabled=page===490;
  $('#printed').textContent=label(page);
  $('#readerLink').innerHTML=towary.some(p=>p[3]===page)?`<a class="link" href="katalog.html?skan=${page}">Produkty z tej strony ${icon('arrow-right')}</a>`:'';
  resize(100);paper.scrollTo(0,0);
  contents();
  if(update){
    const u=new URL(location.href);u.searchParams.set('s',page);
    if(find.value)u.searchParams.set('q',find.value);else u.searchParams.delete('q');
    history.replaceState({},'',u);
  }
}
$('#prev').onclick=()=>go(page-1);
$('#next').onclick=()=>go(page+1);
$('#in').onclick=()=>resize(zoom+25);
$('#out').onclick=()=>resize(zoom-25);
scan.onclick=e=>{
  const x=e.offsetX/scan.width,y=e.offsetY/scan.height;
  resize(zoom>100?100:200);
  paper.scrollTo(x*scan.width-paper.clientWidth/2,y*scan.height-paper.clientHeight/2);
};
$('#jump').onsubmit=e=>{e.preventDefault();go(jump.value);jump.blur()};
$('#contents').onclick=e=>{
  const a=e.target.closest('a');if(!a)return;
  e.preventDefault();go(a.dataset.s);
  if(innerWidth<801)$('#viewer').scrollIntoView();
};
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea')||$('dialog[open]'))return;
  if(e.key==='ArrowRight')go(page+1);
  if(e.key==='ArrowLeft')go(page-1);
});
find.oninput=contents;
const url=new URLSearchParams(location.search);
find.value=url.get('q')||'';
go(url.get('s'),false);
if(!url.has('s')&&find.value&&$('#contents a'))go($('#contents a').dataset.s);
