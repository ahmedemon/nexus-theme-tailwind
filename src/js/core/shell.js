/* ====================================================================
   [1/4] main.js
   Core behaviour: sidebar drawer, nav sync, theme toggle, dropdowns, async-select
   ==================================================================== */

/* =========================================================
   NexusERP — Hybrid behavior
   • Sidebar drawer (mobile) / fixed (desktop)
   • Theme toggle (persisted)
   • Dropdown registry: profile (mobile + desktop), notifications
   ========================================================= */
(function () {
    'use strict';

    const root = document.documentElement;
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const closeBtn = document.getElementById('sidebarClose');
    const menuBtn = document.getElementById('menuOpen');
    const themeBtns = document.querySelectorAll('[data-theme-toggle]');

    const DESKTOP_BP = 1024;
    const isDesktop = () => window.innerWidth >= DESKTOP_BP;

    /* ---------- Sidebar ---------- */
    function openSidebar() {
        if (!sidebar) return;
        sidebar.classList.add('open');
        overlay && overlay.classList.add('show');
        if (!isDesktop()) document.body.style.overflow = 'hidden';
    }
    function closeSidebar() {
        if (!sidebar) return;
        sidebar.classList.remove('open');
        overlay && overlay.classList.remove('show');
        document.body.style.overflow = '';
    }

    menuBtn && menuBtn.addEventListener('click', openSidebar);
    closeBtn && closeBtn.addEventListener('click', closeSidebar);
    overlay && overlay.addEventListener('click', closeSidebar);

    /* ---------- Nav sync (sidebar + any element with [data-nav]) ---------- */
    const allNavItems = document.querySelectorAll('[data-nav]');
    function setActiveNav(key) {
        allNavItems.forEach(el => el.classList.toggle('active', el.dataset.nav === key));
    }
    allNavItems.forEach(el => {
        el.addEventListener('click', (e) => {
            if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
            setActiveNav(el.dataset.nav);
            if (el.closest('.sidebar') && !isDesktop()) closeSidebar();
        });
    });

    /* Auto-close drawer when crossing the desktop breakpoint */
    let wasDesktop = isDesktop();
    window.addEventListener('resize', () => {
        const now = isDesktop();
        if (now !== wasDesktop) { wasDesktop = now; closeSidebar(); }
    });

    /* ---------- Theme toggle ---------- */
    function applyTheme(isDark) {
        root.classList.toggle('dark', isDark);
        themeBtns.forEach(btn => btn.setAttribute('aria-pressed', String(isDark)));
        try { localStorage.setItem('nexus-theme', isDark ? 'dark' : 'light'); } catch (e) { }
    }
    applyTheme(root.classList.contains('dark'));
    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => applyTheme(!root.classList.contains('dark')));
    });

    /* =========================================================
       Dropdowns
       Every dropdown is (wrap, button, menu). One registry drives
       opening, mutual exclusion, outside-click and Escape.
       ========================================================= */
    const dropdowns = [];

    function openDropdown(entry) {
        // Only one dropdown open at a time.
        dropdowns.forEach(d => { if (d !== entry) closeDropdown(d); });
        entry.menu.classList.add('show');
        entry.btn.setAttribute('aria-expanded', 'true');
        if (entry.chevron) entry.chevron.style.transform = 'rotate(180deg)';
    }

    function closeDropdown(entry) {
        entry.menu.classList.remove('show');
        entry.btn.setAttribute('aria-expanded', 'false');
        if (entry.chevron) entry.chevron.style.transform = 'rotate(0deg)';
    }

    function closeAllDropdowns() {
        dropdowns.forEach(closeDropdown);
    }

    function registerDropdown(wrap, btn, menu) {
        if (!wrap || !btn || !menu) return;
        const entry = {
            wrap,
            btn,
            menu,
            chevron: wrap.querySelector('[data-chevron]'),
        };
        dropdowns.push(entry);

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            entry.menu.classList.contains('show')
                ? closeDropdown(entry)
                : openDropdown(entry);
        });

        // Picking an item closes the menu — except sign-out, which
        // runs its own confirm flow before deciding what to do.
        menu.querySelectorAll('a, button').forEach(item => {
            item.addEventListener('click', () => {
                if (!item.hasAttribute('data-sign-out')) closeDropdown(entry);
            });
        });
    }

    registerDropdown(
        document.getElementById('profileWrap'),
        document.getElementById('profileBtn'),
        document.getElementById('profileMenu'),
    );
    registerDropdown(
        document.getElementById('profileWrapDesktop'),
        document.getElementById('profileBtnDesktop'),
        document.getElementById('profileMenuDesktop'),
    );
    registerDropdown(
        document.getElementById('notificationWrap'),
        document.getElementById('notificationWrapBtn'),
        document.getElementById('notificationMenu'),
    );

    /* Single delegated outside-click handler for every dropdown */
    document.addEventListener('click', (e) => {
        dropdowns.forEach(entry => {
            if (!entry.wrap.contains(e.target)) closeDropdown(entry);
        });
    });

    /* Esc closes everything */
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllDropdowns();
            closeSidebar();
        }
    });

    /* ---------- Sign out (mobile + desktop) ---------- */
    document.querySelectorAll('[data-sign-out]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (window.confirm('Sign out of NexusERP?')) {
                try { localStorage.removeItem('nexus-theme'); } catch (e) { }
                window.location.reload();
            } else {
                closeAllDropdowns();
            }
        });
    });
})();
