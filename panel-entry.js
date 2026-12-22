// Skrót musi zadziałać przed obsługą przejść między stronami.
(() => {
    const logos = '#navbar a[href="index.html"], footer img[alt="PLX Logo"]';
    document.addEventListener('click', event => {
        if (event.button !== 0 || !event.target.closest(logos)) return;
        if (!(event.ctrlKey && event.altKey) && !event.getModifierState?.('AltGraph')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        location.assign('admin.html');
    }, true);
})();
