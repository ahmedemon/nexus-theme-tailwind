/* ---------------------------------------------------------
   Sales order — LIST
   --------------------------------------------------------- */
(function () {
    'use strict';

    var tbody = document.querySelector('[data-so-tbody]');
    if (!tbody) return;

    /* ---------- Sample dataset ---------- */
    var CUSTOMERS = [
        'Delta Manufacturing', 'Orion Logistics', 'Vertex Industries', 'Northwind Traders',
        'Helios Retail Group', 'Meridian Supply Co.', 'Beacon Industrial', 'Cascade Holdings',
        'Lumen Technologies', 'Ironbridge Steel', 'Polaris Freight', 'Sable Trading',
        'Quarry Works', 'Atlas Components', 'Harborline Ltd.', 'Vanguard Systems',
        'Cobalt Metals', 'Everest Supply', 'Crestline Goods', 'Redwood Materials'
    ];
    var CHANNELS = ['Web', 'Retail', 'Wholesale', 'Partner'];
    var WAREHOUSES = ['Main Warehouse', 'Depot A', 'Depot B', 'Overflow Yard'];
    var STATUSES = ['Fulfilled', 'Processing', 'Pending', 'Delayed', 'Cancelled'];

    var STATUS_PILL = {
        Fulfilled: 'pill-success',
        Processing: 'pill-info',
        Pending: 'pill-warn',
        Delayed: 'pill-danger',
        Cancelled: 'pill-danger'
    };

    var seed = 42;
    function rand() {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    }
    function pick(a) { return a[Math.floor(rand() * a.length)]; }
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function fmtDate(s) {
        var p = s.split('-');
        return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric'
        });
    }
    function fmtMoney(n) { return '$' + n.toLocaleString('en-US'); }
    function downloadFile(filename, content, mime) {
        var blob = new Blob([content], { type: mime || 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    }
    function exportOrders(ids) {
        var header = ['Order', 'Customer', 'Channel', 'Warehouse', 'Date', 'Amount', 'Status', 'Items', 'Fulfilled'];
        var rows = [header];
        ORDERS.forEach(function (o) {
            if (ids && ids.length && ids.indexOf(o.id) === -1) return;
            rows.push([o.id, o.customer, o.channel, o.warehouse, o.date, o.amount, o.status, o.items, o.fulfilled]);
        });
        var csv = rows.map(function (row) {
            return row.map(function (cell) {
                return '"' + String(cell).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\r\n');

        downloadFile('nexus-sales-orders.csv', csv);
        if (window.NexusUI) {
            var count = Math.max(0, rows.length - 1);
            window.NexusUI.toast('Exported ' + count + ' order' + (count === 1 ? '' : 's') + ' to CSV.', 'success', 'Export ready');
        }
    }

    var ORDERS = [];
    (function build() {
        var base = new Date(2025, 8, 21);
        for (var i = 0; i < 34; i++) {
            var d = new Date(base);
            d.setDate(d.getDate() - Math.floor(rand() * 60));
            var items = Math.floor(1 + rand() * 12);
            var fulfilled = Math.floor(rand() * (items + 1));
            ORDERS.push({
                id: 'SO-' + (10800 + i),
                customer: pick(CUSTOMERS),
                channel: pick(CHANNELS),
                warehouse: pick(WAREHOUSES),
                date: iso(d),
                amount: Math.round(1200 + rand() * 24800),
                status: pick(STATUSES),
                items: items,
                fulfilled: fulfilled
            });
        }
    })();

    /* ---------- State ---------- */
    var state = {
        query: '',
        status: '',
        channel: '',
        warehouse: '',
        dateFrom: '',
        dateTo: '',
        sortKey: 'date',
        sortDir: 'desc',
        page: 1,
        pageSize: 10,
        selected: new Set()
    };

    /* ---------- DOM refs ---------- */
    var emptyEl = document.querySelector('[data-so-empty]');
    var selectAll = document.querySelector('[data-so-select-all]');
    var bulkBar = document.querySelector('[data-so-bulk-bar]');
    var bulkCount = document.querySelector('[data-so-bulk-count]');
    var chipsEl = document.querySelector('[data-so-chips]');
    var rangeInfo = document.querySelector('[data-so-range]');
    var paginationEl = document.querySelector('[data-so-pagination]');
    var pageSizeSel = document.querySelector('[data-so-page-size]');
    var dpRoot = document.querySelector('.so-toolbar [data-datepicker]');
    var dpHidden = dpRoot ? dpRoot.querySelector('input[type="hidden"]') : null;

    /* ---------- Filter / sort ---------- */
    function getFiltered() {
        var q = state.query.trim().toLowerCase();
        return ORDERS.filter(function (o) {
            if (q) {
                var hay = (o.id + ' ' + o.customer + ' ' + o.warehouse).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            if (state.status && o.status !== state.status) return false;
            if (state.channel && o.channel !== state.channel) return false;
            if (state.warehouse && o.warehouse !== state.warehouse) return false;
            if (state.dateFrom && o.date < state.dateFrom) return false;
            if (state.dateTo && o.date > state.dateTo) return false;
            return true;
        });
    }

    function getSorted(rows) {
        var k = state.sortKey;
        var dir = state.sortDir === 'asc' ? 1 : -1;
        return rows.slice().sort(function (a, b) {
            var av = a[k], bv = b[k];
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
            av = String(av).toLowerCase();
            bv = String(bv).toLowerCase();
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
            return 0;
        });
    }

    /* ---------- Render: chips ---------- */
    function renderChips() {
        var chips = [];
        if (state.query) chips.push({ key: 'query', label: 'Search: "' + state.query + '"' });
        if (state.status) chips.push({ key: 'status', label: 'Status: ' + state.status });
        if (state.channel) chips.push({ key: 'channel', label: 'Channel: ' + state.channel });
        if (state.warehouse) chips.push({ key: 'warehouse', label: 'Warehouse: ' + state.warehouse });

        if (state.dateFrom && state.dateTo) {
            chips.push({ key: 'dateRange', label: 'Date: ' + fmtDate(state.dateFrom) + ' – ' + fmtDate(state.dateTo) });
        } else if (state.dateFrom) {
            chips.push({ key: 'dateFrom', label: 'From: ' + fmtDate(state.dateFrom) });
        } else if (state.dateTo) {
            chips.push({ key: 'dateTo', label: 'To: ' + fmtDate(state.dateTo) });
        }

        chipsEl.innerHTML = '';
        chips.forEach(function (c) {
            var el = document.createElement('span');
            el.className = 'filter-chip';
            el.innerHTML =
                '<span>' + c.label.replace(/</g, '&lt;') + '</span>' +
                '<button type="button" aria-label="Remove filter" data-chip="' + c.key + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
                '</button>';
            chipsEl.appendChild(el);
        });
    }

    /* ---------- Render: rows ---------- */
    function renderRows(pageRows) {
        tbody.innerHTML = '';

        pageRows.forEach(function (o) {
            var isSelected = state.selected.has(o.id);
            var pct = o.items ? Math.round(o.fulfilled / o.items * 100) : 0;

            var tr = document.createElement('tr');
            if (isSelected) tr.classList.add('is-selected');
            tr.dataset.id = o.id;
            tr.innerHTML =
                '<td data-label="">' +
                '<label class="tbl-check">' +
                '<input type="checkbox" data-so-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + o.id + '" />' +
                '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
                '</label>' +
                '</td>' +
                '<td data-label="Order" class="font-semibold text-slate-800 dark:text-white">#' + o.id + '</td>' +
                '<td data-label="Customer">' + o.customer + '</td>' +
                '<td data-label="Channel"><span class="pill pill-info">' + o.channel + '</span></td>' +
                '<td data-label="Warehouse" class="text-slate-500 dark:text-slate-400">' + o.warehouse + '</td>' +
                '<td data-label="Date" class="text-slate-500 dark:text-slate-400">' + fmtDate(o.date) + '</td>' +
                '<td data-label="Items">' +
                '<div class="so-progress">' +
                '<div class="so-progress-bar"><span style="width:' + pct + '%"></span></div>' +
                '<span class="so-progress-label">' + o.fulfilled + '/' + o.items + '</span>' +
                '</div>' +
                '</td>' +
                '<td data-label="Amount" class="text-right font-semibold">' + fmtMoney(o.amount) + '</td>' +
                '<td data-label="Status"><span class="pill ' + STATUS_PILL[o.status] + '">' + o.status + '</span></td>' +
                '<td data-label="">' +
                '<div class="row-actions">' +
                '<a class="row-action" href="sales-order-create.html" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></a>' +
                '<a class="row-action" href="sales-order-create.html" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></a>' +
                '<button type="button" class="row-action is-danger" data-so-action="delete" aria-label="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg></button>' +
                '</div>' +
                '</td>';
            tbody.appendChild(tr);
        });
    }

    /* ---------- Render: empty ---------- */
    function renderEmpty() {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
            '<div class="tbl-empty">' +
            '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>' +
            '<p class="tbl-empty-title">No orders match these filters</p>' +
            '<p class="tbl-empty-copy">Try widening your date range or clearing a filter.</p>' +
            '<button type="button" class="btn-ghost mt-2" data-so-clear-all>Clear all filters</button>' +
            '</div>';
    }

    /* ---------- Render: pagination ---------- */
    function renderPagination(total, totalPages) {
        paginationEl.innerHTML = '';
        if (totalPages <= 1) return;

        function pageBtn(label, page, opts) {
            opts = opts || {};
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'page-btn' + (opts.active ? ' is-active' : '');
            if (opts.disabled) b.disabled = true;
            if (opts.html) b.innerHTML = opts.html; else b.textContent = label;
            if (opts.aria) b.setAttribute('aria-label', opts.aria);
            if (opts.active) b.setAttribute('aria-current', 'page');
            b.addEventListener('click', function () { goTo(page); });
            return b;
        }

        paginationEl.appendChild(pageBtn('', state.page - 1, {
            disabled: state.page === 1,
            aria: 'Previous page',
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>'
        }));

        buildPageList(state.page, totalPages).forEach(function (p) {
            if (p === '…') {
                var s = document.createElement('span');
                s.className = 'page-ellipsis';
                s.textContent = '…';
                paginationEl.appendChild(s);
            } else {
                paginationEl.appendChild(pageBtn(p, p, { active: p === state.page, aria: 'Page ' + p }));
            }
        });

        paginationEl.appendChild(pageBtn('', state.page + 1, {
            disabled: state.page === totalPages,
            aria: 'Next page',
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>'
        }));
    }

    function buildPageList(current, total) {
        var delta = 1, range = [], out = [], last;
        for (var i = 1; i <= total; i++) {
            if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) range.push(i);
        }
        range.forEach(function (i) {
            if (last) {
                if (i - last === 2) out.push(last + 1);
                else if (i - last !== 1) out.push('…');
            }
            out.push(i);
            last = i;
        });
        return out;
    }

    function goTo(p) {
        state.page = p;
        render();
        var el = document.getElementById('so-list');
        if (el && window.scrollY > el.offsetTop + 200) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /* ---------- Render: bulk + select-all ---------- */
    function renderBulk() {
        var n = state.selected.size;
        bulkCount.textContent = String(n);
        bulkBar.classList.toggle('is-visible', n > 0);
    }

    function renderSelectAll(pageRows) {
        var ids = pageRows.map(function (o) { return o.id; });
        var on = ids.filter(function (id) { return state.selected.has(id); }).length;
        selectAll.checked = ids.length > 0 && on === ids.length;
        selectAll.indeterminate = on > 0 && on < ids.length;
    }

    /* ---------- Master render ---------- */
    function render() {
        var sorted = getSorted(getFiltered());
        var total = sorted.length;
        var pages = Math.max(1, Math.ceil(total / state.pageSize));
        if (state.page > pages) state.page = pages;

        var start = (state.page - 1) * state.pageSize;
        var pageRows = sorted.slice(start, start + state.pageSize);

        if (total === 0) {
            tbody.innerHTML = '';
            renderEmpty();
        } else {
            emptyEl.hidden = true;
            renderRows(pageRows);
        }

        renderSelectAll(pageRows);
        renderBulk();
        renderChips();
        renderPagination(total, pages);

        if (total === 0) {
            rangeInfo.textContent = 'No results';
        } else {
            rangeInfo.innerHTML =
                'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
                '</b> of <b>' + total + '</b> orders';
        }

        document.querySelectorAll('[data-so-sort]').forEach(function (th) {
            if (th.dataset.soSort === state.sortKey) {
                th.setAttribute('aria-sort', state.sortDir === 'asc' ? 'ascending' : 'descending');
            } else {
                th.setAttribute('aria-sort', 'none');
            }
        });
    }

    /* ---------- Events: filters ---------- */
    var debounce;
    document.querySelectorAll('[data-so-filter]').forEach(function (input) {
        var key = input.dataset.soFilter;
        var run = function () {
            state[key] = input.value;
            state.page = 1;
            render();
        };
        if (key === 'query') {
            input.addEventListener('input', function () {
                clearTimeout(debounce);
                debounce = setTimeout(run, 200);
            });
        } else {
            input.addEventListener('change', run);
        }
    });

    /* Datepicker range sync */
    if (dpHidden) {
        dpHidden.addEventListener('change', function () {
            var v = dpHidden.value || '';
            if (!v) {
                state.dateFrom = state.dateTo = '';
            } else if (v.indexOf('/') !== -1) {
                var p = v.split('/');
                state.dateFrom = p[0] || '';
                state.dateTo = p[1] || '';
            } else {
                state.dateFrom = v;
                state.dateTo = '';
            }
            state.page = 1;
            render();
        });
    }

    /* Clear all */
    document.addEventListener('click', function (e) {
        if (!e.target.closest('[data-so-clear-all]')) return;
        state.query = state.status = state.channel = state.warehouse = '';
        state.dateFrom = state.dateTo = '';
        state.page = 1;
        document.querySelectorAll('[data-so-filter]').forEach(function (el) { el.value = ''; });
        var clearDp = dpRoot && dpRoot.querySelector('.datepicker-clear');
        if (clearDp && dpRoot.classList.contains('has-value')) {
            clearDp.click();   // fires change → render()
        } else {
            render();
        }
    });

    /* Chip removal */
    chipsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-chip]');
        if (!btn) return;
        var key = btn.dataset.chip;
        state.page = 1;

        if (key === 'dateFrom' || key === 'dateTo' || key === 'dateRange') {
            state.dateFrom = state.dateTo = '';
            var clearDp = dpRoot && dpRoot.querySelector('.datepicker-clear');
            if (clearDp && dpRoot.classList.contains('has-value')) {
                clearDp.click();
                return;
            }
            render();
            return;
        }

        state[key] = '';
        var f = document.querySelector('[data-so-filter="' + key + '"]');
        if (f) f.value = '';
        render();
    });

    /* Sorting */
    document.querySelectorAll('[data-so-sort]').forEach(function (th) {
        th.addEventListener('click', function () {
            var k = th.dataset.soSort;
            if (state.sortKey === k) {
                state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                state.sortKey = k;
                state.sortDir = (k === 'date' || k === 'amount') ? 'desc' : 'asc';
            }
            render();
        });
    });

    /* Selection */
    selectAll.addEventListener('change', function () {
        var sorted = getSorted(getFiltered());
        var start = (state.page - 1) * state.pageSize;
        var pageRows = sorted.slice(start, start + state.pageSize);
        if (selectAll.checked) pageRows.forEach(function (o) { state.selected.add(o.id); });
        else pageRows.forEach(function (o) { state.selected.delete(o.id); });
        render();
    });

    tbody.addEventListener('change', function (e) {
        var cb = e.target.closest('[data-so-check]');
        if (!cb) return;
        var id = cb.closest('tr').dataset.id;
        if (cb.checked) state.selected.add(id);
        else state.selected.delete(id);
        render();
    });

    document.querySelector('[data-so-bulk-clear]').addEventListener('click', function () {
        state.selected.clear();
        render();
    });

    /* Bulk actions */
    document.querySelectorAll('[data-so-bulk]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var action = btn.dataset.soBulk;
            var n = state.selected.size;
            if (!n) return;

            if (action === 'delete') {
                if (!window.confirm('Delete ' + n + ' order' + (n === 1 ? '' : 's') + '? This cannot be undone.')) return;
                for (var i = ORDERS.length - 1; i >= 0; i--) {
                    if (state.selected.has(ORDERS[i].id)) ORDERS.splice(i, 1);
                }
                state.selected.clear();
            } else if (action === 'fulfill') {
                ORDERS.forEach(function (o) {
                    if (state.selected.has(o.id)) { o.status = 'Fulfilled'; o.fulfilled = o.items; }
                });
                state.selected.clear();
            } else if (action === 'invoice') {
                var count = state.selected.size;
                state.selected.clear();
                if (window.NexusUI) window.NexusUI.toast('Generated ' + count + ' invoice' + (count === 1 ? '' : 's') + ' from the selected orders.', 'success', 'Invoices created');
            } else if (action === 'export') {
                exportOrders(Array.from(state.selected));
                return;
            }
            render();
        });
    });

    /* Row delete */
    tbody.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-so-action="delete"]');
        if (!btn) return;
        var id = btn.closest('tr').dataset.id;
        if (!window.confirm('Delete order #' + id + '?')) return;
        for (var i = ORDERS.length - 1; i >= 0; i--) {
            if (ORDERS[i].id === id) ORDERS.splice(i, 1);
        }
        state.selected.delete(id);
        render();
    });

    /* Page size */
    pageSizeSel.addEventListener('change', function () {
        state.pageSize = Number(pageSizeSel.value);
        state.page = 1;
        render();
    });

    /* Boot */
    render();
})();
