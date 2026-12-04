/* ====================================================================
   [3/4] tables.js
   Advanced data table (only runs when [data-tbody] exists)
   ==================================================================== */

(function () {
    'use strict';

    /* Guard: run only on the data-table page */
    if (!document.querySelector('[data-tbody]')) return;

    /* ============ Sample dataset ============ */
    var CHANNELS = ['Web', 'Retail', 'Wholesale', 'Partner'];
    var WAREHOUSES = ['Main Warehouse', 'Depot A', 'Depot B', 'Overflow Yard'];
    var STATUSES = ['Fulfilled', 'Processing', 'Pending', 'Delayed', 'Cancelled'];
    var CUSTOMERS = [
        'Delta Manufacturing', 'Orion Logistics', 'Vertex Industries', 'Northwind Traders',
        'Helios Retail Group', 'Meridian Supply Co.', 'Beacon Industrial', 'Cascade Holdings',
        'Lumen Technologies', 'Ironbridge Steel', 'Polaris Freight', 'Sable Trading',
        'Quarry Works', 'Atlas Components', 'Harborline Ltd.', 'Vanguard Systems',
        'Cobalt Metals', 'Everest Supply', 'Crestline Goods', 'Redwood Materials'
    ];
    var CARRIERS = ['FedEx', 'UPS', 'DHL', 'USPS', 'Local Courier'];
    var PAYMENTS = ['Credit Card', 'Wire Transfer', 'Net 30', 'Net 60', 'Check'];

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function toISO(d) {
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    function fmtCurrency(n) {
        return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    function fmtDate(iso) {
        var parts = iso.split('-');
        var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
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

    // Deterministic pseudo-random so the dataset is stable across reloads
    var seed = 42;
    function rand() {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    }
    function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

    var ORDERS = [];
    (function buildData() {
        var base = new Date(2025, 8, 20); // Sep 20 2025
        for (var i = 0; i < 47; i++) {
            var d = new Date(base);
            d.setDate(d.getDate() - Math.floor(rand() * 90));
            var status = pick(STATUSES);
            var amount = Math.round(1200 + rand() * 24800);
            ORDERS.push({
                id: 'SO-' + (10800 + i),
                customer: pick(CUSTOMERS),
                channel: pick(CHANNELS),
                warehouse: pick(WAREHOUSES),
                date: toISO(d),
                amount: amount,
                status: status,
                carrier: pick(CARRIERS),
                payment: pick(PAYMENTS),
                items: Math.floor(1 + rand() * 12),
                tracking: 'TRK' + (100000 + Math.floor(rand() * 899999))
            });
        }
    })();

    var STATUS_PILL = {
        Fulfilled: 'pill-success',
        Processing: 'pill-info',
        Pending: 'pill-warn',
        Delayed: 'pill-danger',
        Cancelled: 'pill-danger'
    };

    function exportOrders(ids) {
        var header = ['Order', 'Customer', 'Channel', 'Warehouse', 'Date', 'Amount', 'Status', 'Carrier', 'Payment', 'Items', 'Tracking'];
        var rows = [header];
        ORDERS.forEach(function (o) {
            if (ids && ids.length && ids.indexOf(o.id) === -1) return;
            rows.push([o.id, o.customer, o.channel, o.warehouse, o.date, o.amount, o.status, o.carrier, o.payment, o.items, o.tracking]);
        });
        var csv = rows.map(function (row) {
            return row.map(function (cell) {
                return '"' + String(cell).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\r\n');

        downloadFile('nexus-orders.csv', csv);
        if (window.NexusUI) {
            var count = Math.max(0, rows.length - 1);
            window.NexusUI.toast('Exported ' + count + ' order' + (count === 1 ? '' : 's') + ' to CSV.', 'success', 'Export ready');
        }
    }

    /* ============ State ============ */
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
        selected: new Set(),
        expanded: new Set(),
        visible: {
            status: true,
            warehouse: false
        }
    };

    /* ============ DOM refs ============ */
    var tbody = document.querySelector('[data-tbody]');
    var emptyEl = document.querySelector('[data-empty]');
    var selectAll = document.querySelector('[data-select-all]');
    var bulkBar = document.querySelector('[data-bulk-bar]');
    var bulkCount = document.querySelector('[data-bulk-count]');
    var chipsEl = document.querySelector('[data-chips]');
    var rangeInfo = document.querySelector('[data-range-info]');
    var paginationEl = document.querySelector('[data-pagination]');
    var pageSizeSel = document.querySelector('[data-page-size]');
    var colToggle = document.querySelector('[data-col-toggle]');
    var colToggleBtn = document.querySelector('[data-col-toggle-btn]');
    var colMenu = document.querySelector('[data-col-menu]');
    var densityBtn = document.querySelector('[data-density-toggle]');
    var densityLabel = document.querySelector('[data-density-label]');
    var tableSection = document.getElementById('advanced');

    /* Datepicker refs (range picker inside the toolbar) */
    var dpRoot = document.querySelector('.table-toolbar .datepicker');
    var dpHidden = dpRoot ? dpRoot.querySelector('input[type="hidden"]') : null;
    var dpClearBtn = dpRoot ? dpRoot.querySelector('.datepicker-clear') : null;

    /* ============ Filtering ============ */
    function getFiltered() {
        var q = state.query.trim().toLowerCase();

        return ORDERS.filter(function (o) {
            if (q) {
                var hay = (o.id + ' ' + o.customer + ' ' + o.warehouse + ' ' + o.tracking).toLowerCase();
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
        var key = state.sortKey;
        var dir = state.sortDir === 'asc' ? 1 : -1;
        var copy = rows.slice();

        copy.sort(function (a, b) {
            var av = a[key], bv = b[key];
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
            av = String(av).toLowerCase();
            bv = String(bv).toLowerCase();
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
            return 0;
        });

        return copy;
    }

    /* ============ Render: chips ============ */
    function renderChips() {
        var chips = [];

        if (state.query) chips.push({ key: 'query', label: 'Search: "' + state.query + '"' });
        if (state.status) chips.push({ key: 'status', label: 'Status: ' + state.status });
        if (state.channel) chips.push({ key: 'channel', label: 'Channel: ' + state.channel });
        if (state.warehouse) chips.push({ key: 'warehouse', label: 'Warehouse: ' + state.warehouse });

        /* Collapse the range into a single chip when both ends are set */
        if (state.dateFrom && state.dateTo) {
            chips.push({
                key: 'dateRange',
                label: 'Date: ' + fmtDate(state.dateFrom) + ' – ' + fmtDate(state.dateTo)
            });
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
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>' +
                '</button>';
            chipsEl.appendChild(el);
        });
    }

    /* ============ Render: table body ============ */
    function renderRows(pageRows) {
        tbody.innerHTML = '';

        pageRows.forEach(function (o) {
            var isSelected = state.selected.has(o.id);
            var isExpanded = state.expanded.has(o.id);
            var tr = document.createElement('tr');
            if (isSelected) tr.classList.add('is-selected');
            tr.dataset.id = o.id;

            var statusCell = state.visible.status
                ? '<td data-label="Status"><span class="pill ' + STATUS_PILL[o.status] + '">' + o.status + '</span></td>'
                : '';
            var warehouseCell = state.visible.warehouse
                ? '<td data-label="Warehouse" class="text-slate-500 dark:text-slate-400">' + o.warehouse + '</td>'
                : '';

            tr.innerHTML =
                '<td data-label="">' +
                '<label class="tbl-check">' +
                '<input type="checkbox" data-row-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + o.id + '" />' +
                '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
                '</label>' +
                '</td>' +
                '<td data-label="">' +
                '<button type="button" class="expand-btn' + (isExpanded ? ' is-open' : '') + '" data-expand aria-label="Toggle details" aria-expanded="' + isExpanded + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>' +
                '</button>' +
                '</td>' +
                '<td data-label="Order" class="font-semibold text-slate-800 dark:text-white">#' + o.id + '</td>' +
                '<td data-label="Customer">' + o.customer + '</td>' +
                '<td data-label="Channel"><span class="pill pill-info">' + o.channel + '</span></td>' +
                '<td data-label="Date" class="text-slate-500 dark:text-slate-400">' + fmtDate(o.date) + '</td>' +
                '<td data-label="Amount" class="text-right font-semibold">' + fmtCurrency(o.amount) + '</td>' +
                statusCell +
                warehouseCell +
                '<td data-label="">' +
                '<div class="row-actions">' +
                '<button type="button" class="row-action" data-row-action="view" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
                '<button type="button" class="row-action" data-row-action="edit" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' +
                '<button type="button" class="row-action is-danger" data-row-action="delete" aria-label="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg></button>' +
                '</div>' +
                '</td>';

            tbody.appendChild(tr);

            // Detail row
            var detail = document.createElement('tr');
            detail.className = 'detail-row' + (isExpanded ? ' is-open' : '');
            detail.dataset.detailFor = o.id;
            detail.innerHTML =
                '<td class="detail-cell" colspan="10">' +
                '<dl class="detail-inner">' +
                '<div class="detail-field"><dt>Tracking</dt><dd>' + o.tracking + '</dd></div>' +
                '<div class="detail-field"><dt>Carrier</dt><dd>' + o.carrier + '</dd></div>' +
                '<div class="detail-field"><dt>Payment</dt><dd>' + o.payment + '</dd></div>' +
                '<div class="detail-field"><dt>Line items</dt><dd>' + o.items + '</dd></div>' +
                '<div class="detail-field"><dt>Warehouse</dt><dd>' + o.warehouse + '</dd></div>' +
                '<div class="detail-field"><dt>Placed</dt><dd>' + fmtDate(o.date) + '</dd></div>' +
                '</dl>' +
                '</td>';
            tbody.appendChild(detail);
        });
    }

    /* ============ Render: empty state ============ */
    function renderEmpty() {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
            '<div class="tbl-empty">' +
            '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>' +
            '<p class="tbl-empty-title">No orders match these filters</p>' +
            '<p class="tbl-empty-copy">Try widening your date range or clearing a filter to see more results.</p>' +
            '<button type="button" class="btn-ghost mt-2" data-clear-all>Clear all filters</button>' +
            '</div>';
    }

    /* ============ Render: pagination ============ */
    function renderPagination(total, totalPages) {
        paginationEl.innerHTML = '';

        if (totalPages <= 1) return;

        var prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'page-btn';
        prev.disabled = state.page === 1;
        prev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
        prev.setAttribute('aria-label', 'Previous page');
        prev.addEventListener('click', function () { goTo(state.page - 1); });
        paginationEl.appendChild(prev);

        var pages = buildPageList(state.page, totalPages);
        pages.forEach(function (p) {
            if (p === '…') {
                var span = document.createElement('span');
                span.className = 'page-ellipsis';
                span.textContent = '…';
                paginationEl.appendChild(span);
            } else {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'page-btn' + (p === state.page ? ' is-active' : '');
                btn.textContent = p;
                btn.setAttribute('aria-label', 'Page ' + p);
                if (p === state.page) btn.setAttribute('aria-current', 'page');
                btn.addEventListener('click', function () { goTo(p); });
                paginationEl.appendChild(btn);
            }
        });

        var next = document.createElement('button');
        next.type = 'button';
        next.className = 'page-btn';
        next.disabled = state.page === totalPages;
        next.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
        next.setAttribute('aria-label', 'Next page');
        next.addEventListener('click', function () { goTo(state.page + 1); });
        paginationEl.appendChild(next);
    }

    function buildPageList(current, total) {
        var delta = 1;
        var range = [];
        var rangeWithDots = [];
        var l;

        for (var i = 1; i <= total; i++) {
            if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
                range.push(i);
            }
        }

        range.forEach(function (i) {
            if (l) {
                if (i - l === 2) rangeWithDots.push(l + 1);
                else if (i - l !== 1) rangeWithDots.push('…');
            }
            rangeWithDots.push(i);
            l = i;
        });

        return rangeWithDots;
    }

    function goTo(page) {
        state.page = page;
        render();
        var el = document.getElementById('advanced');
        if (el && window.scrollY > el.offsetTop + 200) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /* ============ Render: bulk bar ============ */
    function renderBulk() {
        var n = state.selected.size;
        bulkCount.textContent = String(n);
        bulkBar.classList.toggle('is-visible', n > 0);
    }

    /* ============ Render: select-all ============ */
    function renderSelectAll(pageRows) {
        var visibleIds = pageRows.map(function (o) { return o.id; });
        var selectedOnPage = visibleIds.filter(function (id) { return state.selected.has(id); }).length;

        selectAll.checked = visibleIds.length > 0 && selectedOnPage === visibleIds.length;
        selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < visibleIds.length;
    }

    /* ============ Render: column visibility ============ */
    function renderColMenu() {
        var cols = [
            { key: 'status', label: 'Status' },
            { key: 'warehouse', label: 'Warehouse' }
        ];
        colMenu.innerHTML = '<div class="col-toggle-head">Show columns</div>';
        cols.forEach(function (c) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'col-toggle-item';
            btn.setAttribute('role', 'menuitemcheckbox');
            btn.setAttribute('aria-checked', String(state.visible[c.key]));
            btn.dataset.col = c.key;
            btn.innerHTML =
                '<span class="col-toggle-box tbl-check-box">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="opacity:' + (state.visible[c.key] ? '1' : '0') + '"><path d="M20 6 9 17l-5-5"/></svg>' +
                '</span>' +
                c.label;
            colMenu.appendChild(btn);
        });
    }

    /* ============ Master render ============ */
    function render() {
        var filtered = getFiltered();
        var sorted = getSorted(filtered);
        var total = sorted.length;
        var totalPages = Math.max(1, Math.ceil(total / state.pageSize));

        if (state.page > totalPages) state.page = totalPages;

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
        renderPagination(total, totalPages);

        // Range info
        if (total === 0) {
            rangeInfo.textContent = 'No results';
        } else {
            var from = start + 1;
            var to = Math.min(start + state.pageSize, total);
            rangeInfo.innerHTML = 'Showing <b>' + from + '–' + to + '</b> of <b>' + total + '</b> orders';
        }

        // Column visibility
        document.querySelectorAll('th[data-col]').forEach(function (th) {
            var key = th.dataset.col;
            th.style.display = state.visible[key] ? '' : 'none';
        });

        // Sort indicator
        document.querySelectorAll('th.sortable').forEach(function (th) {
            if (th.dataset.sort === state.sortKey) {
                th.setAttribute('aria-sort', state.sortDir === 'asc' ? 'ascending' : 'descending');
            } else {
                th.setAttribute('aria-sort', 'none');
            }
        });
    }

    /* ============ Event: filters ============ */
    var debounceTimer;
    document.querySelectorAll('[data-filter]').forEach(function (input) {
        var key = input.dataset.filter;

        var handler = function () {
            state[key] = input.value;
            state.page = 1;
            render();
        };

        if (key === 'query') {
            input.addEventListener('input', function () {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(handler, 200);
            });
        } else {
            input.addEventListener('change', handler);
        }
    });

    /* ============ Event: datepicker range ============ */
    /* The datepicker's hidden input carries "YYYY-MM-DD" or "YYYY-MM-DD/YYYY-MM-DD" */
    if (dpHidden) {
        dpHidden.addEventListener('change', function () {
            var val = dpHidden.value || '';

            if (!val) {
                state.dateFrom = '';
                state.dateTo = '';
            } else if (val.indexOf('/') !== -1) {
                var parts = val.split('/');
                state.dateFrom = parts[0] || '';
                state.dateTo = parts[1] || '';
            } else {
                state.dateFrom = val;
                state.dateTo = '';
            }

            state.page = 1;
            render();
        });
    }

    /* ============ Event: clear all ============ */
    document.addEventListener('click', function (e) {
        if (!e.target.closest('[data-clear-all]')) return;

        state.query = '';
        state.status = '';
        state.channel = '';
        state.warehouse = '';
        state.dateFrom = '';
        state.dateTo = '';
        state.page = 1;

        document.querySelectorAll('[data-filter]').forEach(function (el) { el.value = ''; });

        /* Reset the datepicker too (its change event will re-render) */
        if (dpClearBtn) {
            dpClearBtn.click();
        } else {
            render();
        }
    });

    /* ============ Event: chip removal ============ */
    chipsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-chip]');
        if (!btn) return;

        var key = btn.dataset.chip;
        state.page = 1;

        /* A date chip (single or collapsed range) clears the whole datepicker */
        if (key === 'dateFrom' || key === 'dateTo' || key === 'dateRange') {
            state.dateFrom = '';
            state.dateTo = '';
            if (dpClearBtn) {
                dpClearBtn.click();   // fires change → render()
                return;
            }
            render();
            return;
        }

        state[key] = '';
        var field = document.querySelector('[data-filter="' + key + '"]');
        if (field) field.value = '';
        render();
    });

    /* ============ Event: sort ============ */
    document.querySelectorAll('th.sortable').forEach(function (th) {
        th.addEventListener('click', function () {
            var key = th.dataset.sort;
            if (state.sortKey === key) {
                state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                state.sortKey = key;
                state.sortDir = key === 'date' || key === 'amount' ? 'desc' : 'asc';
            }
            render();
        });
    });

    /* ============ Event: selection ============ */
    selectAll.addEventListener('change', function () {
        var filtered = getFiltered();
        var sorted = getSorted(filtered);
        var start = (state.page - 1) * state.pageSize;
        var pageRows = sorted.slice(start, start + state.pageSize);

        if (selectAll.checked) {
            pageRows.forEach(function (o) { state.selected.add(o.id); });
        } else {
            pageRows.forEach(function (o) { state.selected.delete(o.id); });
        }
        render();
    });

    tbody.addEventListener('change', function (e) {
        var check = e.target.closest('[data-row-check]');
        if (!check) return;
        var tr = check.closest('tr');
        var id = tr.dataset.id;
        if (check.checked) state.selected.add(id);
        else state.selected.delete(id);
        render();
    });

    document.querySelector('[data-bulk-clear]').addEventListener('click', function () {
        state.selected.clear();
        render();
    });

    /* ============ Event: bulk actions ============ */
    document.querySelectorAll('[data-bulk-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var action = btn.dataset.bulkAction;
            var n = state.selected.size;
            if (!n) return;

            if (action === 'delete') {
                if (!window.confirm('Delete ' + n + ' order' + (n === 1 ? '' : 's') + '? This cannot be undone.')) return;
                for (var i = ORDERS.length - 1; i >= 0; i--) {
                    if (state.selected.has(ORDERS[i].id)) ORDERS.splice(i, 1);
                }
                state.selected.clear();
            } else if (action === 'archive') {
                ORDERS.forEach(function (o) {
                    if (state.selected.has(o.id)) o.status = 'Cancelled';
                });
                state.selected.clear();
            } else if (action === 'export') {
                exportOrders(Array.from(state.selected));
                return;
            } else if (action === 'assign') {
                state.selected.clear();
                if (window.NexusUI) window.NexusUI.toast('Assigned ' + n + ' order' + (n === 1 ? '' : 's') + ' to the fulfillment team.', 'info', 'Orders assigned');
            }

            render();
        });
    });

    /* ============ Event: expand rows ============ */
    tbody.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-expand]');
        if (!btn) return;
        var tr = btn.closest('tr');
        var id = tr.dataset.id;

        if (state.expanded.has(id)) state.expanded.delete(id);
        else state.expanded.add(id);

        render();
    });

    /* ============ Event: row actions ============ */
    tbody.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-row-action]');
        if (!btn) return;
        var tr = btn.closest('tr');
        var id = tr.dataset.id;
        var action = btn.dataset.rowAction;

        if (action === 'delete') {
            if (!window.confirm('Delete order #' + id + '?')) return;
            for (var i = ORDERS.length - 1; i >= 0; i--) {
                if (ORDERS[i].id === id) ORDERS.splice(i, 1);
            }
            state.selected.delete(id);
            state.expanded.delete(id);
            render();
        } else if (action === 'view') {
            if (state.expanded.has(id)) state.expanded.delete(id);
            else state.expanded.add(id);
            render();
        } else if (action === 'edit') {
            openOrderModal(id);
        }
    });

    /* ============ Order edit modal ============ */
    var orderModal = document.getElementById('orderModal');
    var orderForm = document.getElementById('orderForm');
    var orderSub = document.querySelector('[data-order-modal-sub]');
    var orderError = orderForm ? orderForm.querySelector('[data-order-form-error]') : null;
    var editingOrder = null;

    function openOrderModal(id) {
        if (!orderForm) return;
        var order = ORDERS.find(function (o) { return o.id === id; });
        if (!order) return;

        editingOrder = order;
        orderForm.reset();
        orderError.hidden = true;
        orderSub.textContent = id + ' · ' + order.customer;
        orderForm.elements.status.value = order.status;
        orderForm.elements.warehouse.value = order.warehouse;
        orderForm.elements.carrier.value = order.carrier;
        orderForm.elements.payment.value = order.payment;
        orderForm.elements.amount.value = order.amount;

        if (window.NexusUI) window.NexusUI.openModal(orderModal);
    }

    if (orderForm) {
        orderForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!editingOrder) return;

            var amount = Number(orderForm.elements.amount.value);
            if (!isFinite(amount) || amount <= 0) {
                orderForm.elements.amount.classList.add('nx-input-error');
                orderError.textContent = 'Enter an order value greater than zero.';
                orderError.hidden = false;
                return;
            }

            editingOrder.status = orderForm.elements.status.value;
            editingOrder.warehouse = orderForm.elements.warehouse.value;
            editingOrder.carrier = orderForm.elements.carrier.value;
            editingOrder.payment = orderForm.elements.payment.value;
            editingOrder.amount = amount;

            render();

            if (window.NexusUI) {
                window.NexusUI.toast(editingOrder.id + ' updated.', 'success', 'Order saved');
                window.NexusUI.closeModal(orderModal);
            }
        });

        orderForm.addEventListener('input change', function (e) {
            if (e.target.matches('input, select')) {
                e.target.classList.remove('nx-input-error');
                orderError.hidden = true;
            }
        });
    }

    /* ============ Event: page size ============ */
    pageSizeSel.addEventListener('change', function () {
        state.pageSize = Number(pageSizeSel.value);
        state.page = 1;
        render();
    });

    /* ============ Event: column toggle ============ */
    colToggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = colToggle.classList.toggle('is-open');
        colToggleBtn.setAttribute('aria-expanded', String(open));
    });

    colMenu.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-col]');
        if (!btn) return;
        var key = btn.dataset.col;
        state.visible[key] = !state.visible[key];
        renderColMenu();
        render();
    });

    document.addEventListener('click', function (e) {
        if (!colToggle.contains(e.target)) {
            colToggle.classList.remove('is-open');
            colToggleBtn.setAttribute('aria-expanded', 'false');
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            colToggle.classList.remove('is-open');
            colToggleBtn.setAttribute('aria-expanded', 'false');
        }
    });

    /* ============ Event: density toggle ============ */
    densityBtn.addEventListener('click', function () {
        var compact = tableSection.classList.toggle('table-compact');
        densityLabel.textContent = compact ? 'Comfortable' : 'Compact';
    });

    /* ============ Keyboard: Shift+Click range select ============ */
    var lastClickedIndex = null;
    tbody.addEventListener('click', function (e) {
        var check = e.target.closest('[data-row-check]');
        if (!check || !e.shiftKey) return;

        var rows = Array.prototype.slice.call(tbody.querySelectorAll('[data-row-check]'));
        var idx = rows.indexOf(check);

        if (lastClickedIndex !== null && lastClickedIndex !== idx) {
            var lo = Math.min(lastClickedIndex, idx);
            var hi = Math.max(lastClickedIndex, idx);
            var trs = Array.prototype.slice.call(tbody.querySelectorAll('tr[data-id]'));
            for (var i = lo; i <= hi; i++) {
                var tr = trs[i];
                if (!tr) continue;
                var id = tr.dataset.id;
                if (check.checked) state.selected.add(id);
                else state.selected.delete(id);
            }
            render();
        }
        lastClickedIndex = idx;
    });

    tbody.addEventListener('change', function (e) {
        var check = e.target.closest('[data-row-check]');
        if (!check) return;
        var rows = Array.prototype.slice.call(tbody.querySelectorAll('[data-row-check]'));
        lastClickedIndex = rows.indexOf(check);
    });

    /* ============ Boot ============ */
    renderColMenu();
    render();
})();
