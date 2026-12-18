'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const escapeHTML = s => String(s).replace(/[&<>"']/g, x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replace(/[^a-z0-9]/g,'');
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ikony[key]}</svg>`;
const bookURL=n=>'ksiazka.html?s='+n;
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
        // SCROLL — navbar shrink
        window.addEventListener('scroll', function () {
            const nb = document.getElementById('navbar');
            nb.style.top = window.scrollY > 60 ? '12px' : '24px';
        });

        // PRELOADER
        window.addEventListener('load', function () {
            const pre = document.getElementById('preloader');
            setTimeout(() => {
                if (pre) { pre.classList.add('opacity-0'); setTimeout(() => pre.style.display='none', 400); }
            }, 60);
        });

        // MOBILE MENU
        const ham = document.getElementById('hamburger');
        const mm = document.getElementById('mobile-menu');
        const io = document.getElementById('icon-open');
        const ic = document.getElementById('icon-close');
        let open = false;
        ham && ham.addEventListener('click', () => {
            open = !open;
            if (open) {
                mm.classList.remove('hidden');
                requestAnimationFrame(() => { mm.style.opacity='1'; mm.style.transform='translateY(0)'; });
                io.classList.add('hidden'); ic.classList.remove('hidden');
            } else {
                mm.style.opacity='0'; mm.style.transform='translateY(-8px)';
                setTimeout(() => mm.classList.add('hidden'), 250);
                io.classList.remove('hidden'); ic.classList.add('hidden');
            }
        });
        document.querySelectorAll('.mobile-link').forEach(l => l.addEventListener('click', () => {
            open = false; mm.style.opacity='0'; mm.style.transform='translateY(-8px)';
            setTimeout(() => mm.classList.add('hidden'), 250);
            io.classList.remove('hidden'); ic.classList.add('hidden');
        }));

