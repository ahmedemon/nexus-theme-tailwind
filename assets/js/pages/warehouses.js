(function () {
    'use strict';

    var tbody = document.querySelector('[data-wh-tbody]');
    if (!tbody) return;

    /* ============ Data ============ */
    var REGIONS = ['North America', 'Europe', 'Asia Pacific', 'LATAM', 'Middle East'];

    var WAREHOUSES = [
        {
            id: 'WH-001', name: 'Main Warehouse',
            city: 'San Francisco, CA', region: 'North America',
            address: '2200 Harrison Street, Suite 410',
            manager: 'Tomas Weber', contact: 't.weber@nexuserp.io',
            opened: '2019-03-14', status: 'Active',
            capacity: 120000, used: 78000,
            colorIdx: 0,
            zones: [
                { tag: 'A1', name: 'Raw materials', capacity: 40000, used: 32000 },
                { tag: 'A2', name: 'Components', capacity: 30000, used: 21500 },
                { tag: 'B1', name: 'Finished goods', capacity: 35000, used: 18900 },
                { tag: 'B2', name: 'Packaging', capacity: 15000, used: 5600 }
            ],
            activity: [
                { title: 'Received PO-4471 (Aluminium Sheet)', time: '8 min ago' },
                { title: 'Issued SO-10842 (Delta Manufacturing)', time: '32 min ago' },
                { title: 'Cycle count completed for Zone A1', time: '2 hours ago' },
                { title: 'Stock transfer to Depot B', time: 'Yesterday' }
            ]
        },
        {
            id: 'WH-002', name: 'Depot A',
            city: 'Detroit, MI', region: 'North America',
            address: '4820 Industrial Parkway',
            manager: 'Priya Nair', contact: 'p.nair@nexuserp.io',
            opened: '2020-06-22', status: 'Active',
            capacity: 80000, used: 52000,
            colorIdx: 1,
            zones: [
                { tag: 'A1', name: 'General storage', capacity: 40000, used: 27000 },
                { tag: 'A2', name: 'Cold storage', capacity: 20000, used: 14500 },
                { tag: 'B1', name: 'Hazmat', capacity: 20000, used: 10500 }
            ],
            activity: [
                { title: 'Received PO-3391 (Steel Rod)', time: '1 hour ago' },
                { title: 'Issued SO-10840', time: '4 hours ago' },
                { title: 'Temperature audit passed', time: 'Yesterday' }
            ]
        },
        {
            id: 'WH-003', name: 'Depot B',
            city: 'Singapore', region: 'Asia Pacific',
            address: '12 Jurong Industrial Ave',
            manager: 'Hana Sato', contact: 'h.sato@nexuserp.io',
            opened: '2021-01-08', status: 'Active',
            capacity: 95000, used: 88000,
            colorIdx: 2,
            zones: [
                { tag: 'A1', name: 'General storage', capacity: 35000, used: 33000 },
                { tag: 'A2', name: 'Electronics', capacity: 30000, used: 29000 },
                { tag: 'B1', name: 'Bonded storage', capacity: 30000, used: 26000 }
            ],
            activity: [
                { title: 'High utilization warning', time: '20 min ago' },
                { title: 'Received PO-5501 (Cardboard Box)', time: '3 hours ago' },
                { title: 'Outbound shipment dispatched', time: 'Yesterday' }
            ]
        },
        {
            id: 'WH-004', name: 'Overflow Yard',
            city: 'Rotterdam', region: 'Europe',
            address: 'Waalhaven O.Z. 84',
            manager: 'Diego Alvarez', contact: 'd.alvarez@nexuserp.io',
            opened: '2022-09-02', status: 'Maintenance',
            capacity: 40000, used: 12000,
            colorIdx: 3,
            zones: [
                { tag: 'X1', name: 'Outdoor storage', capacity: 25000, used: 8000 },
                { tag: 'X2', name: 'Containers', capacity: 15000, used: 4000 }
            ],
            activity: [
                { title: 'Roof repairs in progress', time: '3 days ago' },
                { title: 'Inventory relocated to Main Warehouse', time: '1 week ago' }
            ]
        },
        {
            id: 'WH-005', name: 'Cold Storage',
            city: 'Dubai', region: 'Middle East',
            address: 'Jebel Ali Free Zone, Block 7',
            manager: 'Omar Haddad', contact: 'o.haddad@nexuserp.io',
            opened: '2023-04-12', status: 'Active',
            capacity: 35000, used: 21000,
            colorIdx: 4,
            zones: [
                { tag: 'C1', name: 'Frozen goods', capacity: 15000, used: 9000 },
                { tag: 'C2', name: 'Chilled goods', capacity: 20000, used: 12000 }
            ],
            activity: [
                { title: 'Temperature log uploaded', time: '6 hours ago' },
                { title: 'Received PO-8803', time: '2 days ago' }
            ]
        },
        {
            id: 'WH-006', name: 'Pacific Gateway',
            city: 'Los Angeles, CA', region: 'North America',
            address: '900 Port of LA Blvd',
            manager: 'Sofia Rossi', contact: 's.rossi@nexuserp.io',
            opened: '2024-02-19', status: 'Active',
            capacity: 65000, used: 34000,
            colorIdx: 1,
            zones: [
                { tag: 'P1', name: 'Import staging', capacity: 35000, used: 21000 },
                { tag: 'P2', name: 'Export staging', capacity: 30000, used: 13000 }
            ],
            activity: [
                { title: 'Container MSC-2291 arrived', time: '1 hour ago' },
                { title: 'Customs clearance approved', time: 'Yesterday' }
            ]
        },
        {
            id: 'WH-007', name: 'Southern Hub',
            city: 'São Paulo', region: 'LATAM',
            address: 'Av. das Nações Unidas 1200',
            manager: 'Noah Bergman', contact: 'n.bergman@nexuserp.io',
            opened: '2023-08-30', status: 'Active',
            capacity: 48000, used: 15000,
            colorIdx: 3,
            zones: [
                { tag: 'S1', name: 'General storage', capacity: 30000, used: 9000 },
                { tag: 'S2', name: 'Returns', capacity: 18000, used: 6000 }
            ],
            activity: [
                { title: 'New facility handover', time: '3 weeks ago' }
            ]
        },
        {
            id: 'WH-008', name: 'Northern Distribution',
            city: 'Toronto, ON', region: 'North America',
            address: '4500 Steeles Ave W',
            manager: 'Lena Okafor', contact: 'l.okafor@nexuserp.io',
            opened: '2020-11-15', status: 'Inactive',
            capacity: 55000, used: 0,
            colorIdx: 4,
            zones: [
                { tag: 'N1', name: 'General storage', capacity: 35000, used: 0 },
                { tag: 'N2', name: 'Cold storage', capacity: 20000, used: 0 }
            ],
            activity: [
                { title: 'Facility decommissioned', time: '2 months ago' }
            ]
        }
    ];

    var COLOR_CLASSES = ['', 'violet', 'emerald', 'amber', 'rose'];
    var ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>';

    /* ============ Helpers ============ */
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function fmtNum(n) { return n.toLocaleString(); }
    function fmtDate(s) {
        var p = s.split('-');
        return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric'
        });
    }
    function utilPct(w) { return w.capacity > 0 ? Math.round(w.used / w.capacity * 100) : 0; }
    function utilClass(pct) {
        if (pct >= 90) return 'is-danger';
        if (pct >= 75) return 'is-warn';
        return '';
    }
    function statusClass(status) {
        if (status === 'Active') return '';
        if (status === 'Maintenance') return 'is-warn';
        return 'is-danger';
    }

    /* ============ State ============ */
    var state = {
        query: '', region: '', status: '',
        sortKey: 'utilization', sortDir: 'desc',
        page: 1, pageSize: 10
    };

    /* ============ DOM refs ============ */
    var cardsEl = document.querySelector('[data-wh-cards]');
    var emptyEl = document.querySelector('[data-wh-empty]');
    var chipsEl = document.querySelector('[data-wh-chips]');
    var rangeInfo = document.querySelector('[data-wh-range]');
    var paginationEl = document.querySelector('[data-wh-pagination]');
    var pageSizeSel = document.querySelector('[data-wh-page-size]');
    var regionSel = document.querySelector('[data-wh-filter="region"]');

    /* Drawer */
    var drawer = document.querySelector('[data-wh-drawer]');
    var backdrop = document.querySelector('[data-wh-backdrop]');
    var dName = document.querySelector('[data-wh-name]');
    var dSub = document.querySelector('[data-wh-sub]');
    var dUtilPct = document.querySelector('[data-wh-util-pct]');
    var dUtilBar = document.querySelector('[data-wh-util-bar]');
    var dCapacity = document.querySelector('[data-wh-d-capacity]');
    var dUsed = document.querySelector('[data-wh-d-used]');
    var dManager = document.querySelector('[data-wh-d-manager]');
    var dContact = document.querySelector('[data-wh-d-contact]');
    var dRegion = document.querySelector('[data-wh-d-region]');
    var dAddress = document.querySelector('[data-wh-d-address]');
    var dOpened = document.querySelector('[data-wh-d-opened]');
    var dStatus = document.querySelector('[data-wh-d-status]');
    var dZones = document.querySelector('[data-wh-zones]');
    var dActivity = document.querySelector('[data-wh-activity]');

    var current = null;

    /* ============ Populate region dropdown ============ */
    (function () {
        if (!regionSel) return;
        REGIONS.forEach(function (r) {
            var o = document.createElement('option');
            o.value = r; o.textContent = r;
            regionSel.appendChild(o);
        });
    })();

    /* ============ KPIs ============ */
    function renderKPIs() {
        var count = WAREHOUSES.length;
        var capacity = WAREHOUSES.reduce(function (a, w) { return a + w.capacity; }, 0);
        var used = WAREHOUSES.reduce(function (a, w) { return a + w.used; }, 0);
        var util = capacity > 0 ? Math.round(used / capacity * 100) : 0;

        /* Items = a fake count derived from `used` / avg item size (say 40 units) */
        var items = Math.round(used / 40);

        var setTxt = function (sel, v) {
            var el = document.querySelector(sel);
            if (el) el.textContent = v;
        };
        setTxt('[data-wh-kpi-count]', String(count));
        setTxt('[data-wh-kpi-capacity]', fmtNum(capacity));
        setTxt('[data-wh-kpi-util]', util + '%');
        setTxt('[data-wh-kpi-items]', fmtNum(items));
    }

    /* ============ Warehouse cards ============ */
    function renderCards() {
        cardsEl.innerHTML = '';

        WAREHOUSES.forEach(function (w) {
            var pct = utilPct(w);
            var cls = COLOR_CLASSES[w.colorIdx] || '';
            var utilCls = utilClass(pct);

            var card = document.createElement('button');
            card.type = 'button';
            card.className = 'wh-card' + (current && current.id === w.id ? ' is-active' : '');
            card.dataset.whId = w.id;
            card.innerHTML =
                '<div class="wh-card-head">' +
                '<span class="wh-card-icon ' + cls + '">' + ICON_SVG + '</span>' +
                '<div class="wh-card-title">' +
                '<div class="wh-card-name">' + esc(w.name) + '</div>' +
                '<div class="wh-card-loc">' + esc(w.city) + ' · ' + esc(w.region) + '</div>' +
                '</div>' +
                '</div>' +
                '<div class="wh-card-stat">' +
                '<span class="label">Utilization</span>' +
                '<span class="value">' + pct + '%</span>' +
                '</div>' +
                '<div class="wh-capacity"><span class="' + utilCls + '" style="width:' + pct + '%"></span></div>' +
                '<div class="wh-card-stat">' +
                '<span class="label">' + fmtNum(w.used) + ' / ' + fmtNum(w.capacity) + ' units</span>' +
                '<span class="value">' + w.zones.length + ' zones</span>' +
                '</div>' +
                '<div class="wh-card-foot">' +
                '<span class="status ' + statusClass(w.status) + '">' + esc(w.status) + '</span>' +
                '<span>' + esc(w.manager) + '</span>' +
                '</div>';
            cardsEl.appendChild(card);
        });
    }

    /* ============ Filtering and sorting ============ */
    function getFiltered() {
        var q = state.query.trim().toLowerCase();
        return WAREHOUSES.filter(function (w) {
            if (q) {
                var hay = (w.name + ' ' + w.city + ' ' + w.region + ' ' + w.manager + ' ' + w.id).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            if (state.region && w.region !== state.region) return false;
            if (state.status && w.status !== state.status) return false;
            return true;
        });
    }

    function getSorted(rows) {
        var k = state.sortKey, dir = state.sortDir === 'asc' ? 1 : -1;
        return rows.slice().sort(function (a, b) {
            var av, bv;
            if (k === 'utilization') { av = utilPct(a); bv = utilPct(b); }
            else if (k === 'items') { av = a.used; bv = b.used; }
            else if (k === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
            else { av = a[k]; bv = b[k]; }

            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
            av = String(av); bv = String(bv);
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
            return 0;
        });
    }

    /* ============ Chips ============ */
    function renderChips() {
        var chips = [];
        if (state.query) chips.push({ key: 'query', label: 'Search: "' + state.query + '"' });
        if (state.region) chips.push({ key: 'region', label: 'Region: ' + state.region });
        if (state.status) chips.push({ key: 'status', label: 'Status: ' + state.status });

        chipsEl.innerHTML = '';
        chips.forEach(function (c) {
            var el = document.createElement('span');
            el.className = 'filter-chip';
            el.innerHTML =
                '<span>' + esc(c.label) + '</span>' +
                '<button type="button" aria-label="Remove filter" data-wh-chip="' + c.key + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
                '</button>';
            chipsEl.appendChild(el);
        });
    }

    /* ============ Table rows ============ */
    function renderRows(pageRows) {
        tbody.innerHTML = '';

        pageRows.forEach(function (w) {
            var pct = utilPct(w);
            var utilCls = utilClass(pct);
            var cls = COLOR_CLASSES[w.colorIdx] || '';
            var initials = w.name.split(/\s+/).map(function (x) { return x[0]; }).join('').slice(0, 2).toUpperCase();

            var tr = document.createElement('tr');
            tr.dataset.whId = w.id;
            tr.style.cursor = 'pointer';
            tr.innerHTML =
                '<td data-label="Warehouse">' +
                '<div class="wh-name-cell">' +
                '<span class="wh-name-icon ' + cls + '">' + initials + '</span>' +
                '<div class="wh-name-body">' +
                '<div class="wh-name-title">' + esc(w.name) + '</div>' +
                '<div class="wh-name-sub font-mono">' + esc(w.id) + ' · ' + esc(w.city) + '</div>' +
                '</div>' +
                '</div>' +
                '</td>' +
                '<td data-label="Region" class="text-slate-500 dark:text-slate-400">' + esc(w.region) + '</td>' +
                '<td data-label="Manager">' + esc(w.manager) + '</td>' +
                '<td data-label="Capacity" class="text-right">' + fmtNum(w.capacity) + '</td>' +
                '<td data-label="Utilization">' +
                '<div class="inv-stock">' +
                '<div class="inv-stock-bar"><span class="' + (pct >= 90 ? 'out' : pct >= 75 ? 'low' : 'ok') + '" style="width:' + pct + '%"></span></div>' +
                '<span class="inv-stock-num"><b>' + pct + '%</b></span>' +
                '</div>' +
                '</td>' +
                '<td data-label="Items" class="text-right">' + fmtNum(w.used) + '</td>' +
                '<td data-label="Zones" class="text-right">' + w.zones.length + '</td>' +
                '<td data-label="Status"><span class="pill ' + (w.status === 'Active' ? 'pill-success' : w.status === 'Maintenance' ? 'pill-warn' : 'pill-info') + '">' + esc(w.status) + '</span></td>' +
                '<td data-label="">' +
                '<div class="row-actions">' +
                '<button type="button" class="row-action" data-wh-action="open" aria-label="Open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
                '<button type="button" class="row-action" data-wh-action="edit" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' +
                '</div>' +
                '</td>';
            tbody.appendChild(tr);
        });
    }

    /* ============ Empty ============ */
    function renderEmpty() {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
            '<div class="tbl-empty">' +
            '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg></span>' +
            '<p class="tbl-empty-title">No warehouses match these filters</p>' +
            '<p class="tbl-empty-copy">Try clearing a filter or searching for a different name.</p>' +
            '<button type="button" class="btn-ghost mt-2" data-wh-clear>Clear all filters</button>' +
            '</div>';
    }

    /* ============ Pagination ============ */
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
            disabled: state.page === 1, aria: 'Previous page',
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
            disabled: state.page === totalPages, aria: 'Next page',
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
        var el = document.getElementById('wh-list');
        if (el && window.scrollY > el.offsetTop + 200) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /* ============ Master render ============ */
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

        renderCards();
        renderChips();
        renderPagination(total, pages);
        renderKPIs();

        if (total === 0) {
            rangeInfo.textContent = 'No results';
        } else {
            rangeInfo.innerHTML =
                'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
                '</b> of <b>' + total + '</b> warehouses';
        }
    }

    /* ============ Filters ============ */
    var debounce;
    document.querySelectorAll('[data-wh-filter]').forEach(function (input) {
        var key = input.dataset.whFilter;

        if (key === 'sort') {
            input.addEventListener('change', function () {
                var parts = input.value.split(':');
                state.sortKey = parts[0];
                state.sortDir = parts[1];
                state.page = 1;
                render();
            });
            return;
        }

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

    document.addEventListener('click', function (e) {
        if (!e.target.closest('[data-wh-clear]')) return;
        state.query = ''; state.region = ''; state.status = '';
        state.page = 1;
        document.querySelectorAll('[data-wh-filter]').forEach(function (el) {
            if (el.dataset.whFilter !== 'sort') el.value = '';
        });
        render();
    });

    if (chipsEl) {
        chipsEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-wh-chip]');
            if (!btn) return;
            var key = btn.dataset.whChip;
            state[key] = '';
            state.page = 1;
            var f = document.querySelector('[data-wh-filter="' + key + '"]');
            if (f) f.value = '';
            render();
        });
    }

    /* ============ Card click ============ */
    if (cardsEl) {
        cardsEl.addEventListener('click', function (e) {
            var card = e.target.closest('[data-wh-id]');
            if (!card) return;
            var w = WAREHOUSES.find(function (x) { return x.id === card.dataset.whId; });
            if (w) openDrawer(w);
        });
    }

    /* ============ Table row / action clicks ============ */
    tbody.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-wh-action]');
        var row = e.target.closest('tr[data-wh-id]');
        if (!row) return;

        var w = WAREHOUSES.find(function (x) { return x.id === row.dataset.whId; });
        if (!w) return;

        if (actionBtn) {
            var action = actionBtn.dataset.whAction;
            if (action === 'open') openDrawer(w);
            else if (action === 'edit') openWarehouseModal(w);
            return;
        }

        /* Plain row click → open drawer */
        openDrawer(w);
    });

    /* ============ Page size ============ */
    if (pageSizeSel) {
        pageSizeSel.addEventListener('change', function () {
            state.pageSize = Number(pageSizeSel.value);
            state.page = 1;
            render();
        });
    }

    /* ============ Header buttons ============ */
    var exportBtn = document.querySelector('[data-wh-export]');
    if (exportBtn) exportBtn.addEventListener('click', function () {
        var rows = [['ID', 'Name', 'City', 'Region', 'Manager', 'Capacity', 'Used', 'Utilization', 'Status', 'Zones']];
        WAREHOUSES.forEach(function (w) {
            rows.push([w.id, w.name, w.city, w.region, w.manager, w.capacity, w.used, utilPct(w) + '%', w.status, w.zones.length]);
        });
        var csv = rows.map(function (r) {
            return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'warehouses.csv';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    var newBtn = document.querySelector('[data-wh-new]');
    if (newBtn) newBtn.addEventListener('click', function () {
        openWarehouseModal(null);
    });

    /* ============ Warehouse create / edit modal ============ */
    var whModal = document.getElementById('warehouseModal');
    var whForm = document.getElementById('warehouseForm');
    var whTitle = document.getElementById('warehouseModalTitle');
    var whSub = document.querySelector('[data-wh-modal-sub]');
    var whSubmit = document.querySelector('[data-wh-modal-submit]');
    var whError = whForm ? whForm.querySelector('[data-wh-form-error]') : null;
    var editingWarehouse = null;

    function todayISO() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function nextWarehouseId() {
        var max = 0;
        WAREHOUSES.forEach(function (w) {
            var m = w.id.match(/(\d+)$/);
            if (m) max = Math.max(max, Number(m[1]));
        });
        return 'WH-' + String(max + 1).padStart(3, '0');
    }

    function openWarehouseModal(w) {
        if (!whForm) return;
        editingWarehouse = w || null;
        whForm.reset();
        whError.hidden = true;

        if (w) {
            whTitle.textContent = 'Edit warehouse';
            whSub.textContent = w.id + ' · ' + w.city;
            whSubmit.textContent = 'Save changes';
            whForm.elements.name.value = w.name;
            whForm.elements.city.value = w.city;
            whForm.elements.region.value = w.region;
            whForm.elements.address.value = w.address;
            whForm.elements.manager.value = w.manager;
            whForm.elements.contact.value = w.contact;
            whForm.elements.capacity.value = w.capacity;
            whForm.elements.used.value = w.used;
            whForm.elements.status.value = w.status;
            whForm.elements.opened.value = w.opened;
        } else {
            whTitle.textContent = 'New warehouse';
            whSub.textContent = 'Add a facility to your network.';
            whSubmit.textContent = 'Create warehouse';
            whForm.elements.opened.value = todayISO();
            whForm.elements.used.value = 0;
            whForm.elements.status.value = 'Active';
        }

        if (window.NexusUI) window.NexusUI.openModal(whModal);
    }

    if (whForm) {
        whForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var fields = ['name', 'city', 'region', 'address', 'manager', 'contact', 'capacity', 'opened'];
            var valid = true;
            fields.forEach(function (key) {
                var field = whForm.elements[key];
                var value = String(field.value || '').trim();
                var ok = value.length > 0;
                if (ok && key === 'contact') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
                field.classList.toggle('nx-input-error', !ok);
                if (!ok) valid = false;
            });

            var capacity = Number(whForm.elements.capacity.value);
            var used = Number(whForm.elements.used.value || 0);

            if (valid && (!isFinite(capacity) || capacity <= 0)) {
                whForm.elements.capacity.classList.add('nx-input-error');
                valid = false;
            }
            if (valid && (!isFinite(used) || used < 0 || used > capacity)) {
                whForm.elements.used.classList.add('nx-input-error');
                whError.textContent = 'Used units must be between zero and the total capacity.';
                whError.hidden = false;
                return;
            }

            if (!valid) {
                whError.textContent = 'Please complete every required field with valid details.';
                whError.hidden = false;
                return;
            }

            var data = {
                name: whForm.elements.name.value.trim(),
                city: whForm.elements.city.value.trim(),
                region: whForm.elements.region.value,
                address: whForm.elements.address.value.trim(),
                manager: whForm.elements.manager.value.trim(),
                contact: whForm.elements.contact.value.trim(),
                capacity: capacity,
                used: used,
                status: whForm.elements.status.value,
                opened: whForm.elements.opened.value
            };

            if (editingWarehouse) {
                Object.keys(data).forEach(function (key) { editingWarehouse[key] = data[key]; });
                if (window.NexusUI) window.NexusUI.toast(editingWarehouse.name + ' updated.', 'success', 'Warehouse saved');
            } else {
                var created = {
                    id: nextWarehouseId(),
                    colorIdx: WAREHOUSES.length % 5,
                    zones: [],
                    activity: [{ title: 'Warehouse created', time: 'Just now' }]
                };
                Object.keys(data).forEach(function (key) { created[key] = data[key]; });
                WAREHOUSES.unshift(created);
                editingWarehouse = created;
                if (window.NexusUI) window.NexusUI.toast(created.name + ' added to your network.', 'success', 'Warehouse created');
            }

            render();
            if (current && editingWarehouse && current.id === editingWarehouse.id && drawer && drawer.classList.contains('is-open')) {
                openDrawer(editingWarehouse);
            }
            if (window.NexusUI) window.NexusUI.closeModal(whModal);
        });

        whForm.addEventListener('input change', function (e) {
            if (e.target.matches('input, select')) {
                e.target.classList.remove('nx-input-error');
                whError.hidden = true;
            }
        });
    }

    /* ============ Drawer ============ */
    function openDrawer(w) {
        if (!drawer || !w) return;
        current = w;

        var pct = utilPct(w);
        var utilCls = utilClass(pct);

        dName.textContent = w.name;
        dSub.textContent = w.id + ' · ' + w.city + ' · ' + w.region;

        dUtilPct.textContent = pct + '%';
        dUtilBar.style.width = pct + '%';
        dUtilBar.classList.remove('is-warn', 'is-danger');
        if (utilCls) dUtilBar.classList.add(utilCls);

        dCapacity.textContent = fmtNum(w.capacity) + ' units';
        dUsed.textContent = fmtNum(w.used) + ' units';
        dManager.textContent = w.manager;
        dContact.textContent = w.contact;
        dRegion.textContent = w.region;
        dAddress.textContent = w.address;
        dOpened.textContent = fmtDate(w.opened);
        dStatus.textContent = w.status;

        /* Zones */
        if (w.zones.length === 0) {
            dZones.innerHTML = '<p style="font-size:.8125rem;color:#94a3b8;">No zones defined.</p>';
        } else {
            dZones.innerHTML = '';
            w.zones.forEach(function (z) {
                var zpct = z.capacity > 0 ? Math.round(z.used / z.capacity * 100) : 0;
                var row = document.createElement('div');
                row.className = 'wh-zone';
                row.innerHTML =
                    '<span class="wh-zone-tag">' + esc(z.tag) + '</span>' +
                    '<div class="wh-zone-body">' +
                    '<div class="wh-zone-name">' + esc(z.name) + '</div>' +
                    '<div class="wh-zone-meta">' + fmtNum(z.used) + ' / ' + fmtNum(z.capacity) + ' units</div>' +
                    '</div>' +
                    '<span class="wh-zone-pct">' + zpct + '%</span>';
                dZones.appendChild(row);
            });
        }

        /* Activity */
        if (w.activity.length === 0) {
            dActivity.innerHTML = '<p style="font-size:.8125rem;color:#94a3b8;">No recent activity.</p>';
        } else {
            dActivity.innerHTML = '';
            w.activity.forEach(function (a) {
                var row = document.createElement('div');
                row.className = 'wh-activity';
                row.innerHTML =
                    '<span class="wh-activity-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>' +
                    '<div class="wh-activity-body">' +
                    '<div class="wh-activity-title">' + esc(a.title) + '</div>' +
                    '<div class="wh-activity-time">' + esc(a.time) + '</div>' +
                    '</div>';
                dActivity.appendChild(row);
            });
        }

        renderCards();

        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
        backdrop.classList.add('is-open');
        document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
        if (!drawer) return;
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        backdrop.classList.remove('is-open');
        document.body.style.overflow = '';
        current = null;
        renderCards();
    }

    document.querySelectorAll('[data-wh-close]').forEach(function (btn) {
        btn.addEventListener('click', closeDrawer);
    });
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
            closeDrawer();
        }
    });

    /* Drawer action — View inventory */
    document.querySelectorAll('[data-wh-action="inventory"]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!current) return;
            window.location.href = 'inventory.html?warehouse=' + encodeURIComponent(current.name);
        });
    });

    /* ============ Boot ============ */
    render();
})();
