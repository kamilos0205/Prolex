// Publiczne strony działają również z samych plików. Podgląd pobiera szkic z panelu.
(() => {
    const page=document.currentScript.dataset.page;
    if(page==='admin'||location.hostname.endsWith('.github.io'))return;
    if(parent!==window){
        try {
            if(parent.PLX_PREVIEW){
                window.PLX_LIVE=parent.PLX_PREVIEW;
                window.PLX_EDIT=page==='catalog'&&parent.PLX_EDIT;
                return;
            }
        } catch {}
    }
    if(location.protocol!=='file:')document.write('<script src="panel.php?page='+page+'"><\/script>');
})();
