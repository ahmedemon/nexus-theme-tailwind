(function () {
    'use strict';
    var tbody = document.querySelector('[data-rpt-ledger]');
    if (!tbody) return;

    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    function fmtDate(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }); }
    function fmtMoney(n) { var s = n < 0 ? '−' : ''; return s + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    var seed = 9184;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function pick(a) { return a[Math.floor(rand() * a.length)]; }

    var PRODUCTS = [
        { sku: 'SKU-4471', name: 'Aluminium Sheet 2mm', price: 24.50, base: 120 },
        { sku: 'SKU-2290', name: 'Industrial Bearing X2', price: 89.00, base: 240 },
        { sku: 'SKU-8803', name: 'Copper Wire 1.5mm', price: 12.20, base: 340 },
        { sku: 'SKU-1120', name: 'Hydraulic Oil 20L', price: 42.00, base: 88 },
        { sku: 'SKU-3391', name: 'Steel Rod 12mm', price: 8.75, base: 180 },
        { sku: 'SKU-5501', name: 'Cardboard Box 40×30', price: 0.85, base: 420 },
        { sku: 'SKU-2277', name: 'Fastener Kit M8', price: 1.15, base: 640 },
        { sku: 'SKU-0091', name: 'Control Unit Type B', price: 320.00, base: 12 }
    ];

    var TODAY = new Date(2025, 8, 22);
    var MAX_DAYS = 120;

    /* Build MOVES — chronological, one entry per movement.
       Running stock is accumulated per SKU so the ledger reads correctly. */
    var MOVES = [];
    (function () {
        var stock = {};
        PRODUCTS.forEach(function (p) { stock[p.sku] = p.base; });

        /* Generate movements oldest → newest */
        for (var d = MAX_DAYS - 1; d >= 0; d--) {
            var date = addDays(TODAY, -d);
            var isWeekend = date.getDay() === 0 || date.getDay() === 6;
            var count = isWeekend ? 0 : 1 + Math.floor(rand() * 3);
            for (var i = 0; i < count; i++) {
                var p = pick(PRODUCTS);
                var isIn = rand() < 0.25;
                var qty = isIn ? (20 + Math.floor(rand() * 120)) : -(1 + Math.floor(rand() * 20));
                stock[p.sku] += qty;
                MOVES.push({
                    date: toISO(date),
                    ref: (isIn ? 'PO-' : 'SO-') + (1000 + Math.floor(rand() * 9000)),
                    sku: p.sku,
                    product: p.name,
                    price: p.price,
                    movement: isIn ? 'in' : 'out',
                    qty: qty,
                    stock: stock[p.sku],
                    warehouse: pick(['Main Warehouse', 'Depot A', 'Depot B'])
                });
            }
        }
        /* MOVES is already in ascending date order because of the loop */
    })();

    var state = { period: '90d', from: '', to: '', product: '', type: '', search: '' };

    function resolveRange() {
        if (state.period === 'custom' && state.from && state.to) return { from: state.from, to: state.to };
        var to = toISO(TODAY), from;
        switch (state.period) {
            case '7d': from = toISO(addDays(TODAY, -6)); break;
            case '30d': from = toISO(addDays(TODAY, -29)); break;
            case '90d': from = toISO(addDays(TODAY, -89)); break;
            case 'ytd': from = '2025-01-01'; break;
            default: from = toISO(addDays(TODAY, -89));
        }
        return { from: from, to: to };
    }

    function getEntries() {
        var r = resolveRange();
        var q = state.search.trim().toLowerCase();
        return MOVES.filter(function (m) {
            if (m.date < r.from || m.date > r.to) return false;
            if (state.product && m.sku !== state.product) return false;
            if (state.type && m.movement !== state.type) return false;
            if (q) {
                var hay = (m.ref + ' ' + m.sku + ' ' + m.product + ' ' + m.warehouse).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            return true;
        });
    }

    function renderChart(entries) {
        var chartEl = document.querySelector('[data-rpt-chart]');
        if (!chartEl) return;
        var r = resolveRange();
        var start = new Date(r.from + 'T00:00:00');
        var end = new Date(r.to + 'T00:00:00');
        var days = Math.round((end - start) / 86400000) + 1;
        var bucketDays = days <= 14 ? 1 : days <= 60 ? 3 : 7;
        var buckets = [], bucketMap = {};
        for (var i = 0; i < days; i += bucketDays) {
            var d = addDays(start, i);
            var key = toISO(d);
            var b = { key: key, label: (d.getMonth() + 1) + '/' + d.getDate(), total: 0 };
            buckets.push(b); bucketMap[key] = b;
        }
        entries.forEach(function (m) {
            var d = new Date(m.date + 'T00:00:00');
            var offset = Math.round((d - start) / 86400000);
            var idx = Math.floor(offset / bucketDays);
            if (idx >= 0 && idx < buckets.length) buckets[idx].total += (m.movement === 'out' ? Math.abs(m.qty) : -Math.abs(m.qty));
        });
        var max = Math.max.apply(null, buckets.map(function (b) { return Math.abs(b.total); })) || 1;
        chartEl.innerHTML = '';
        buckets.forEach(function (b) {
            var h = Math.max(4, Math.round(Math.abs(b.total) / max * 100));
            var col = document.createElement('div');
            col.className = 'chart-col';
            col.innerHTML =
                '<div class="chart-track">' +
                '<span class="chart-bar' + (b.total < 0 ? ' ghost' : '') + '" style="--h:' + h + '%" title="' + b.total + ' units"></span>' +
                '</div>' +
                '<span class="chart-label">' + b.label + '</span>';
            chartEl.appendChild(col);
        });
    }

    function renderLedger(entries) {
        tbody.innerHTML = '';

        if (entries.length === 0) {
            var emptyEl = document.querySelector('[data-rpt-empty]');
            if (emptyEl) {
                emptyEl.hidden = false;
                emptyEl.innerHTML =
                    '<div class="tbl-empty">' +
                    '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg></span>' +
                    '<p class="tbl-empty-title">No movements in this period</p>' +
                    '<p class="tbl-empty-copy">Try a wider date range or a different product.</p>' +
                    '</div>';
            }
            return;
        } else {
            var e2 = document.querySelector('[data-rpt-empty]');
            if (e2) e2.hidden = true;
        }

        var unitsIn = 0, unitsOut = 0;
        /* Running stock comes from the entry itself — it's tracked per SKU
           and represents the level after that movement. */
        var lastStock = 0;

        entries.forEach(function (m) {
            if (m.movement === 'in') unitsIn += Math.abs(m.qty);
            else unitsOut += Math.abs(m.qty);
            lastStock = m.stock;

            var cls = m.movement === 'in' ? 'debit' : 'credit';
            var label = m.movement === 'in' ? 'IN' : 'OUT';
            var qty = m.movement === 'in' ? '+' + Math.abs(m.qty) : '−' + Math.abs(m.qty);

            var tr = document.createElement('tr');
            tr.innerHTML =
                '<td data-label="Date">' + fmtDate(m.date) + '</td>' +
                '<td data-label="Reference"><a class="ref" href="#">' + esc(m.ref) + '</a></td>' +
                '<td data-label="Product">' +
                '<div class="desc-title">' + esc(m.product) + '</div>' +
                '<div class="desc-sub font-mono">' + esc(m.sku) + ' · ' + esc(m.warehouse) + '</div>' +
                '</td>' +
                '<td class="r ' + cls + '" data-label="Movement">' + label + '</td>' +
                '<td class="r ' + cls + '" data-label="Qty">' + qty + '</td>' +
                '<td class="r balance' + (m.stock < 0 ? ' is-negative' : '') + '" data-label="Running stock">' + m.stock + '</td>';
            tbody.appendChild(tr);
        });

        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-units-in]', unitsIn.toLocaleString());
        setTxt('[data-rpt-units-out]', unitsOut.toLocaleString());
        setTxt('[data-rpt-units-net]', (unitsOut - unitsIn >= 0 ? '+' : '') + (unitsOut - unitsIn).toLocaleString());
        setTxt('[data-rpt-entries]', String(entries.length));
        setTxt('[data-rpt-ledger-count]', entries.length + ' movements');
        setTxt('[data-rpt-foot-in]', unitsOut.toLocaleString());
        setTxt('[data-rpt-foot-net]', (unitsOut - unitsIn >= 0 ? '+' : '') + (unitsOut - unitsIn).toLocaleString());
        setTxt('[data-rpt-foot-stock]', lastStock.toLocaleString());
    }

    function renderKPIs(entries) {
        var units = 0, revenue = 0;
        var totals = {};
        entries.forEach(function (m) {
            if (m.movement === 'out') {
                units += Math.abs(m.qty);
                revenue += Math.abs(m.qty) * m.price;
                totals[m.product] = (totals[m.product] || 0) + Math.abs(m.qty) * m.price;
            }
        });
        var topProduct = '—', topVal = -Infinity;
        Object.keys(totals).forEach(function (k) {
            if (totals[k] > topVal) { topVal = totals[k]; topProduct = k; }
        });
        var avgPrice = units > 0 ? revenue / units : 0;

        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-units]', units.toLocaleString());
        setTxt('[data-rpt-revenue]', fmtMoney(revenue));
        setTxt('[data-rpt-top-product]', topProduct);
        setTxt('[data-rpt-avg-price]', fmtMoney(avgPrice));
    }

    function render() {
        var entries = getEntries();
        renderKPIs(entries);
        renderChart(entries);
        renderLedger(entries);
    }

    /* Populate product dropdown once */
    (function () {
        var sel = document.querySelector('[data-rpt-product]');
        if (!sel) return;
        PRODUCTS.forEach(function (p) {
            var o = document.createElement('option');
            o.value = p.sku;
            o.textContent = p.name + ' (' + p.sku + ')';
            sel.appendChild(o);
        });
    })();

    document.querySelectorAll('[data-rpt-periods] [data-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            state.period = btn.dataset.period;
            document.querySelectorAll('[data-rpt-periods] [data-period]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
            var customRow = document.querySelector('[data-rpt-custom]');
            if (customRow) customRow.classList.toggle('is-visible', state.period === 'custom');
            if (state.period !== 'custom') render();
        });
    });

    var applyBtn = document.querySelector('[data-rpt-apply]');
    if (applyBtn) applyBtn.addEventListener('click', function () {
        var fromEl = document.querySelector('[data-rpt-from]');
        var toEl = document.querySelector('[data-rpt-to]');
        if (!fromEl || !toEl) return;
        state.from = fromEl.value; state.to = toEl.value; render();
    });

    (function () {
        var fromEl = document.querySelector('[data-rpt-from]');
        var toEl = document.querySelector('[data-rpt-to]');
        if (fromEl) fromEl.value = toISO(addDays(TODAY, -89));
        if (toEl) toEl.value = toISO(TODAY);
    })();

    var productSel = document.querySelector('[data-rpt-product]');
    if (productSel) productSel.addEventListener('change', function () { state.product = productSel.value; render(); });

    var typeSel = document.querySelector('[data-rpt-type]');
    if (typeSel) typeSel.addEventListener('change', function () { state.type = typeSel.value; render(); });

    var searchInput = document.querySelector('[data-rpt-search]');
    if (searchInput) {
        var db;
        searchInput.addEventListener('input', function () {
            clearTimeout(db);
            db = setTimeout(function () { state.search = searchInput.value; render(); }, 200);
        });
    }

    var printBtn = document.querySelector('[data-rpt-print]');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

    var exportBtn = document.querySelector('[data-rpt-export]');
    if (exportBtn) exportBtn.addEventListener('click', function () {
        var rows = [['Date', 'Reference', 'SKU', 'Product', 'Warehouse', 'Movement', 'Qty', 'Running Stock']];
        getEntries().forEach(function (m) {
            rows.push([m.date, m.ref, m.sku, m.product, m.warehouse, m.movement.toUpperCase(), m.qty, m.stock]);
        });
        var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'products-report.csv';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    render();
})();
