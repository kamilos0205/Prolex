'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], e=PLX.esc;
const root=$('#root'),dlg=$('#dialog'),notice=$('#notice');
let S={},work={},items=[],view='dashboard',dirty=false,timer,frameState='',busy=false;
const tabs={dashboard:['Pulpit','layout-dashboard'],products:['Produkty','package'],groups:['Kategorie','layers'],media:['Multimedia','images'],news:['Aktualności','newspaper'],home:['Strona główna','house'],book:['Katalog książkowy','book-open'],contact:['Kontakt','contact'],users:['Administratorzy','users'],history:['Historia zmian','history'],settings:['Ustawienia','settings']};
const icon=k=>symbols[k]||'', btn=(key,text,cl='',i='')=>`<button type="button" class="${cl}" data-do="${e(key)}">${icon(i)}${e(text)}</button>`;
const field=(label,key,value='',type='text',extra='')=>`<label>${e(label)}${type==='area'?`<textarea name="${key}" ${extra}>${e(value)}</textarea>`:`<input type="${type}" name="${key}" value="${e(value)}" ${extra}>`}</label>`;
const option=(key,label,value)=>`<option value="${e(key)}" ${String(key)===String(value)?'selected':''}>${e(label)}</option>`;
const saveBtn='<button class="primary">Zapisz szkic</button>';
const logo='<img class="logo" src="assets/images/logo.png" alt="PLX">';
const groupList=()=>work.groups||dzialyPLX;
const amount=()=>Object.keys(S.draft).length;
const fmt=v=>new Date(v).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short'});
const values=f=>Object.fromEntries(new FormData(f));
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
function say(text,err=false){
 clearTimeout(timer);(dlg.open?dlg:document.body).append(notice);notice.hidden=false;
 notice.className=err?'err':'';notice.textContent=text;timer=setTimeout(()=>notice.hidden=true,err?8500:3200);
}
function report(x){say(x.message||String(x),true)}
async function api(action,body={},file){
 if(location.hostname.endsWith('.github.io'))throw Error('GitHub Pages wyświetla tylko podgląd strony. Panel wymaga PHP. Na komputerze uruchom Uruchom-panel.cmd i otwórz http://127.0.0.1:18875/admin.html. Na serwerze firmy użyj adresu domeny z obsługą PHP.');
 if(location.protocol==='file:')throw Error('Uruchom stronę przez serwer PHP. Panel nie zapisuje danych po otwarciu z dysku.');
 const headers={'X-PLX':'panel','X-CSRF':S.csrf||''};
 let payload;
 if(file){payload=new FormData();payload.set('file',file)}
 else {headers['Content-Type']='application/json';payload=JSON.stringify({...body,action,version:S.version})}
 const res=await fetch('panel.php'+(file?'?upload=1':''),{method:'POST',headers,body:payload,cache:'no-store'});
 const raw=await res.text();
 let out;
 try{out=JSON.parse(raw)}catch{
    const status='HTTP '+res.status+' · '+location.host+'. ';
    if(res.status===405||res.status===501)throw Error(status+'Serwer nie obsługuje żądania POST do panel.php. Jeśli używasz Live Server, uruchom Uruchom-panel.cmd i otwórz http://127.0.0.1:18875/admin.html.');
    if(res.status===404)throw Error(status+'Nie znaleziono panel.php. Sprawdź, czy jest w tym samym katalogu co admin.html.');
    if(res.status===403)throw Error(status+'Serwer odmówił dostępu do panel.php. Sprawdź reguły dostępu hostingu.');
    if(res.status===413)throw Error(status+'Przesłane dane przekraczają limit serwera.');
    if(res.status>=500)throw Error(status+'Błąd serwera podczas uruchamiania panel.php. Sprawdź dziennik błędów PHP.');
    if(raw.trimStart().startsWith('<?php'))throw Error(status+'Serwer zwraca kod PHP zamiast go wykonywać. Włącz obsługę PHP przed publikacją.');
    throw Error(status+(raw.trim()?'Zamiast danych panelu serwer zwrócił inny dokument. Sprawdź przekierowania dla panel.php.':'Pusta odpowiedź panel.php. Sprawdź dziennik błędów PHP.'));
 }
 if(!out||typeof out!=='object'||(action==='state'&&!out.csrf&&!out.error))throw Error('Nieprawidłowa odpowiedź panel.php z '+location.host+'.');
 if(!res.ok||out.error)throw Error(out.error||'Błąd serwera');
 if(file){S.media[out.file]=out.info;return out.file}
 S=out;work={...S.live};
 for(const [k,v] of Object.entries(S.draft||{}))if(v===null)delete work[k];else work[k]=v;
 window.PLX_PREVIEW=work;items=S.me?PLX.merge(work,true):[];
}
function login(error){
 root.innerHTML=`<section class="center"><form class="login stack" id="login">${logo}<span class="kicker">Panel administracyjny</span>
 <h1>${error?'Połączenie z panelem':S.setup?'Pierwsze uruchomienie':'Zaloguj się'}</h1>
 ${error?`<p>${e(error.message)}</p>`:`${S.setup?'<p>Pobierz jednorazowy kod z pliku plx-private/aktywacja.txt na serwerze i utwórz konto właściciela.</p>'+field('Kod aktywacyjny','token','','password','required autocomplete="off"'):''}
 ${field('Nazwa użytkownika lub e-mail','login','','text','required autocomplete="username"')}
 ${field(S.setup?'Ustaw hasło (min. 12 znaków)':'Hasło','password','','password','required autocomplete="'+(S.setup?'new-password':'current-password')+'"')}
 <button class="primary">${S.setup?'Utwórz konto':'Zaloguj się'}</button>`}<a href="index.html">← Wróć na stronę</a></form></section>`;
 $('#login').onsubmit=async ev=>{ev.preventDefault();try{await api('login',values(ev.target));render()}catch(x){report(x)}};
}
function dismiss(){document.body.append(notice);dlg.close();dlg.innerHTML='';dirty=false}
function leave(){return !dirty||confirm('Porzucić niezapisane pola formularza?')}
dlg.oncancel=ev=>{ev.preventDefault();if(leave())dismiss()};
window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
function pop(title,body,save,submit='Zapisz szkic'){
 document.body.append(notice);
 dlg.innerHTML=`<form><div class="sticky"><h2>${e(title)}</h2>${btn('close','Zamknij','','x')}</div><section>${body}</section>${save?`<footer class="sticky"><small>${e(S.me)} · ${S.admin?'Administrator':'Redaktor'}</small><button class="primary">${submit}</button></footer>`:''}</form>`;
 dlg.showModal();dlg.scrollTop=0;
 const form=dlg.querySelector('form');
 form.oninput=()=>dirty=true;
 form.onsubmit=async ev=>{ev.preventDefault();if(!save||busy)return;busy=true;try{await save(form)}catch(x){report(x)}finally{busy=false}};
 return form;
}
function render(){
 dirty=false;
 if(!S.me)return login();
 window.PLX_EDIT=view==='products';
 const count=amount();
 root.innerHTML=`<div class="shell"><aside><div class="brand">${logo}<span>ADMIN</span></div>
 ${Object.entries(tabs).map(([k,[t,i]])=>!S.admin&&k==='users'?'':({dashboard:'Przegląd',products:'Oferta',media:'Treści',users:'System'}[k]?'<small>'+({dashboard:'Przegląd',products:'Oferta',media:'Treści',users:'System'}[k])+'</small>':'')+btn('tab:'+k,t,view===k?'selected':'',i)).join('')}
 <div class="bottom"></div><small>${e(S.me)}</small>${btn('logout','Wyloguj','','log-out')}</aside>
 <main><header><div class="row">${btn('menu','','navtoggle','menu')}<span class="pill">${count?'Zmiany w szkicu · '+count:'Brak zmian w szkicu'}</span></div><div class="row">
 ${btn('preview','Podgląd','','eye')}${S.admin&&count?btn('discard','Odrzuć','danger')+btn('publish','Opublikuj zmiany','primary','upload'):''}</div></header>
 <section id="page"><div class="between"><h1>${tabs[view][0]}</h1><div id="actions" class="row"></div></div><div id="body" class="stack"></div></section></main></div>`;
 const b=$('#body'),tools=$('#actions');
 if(view==='dashboard'){
    const stats=[['Produkty',items.filter(t=>!t.hidden).length,'package'],['Ukryte',items.filter(t=>t.hidden).length,'eye'],['Podkategorie',groupList().reduce((s,g)=>s+g.podkategorie.length,0),'layers']];
    b.innerHTML=`<div class="banner stack"><span class="kicker">PLX Grupa / Katalog</span><h1>Zarządzaj ofertą</h1><p>Zmiany w szkicu widzi tylko zespół. Publikacja aktualizuje całą stronę.</p><div class="row">${btn('tab:products','Otwórz produkty','primary','arrow-up-right')}${btn('new','Dodaj produkt','','plus')}</div></div>
    <div class="trio">${stats.map(([label,n,i])=>`<div class="box between"><div><p>${label}</p><div class="stat">${n.toLocaleString('pl-PL')}</div></div><div class="sign">${icon(i)}</div></div>`).join('')}</div>
    <div class="pair"><div class="box"><h2>Wspólny szkic</h2>${S.last?'<small>'+e(S.last.by)+' · '+fmt(S.last.at)+'</small>':''}${changes()}</div><div class="box"><h2>Ostatnie publikacje</h2>${historyRows(4)}${btn('tab:history','Historia zmian')}</div></div>`;
 }else if(view==='products'){
    tools.innerHTML=btn('new','Dodaj produkt','primary','plus');
    b.innerHTML='<iframe title="Edycja katalogu" src="katalog.html'+e(frameState)+'"></iframe>';
 }else if(view==='history')b.innerHTML='<div class="box"><h2>Historia publikacji</h2><p>Przywrócenie wczytuje stan sprzed wybranej publikacji do szkicu.</p>'+historyRows(20)+'</div>';
 else if(view==='groups')groupsPage(b,tools);
 else if(view==='media')mediaPage(b);
 else if(view==='book')bookPage(b);
 else if(view==='users')usersPage(b,tools);
 else contentPage(b).catch(report);
}
function changes(){
 return Object.keys(S.draft).map(k=>{
    const v=S.draft[k],name=k.startsWith('p:')?(v?.nazwa||S.live[k]?.nazwa||produktyBaza.find(p=>p.id===k.slice(2))?.nazwa||k):tabs[k]?.[0]||k.replace('scan:','Skan ');
    return '<div class="entry">'+e(name)+' <small>'+(v===null?'Przywrócenie':v.deleted?'Usunięcie':v.hidden?'Ukrycie':'Zmiana')+'</small></div>';
 }).join('')||'<p>Brak oczekujących zmian.</p>';
}
function historyRows(n){
 return S.events.slice(0,n).map(x=>`<div class="between entry"><div><strong>${fmt(x.at)}</strong><p>${e(x.by)} · zmian ${x.count}</p></div>${S.admin?btn('restore:'+x.id,'Przywróć','mini'):''}</div>`).join('')||'<p>Nie było jeszcze publikacji.</p>';
}
async function commit(action,body={},message='Zapisano szkic'){
 await api(action,body);dismiss();render();say(message);
}
const save=(key,v)=>commit('save',{changes:{[key]:v}});
function preview(){
 window.PLX_EDIT=false;
 const pages=['index.html','katalog.html','ksiazka.html'];
 const f=pop('Podgląd szkicu','<div class="stack"><div class="row">'+['Strona główna','Produkty','Książka'].map((l,i)=>btn('show:'+i,l)).join('')+'</div><iframe title="Podgląd"></iframe></div>');
 const load=i=>f.querySelector('iframe').src=pages[i];
 f.onclick=ev=>{const key=ev.target.closest('button')?.dataset.do;if(key?.startsWith('show:'))load(key.slice(5))};
 load(view==='products'?1:view==='book'?2:0);
 dlg.addEventListener('close',()=>window.PLX_EDIT=view==='products',{once:true});
}
function rawProduct(t){
 const changed=work['p:'+t.id];
 if(changed)return structuredClone(changed);
 const text=s=>s.replace(/<strong[^>]*>/gi,'**').replace(/<\/strong>/gi,'**').replace(/<[^>]*>/g,'');
 return {nazwa:t.nazwa,dzial:t.dzial,podkategoria:t.podkategoria,scan:t.scan,photo:'',source:t.id,opisLista:t.opisLista.map(text),legenda:t.legenda||[],tabelaNaglowki:[...t.tabelaNaglowki],tabelaWiersze:t.tabelaWiersze.map(r=>[...r]),badges:[t.badge,t.badge2].filter(Boolean),gabaryt:!!t.gabaryt,codes:t.codes,wariantyTekst:t.wariantyTekst};
}
window.PLX_ACTION=async(action,id)=>{
 try{
 const t=items.find(v=>v.id===id);
 const frame=$('#body iframe')?.contentWindow;
 if(frame)frameState='?q='+encodeURIComponent(frame.document.querySelector('#catalog-search')?.value||'')+'&dzial='+(frame.currentCategory?.()[0]||0)+'&grupa='+(frame.currentCategory?.()[1]||0);
 if(action==='delete'){
    if(confirm('Usunąć produkt „'+t.nazwa+'” ze szkicu?'))await save('p:'+id,{deleted:true,nazwa:t.nazwa});
 }else if(action==='hide')await save('p:'+id,{...rawProduct(t),hidden:!t.hidden});
 else product(t,action==='copy');
 }catch(x){report(x)}
};
function uploadOptions(type,value){
 return option('','Domyślny plik',value)+Object.entries(S.media).filter(([id])=>id.endsWith('.mp4')===(type==='video')).map(([id,f])=>option(id,f.name,value)).join('');
}
function product(t,copy=false){
 const id=t&&!copy?t.id:'new-'+crypto.randomUUID();
 const d=t?rawProduct(t):{nazwa:'',dzial:groupList()[0].id,podkategoria:0,scan:0,photo:'',badges:[],opisLista:[''],legenda:[],tabelaNaglowki:['Kod towaru','Wariant'],tabelaWiersze:[['','']]};
 if(copy){d.nazwa+=' – kopia';d.hidden=false;d.tabelaWiersze.forEach(r=>r[0]='')}
 const labels=[...new Set(['Gabaryt','Premium','Nowość','Bestseller','Polecane','Na zamówienie',...d.badges])];
 const form=pop(copy?'Duplikuj produkt':t?'Edytuj produkt':'Nowy produkt',`<div class="editor"><div class="stack">
 ${field('Nazwa produktu','nazwa',d.nazwa,'text','required')}
 <div class="pair"><label>Dział<select name="dzial">${groupList().map(g=>option(g.id,g.label,d.dzial)).join('')}</select></label><label>Podkategoria<select name="pod" required></select></label></div>
 <div id="drop" class="drop stack"><strong>Przeciągnij zdjęcie lub wybierz plik</strong><input type="file" id="photoInput" accept="image/png,image/jpeg,image/webp">
 <select name="photo" aria-label="Zdjęcie z multimediów">${uploadOptions('image',d.photo)}</select>
 <div id="crop" hidden><canvas width="840" height="840"></canvas><p>Przesuń obraz, aby wybrać kadr</p><input aria-label="Powiększenie" type="range" min="0.5" max="5" step=".02" value="1"></div></div>
 <h3>Oznaczenia</h3><div class="row">${labels.map(l=>`<label class="check"><input type="checkbox" name="label" value="${e(l)}" ${(l==='Gabaryt'?d.gabaryt:d.badges.includes(l))?'checked':''}>${e(l)}</label>`).join('')}</div>
 <div class="pair">${field('Nowość do (opcjonalnie)','until',d.until,'date')}${field('Strona drukowana (opcjonalnie)','page',d.scan?d.scan-13:'','number','min="1" max="477"')}</div>
 ${field('Opis • jeden punkt w wierszu, **pogrubienie**','opis',d.opisLista.join('\n'),'area','rows="5" required')}
 <div class="between"><h3>Warianty</h3><div class="row">${btn('row','Wiersz','mini','plus')}${btn('column','Kolumna','mini','plus')}</div></div><div class="scroll matrix"></div>
 ${field('Legenda • jeden wpis w wierszu','legend',d.legenda.join('\n'),'area')}
 </div><div class="preview"></div></div>`,async f=>{
    const v=read();
    must(v.nazwa&&v.opisLista.length&&v.tabelaNaglowki.every(Boolean)&&v.tabelaWiersze.every(r=>r[0]),'Uzupełnij nazwę, opis, nagłówki i pierwszą kolumnę tabeli.');
    must(v.podkategoria,'Wybierz podkategorię.');
    must(img||v.photo||t&&v.source,'Dodaj zdjęcie produktu.');
    if(img){
       const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.94));
       v.photo=await api('upload',{},new File([blob],v.nazwa.replace(/[^a-z0-9ąćęłńóśźż_-]/ig,'-').slice(0,70)+'.webp',{type:blob.type}));
    }
    if(!t||copy)frameState='?q='+encodeURIComponent(v.nazwa);
    await save('p:'+id,v);
 });
 const el=form.elements,canvas=$('#crop canvas'),ctx=canvas.getContext('2d'),zoom=$('#crop input');
 let img=null,dx=0,dy=0,drag=null;
 function paint(){
    if(!img)return;
    const k=740/Math.max(img.width,img.height)*Number(zoom.value);
    ctx.fillStyle='white';ctx.fillRect(0,0,840,840);ctx.drawImage(img,420-img.width*k/2+dx,420-img.height*k/2+dy,img.width*k,img.height*k);
    $('.preview img').src=canvas.toDataURL('image/jpeg',.78);
 }
 async function pick(file){
    if(!file)return;
    try{must(file.size<=15000000&&/^image\/(jpeg|png|webp)$/.test(file.type),'Wybierz JPG, PNG lub WebP do 15 MB.');
    img=await createImageBitmap(file);dx=dy=0;zoom.value=1;el.photo.value='';$('#crop').hidden=false;dirty=true;paint()}catch(x){report(x)}
 }
 $('#photoInput').onchange=ev=>pick(ev.target.files[0]);
 $('#drop').ondragover=ev=>{ev.preventDefault();$('#drop').classList.add('over')};
 $('#drop').ondragleave=()=>$('#drop').classList.remove('over');
 $('#drop').ondrop=ev=>{ev.preventDefault();$('#drop').classList.remove('over');pick(ev.dataTransfer.files[0])};
 el.photo.onchange=()=>{img=null;$('#crop').hidden=true;$('#photoInput').value='';show()};
 canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);drag=[ev.clientX,ev.clientY,dx,dy]};
 canvas.onpointermove=ev=>{if(drag){dx=drag[2]+(ev.clientX-drag[0])*840/canvas.clientWidth;dy=drag[3]+(ev.clientY-drag[1])*840/canvas.clientHeight;paint()}};
 canvas.onlostpointercapture=()=>drag=null;
 function subs(){el.pod.innerHTML=groupList().find(g=>g.id==el.dzial.value).podkategorie.map(s=>option(parseInt(s),s,d.podkategoria)).join('')||'<option value="">Najpierw dodaj podkategorię</option>'}
 el.dzial.onchange=()=>{subs();show()};subs();
 const rows=d.tabelaWiersze,cols=d.tabelaNaglowki;
 function table(){
    const cell=(s,i,j)=>`<input aria-label="${i<0?'Nagłówek':'Wiersz '+(i+1)}, kolumna ${j+1}" data-r="${i}" data-c="${j}" value="${e(s)}">`;
    $('.matrix').innerHTML=`<table><thead><tr><th></th>${cols.map((s,j)=>`<th>${cell(s,-1,j)}${j>0?btn('colDel:'+j,'Usuń','mini danger'):''}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${rows.length>1?btn('rowDel:'+i,'×','mini danger'):''}</td>${r.map((v,j)=>'<td>'+cell(v,i,j)+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
 }
 function read(){
    const lines=s=>s.split('\n').map(l=>l.trim()).filter(Boolean),labels=new FormData(form).getAll('label');
    const count=rows.filter(r=>r[1]!==''||r.slice(2).some(Boolean)).length||rows.length;
    return {...d,nazwa:el.nazwa.value.trim(),dzial:+el.dzial.value,podkategoria:+el.pod.value,scan:el.page.value?+el.page.value+13:0,photo:el.photo.value,opisLista:lines(el.opis.value),legenda:lines(el.legend.value),until:el.until.value,badges:labels.filter(v=>v!=='Gabaryt'),gabaryt:labels.includes('Gabaryt'),codes:rows.map(r=>r[0].trim()).filter(Boolean),wariantyTekst:count+' '+(count===1?'wariant':new Intl.PluralRules('pl').select(count)==='few'?'warianty':'wariantów')};
 }
 function show(){
    const v=read();
    $('.preview').innerHTML=`<div class="stack"><span class="kicker">Podgląd na żywo</span><div class="between"><strong>${e(v.badges.join(' · '))}</strong><small>${v.wariantyTekst}</small></div><img src="${e(PLX.media(v.photo,t?.full||'assets/images/logo.png'))}" alt=""><h2>${e(v.nazwa||'Nazwa produktu')}</h2>${v.opisLista.map(x=>'<p>✓ '+e(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</p>').join('')}<div class="scroll"><table>${[cols,...rows].map(r=>'<tr>'+r.map(s=>'<td>'+e(s)+'</td>').join('')+'</tr>').join('')}</table></div><small>${v.legenda.map(e).join('<br>')}</small>${v.gabaryt?'<div class="row danger"><img class="icon" src="assets/images/gabaryt.png" alt="">Przesyłka gabarytowa</div>':''}</div>`;
    paint();
 }
 form.oninput=ev=>{dirty=true;const {r,c}=ev.target.dataset;if(r!==undefined)(+r<0?cols:rows[r])[c]=ev.target.value;show()};
 form.onclick=ev=>{
    const [cmd,i]=(ev.target.closest('button')?.dataset.do||'').split(':');
    if(cmd==='row')rows.push(cols.map(()=>''));
    else if(cmd==='column'){cols.push('');rows.forEach(r=>r.push(''))}
    else if(cmd==='colDel'){cols.splice(i,1);rows.forEach(r=>r.splice(i,1))}
    else if(cmd==='rowDel')rows.splice(i,1);
    else return;
    dirty=true;table();show();if(cmd==='row')$('.matrix').scrollTop=99999;if(cmd==='column')$('.matrix').scrollLeft=99999;
 };
 table();show();
}

function groupsPage(b,tools){
 const list=structuredClone(groupList());
 function draw(){
    b.innerHTML=list.map((g,i)=>`<details><summary>${e(g.label)} · ${g.podkategorie.length}</summary><div class="stack">
    <div class="row"><input aria-label="Nazwa działu" class="grow" data-group="${i}" value="${e(g.label)}">${btn('addSub:'+i,'Podkategoria','','plus')}${btn('removeGroup:'+i,'Usuń dział','danger')}</div>
    ${g.podkategorie.map((s,j)=>`<div class="row"><strong>${parseInt(s)}.</strong><input class="grow" data-group="${i}" data-sub="${j}" aria-label="Podkategoria" value="${e(s.replace(/^\d+\.\s*/,''))}">${btn('removeSub:'+i+':'+j,'Usuń','mini danger')}</div>`).join('')}</div></details>`).join('');
 }
 tools.innerHTML=btn('addGroup','Dodaj dział','','plus')+btn('saveGroups','Zapisz szkic','primary');
 b.oninput=ev=>{
    dirty=true;
    const {group,sub}=ev.target.dataset,g=list[group];
    if(sub===undefined)g.label=ev.target.value;else g.podkategorie[sub]=parseInt(g.podkategorie[sub])+'. '+ev.target.value;
 };
 $('#page').onclick=async ev=>{
    try{
    const [cmd,i,j]=(ev.target.closest('button')?.dataset.do||'').split(':'),g=list[i];
    let open=i;
    if(cmd==='addGroup'){open=list.length;list.push({id:Math.max(7,...list.map(g=>g.id))+1,label:'Nowy dział',podkategorie:[]})}
    else if(cmd==='addSub')g.podkategorie.push((Math.max(62,...list.flatMap(g=>g.podkategorie.map(s=>parseInt(s))))+1)+'. Nowa podkategoria');
    else if(cmd==='removeGroup'){
        must(g.id>7&&!items.some(p=>p.dzial===g.id),'Podstawowe działy są połączone ze stroną główną. Usuwać można własne puste działy.');
        list.splice(i,1);
    }else if(cmd==='removeSub'){
        must(!items.some(p=>p.podkategoria===parseInt(g.podkategorie[j])),'Przenieś najpierw produkty z tej kategorii.');
        g.podkategorie.splice(j,1);
    }else if(cmd==='saveGroups'){
        must(list.every(g=>g.label.trim()&&g.podkategorie.every(s=>s.replace(/^\d+\.\s*/,'').trim())),'Wpisz wszystkie nazwy.');
        return await save('groups',list);
    }else return;
    dirty=true;draw();const details=b.children[open];if(details){details.open=true;details.scrollIntoView({block:'center'})}
    }catch(x){report(x)}
 };draw();
}
function mediaPage(b){
 b.innerHTML=`<div class="box stack"><h2>Dodaj zdjęcia lub filmy</h2><p>JPG, PNG, WebP do 12 MB lub MP4 do 100 MB. Limity hostingu na plik i żądanie wynoszą ${e(S.limit)}.</p><input type="file" id="files" multiple accept="image/png,image/webp,image/jpeg,video/mp4"><p id="uploadStatus">Pliki można przypisać do produktu, strony głównej lub skanu książki.</p></div>
 <div class="tiles">${Object.entries(S.media).reverse().map(([file,m])=>`<div class="box stack media">${file.endsWith('mp4')?'<video controls class="thumb" src="'+PLX.media(file)+'"></video>':'<img loading="lazy" class="thumb" src="'+PLX.media(file)+'" alt="">'}<strong>${e(m.name)}</strong><small>${(m.size/1048576).toFixed(2)} MB · ${m.public?'Opublikowano':'W bibliotece'}</small>${!m.public&&S.admin?btn('deleteMedia:'+file,'Usuń','danger mini'):''}</div>`).join('')}</div>`;
 $('#files').onchange=async ev=>{
    const files=[...ev.target.files];ev.target.disabled=true;
    try{for(const file of files){$('#uploadStatus').textContent='Przesyłanie '+file.name;await api('upload',{},file)}render();say('Dodano do biblioteki')}catch(x){render();report(x)}
 };
}
function bookPage(b){
 b.innerHTML=`<div class="box stack"><div class="row"><label>Skan (1–490)<input type="number" min="1" max="490" id="pg" value="1"></label>${btn('loadPage','Wczytaj skan')}</div><div id="scanEditor"></div></div>`;
 let page;
 function load(){
    page=+$('#pg').value;must(Number.isInteger(page)&&page>=1&&page<=490,'Wybierz skan od 1 do 490.');
    const d=work['scan:'+page]||{};
    $('#scanEditor').innerHTML=`<form class="pair"><img class="thumb" style="height:450px" alt="Skan" src="${PLX.media(d.file,'assets/ksiazka/'+page+'.jpg')}"><div class="stack"><h2>Skan ${page} ${page>13?' · strona '+(page-13):''}</h2><label>Biblioteka<select name="file">${uploadOptions('image',d.file)}</select></label><label>Lub wgraj nowy skan<input type="file" accept="image/jpeg,image/webp,image/png" name="local"></label>${field('Tekst dla wyszukiwarki','text',d.text??strony[page-1],'area','rows="8"')}${saveBtn}</div></form>`;
    const f=$('#scanEditor form');f.oninput=()=>dirty=true;
    f.elements.file.onchange=()=>f.querySelector('img').src=PLX.media(f.elements.file.value,'assets/ksiazka/'+page+'.jpg');
    f.onsubmit=async ev=>{ev.preventDefault();try{
        const v=values(f);const file=v.local.size?await api('upload',{},v.local):v.file;
        await save('scan:'+page,{file,text:v.text});
    }catch(x){report(x)}};
 }
 b.onclick=ev=>{if(ev.target.dataset.do==='loadPage'&&leave())try{dirty=false;load()}catch(x){report(x)}};load();
}
function usersPage(b,tools){
 tools.innerHTML=btn('account','Dodaj konto','primary','plus');
 b.innerHTML=`<div class="box"><p>Redaktorzy przygotowują szkice. Administratorzy mogą je publikować, przywracać i zarządzać kontami.</p>${Object.entries(S.accounts).map(([id,role])=>`<div class="between entry"><div><strong>${e(id)}</strong><p>${role==='admin'?'Administrator':'Redaktor'}</p></div><div class="row">${id===S.me?btn('password','Zmień hasło'):btn('account:'+id,'Rola i nowe hasło')+btn('remove:'+id,'Usuń','danger')}</div></div>`).join('')}</div>`;
}
function account(action,id){
 const remove=action==='remove',own=action==='password';
 pop(remove?'Usuń konto '+id:own?'Zmień hasło':id?'Zmień konto':'Nowe konto',`<div class="stack">
 ${!remove&&!own?field('Nazwa użytkownika lub e-mail','login',id||'','text',id?'readonly':'required autocomplete="off"')+'<label>Rola<select name="role">'+option('editor','Redaktor',S.accounts[id])+option('admin','Administrator',S.accounts[id])+'</select></label>':''}
 ${remove?'':field('Nowe hasło (min. 12 znaków)','password','','password','required autocomplete="new-password" minlength="12"')}
 ${field('Potwierdź swoim obecnym hasłem','current','','password','required autocomplete="current-password"')}
 <p>Zmiany kont wchodzą w życie od razu.</p></div>`,f=>commit(action,{login:id,...values(f)},'Zaktualizowano konto'),remove?'Usuń konto':'Zapisz teraz');
}
async function contentPage(b){
 const section=view,record=work[section]||{},staff=view==='contact',news=view==='news';
 let html='';
 if(view==='settings'){
    html=field('Tytuł kart przeglądarki (puste przywraca tytuły stron)','title',record.title)+field('Opis strony dla wyszukiwarek','description',record.description,'area')+field('Adres sklepu B2B','b2b',record.b2b||'http://b2b.plx.com.pl','url','required pattern="https?://.+"')+'<div>'+btn('password','Zmień moje hasło')+'</div>';
 }else if(view==='home'){
    const doc=new DOMParser().parseFromString(await (await fetch('index.html')).text(),'text/html');
    if(!b.isConnected)return;
    const groups={};
    for(const f of PLX.homeFields(doc))(groups[f.group]??=[]).push(f);
    html='<details open><summary>Film i zdjęcia</summary><p>Nowe pliki dodasz w Multimediach.</p><div class="pair">'+PLX.pictures.map((label,i)=>`<label>${label}<select name="pic${i}">${uploadOptions(i?'image':'video',record['pic'+i])}</select></label>`).join('')+'</div></details>'+
    Object.entries(groups).map(([name,fields])=>`<details><summary>${name}</summary><div class="stack">${fields.map(f=>field(f.value.slice(0,75),f.key,record[f.key]??f.value,f.value.length>85?'area':'text')).join('')}</div></details>`).join('');
 }else if(staff){
    html='<div class="pair">'+Object.entries({phone:'BOK',phone2:'Telefon',email:'E-mail formularza',street:'Ulica',city:'Kod pocztowy i miasto'}).map(([k,l])=>field(l,k,record[k]??PLX.addresses[k],k==='email'?'email':'text','required')).join('')+'</div>';
 }
 if(news||staff)html+='<div class="between"><h2>'+(staff?'Pracownicy':'Wpisy na stronie głównej')+'</h2>'+btn('addEntry',staff?'Dodaj osobę':'Dodaj wpis','','plus')+'</div><div class="stack" id="entries"></div>';
 b.innerHTML='<form class="stack box">'+html+'<div class="sticky">'+saveBtn+'</div></form>';
 const f=b.querySelector('form');
 const row=x=>`<div class="box stack"><div class="pair">${(staff?[['name','Imię i nazwisko'],['role','Stanowisko'],['phone','Telefon'],['email','E-mail','email']]:[['title','Tytuł'],['date','Data','date'],['body','Treść','area']]).map(([k,l,t])=>field(l,'list_'+k,x[k]??(k==='date'?new Date().toISOString().slice(0,10):''),t,staff&&k!=='name'?'':'required')).join('')}</div><div>${btn('dropEntry','Usuń','mini danger')}</div></div>`;
 if(news||staff)$('#entries').innerHTML=(staff?record.people||[]:work.news||[]).map(row).join('');
 f.onclick=ev=>{
    const cmd=ev.target.closest('button')?.dataset.do;
    if(cmd==='addEntry')$('#entries').insertAdjacentHTML('afterbegin',row({}));
    else if(cmd==='dropEntry')ev.target.closest('.box').remove();else return;
    dirty=true;
 };
 f.oninput=()=>dirty=true;
 f.onsubmit=async ev=>{
    ev.preventDefault();const obj=Object.fromEntries([...new FormData(f)].filter(([k])=>!k.startsWith('list_')));
    const list=$$('#entries > div').map(div=>Object.fromEntries([...div.querySelectorAll('input,textarea')].map(el=>[el.name.slice(5),el.value])));
    if(staff)obj.people=list;
    try{await save(section,news?list:obj)}catch(x){report(x)}
 };
}
document.addEventListener('click',async ev=>{
 const button=ev.target.closest('[data-do]');
 if(!button||busy)return;
 const [cmd,arg]=button.dataset.do.split(':');
 try{
 if(cmd==='menu')$('aside').classList.add('open');
 else if(cmd==='tab'&&leave()){view=arg;frameState='';render();window.scrollTo(0,0)}
 else if(cmd==='close'&&leave())dismiss();
 else if(cmd==='new')product();
 else if(cmd==='preview'){must(!dirty,'Zapisz pola w szkicu przed podglądem.');preview()}
 else if(cmd==='logout'&&leave()){await api('logout');location.replace('index.html')}
 else if(cmd==='publish'){
    must(!dirty,'Zapisz najpierw formularz do szkicu.');
    pop('Opublikować wspólny szkic?','<p>Wszystkie poniższe zmiany będą widoczne na stronie.</p>'+changes(),()=>commit('publish',{},'Opublikowano zmiany'),'Opublikuj');
 }else if(cmd==='discard'&&confirm('Odrzucić cały wspólny szkic i niezapisane pola?'))await commit('discard',{},'Odrzucono szkic');
 else if(cmd==='restore'&&confirm('Zastąpić wspólny szkic stanem sprzed publikacji?'))await commit('restore',{revision:+arg},'Wersja wczytana do szkicu');
 else if(cmd==='deleteMedia'&&confirm('Usunąć niepublikowany plik?'))await commit('deleteMedia',{file:arg},'Usunięto plik');
 else if(['password','account','remove'].includes(cmd)&&leave())account(cmd,arg);
 }catch(x){report(x)}
});
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('aside'))$('aside.open')?.classList.remove('open')});
(async()=>{
 if(window!==top)return login(Error('Otwórz panel bezpośrednio w przeglądarce.'));
 if(location.protocol==='file:'){
    const local='http://127.0.0.1:18875/';
    try{
        const res=await fetch(local+'panel.php?previewCheck=1',{credentials:'omit',signal:AbortSignal.timeout(1800)});
        if(res.ok&&(await res.json()).preview==='plx-local'){
            location.replace(local+'admin.html');
            return;
        }
    }catch{}
    login(Error('Otwierasz stronę z dysku. Uruchom Uruchom-panel.cmd z folderu PLX i zostaw jego okno otwarte. Gdy pojawi się adres serwera, kliknij poniżej.'));
    $('#login p').insertAdjacentHTML('afterend','<a class="btn primary" href="'+local+'admin.html">Otwórz panel lokalny</a>');
    return;
 }
 try{await api('state');render()}catch(x){login(x)}
})();
