/* ---------- Tabs Content ---------- */
(function () {
    'use strict';
    var tabs = document.querySelectorAll('.tab');
    var panels = document.querySelectorAll('.tab-panel');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var target = tab.dataset.tab;

            tabs.forEach(function (t) {
                var active = t === tab;
                t.classList.toggle('active', active);
                t.setAttribute('aria-selected', String(active));
            });

            panels.forEach(function (p) {
                p.classList.toggle('active', p.dataset.panel === target);
            });
        });
    });

    // Support deep links like profile.html#security
    var hash = (location.hash || '').replace('#', '');
    if (hash) {
        var match = Array.prototype.find.call(tabs, function (t) { return t.dataset.tab === hash; });
        if (match) match.click();
    }
})();
