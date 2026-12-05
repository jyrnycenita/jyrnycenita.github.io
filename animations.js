/* ===========================================================
   ANIMATIONS LAYER
   Hiwalay sa script.js para hindi masira ang dati mong code.
=========================================================== */
(function () {
    'use strict';

    document.documentElement.classList.add('js');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia('(hover: none)').matches;
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

    /* ---------------------------------------------------------
       1. LOADER  (kidlat + progress bar, isang beses kada session)
    --------------------------------------------------------- */
    function startLoader() {
        const seen = sessionStorage.getItem('loaderSeen');
        if (reduceMotion || seen) { document.body.classList.add('ready'); return; }

        const loader = document.createElement('div');
        loader.className = 'loader';
        loader.innerHTML =
            '<svg class="loader-bolt" viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>' +
            '<div class="loader-bar"><i></i></div>' +
            '<div class="loader-text">CHARGING</div>';
        document.body.appendChild(loader);

        const bar = $('i', loader);
        let pct = 0;
        const tick = setInterval(() => {
            pct = Math.min(pct + Math.random() * 14, 92);
            bar.style.width = pct + '%';
        }, 120);

        const minTime = new Promise(r => setTimeout(r, 1100));
        const loaded = new Promise(r => {
            if (document.readyState === 'complete') r();
            else window.addEventListener('load', r, { once: true });
        });
        Promise.all([minTime, loaded]).then(() => {
            clearInterval(tick);
            bar.style.width = '100%';
            setTimeout(() => {
                loader.classList.add('done');
                document.body.classList.add('ready');
                sessionStorage.setItem('loaderSeen', '1');
                setTimeout(() => loader.remove(), 700);
            }, 250);
        });
    }

    /* ---------------------------------------------------------
       2. ELECTRIC CANVAS  (kuryente-kuryente sa paligid ng litrato)
    --------------------------------------------------------- */
    function bolt(x1, y1, x2, y2, disp, out) {
        // midpoint displacement -> jagged na kidlat
        if (disp < 4) { out.push([x2, y2]); return; }
        const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
        const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp;
        bolt(x1, y1, mx, my, disp / 2, out);
        bolt(mx, my, x2, y2, disp / 2, out);
    }

    function makeElectric(section) {
        const canvas = document.createElement('canvas');
        canvas.className = 'electric-canvas';
        section.insertBefore(canvas, section.firstChild);
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, dpr = 1, bolts = [], visible = false, raf = 0, nextBig = performance.now() + 2500;

        const target = $('.my-picture, .aboutme-right img, .portfolio-right img, .contact-img, .profile-image img', section);

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = section.clientWidth; h = section.clientHeight;
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function aura() {
            // saan lalabas ang kuryente: gilid ng litrato kung meron, kung wala sa kanang bahagi
            if (target && target.offsetParent !== null) {
                const s = section.getBoundingClientRect(), r = target.getBoundingClientRect();
                return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
            }
            return { x: w * 0.55, y: h * 0.1, w: w * 0.4, h: h * 0.8 };
        }

        function spawn(big) {
            const a = aura();
            const edge = Math.random();
            let sx, sy;
            if (edge < 0.4)      { sx = a.x + Math.random() * a.w; sy = a.y + a.h * (0.1 + Math.random() * 0.8); }
            else if (edge < 0.7) { sx = a.x + (Math.random() < .5 ? 0 : a.w); sy = a.y + Math.random() * a.h; }
            else                 { sx = a.x + Math.random() * a.w; sy = a.y; }
            const ang = Math.random() * Math.PI * 2;
            const len = big ? 160 + Math.random() * 260 : 40 + Math.random() * 90;
            const ex = sx + Math.cos(ang) * len, ey = sy + Math.sin(ang) * len;
            const pts = [[sx, sy]];
            bolt(sx, sy, ex, ey, len * 0.55, pts);
            const branches = [];
            if (pts.length > 6) {
                for (let i = 0; i < (big ? 3 : 1); i++) {
                    const p = pts[Math.floor(pts.length * (0.3 + Math.random() * 0.5))];
                    const b = [p], bl = len * 0.4, ba = ang + (Math.random() - 0.5) * 2;
                    bolt(p[0], p[1], p[0] + Math.cos(ba) * bl, p[1] + Math.sin(ba) * bl, bl * 0.5, b);
                    branches.push(b);
                }
            }
            bolts.push({ pts, branches, life: 1, decay: big ? 0.05 : 0.11, width: big ? 2.4 : 1.3 });
        }

        function stroke(pts, width, alpha) {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.stroke();
        }

        function frame(t) {
            if (!visible) return;
            ctx.clearRect(0, 0, w, h);

            if (Math.random() < 0.18) spawn(false);
            if (t > nextBig) { spawn(true); spawn(true); nextBig = t + 2800 + Math.random() * 3500; }

            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            bolts = bolts.filter(b => b.life > 0);
            for (const b of bolts) {
                const f = b.life;
                ctx.shadowColor = '#ff1f3d'; ctx.shadowBlur = 18;
                ctx.strokeStyle = '#ff3b55';
                stroke(b.pts, b.width * 2.6, f * 0.35);
                for (const br of b.branches) stroke(br, b.width * 1.6, f * 0.3);
                ctx.shadowBlur = 6; ctx.strokeStyle = '#ffffff';
                stroke(b.pts, b.width, f);
                for (const br of b.branches) stroke(br, b.width * 0.6, f * 0.8);
                b.life -= b.decay;
            }
            ctx.globalAlpha = 1; ctx.shadowBlur = 0;
            raf = requestAnimationFrame(frame);
        }

        resize();
        window.addEventListener('resize', resize);
        new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            cancelAnimationFrame(raf);
            if (visible) raf = requestAnimationFrame(frame);
        }, { threshold: 0.05 }).observe(section);
    }

    /* ---------------------------------------------------------
       4. GLITCH text sa pangalan
    --------------------------------------------------------- */
    function glitchNames() {
        $$('.big-text span, .aboutme-center h1, .portfolio-center h1, .contact-title').forEach(el => {
            if (el.children.length) return; // iwasan ang may <span> sa loob
            el.classList.add('glitch');
            el.setAttribute('data-text', el.textContent.trim());
        });
    }

    /* ---------------------------------------------------------
       5. SCROLL REVEAL (may stagger)
    --------------------------------------------------------- */
    function scrollReveal() {
        if (reduceMotion) return;
        const groups = [
            '.icon-box', '.project-box', '.education-box', '.service-box',
            '.picture-box', '.contact-cta-text', '.profile-image',
            '.about-info-container', '.form-container', '.section-title', '.picture-title'
        ];
        const labels = $$('.section-label');
        labels.forEach(l => l.classList.add('reveal'));

        const items = [];
        groups.forEach(sel => {
            $$(sel).forEach((el, i) => {
                if (el.closest('.hero')) return;
                el.classList.add('reveal');
                el.style.setProperty('--d', (i % 4) * 0.12 + 's');
                items.push(el);
            });
        });

        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                const el = e.target;
                el.classList.add('in');
                io.unobserve(el);
                // tanggalin pagkatapos para bumalik ang normal na hover transition
                if (!el.classList.contains('section-label')) {
                    setTimeout(() => el.classList.remove('reveal', 'in'), 1100 + parseFloat(el.style.getPropertyValue('--d') || 0) * 1000);
                }
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

        [...labels, ...items].forEach(el => io.observe(el));
    }

    /* ---------------------------------------------------------
       6. 3D TILT + spotlight sa cards
    --------------------------------------------------------- */
    function tiltCards() {
        if (reduceMotion || isTouch) return;
        $$('.project-box, .service-box, .education-box, .picture-box').forEach(card => {
            const lift = card.classList.contains('picture-box') ? 0 : -8;
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                const x = e.clientX - r.left, y = e.clientY - r.top;
                const rx = ((y / r.height) - 0.5) * -8;
                const ry = ((x / r.width) - 0.5) * 8;
                card.classList.add('tilting');
                card.style.setProperty('--mx', x + 'px');
                card.style.setProperty('--my', y + 'px');
                card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(${lift}px)`;
            });
            card.addEventListener('mouseleave', () => {
                card.classList.remove('tilting');
                card.style.transform = '';
            });
        });
    }

    /* ---------------------------------------------------------
       7. NAV: scroll progress, shadow, page transition, cursor glow
    --------------------------------------------------------- */
    function navAndMisc() {
        const header = $('header');
        const prog = document.createElement('div');
        prog.className = 'scroll-progress';
        document.body.appendChild(prog);

        const onScroll = () => {
            const max = document.documentElement.scrollHeight - innerHeight;
            prog.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
            header && header.classList.toggle('scrolled', scrollY > 20);
        };
        addEventListener('scroll', onScroll, { passive: true });
        onScroll();

    }

    /* ---------------------------------------------------------
       INIT
    --------------------------------------------------------- */
    document.addEventListener('DOMContentLoaded', () => {
        startLoader();
        glitchNames();
        scrollReveal();
        tiltCards();
        navAndMisc();
        if (!reduceMotion) {
            $$('.hero, .aboutme-section, .portfolio-section, .contact-info-section, .contact-section').forEach(makeElectric);
        }
    });
})();