(function () {
    'use strict';

    /* ---------- Modals ---------- */
    document.querySelectorAll('[data-open-modal]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var m = document.getElementById(btn.dataset.openModal);
            if (m) m.classList.add('is-open');
        });
    });

    document.querySelectorAll('.ui-modal').forEach(function (modal) {
        // Close on any [data-close-modal] inside
        modal.addEventListener('click', function (e) {
            if (e.target.closest('[data-close-modal]') || e.target === modal) {
                modal.classList.remove('is-open');
            }
        });
    });

    // Escape closes any open modal
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.ui-modal.is-open').forEach(function (m) {
                m.classList.remove('is-open');
            });
            document.querySelectorAll('.dd.is-open').forEach(function (d) {
                d.classList.remove('is-open');
            });
        }
    });

    /* ---------- Dropdown ---------- */
    document.querySelectorAll('[data-dd]').forEach(function (dd) {
        var toggle = dd.querySelector('[data-dd-toggle]');
        if (!toggle) return;
        toggle.addEventListener('click', function (e) {
            e.stopPropagation();
            dd.classList.toggle('is-open');
        });
    });
    document.addEventListener('click', function (e) {
        document.querySelectorAll('.dd.is-open').forEach(function (dd) {
            if (!dd.contains(e.target)) dd.classList.remove('is-open');
        });
    });

    // Choosing an item closes its dropdown.
    document.querySelectorAll('.dd-item').forEach(function (item) {
        item.addEventListener('click', function () {
            var dd = item.closest('.dd');
            if (dd) dd.classList.remove('is-open');
        });
    });

    /* ---------- Tabs ---------- */
    document.querySelectorAll('[data-tabs]').forEach(function (group) {
        var tabs = group.querySelectorAll('.tab');
        var scope = group.parentElement;
        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
                scope.querySelectorAll('.tab-panel').forEach(function (p) {
                    p.classList.toggle('is-active', p.dataset.panel === tab.dataset.tab);
                });
            });
        });
    });

    /* ---------- Accordion ---------- */
    document.querySelectorAll('[data-accordion] .acc-head').forEach(function (head) {
        head.addEventListener('click', function () {
            head.closest('.acc-item').classList.toggle('is-open');
        });
    });

    /* ---------- Toasts ---------- */
    var toastWrap = document.getElementById('toastWrap');
    var TOAST_ICONS = {
        success: '<path d="M20 6 9 17l-5-5"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
        warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
        danger: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'
    };
    var TOAST_TITLES = {
        success: 'Success',
        info: 'Info',
        warning: 'Warning',
        danger: 'Error'
    };
    var TOAST_COPY = {
        success: 'Your changes have been saved.',
        info: 'Here is something worth knowing.',
        warning: 'Double-check before continuing.',
        danger: 'Something went wrong. Please retry.'
    };

    function showToast(kind) {
        var el = document.createElement('div');
        el.className = 'ui-toast ' + kind;
        el.innerHTML =
            '<span class="ui-toast-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (TOAST_ICONS[kind] || '') + '</svg></span>' +
            '<div class="ui-toast-body">' +
            '<div class="ui-toast-title">' + (TOAST_TITLES[kind] || 'Notice') + '</div>' +
            '<div>' + (TOAST_COPY[kind] || '') + '</div>' +
            '</div>' +
            '<button class="ui-toast-close" type="button" aria-label="Dismiss">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
            '</button>';
        toastWrap.appendChild(el);

        function remove() {
            el.classList.add('is-out');
            setTimeout(function () { el.remove(); }, 200);
        }
        el.querySelector('.ui-toast-close').addEventListener('click', remove);
        setTimeout(remove, 3200);
    }

    document.querySelectorAll('[data-toast]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            showToast(btn.dataset.toast);
        });
    });

    /* ---------- Demo: loading button ---------- */
    var loadBtn = document.getElementById('demoLoadingBtn');
    if (loadBtn) {
        loadBtn.addEventListener('click', function () {
            if (loadBtn.classList.contains('is-loading')) return;
            loadBtn.classList.add('is-loading');
            setTimeout(function () { loadBtn.classList.remove('is-loading'); }, 1600);
        });
    }

    /* ---------- Demo: progress ring (animated on load) ---------- */
    var ring = document.querySelector('.progress-ring .meter');
    if (ring) {
        var target = 25;   // final offset (smaller = fuller circle)
        ring.style.strokeDashoffset = 263.9;
        setTimeout(function () {
            ring.style.strokeDashoffset = target * (263.9 / 100);
        }, 200);
    }
})();
