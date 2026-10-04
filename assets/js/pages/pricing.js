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
})();

/* ---------- Billing toggle ---------- */
(function () {
    var buttons = document.querySelectorAll('[data-billing]');
    var prices = document.querySelectorAll('[data-price-monthly]');
    var perLabels = document.querySelectorAll('[data-per]');

    buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var mode = btn.dataset.billing;
            buttons.forEach(function (b) {
                b.classList.toggle('is-active', b === btn);
                b.setAttribute('aria-selected', String(b === btn));
            });
            prices.forEach(function (p) {
                p.textContent = mode === 'yearly' ? p.dataset.priceYearly : p.dataset.priceMonthly;
            });
            perLabels.forEach(function (l) {
                l.textContent = mode === 'yearly' ? '/ user / month, billed yearly' : '/ user / month';
            });
        });
    });
})();

/* ---------- FAQ accordion ---------- */
(function () {
    document.querySelectorAll('.faq-question').forEach(function (q) {
        q.addEventListener('click', function () {
            var item = q.closest('.faq-item');
            var open = item.classList.toggle('is-open');
            q.setAttribute('aria-expanded', String(open));
        });
    });
})();

/* ---------- Theme toggle shortcut ---------- */
(function () {
    document.addEventListener('keydown', function (e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'd' && !e.metaKey && !e.ctrlKey && !e.altKey) {
            var isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('nexus-theme', isDark ? 'dark' : 'light'); } catch (err) { }
        }
    });
})();
