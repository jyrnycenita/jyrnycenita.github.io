(function () {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const KEY = 'planeIn';
    const NS = 'http://www.w3.org/2000/svg';

    /* ---- hugis: 8 puntos bawat isa para makapag-morph ang clip-path ---- */
    const SHAPES = {
        rect:  [[0,0],[50,0],[100,0],[100,50],[100,100],[50,100],[0,100],[0,50]],
        // natupi ang kanang sulok -> hugis nose
        fold:  [[0,0],[40,0],[70,25],[100,50],[70,75],[40,100],[0,100],[0,50]],
        // final: paper dart
        plane: [[2,4],[48,28],[100,48],[100,50],[100,52],[48,72],[2,96],[20,50]]
    };
    const poly = pts => 'polygon(' + pts.map(p => p[0] + '% ' + p[1] + '%').join(',') + ')';

    const PLANE_SVG =
        '<svg viewBox="0 0 120 70" xmlns="' + NS + '">' +
        '<polygon points="2,3 58,20 120,34 58,36" fill="#232323"/>' +
        '<polygon points="2,67 58,50 120,36 58,34" fill="#111111"/>' +
        '<polygon points="2,3 24,35 58,20" fill="#2e2e2e"/>' +
        '<polygon points="2,67 24,35 58,50" fill="#0a0a0a"/>' +
        '<polygon points="24,35 58,34 120,35 58,36" fill="#e8001d"/>' +
        '<polyline points="2,3 58,20 120,34 58,36 24,35 2,3" fill="none" stroke="#e8001d" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<polyline points="2,67 58,50 120,36 58,34 24,35 2,67" fill="none" stroke="#e8001d" stroke-width="1.2" stroke-linejoin="round"/>' +
        '</svg>';

    function buildSnapshot() {
        const vw = document.documentElement.clientWidth;
        const sy = window.scrollY;
        const body = document.body;
        const cs = getComputedStyle(body);

        const snap = document.createElement('div');
        snap.className = 'plane-snap';
        snap.style.width = vw + 'px';
        snap.style.minHeight = (body.scrollHeight) + 'px';
        snap.style.paddingTop = cs.paddingTop;
        snap.style.fontFamily = cs.fontFamily;
        snap.style.fontSize = cs.fontSize;
        snap.style.lineHeight = cs.lineHeight;
        snap.style.transform = 'translateY(' + (-sy) + 'px)';

        const origNodes = Array.from(body.querySelectorAll('*'));
        Array.from(body.childNodes).forEach(n => {
            if (n.nodeType === 1 && /^(SCRIPT|NOSCRIPT)$/.test(n.tagName)) return;
            if (n.nodeType === 1 && n.classList.contains('plane-stage')) return;
            snap.appendChild(n.cloneNode(true));
        });

        
        const cloneNodes = Array.from(snap.querySelectorAll('*'));
        const orig = origNodes.filter(n => !n.closest('.plane-stage'));
        const origFiltered = orig.filter(n => !(n.closest('script') || n.tagName === 'SCRIPT'));
        const cloneFiltered = cloneNodes.filter(n => n.tagName !== 'SCRIPT');
        const len = Math.min(origFiltered.length, cloneFiltered.length);
        for (let i = 0; i < len; i++) {
            const o = origFiltered[i], c = cloneFiltered[i];
            if (o.tagName !== c.tagName) break;
            const s = getComputedStyle(o);
            c.style.opacity = s.opacity;
            if (s.transform && s.transform !== 'none') c.style.transform = s.transform;
            if (o.tagName === 'CANVAS' && o.width && o.height) {
                try {
                    c.width = o.width; c.height = o.height;
                    c.getContext('2d').drawImage(o, 0, 0);
                } catch (e) { /* ignore */ }
            }
        }

        
        const header = snap.querySelector('header');
        if (header) {
            header.style.position = 'absolute';
            header.style.top = sy + 'px';
            header.style.left = '0';
        }
        snap.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        return snap;
    }

    function buildCreases() {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'plane-creases');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.innerHTML =
            
            '<polygon class="f1" points="40,0 100,50 70,25" fill="rgba(0,0,0,.16)"/>' +
            '<polygon class="f2" points="40,100 100,50 70,75" fill="rgba(0,0,0,.26)"/>' +
            '<line x1="40" y1="0" x2="100" y2="50" stroke="rgba(0,0,0,.35)" stroke-width="1"/>' +
            '<line x1="40" y1="100" x2="100" y2="50" stroke="rgba(0,0,0,.35)" stroke-width="1"/>' +
            '<line class="keel" x1="20" y1="50" x2="100" y2="50" stroke="rgba(0,0,0,.45)" stroke-width="1.4"/>' +
            '<line x1="2" y1="4" x2="48" y2="28" stroke="rgba(0,0,0,.25)" stroke-width="1"/>' +
            '<line x1="2" y1="96" x2="48" y2="72" stroke="rgba(0,0,0,.25)" stroke-width="1"/>';
        return svg;
    }

    
    function buildOutline() {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'plane-outline');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        const P = SHAPES.plane;
        const pts = [P[0], P[1], P[2], P[4], P[5], P[6], P[7]].map(p => p.join(',')).join(' ');
        svg.innerHTML =
            '<polygon points="' + pts + '"/>' +
            '<polyline points="2,4 20,50 48,28"/>' +
            '<polyline points="2,96 20,50 48,72"/>' +
            '<line x1="20" y1="50" x2="100" y2="50"/>';
        return svg;
    }

    
    let busy = false;

    function leave(href, cx, cy) {
        if (busy) return;
        busy = true;

        const pf = document.createElement('link');
        pf.rel = 'prefetch'; pf.href = href;
        document.head.appendChild(pf);

        const vw = window.innerWidth, vh = window.innerHeight;

        const stage = document.createElement('div');
        stage.className = 'plane-stage';
        const wrap = document.createElement('div');
        wrap.className = 'plane-wrap';
        const sheet = document.createElement('div');
        sheet.className = 'plane-sheet';
        wrap.appendChild(sheet);
        const outline = buildOutline();
        wrap.appendChild(outline);
        sheet.style.clipPath = poly(SHAPES.rect);
        sheet.style.webkitClipPath = poly(SHAPES.rect);

        const snap = buildSnapshot();
        const shade = document.createElement('div'); shade.className = 'plane-shade';
        const creases = buildCreases();
        sheet.append(snap, shade, creases);

        
        const dprS = Math.min(window.devicePixelRatio || 1, 2);
        const smokeCv = document.createElement('canvas');
        smokeCv.className = 'plane-smoke';
        smokeCv.width = Math.round(vw * dprS);
        smokeCv.height = Math.round(vh * dprS);
        smokeCv.style.cssText = 'position:absolute;top:0;left:0;width:' + vw + 'px;height:' + vh + 'px;pointer-events:none;';
        const sctx = smokeCv.getContext('2d');
        sctx.setTransform(dprS, 0, 0, dprS, 0, 0);

        
        const puffImg = document.createElement('canvas');
        puffImg.width = puffImg.height = 64;
        (function () {
            const g = puffImg.getContext('2d');
            const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            gr.addColorStop(0,    'rgba(238,242,250,1)');
            gr.addColorStop(0.35, 'rgba(214,221,235,.55)');
            gr.addColorStop(1,    'rgba(198,206,224,0)');
            g.fillStyle = gr;
            g.fillRect(0, 0, 64, 64);
        })();

        let puffs = [], smokeRaf = 0, lastTail = null;

        const smokeFrame = now => {
            sctx.clearRect(0, 0, vw, vh);
            puffs = puffs.filter(p => now - p.t < p.life);
            for (const p of puffs) {
                const age = now - p.t, k = age / p.life;
                const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 2));     
                const a = p.a * Math.min(1, age / 80) * Math.pow(1 - k, 1.6);   
                sctx.globalAlpha = a;
                sctx.drawImage(puffImg, p.x + p.vx * age - r, p.y + p.vy * age - r, r * 2, r * 2);
            }
            sctx.globalAlpha = 1;
            smokeRaf = puffs.length ? requestAnimationFrame(smokeFrame) : 0;
        };

        const emitSmoke = (x, y, unit) => {
            const now = performance.now();
            const base = Math.max(0.55, Math.min(1.2, unit / 220));   
            let n = 1;
            if (lastTail) n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(x - lastTail[0], y - lastTail[1]) / 4)));
            for (let i = 1; i <= n; i++) {
                const f = lastTail ? i / n : 1;
                const px = lastTail ? lastTail[0] + (x - lastTail[0]) * f : x;
                const py = lastTail ? lastTail[1] + (y - lastTail[1]) * f : y;
                const r0 = (3.5 + Math.random() * 3.5) * base;
                puffs.push({
                    x: px + (Math.random() - 0.5) * 3, y: py + (Math.random() - 0.5) * 3,
                    vx: (Math.random() - 0.5) * 0.02,                 
                    vy: -0.006 - Math.random() * 0.014,               
                    r0, r1: r0 * (4 + Math.random() * 3),
                    a: 0.16 + Math.random() * 0.08,
                    t: now, life: 1300 + Math.random() * 900
                });
            }
            lastTail = [x, y];
            if (!smokeRaf) smokeRaf = requestAnimationFrame(smokeFrame);
        };

        stage.append(smokeCv, wrap);
        document.body.appendChild(stage);
        document.body.style.overflow = 'hidden';
        stage.classList.add('on');

        
        const T_ZOOM  = 850;    
        const T_HOLD  = 220;    
        const T_FOLD1 = 480;    
        const T_FOLD2 = 500;    
        const T_SPIN  = 1500;   
        const T_FLY   = 1100;  

        const ease = 'cubic-bezier(.45,.05,.25,1)';
        const fill = { fill: 'forwards', easing: ease };
        const clipFrames = (a, b) => [
            { clipPath: poly(a), webkitClipPath: poly(a) },
            { clipPath: poly(b), webkitClipPath: poly(b) }
        ];

        
        const s1 = 0.5;
        wrap.animate([
            { transform: 'translate(0,0) rotate(0deg) scale(1)' },
            { transform: 'translate(0,0) rotate(-1.5deg) scale(' + s1 + ')' }
        ], { duration: T_ZOOM, ...fill });

        
        const tF1 = T_ZOOM + T_HOLD;
        creases.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: tF1, fill: 'forwards' });
        sheet.animate(clipFrames(SHAPES.rect, SHAPES.fold), { duration: T_FOLD1, delay: tF1, ...fill });
        shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T_FOLD1, delay: tF1, fill: 'forwards' });

        
        const t2 = tF1 + T_FOLD1;
        sheet.animate(clipFrames(SHAPES.fold, SHAPES.plane), { duration: T_FOLD2, delay: t2, ...fill });
        wrap.animate([
            { transform: 'translate(0,0) rotate(-1.5deg) scale(' + s1 + ')' },
            { transform: 'translate(0,0) rotate(0deg) scale(' + (s1 * 0.85) + ')' }
        ], { duration: T_FOLD2, delay: t2, ...fill });

        
        outline.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: t2 + T_FOLD2 * 0.7, fill: 'forwards' });
        setTimeout(() => wrap.classList.add('glow'), t2 + T_FOLD2 * 0.7);

        
        const sBig = s1 * 0.85;                 
        const s2 = sBig * 0.47;                 
        const sEnd = s2 * 0.45;                 
        const halfY = 0.46 * vh * s2;           
        const marg = 0.03 * Math.min(vw, vh);   
        const rx = Math.max(vw * 0.15, vw / 2 - halfY - marg);   
        const H = vh / 2 - halfY - marg;                         
        const ry = Math.max(vh * 0.15, H / 1.2);                 
        const ey = -ry * 0.2;                   
        const deg = r => r * 180 / Math.PI;
        const sm = x => x * x * (3 - 2 * x);
        const tf = (x, y, rot, sc) => 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
        let prevAng = 0;                        
        const unwrap = a => {
            while (a - prevAng > 180) a -= 360;
            while (a - prevAng < -180) a += 360;
            prevAng = a;
            return a;
        };
        const bez = (B, t) => {
            const u = 1 - t;
            const x = u*u*u*B[0][0] + 3*u*u*t*B[1][0] + 3*u*t*t*B[2][0] + t*t*t*B[3][0];
            const y = u*u*u*B[0][1] + 3*u*u*t*B[1][1] + 3*u*t*t*B[2][1] + t*t*t*B[3][1];
            const dx = 3*u*u*(B[1][0]-B[0][0]) + 6*u*t*(B[2][0]-B[1][0]) + 3*t*t*(B[3][0]-B[2][0]);
            const dy = 3*u*u*(B[1][1]-B[0][1]) + 6*u*t*(B[2][1]-B[1][1]) + 3*t*t*(B[3][1]-B[2][1]);
            return { x, y, a: deg(Math.atan2(dy, dx)) };
        };

       
        const T_LEAD = 620;
        const tLead = t2 + T_FOLD2 + 60;
        const B1 = [[0, 0], [rx * 0.5, 0], [rx, 0], [rx, ey]];
        const leadFrames = [];
        for (let i = 0; i <= 30; i++) {
            const t = i / 30, p = bez(B1, t);
            leadFrames.push({ transform: tf(p.x, p.y, unwrap(p.a), sBig + (s2 - sBig) * sm(t)), offset: t });
        }
        wrap.animate(leadFrames, { duration: T_LEAD, delay: tLead, easing: 'ease-in', fill: 'forwards' });

        
        const tLoop = tLead + T_LEAD;
        const loopFrames = [];
        const N = 180;
        for (let i = 0; i <= N; i++) {
            const u = i / N, phi = Math.PI / 2 + (3 * Math.PI / 2) * u;  
            const x = rx * Math.sin(phi), y = ey + ry * Math.cos(phi);
            const a = unwrap(deg(Math.atan2(-ry * Math.sin(phi), rx * Math.cos(phi))));
            loopFrames.push({ transform: tf(x, y, a, s2), offset: u });
        }
        wrap.animate(loopFrames, { duration: T_SPIN, delay: tLoop, easing: 'linear', fill: 'forwards' });

        
        const t3 = tLoop + T_SPIN;
        const Ptar = [cx - vw / 2, cy - vh / 2];                          
        const E0 = [0, ey + ry];                                         
        const E1 = [E0[0] + Math.max(rx * 0.9, Math.hypot(Ptar[0] - E0[0], Ptar[1] - E0[1]) * 0.5), E0[1]];
        const d1 = Math.hypot(Ptar[0] - E1[0], Ptar[1] - E1[1]) || 1;
        const ux = (Ptar[0] - E1[0]) / d1, uy = (Ptar[1] - E1[1]) / d1;
        const noseEnd = 0.5 * vw * sEnd;                                  
        const E3 = [Ptar[0] - ux * noseEnd, Ptar[1] - uy * noseEnd];
        const E2 = [E3[0] - ux * d1 * 0.3, E3[1] - uy * d1 * 0.3];
        const flyFrames = [];
        for (let i = 0; i <= 40; i++) {
            const t = i / 40, p = bez([E0, E1, E2, E3], t);
            flyFrames.push({
                transform: tf(p.x, p.y, unwrap(p.a), s2 + (sEnd - s2) * sm(t)),
                offset: t
            });
        }
        const flight = wrap.animate(flyFrames, { duration: T_FLY, delay: t3, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' });

        
        const t0 = performance.now();
        const tArrive = t3 + T_FLY;              
        const T_STAY = 900;                       

        
        const ripple = document.createElement('div');
        ripple.className = 'plane-ripple';
        ripple.style.left = cx + 'px';
        ripple.style.top = cy + 'px';
        stage.appendChild(ripple);
        ripple.animate([
            { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
            { transform: 'translate(-50%,-50%) scale(.6)', opacity: .95, offset: .25 },
            { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }
        ], { duration: 700, delay: tArrive - 120, fill: 'both', easing: 'ease-out' });
        let done = false;
        const tick = () => {
            const el = performance.now() - t0;
            if (el >= tLead && !done) {
                if (el >= tArrive) {
                    done = true;                     
                } else {
                    const m = new DOMMatrix(getComputedStyle(wrap).transform);
                    const lx = -0.30 * vw;           
                    emitSmoke(vw / 2 + m.m41 + m.a * lx, vh / 2 + m.m42 + m.b * lx, Math.hypot(m.a, m.b) * vw);
                }
            }
            if (!done) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);

    
        const total = t3 + T_FLY + T_STAY;
        try {
            sessionStorage.setItem(KEY, '1');
            sessionStorage.setItem('planeFrom', (cx / vw).toFixed(4) + ',' + (cy / vh).toFixed(4));
            sessionStorage.setItem('planeW', String(Math.round(vw * sEnd)));
        } catch (e) { /* ignore */ }
        setTimeout(() => { location.href = href; }, total - 80);

       
        flight.finished && flight.finished.catch(() => {});
    }

    
    function enter() {
        const root = document.documentElement;
        let flagged = false;
        try {
            flagged = sessionStorage.getItem(KEY) === '1';
            sessionStorage.removeItem(KEY);
        } catch (e) {  }

        if (!flagged || reduceMotion) { root.classList.remove('plane-in'); return; }

        const vw = window.innerWidth, vh = window.innerHeight;
        let fx = 0.5, fy = 0.5;
        try {
            const f = (sessionStorage.getItem('planeFrom') || '').split(',').map(parseFloat);
            if (f.length === 2 && isFinite(f[0]) && isFinite(f[1])) { fx = f[0]; fy = f[1]; }
            sessionStorage.removeItem('planeFrom');
        } catch (e) { /* ignore */ }
        const ox = fx * vw, oy = fy * vh;                  

        const cover = document.createElement('div');
        cover.className = 'plane-cover';
        cover.style.setProperty('--px', ox + 'px');
        cover.style.setProperty('--py', oy + 'px');
        cover.style.setProperty('--pr', '0px');
        const plane = document.createElement('div');
        plane.className = 'plane-fly';
        plane.innerHTML = PLANE_SVG;
        document.body.append(cover, plane);
        root.classList.remove('plane-in');

        
        const corners = [[0, 0], [vw, 0], [0, vh], [vw, vh]];
        let far = corners[0], fd = 0;
        corners.forEach(c => { const d = Math.hypot(c[0] - ox, c[1] - oy); if (d > fd) { fd = d; far = c; } });
        const vx = (far[0] - ox) / (fd || 1), vy = (far[1] - oy) / (fd || 1);
        const endX = ox + vx * fd * 1.18, endY = oy + vy * fd * 1.18;
        const nx = -vy, ny = vx;                          
        const bow = Math.min(vw, vh) * 0.28;
        const P = [
            [ox, oy],
            [ox + vx * fd * 0.30 + nx * bow, oy + vy * fd * 0.30 + ny * bow],
            [ox + vx * fd * 0.70 - nx * bow * 0.6, oy + vy * fd * 0.70 - ny * bow * 0.6],
            [endX, endY]
        ];
        const bez = t => {
            const u = 1 - t;
            const x = u*u*u*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t*t*t*P[3][0];
            const y = u*u*u*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t*t*t*P[3][1];
            const dx = 3*u*u*(P[1][0]-P[0][0]) + 6*u*t*(P[2][0]-P[1][0]) + 3*t*t*(P[3][0]-P[2][0]);
            const dy = 3*u*u*(P[1][1]-P[0][1]) + 6*u*t*(P[2][1]-P[1][1]) + 3*t*t*(P[3][1]-P[2][1]);
            return { x, y, a: Math.atan2(dy, dx) * 180 / Math.PI };
        };

        
        let len = 0;
        for (let i = 1; i <= 60; i++) {
            const a0 = bez((i - 1) / 60), a1 = bez(i / 60);
            len += Math.hypot(a1.x - a0.x, a1.y - a0.y);
        }
        const DUR = Math.min(3400, Math.max(2000, len / 0.8));
        const start = performance.now();
        const W = 120, H = 70;
        let baseSc = 1;
        try { baseSc = Math.min(2, Math.max(0.5, (parseFloat(sessionStorage.getItem('planeW')) || 120) / 120)); sessionStorage.removeItem('planeW'); } catch (e) { /* ignore */ }
        let maxSeen = 0;

        const frame = now => {
            let t = Math.min((now - start) / DUR, 1);
            const e = 0.5 - Math.cos(Math.PI * t) / 2;                         
            const p = bez(e);
            
            const sc = baseSc * (1 + 1.0 * Math.sin(Math.PI * Math.min(1, e * 1.15)));   
            plane.style.transform = 'translate(' + (p.x - W / 2) + 'px,' + (p.y - H / 2) + 'px) rotate(' + p.a + 'deg) scale(' + sc + ')';
           
            const d = Math.hypot(p.x - ox, p.y - oy);
            maxSeen = Math.max(maxSeen, d);
            cover.style.setProperty('--pr', (maxSeen * 1.02) + 'px');
            if (t < 1) requestAnimationFrame(frame);
            else { cover.remove(); plane.remove(); }
        };
        requestAnimationFrame(frame);
    }

    
    function samePage(url) {
        const norm = p => p.replace(/\/index\.html$/, '/').replace(/\/$/, '');
        return url.origin === location.origin && norm(url.pathname) === norm(location.pathname);
    }

    function bindLinks() {
        if (reduceMotion) return;
        document.querySelectorAll('a[href]').forEach(a => {
            const href = a.getAttribute('href');
            if (!href || a.target === '_blank' || /^(mailto:|tel:|javascript:)/.test(href)) return;
            let url;
            try { url = new URL(href, location.href); } catch (e) { return; }
            if (url.origin !== location.origin) return;
            if (samePage(url)) return;            
            a.addEventListener('click', e => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                let cx = e.clientX, cy = e.clientY;
                if (!cx && !cy) {                      
                    const r = a.getBoundingClientRect();
                    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
                }
                leave(url.href, cx, cy);
            });
        });
    }

    
    window.addEventListener('pageshow', e => {
        if (e.persisted) {
            busy = false;
            document.querySelectorAll('.plane-stage, .plane-cover, .plane-fly').forEach(n => n.remove());
            document.body.style.overflow = '';
            document.documentElement.classList.remove('plane-in');
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { enter(); bindLinks(); });
    } else {
        enter(); bindLinks();
    }
})();


(function () {
    'use strict';

    
    const PANELS = [
        '.project-box', '.service-box', '.education-box', '.picture-box',
        '.icon-box', '.about-info-container', '.form-container',
        '.contact-cta-text', '.stat-item',
        '.left-contact', '.right-contact', '.contact-details', '.contact-form-section',
        '.contact-info-wrapper', '.image-container', '.aboutme-right', '.portfolio-right',
        '.profile-image', '.contact-img'
    ].join(',');

    
    const PAL = {
        r: { glow: '#ff1f3d', mid: '#ff3b55', core: '#ffffff', flash: '255,40,70' },
        b: { glow: '#0a4bff', mid: '#2b8cff', core: '#e6fbff', flash: '20,100,255' }
    };

    let canvas, ctx, w = 0, h = 0, dpr = 1, raf = 0;
    let bolts = [], sparks = [], flashes = [];

    /* ---------- jagged na kidlat (midpoint displacement) ---------- */
    function bolt(x1, y1, x2, y2, disp, out) {
        if (disp < 4) { out.push([x2, y2]); return; }
        const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
        const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp;
        bolt(x1, y1, mx, my, disp / 2, out);
        bolt(mx, my, x2, y2, disp / 2, out);
    }

    function makeBolt(sx, sy, ex, ey, width, decay, withBranches, c) {
        const len = Math.hypot(ex - sx, ey - sy);
        const pts = [[sx, sy]];
        bolt(sx, sy, ex, ey, len * 0.45, pts);
        const branches = [];
        if (withBranches && pts.length > 6) {
            const n = 2 + Math.floor(Math.random() * 2);
            for (let i = 0; i < n; i++) {
                const p = pts[Math.floor(pts.length * (0.25 + Math.random() * 0.55))];
                const ang = Math.atan2(ey - sy, ex - sx) + (Math.random() - 0.5) * 2.2;
                const bl = len * (0.2 + Math.random() * 0.25);
                const b = [p];
                bolt(p[0], p[1], p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl, bl * 0.5, b);
                branches.push(b);
            }
        }
        bolts.push({ pts, branches, life: 1, decay, width, c });
    }

    
    function strike(x, y) {
        
        makeBolt(x - 40 - Math.random() * 120, -10, x, y, 3, 0.045, true, 'r');
        makeBolt(x + 40 + Math.random() * 120, -10, x, y, 3, 0.045, true, 'b');

        const rays = 6 + Math.floor(Math.random() * 4);
        for (let i = 0; i < rays; i++) {
            const a = (Math.PI * 2 * i) / rays + Math.random() * 0.6;
            const len = 70 + Math.random() * 170;
            makeBolt(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len,
                     1.6, 0.07 + Math.random() * 0.04, i % 2 === 0, i % 2 === 0 ? 'r' : 'b');
        }

        const count = 38 + Math.floor(Math.random() * 14);
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1.5 + Math.random() * 8;
            const r = Math.random();
            sparks.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 1.5,
                life: 1,
                decay: 0.017 + Math.random() * 0.03,
                size: 0.8 + Math.random() * 1.8,
                c: r < 0.4 ? 'r' : r < 0.8 ? 'b' : 'w'
            });
        }

        flashes.push({ x: x - 60, y, life: 1, c: 'r' });
        flashes.push({ x: x + 60, y, life: 1, c: 'b' });

        if (!raf) raf = requestAnimationFrame(frame);
    }

    function stroke(pts, width, alpha) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.lineWidth = width;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.stroke();
    }

    function frame() {
        ctx.clearRect(0, 0, w, h);

        flashes = flashes.filter(f => f.life > 0);
        ctx.globalCompositeOperation = 'lighter';
        for (const f of flashes) {
            const col = PAL[f.c].flash;
            const r = 260 + (1 - f.life) * 220;
            const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
            g.addColorStop(0, 'rgba(' + col + ',' + (f.life * 0.26) + ')');
            g.addColorStop(0.4, 'rgba(' + col + ',' + (f.life * 0.11) + ')');
            g.addColorStop(1, 'rgba(' + col + ',0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            f.life -= 0.06;
        }
        ctx.globalCompositeOperation = 'source-over';

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // kidlat
        bolts = bolts.filter(b => b.life > 0);
        for (const b of bolts) {
            const f = b.life, pal = PAL[b.c];
            ctx.shadowColor = pal.glow; ctx.shadowBlur = 18;
            ctx.strokeStyle = pal.mid;
            stroke(b.pts, b.width * 2.6, f * 0.4);
            for (const br of b.branches) stroke(br, b.width * 1.6, f * 0.3);
            ctx.shadowBlur = 6; ctx.strokeStyle = pal.core;
            stroke(b.pts, b.width, f);
            for (const br of b.branches) stroke(br, b.width * 0.6, f * 0.8);
            b.life -= b.decay;
        }

        
        sparks = sparks.filter(s => s.life > 0);
        ctx.shadowBlur = 10;
        for (const s of sparks) {
            const px = s.x, py = s.y;
            s.x += s.vx; s.y += s.vy;
            s.vx *= 0.96; s.vy = s.vy * 0.96 + 0.22; 
            s.life -= s.decay;
            const pal = s.c === 'w' ? null : PAL[s.c];
            ctx.shadowColor = pal ? pal.glow : '#ffffff';
            ctx.strokeStyle = pal ? pal.mid : '#ffffff';
            stroke([[px, py], [s.x, s.y]], s.size, s.life);
        }

        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;

        if (bolts.length || sparks.length || flashes.length) {
            raf = requestAnimationFrame(frame);
        } else {
            raf = 0;
            ctx.clearRect(0, 0, w, h);
        }
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth; h = window.innerHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    document.addEventListener('DOMContentLoaded', () => {
        canvas = document.createElement('canvas');
        canvas.className = 'lightning-click-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText =
            'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10000;';
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);

        document.addEventListener('click', e => {
            if (!e.target.closest) return;
            if (e.target.closest('input, textarea, select')) return;
            if (!e.target.closest(PANELS)) return;
            strike(e.clientX, e.clientY);
        });
    });
})();


(function () {
    'use strict';

    const HID = 'data-href-hidden';

    const st = document.createElement('style');
    st.textContent = 'a[' + HID + ']{cursor:pointer}';
    document.head.appendChild(st);

    const linkOf = t => (t && t.closest) ? t.closest('a[href], a[' + HID + ']') : null;

    function hide(a) {
        if (a.hasAttribute(HID)) return;
        const h = a.getAttribute('href');
        if (h === null || /^\s*javascript:/i.test(h)) return;
        a.setAttribute(HID, h);
        a.removeAttribute('href');
    }
    function show(a) {
        if (!a.hasAttribute(HID)) return;
        a.setAttribute('href', a.getAttribute(HID));
        a.removeAttribute(HID);
    }

    
    document.addEventListener('pointerover', e => {
        if (e.pointerType !== 'mouse') return;
        const a = linkOf(e.target);
        if (a) hide(a);
    }, true);

    document.addEventListener('pointerout', e => {
        if (e.pointerType !== 'mouse') return;
        const a = linkOf(e.target);
        if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) show(a);
    }, true);

    
    function go(a, e) {
        let url;
        try { url = new URL(a.getAttribute(HID), location.href); } catch (err) { return; }
        e.preventDefault();
        if (e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') {
            window.open(url.href, '_blank', 'noopener');      // bagong tab
        } else {
            location.href = url.href;                          // parehong tab
        }
    }


    document.addEventListener('click', e => {
        const a = linkOf(e.target);
        if (!a || !a.hasAttribute(HID) || e.defaultPrevented) return;
        go(a, e);
    });

   
    document.addEventListener('auxclick', e => {
        if (e.button !== 1) return;
        const a = linkOf(e.target);
        if (!a || !a.hasAttribute(HID)) return;
        go(a, { ctrlKey: true, preventDefault: () => e.preventDefault() });
    });

   
    const restoreAll = () => document.querySelectorAll('a[' + HID + ']').forEach(show);
    window.addEventListener('blur', restoreAll);
    window.addEventListener('pageshow', restoreAll);
    
    window.addEventListener('focus', () => {
        if (!window.matchMedia('(hover: hover)').matches) return;
        document.querySelectorAll('a[href]:hover').forEach(hide);
    });
})();