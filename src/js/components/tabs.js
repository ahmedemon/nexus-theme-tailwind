/* ---------- Tabs Content ---------- */
(function () {
    'use strict';
    var allTabs = document.querySelectorAll('.tab');
    var tabs = Array.prototype.filter.call(allTabs, function (tab) {
        return !tab.closest('[data-tabs]');
    });
    var allPanels = document.querySelectorAll('.tab-panel');
    var panels = Array.prototype.filter.call(allPanels, function (panel) {
        return !(panel.parentElement && panel.parentElement.querySelector('[data-tabs]'));
    });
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
