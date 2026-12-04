/* ====================================================================
   [core/ui.js]
   jQuery-powered shared UI layer:
   • Toast notifications (window.NexusUI.toast)
   • Accessible modal dialogs ([data-modal-open])
   • Command palette / global search (Ctrl/Cmd + K)
   • Skip link, demo dropdown feedback and small a11y helpers
   ==================================================================== */
(function ($) {
    'use strict';
    if (!$) return;

    var NexusUI = window.NexusUI = window.NexusUI || {};

    /* =========================================================
       Toast notifications
       ========================================================= */
    var TOAST_ICONS = {
        success: '<path d="M20 6 9 17l-5-5"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
        warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
        danger: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'
    };
    var TOAST_TITLES = {
        success: 'Success',
        info: 'Notice',
        warning: 'Heads up',
        danger: 'Something went wrong'
    };

    function toast(message, type, title) {
        type = type || 'success';
        var $stack = $('.nx-toast-stack');
        if (!$stack.length) {
            $stack = $('<div class="nx-toast-stack" role="status" aria-live="polite" aria-atomic="false"></div>');
            $('body').append($stack);
        }

        var $el = $('<div class="nx-toast ' + type + '" role="status"></div>');
        var $icon = $('<span class="nx-toast-icon" aria-hidden="true"></span>').append(
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            (TOAST_ICONS[type] || TOAST_ICONS.info) + '</svg>'
        );
        var $body = $('<div class="nx-toast-body"></div>');
        $('<div class="nx-toast-title"></div>').text(title || TOAST_TITLES[type] || 'Notice').appendTo($body);
        $('<div class="nx-toast-copy"></div>').text(message || '').appendTo($body);
        var $close = $('<button type="button" class="nx-toast-close" aria-label="Dismiss notification">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
            '</button>');

        $el.append($icon, $body, $close);
        $stack.append($el);

        var timer = window.setTimeout(remove, 4200);
        function remove() {
            window.clearTimeout(timer);
            $el.addClass('is-out');
            window.setTimeout(function () { $el.remove(); }, 200);
        }
        $close.on('click', remove);
    }

    NexusUI.toast = toast;

    /* =========================================================
       Modal dialogs
       ========================================================= */
    var lastFocused = null;

    function focusable($root) {
        return $root.find('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])').filter(':visible');
    }

    function openModal(id) {
        var $modal = typeof id === 'string' ? $('#' + id) : $(id);
        if (!$modal.length) return;
        lastFocused = document.activeElement;
        $modal.addClass('is-open').attr('aria-hidden', 'false');
        $('body').addClass('nx-modal-open');
        window.setTimeout(function () {
            var $target = $modal.find('[data-modal-autofocus]').first();
            if (!$target.length) $target = focusable($modal).first();
            if ($target.length) $target.trigger('focus');
        }, 40);
    }

    function closeModal(modal) {
        var $modal = typeof modal === 'string' ? $('#' + modal) : $(modal);
        if (!$modal.length) return;
        $modal.removeClass('is-open').attr('aria-hidden', 'true');
        if (!$('.nx-modal.is-open').length) $('body').removeClass('nx-modal-open');
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
        lastFocused = null;
    }

    NexusUI.openModal = openModal;
    NexusUI.closeModal = closeModal;

    $(document).on('click', '[data-modal-open]', function (e) {
        e.preventDefault();
        openModal($(this).attr('data-modal-open'));
    });

    $(document).on('click', '[data-modal-close]', function (e) {
        e.preventDefault();
        closeModal($(this).closest('.nx-modal'));
    });

    $(document).on('click', '.nx-modal', function (e) {
        if (e.target === this) closeModal($(this));
    });

    $(document).on('keydown', '.nx-modal.is-open', function (e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            closeModal($(this));
            return;
        }
        if (e.key !== 'Tab') return;
        var $items = focusable($(this));
        if (!$items.length) return;
        var first = $items[0];
        var last = $items[$items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    });

    /* =========================================================
       Command palette / global search
       ========================================================= */
    var ICONS = {
        dashboard: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        tables: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
        orders: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        inventory: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        invoices: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/>',
        customers: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        reports: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
        warehouses: '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>',
        suppliers: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
        profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
        forms: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/>',
        formLayouts: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
        ui: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
        settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
        purchases: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
        products: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        stock: '<path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/>',
        accounts: '<path d="M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
        treasury: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M19 10v8M9 10v8M15 10v8"/><path d="M3 21h18"/>',
        employees: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        payroll: '<path d="M12 2v20"/><path d="M17 6.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.6 5 3 5 1.1 5 3-2.2 3-5 3-5-1.1-5-3"/>',
        projects: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M2 13h20"/>',
        sms: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7L22 7"/>',
        admin: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        returns: '<path d="M3 9h13a4 4 0 0 1 0 8H8"/><path d="m7 5-4 4 4 4"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        theme: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
    };

    var PAGES = [
        { group: 'Overview', label: 'Dashboard', hint: 'KPIs & activity', href: 'index.html', icon: 'dashboard' },
        { group: 'Sales', label: 'Invoices', hint: 'Billing', href: 'invoices.html', icon: 'invoices' },
        { group: 'Sales', label: 'Sales Orders', hint: 'Orders', href: 'sales-orders.html', icon: 'orders' },
        { group: 'Sales', label: 'Sales Returns', hint: 'RMA & credits', href: 'sales-returns.html', icon: 'returns' },
        { group: 'Sales', label: 'Customers', hint: 'Accounts', href: 'customers.html', icon: 'customers' },
        { group: 'Purchasing', label: 'Purchasing', hint: 'POs, bills & returns', href: 'purchases.html', icon: 'purchases' },
        { group: 'Purchasing', label: 'Suppliers', hint: 'Vendors', href: 'suppliers.html', icon: 'suppliers' },
        { group: 'Catalog & stock', label: 'Products', hint: 'Catalog & pricing', href: 'products.html', icon: 'products' },
        { group: 'Catalog & stock', label: 'Inventory', hint: 'Stock levels', href: 'inventory.html', icon: 'inventory' },
        { group: 'Catalog & stock', label: 'Warehouses', hint: 'Facilities', href: 'warehouses.html', icon: 'warehouses' },
        { group: 'Catalog & stock', label: 'Stock Operations', hint: 'Movements & transfers', href: 'stock.html', icon: 'stock' },
        { group: 'Accounting', label: 'Accounting', hint: 'Ledger, journals & tax', href: 'accounts.html', icon: 'accounts' },
        { group: 'Accounting', label: 'Treasury', hint: 'Payments & banks', href: 'treasury.html', icon: 'treasury' },
        { group: 'People', label: 'Employees', hint: 'HR & attendance', href: 'employees.html', icon: 'employees' },
        { group: 'People', label: 'Payroll', hint: 'Runs & payslips', href: 'payroll.html', icon: 'payroll' },
        { group: 'Operations', label: 'Projects', hint: 'Portfolio & tasks', href: 'projects.html', icon: 'projects' },
        { group: 'Operations', label: 'Calendar', hint: 'Schedule', href: 'calendar.html', icon: 'calendar' },
        { group: 'Insights', label: 'Reports', hint: 'Analytics', href: 'reports.html', icon: 'reports' },
        { group: 'Communication', label: 'SMS Center', hint: 'Templates & delivery', href: 'sms.html', icon: 'sms' },
        { group: 'Administration', label: 'Administration', hint: 'Users, audit & tenants', href: 'admin.html', icon: 'admin' },
        { group: 'Administration', label: 'Settings', hint: 'Workspace', href: 'settings.html', icon: 'settings' },
        { group: 'Administration', label: 'My Profile', hint: 'Account', href: 'profile.html', icon: 'profile' },
        { group: 'Administration', label: 'Help Center', hint: 'Support', href: 'help.html', icon: 'help' },
        { group: 'Design system', label: 'UI Elements', hint: 'Components', href: 'ui-elements.html', icon: 'ui' },
        { group: 'Design system', label: 'Form Elements', hint: 'Components', href: 'forms.html', icon: 'forms' },
        { group: 'Design system', label: 'Form Layouts', hint: 'Components', href: 'form-layouts.html', icon: 'formLayouts' },
        { group: 'Design system', label: 'Data Tables', hint: 'Components', href: 'tables.html', icon: 'tables' },
        { group: 'Quick actions', label: 'Create sales order', hint: 'New order', href: 'sales-order-create.html', icon: 'plus' },
        { group: 'Quick actions', label: 'Add customer', hint: 'New account', href: 'add-customer.html', icon: 'plus' },
        { group: 'Quick actions', label: 'Add supplier', hint: 'New vendor', href: 'add-supplier.html', icon: 'plus' },
        { group: 'Quick actions', label: 'New purchase order', hint: 'Purchasing', href: 'purchases.html', icon: 'plus' },
        { group: 'Quick actions', label: 'New journal entry', hint: 'Accounting', href: 'accounts.html', icon: 'plus' },
        { group: 'Quick actions', label: 'Toggle dark mode', hint: 'Appearance', action: 'theme', icon: 'theme' }
    ];

    var $palette = null;
    var $paletteInput = null;
    var $paletteList = null;
    var paletteIndex = 0;
    var paletteItems = [];
    var paletteLastFocus = null;

    function iconSvg(key) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[key] || ICONS.dashboard) + '</svg>';
    }

    function buildPalette() {
        if ($palette) return;
        $palette = $(
            '<div class="nx-command" id="nxCommand" role="dialog" aria-modal="true" aria-label="Search NexusERP" aria-hidden="true">' +
            '<div class="nx-command-dialog">' +
            '<div class="nx-command-search">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input class="nx-command-input" type="search" placeholder="Search pages, modules and actions…" aria-label="Search pages and actions" autocomplete="off" spellcheck="false" />' +
            '<span class="nx-command-kbd">ESC</span>' +
            '</div>' +
            '<div class="nx-command-list" role="listbox" aria-label="Results"></div>' +
            '<div class="nx-command-foot"><span><b>↑ ↓</b> to navigate</span><span><b>Enter</b> to open</span><span><b>Esc</b> to close</span></div>' +
            '</div></div>'
        );
        $('body').append($palette);
        $paletteInput = $palette.find('.nx-command-input');
        $paletteList = $palette.find('.nx-command-list');

        $paletteInput.on('input', renderPalette);
        $palette.on('click', function (e) {
            if (e.target === this) closePalette();
        });
        $paletteList.on('click', '.nx-command-item', function (e) {
            e.preventDefault();
            runPaletteItem(Number($(this).attr('data-index')));
        });
    }

    function renderPalette() {
        var q = ($paletteInput.val() || '').toLowerCase().trim();
        var filtered = PAGES.filter(function (item) {
            if (!q) return true;
            return (item.label + ' ' + item.hint + ' ' + item.group).toLowerCase().indexOf(q) !== -1;
        });
        paletteItems = filtered;
        paletteIndex = 0;
        $paletteList.empty();

        if (!filtered.length) {
            $paletteList.append('<div class="nx-command-empty">No matches. Try “orders”, “invoice” or “settings”.</div>');
            return;
        }

        var lastGroup = '';
        filtered.forEach(function (item, i) {
            if (item.group !== lastGroup) {
                $paletteList.append($('<div class="nx-command-group"></div>').text(item.group));
                lastGroup = item.group;
            }
            var $item = $(
                '<a href="' + (item.href || '#') + '" class="nx-command-item' + (i === 0 ? ' is-active' : '') + '" role="option" data-index="' + i + '" aria-selected="' + (i === 0) + '">' +
                '<span class="nx-command-item-icon" aria-hidden="true">' + iconSvg(item.icon) + '</span>' +
                '<span class="nx-command-item-label"></span>' +
                '<span class="nx-command-item-hint"></span>' +
                '</a>'
            );
            $item.find('.nx-command-item-label').text(item.label);
            $item.find('.nx-command-item-hint').text(item.hint);
            $paletteList.append($item);
        });
    }

    function highlightPalette(index) {
        if (!paletteItems.length) return;
        paletteIndex = (index + paletteItems.length) % paletteItems.length;
        var $items = $paletteList.find('.nx-command-item');
        $items.removeClass('is-active').attr('aria-selected', 'false');
        var $active = $items.eq(paletteIndex).addClass('is-active').attr('aria-selected', 'true');
        if ($active.length && $active[0].scrollIntoView) {
            $active[0].scrollIntoView({ block: 'nearest' });
        }
    }

    function runPaletteItem(index) {
        var item = paletteItems[index];
        if (!item) return;
        if (item.action === 'theme') {
            var root = document.documentElement;
            var dark = !root.classList.contains('dark');
            root.classList.toggle('dark', dark);
            try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) { }
            $('[data-theme-toggle]').attr('aria-pressed', String(dark));
            toast(dark ? 'Dark mode enabled.' : 'Light mode enabled.', 'info', 'Appearance');
            closePalette();
            return;
        }
        if (item.href) window.location.href = item.href;
    }

    function openPalette() {
        buildPalette();
        paletteLastFocus = document.activeElement;
        $palette.addClass('is-open').attr('aria-hidden', 'false');
        $('body').addClass('nx-modal-open');
        $paletteInput.val('');
        renderPalette();
        window.setTimeout(function () { $paletteInput.trigger('focus'); }, 30);
    }

    function closePalette() {
        if (!$palette) return;
        $palette.removeClass('is-open').attr('aria-hidden', 'true');
        if (!$('.nx-modal.is-open').length) $('body').removeClass('nx-modal-open');
        if (paletteLastFocus && typeof paletteLastFocus.focus === 'function') paletteLastFocus.focus();
        paletteLastFocus = null;
    }

    NexusUI.openSearch = openPalette;
    NexusUI.closeSearch = closePalette;

    $(document).on('keydown', function (e) {
        var key = e.key.toLowerCase();
        if ((e.metaKey || e.ctrlKey) && key === 'k') {
            e.preventDefault();
            if ($palette && $palette.hasClass('is-open')) closePalette();
            else openPalette();
            return;
        }
        if (!$palette || !$palette.hasClass('is-open')) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closePalette();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            highlightPalette(paletteIndex + 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            highlightPalette(paletteIndex - 1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            runPaletteItem(paletteIndex);
        }
    });

    $(document).on('click', '[data-command-open]', function (e) {
        e.preventDefault();
        openPalette();
    });

    /* The topbar search is a shortcut into the richer palette. */
    $(document).on('focusin', '.search input', function () {
        this.blur();
        openPalette();
    });
    $(document).on('click', '.search', function (e) {
        if (e.target.tagName !== 'INPUT') {
            e.preventDefault();
            openPalette();
        }
    });

    /* =========================================================
       Skip link + main landmark
       ========================================================= */
    $(function () {
        var $main = $('main.main-content').first();
        if ($main.length && !$main.attr('id')) $main.attr('id', 'main-content');
        if ($main.length) $main.attr('tabindex', '-1');
        if ($main.length && !$('.skip-link').length) {
            $('body').prepend('<a class="skip-link" href="#main-content">Skip to content</a>');
        }
    });

    $(document).on('submit', 'form[data-demo-form]', function (e) {
        e.preventDefault();
        var $form = $(this);
        var label = $form.attr('data-demo-label') || 'Record';
        var $modal = $form.closest('.nx-modal');
        if ($modal.length) closeModal($modal);
        toast(label + ' saved successfully.', 'success', 'Saved');
    });

    /* =========================================================
       Demo dropdown feedback (UI Elements page)
       ========================================================= */
    $(document).on('click', '.dd-item', function (e) {
        e.preventDefault();
        var label = $.trim($(this).text());
        toast(label + ' action selected. This is a component preview.', 'info', 'Demo action');
        $(this).closest('.dd').removeClass('is-open');
    });

    /* =========================================================
       Generic no-op links
       ========================================================= */
    $(document).on('click', 'a[href="#"]', function (e) {
        if (this.hasAttribute('data-theme-toggle') || this.hasAttribute('data-nav')) return;
        e.preventDefault();
    });
})(window.jQuery);
