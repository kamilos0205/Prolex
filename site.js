const PLX = (()=>{
 const data=window.PLX_LIVE||{};
 const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const media=(id,fallback='')=>/^[a-f0-9]{32}\.(jpg|webp|png|mp4)$/.test(id)?'panel.php?media='+id:fallback;
 const pictures=['Film otwierający','Kadr początkowy','Producenci','Importerzy','Budowlany','Zamocowania','Wentylacja','Hydraulika','Elektryka','Ogród','Logo','Tło katalogu'];
 function link(a,v){if(/^https?:\/\/[^\s]+$/i.test(v))a.href=v}
 function settings(){
    const s=data.settings||{};
    if(s.title)document.title=s.title;
    if(s.description){
        const tag=document.querySelector('meta[name=description]')||document.head.appendChild(document.createElement('meta'));
        tag.name='description';tag.content=s.description;
    }
    document.querySelectorAll('a[href*="b2b.plx.com.pl"]').forEach(a=>link(a,s.b2b));
    document.querySelectorAll('img[src="assets/images/logo.png"]').forEach(el=>{if(data.home?.pic10)el.src=media(data.home.pic10,el.src)});
    if(data.home?.pic11)document.querySelectorAll('header img').forEach(el=>el.src=media(data.home.pic11,el.src));
 }
 function homeFields(doc){
    const fields=[];
    const names=['Wprowadzenie','Hasła','Fakty i liczby','Współpraca','Asortyment','O firmie','Kontakt'];
    doc.querySelectorAll('body > section, footer').forEach((section,i)=>{
        const tree=doc.createTreeWalker(section,4);
        let index=0,node;
        while(node=tree.nextNode()){
            const value=node.textContent.trim();
            if(!/[\p{L}\d]/u.test(value)||node.parentElement.closest('script,style,svg,video,#kontakt a,form,footer p'))continue;
            if(['ul. Głogowska 39','45-315 Opole'].includes(value))continue;
            fields.push({key:'s'+i+'t'+index++,value,node,group:names[i]||'Stopka'});
        }
    });
    return fields;
 }
 const addresses={phone:'668 380 301',phone2:'731 305 500',email:'zamowienia@plx.com.pl',street:'ul. Głogowska 39',city:'45-315 Opole'};
 function home(){
    const h=data.home||{},c={...addresses,...data.contact};
    for(const f of homeFields(document))if(h[f.key]!=null)f.node.textContent=f.node.textContent.replace(f.value,()=>h[f.key]);
    document.querySelectorAll('section img').forEach((el,i)=>{if(h['pic'+(i+2)])el.src=media(h['pic'+(i+2)],el.src)});
    const film=document.getElementById('hero-film');
    if(h.pic1)film.poster=media(h.pic1,film.poster);
    const q=s=>document.querySelector('#kontakt '+s);
    document.querySelectorAll('#kontakt a[href^="tel:"]').forEach((el,i)=>{
        el.textContent=i?c.phone2:c.phone;el.href='tel:'+el.textContent.replace(/[^\d+]/g,'');
    });
    const mail=q('a[href^="mailto:"]');mail.textContent=c.email;mail.href='mailto:'+encodeURI(c.email);
    const address=mail.parentElement.nextElementSibling.querySelectorAll('p');
    address[1].textContent=c.street;address[2].textContent=c.city;
    const foot=document.querySelectorAll('footer p');
    foot[0].textContent=c.street+', '+c.city;foot[1].textContent=c.email+' · '+c.phone;
    q('form').onsubmit=function(e){
        e.preventDefault();location.href=mail.href+'?subject=Kontakt%20PLX&body='+encodeURIComponent([...this.querySelectorAll('input,textarea')].map(el=>el.placeholder+' – '+el.value).join('\n'));
    };
    if(c.people?.length)address[0].parentElement.insertAdjacentHTML('afterend',c.people.map(x=>'<div class="border border-white/10 rounded-2xl p-6"><strong class="text-brand-accent">'+esc(x.name)+'</strong><p class="text-white">'+esc(x.role)+'</p><a class="block text-white" href="tel:'+String(x.phone).replace(/[^\d+]/g,'')+'">'+esc(x.phone)+'</a><a class="text-white" href="mailto:'+esc(x.email)+'">'+esc(x.email)+'</a></div>').join(''));
    if(data.news?.length)document.querySelector('#o-nas').insertAdjacentHTML('beforebegin','<section class="py-24 max-w-7xl mx-auto px-6"><h2 class="text-4xl font-black mb-7">Aktualności</h2><div class="grid md:grid-cols-2 gap-6">'+data.news.map(x=>'<article class="p-6 rounded-2xl border"><strong class="text-brand-accent">'+esc(x.date)+'</strong><h3 class="font-black text-2xl my-3">'+esc(x.title)+'</h3><p style="white-space:pre-line">'+esc(x.body)+'</p></article>').join('')+'</div></section>');
    document.querySelector('footer img').addEventListener('click',e=>{
        if(e.ctrlKey&&e.altKey&&e.button===0){e.preventDefault();location.href='admin.html'}
    });
 }
 function merge(changes,editing=false){
    const rows=new Map();
    const byId=new Map(produktyBaza.map(x=>[x.id,x]));
    for(const [,codes,file,scan,,old] of towary){
        const p=byId.get(old||file.slice(3,9));
        rows.set(p.id,{...p,scan,file,codes,full:'assets/produkty/'+file+'.png'});
    }
    const originals=new Map(rows);
    for(const [key,p] of Object.entries(changes)){
        if(!key.startsWith('p:'))continue;
        const id=key.slice(2),orig=rows.get(id);
        if(p.deleted||p.hidden&&!editing){rows.delete(id);continue}
        const base=orig||originals.get(p.source);
        const pic=media(p.photo,base?.full||'assets/images/logo.png');
        const badgeNames=['Nowość','Premium','Bestseller','Polecane','Na zamówienie','PROFI','Opcja Premium','SN4 na zamówienie'];
        const badges=p.badges.filter(v=>badgeNames.includes(v)&&(v!=='Nowość'||!p.until||p.until>=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})));
        const originalText=base?.opisLista.map(s=>s.replace(/<strong[^>]*>/gi,'**').replace(/<\/strong>/gi,'**').replace(/<[^>]*>/g,''));
        rows.set(id,{...p,id,dzial:Number(p.dzial),podkategoria:Number(p.podkategoria),file:orig?.file||id,
            scan:Number(p.scan)||0,full:pic,zdjecie:p.photo?pic:base?.zdjecie||pic,
            badge:badges[0],badge2:badges[1],labels:badges,
            opisLista:JSON.stringify(originalText)===JSON.stringify(p.opisLista)?base.opisLista:p.opisLista.map(s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>'))});
    }
    return [...rows.values()];
 }
 function book(){
    for(let i=0;i<490;i++)if(data['scan:'+(i+1)]?.text!=null)strony[i]=data['scan:'+(i+1)].text;
    for(const [key,p] of Object.entries(data)){
        if(!key.startsWith('p:'))continue;
        const id=key.slice(2),index=towary.findIndex(x=>(x[5]||x[2].slice(3,9))===id);
        if(index!==-1)towary.splice(index,1);
        if(!p.deleted&&!p.hidden&&p.scan){towary.push([p.nazwa,p.codes,'',Number(p.scan),[],id]);strony[p.scan-1]+=' '+p.nazwa+' '+p.codes.join(' ')}
    }
    for(const g of data.groups||[])for(const sub of g.podkategorie){
        const index=parseInt(sub)-1;
        if(index>=0&&index<grupy.length)grupy[index]=sub.replace(/^\d+\.\s*/,'');
    }
 }
 return {data,esc,media,merge,book,settings,home,homeFields,addresses,pictures};
})();
