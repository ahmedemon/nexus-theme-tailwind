/* ---------- Sticky nav shadow ---------- */
(function () {
    var nav = document.getElementById('landNav');
    if (!nav) return;
    var onScroll = function () {
        nav.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
})();

/* ---------- Mobile menu ---------- */
(function () {
    var btn = document.getElementById('landMenuBtn');
    var panel = document.getElementById('landMobilePanel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
        var open = panel.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
    });
    panel.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
            panel.classList.remove('is-open');
            btn.setAttribute('aria-expanded', 'false');
        }
    });
})();

/* ---------- Bookmark filter tabs ---------- */
(function () {
    var tabs = document.querySelectorAll('[data-bm-tab]');
    var cards = document.querySelectorAll('[data-bm-cat]');
    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var cat = tab.dataset.bmTab;
            tabs.forEach(function (t) {
                t.classList.toggle('is-active', t === tab);
                t.setAttribute('aria-selected', String(t === tab));
            });
            cards.forEach(function (card) {
                var show = cat === 'all' || card.dataset.bmCat === cat;
                card.style.display = show ? '' : 'none';
            });
        });
    });
})();

/* ---------- Theme toggle shortcut (press 'd') ---------- */
(function () {
    document.addEventListener('keydown', function (e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'd' && !e.metaKey && !e.ctrlKey && !e.altKey) {
            var isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('nexus-theme', isDark ? 'dark' : 'light'); } catch (err) { }
        }
    });
})();

/* ---------- Scroll reveal ---------- */
(function () {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        els.forEach(function (el) { el.classList.add('is-visible'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                io.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
})();
