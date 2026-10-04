(function () {
    'use strict';

    var tbody = document.querySelector('[data-rpt-ledger]');
    if (!tbody) return;

    /* ============ Helpers ============ */
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    function fmtDate(s) {
        var p = s.split('-');
        return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: '2-digit'
        });
    }
    function fmtMoney(n) {
        var s = n < 0 ? '−' : '';
        return s + '$' + Math.abs(n).toLocaleString('en-US', {
            minimumFractionDigits: 2, maximumFractionDigits: 2
        });
    }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* ============ Seeded random for stable dataset ============ */
    var seed = 8021;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function pick(a) { return a[Math.floor(rand() * a.length)]; }

    /* ============ Sample data ============ */
    var CUSTOMERS = [
        'Delta Manufacturing', 'Orion Logistics', 'Vertex Industries', 'Northwind Traders',
        'Helios Retail Group', 'Meridian Supply Co.', 'Beacon Industrial', 'Cascade Holdings',
        'Lumen Technologies', 'Ironbridge Steel', 'Polaris Freight', 'Sable Trading',
        'Quarry Works', 'Atlas Components', 'Harborline Ltd.', 'Vanguard Systems',
        'Cobalt Metals', 'Everest Supply', 'Crestline Goods', 'Redwood Materials'
    ];
    var CHANNELS = ['Web', 'Retail', 'Wholesale', 'Partner'];
    var WAREHOUSES = ['Main Warehouse', 'Depot A', 'Depot B'];

    var TODAY = new Date(2025, 8, 22);
    var MAX_DAYS = 120;

    var SALES = [];
    (function build() {
        for (var d = 0; d < MAX_DAYS; d++) {
            var date = addDays(TODAY, -d);
            var isWeekend = date.getDay() === 0 || date.getDay() === 6;
            var count = isWeekend ? 0 : 1 + Math.floor(rand() * 4);
            for (var i = 0; i < count; i++) {
                var isRefund = rand() < 0.06;
                var amount = Math.round(200 + rand() * 8500);
                SALES.push({
                    date: toISO(date),
                    ref: (isRefund ? 'RMA-' : 'SO-') + (10800 + Math.floor(rand() * 9999)),
                    customer: pick(CUSTOMERS),
                    channel: pick(CHANNELS),
                    warehouse: pick(WAREHOUSES),
                    amount: isRefund ? -amount : amount,
                    type: isRefund ? 'refund' : 'sale',
                    items: 1 + Math.floor(rand() * 8)
                });
            }
        }
        /* Sort ascending by date so the running balance reads top-to-bottom */
        SALES.sort(function (a, b) {
            return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
    })();

    /* ============ State ============ */
    var state = {
        period: '90d',
        from: '',
        to: '',
        channel: '',
        type: '',
        search: ''
    };

    /* ============ Resolve period → date range ============ */
    function resolveRange() {
        if (state.period === 'custom' && state.from && state.to) {
            return { from: state.from, to: state.to };
        }
        var to = toISO(TODAY);
        var from;
        switch (state.period) {
            case '7d': from = toISO(addDays(TODAY, -6)); break;
            case '30d': from = toISO(addDays(TODAY, -29)); break;
            case '90d': from = toISO(addDays(TODAY, -89)); break;
            case 'ytd': from = '2025-01-01'; break;
            default: from = toISO(addDays(TODAY, -89));
        }
        return { from: from, to: to };
    }

    /* ============ Filter ============ */
    function getEntries() {
        var r = resolveRange();
        var q = state.search.trim().toLowerCase();

        return SALES.filter(function (s) {
            if (s.date < r.from || s.date > r.to) return false;
            if (state.channel && s.channel !== state.channel) return false;
            if (state.type && s.type !== state.type) return false;
            if (q) {
                var hay = (s.ref + ' ' + s.customer + ' ' + s.warehouse).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            return true;
        });
    }

    /* ============ Chart ============ */
    function renderChart(entries) {
        var chartEl = document.querySelector('[data-rpt-chart]');
        if (!chartEl) return;

        var r = resolveRange();
        var start = new Date(r.from + 'T00:00:00');
        var end = new Date(r.to + 'T00:00:00');
        var days = Math.round((end - start) / 86400000) + 1;

        var bucketDays = days <= 14 ? 1 : days <= 60 ? 3 : 7;
        var buckets = [];
        var bucketMap = {};

        for (var i = 0; i < days; i += bucketDays) {
            var d = addDays(start, i);
            var key = toISO(d);
            var b = { key: key, label: (d.getMonth() + 1) + '/' + d.getDate(), total: 0 };
            buckets.push(b);
            bucketMap[key] = b;
        }

        entries.forEach(function (s) {
            var d = new Date(s.date + 'T00:00:00');
            var offset = Math.round((d - start) / 86400000);
            var idx = Math.floor(offset / bucketDays);
            if (idx >= 0 && idx < buckets.length) buckets[idx].total += s.amount;
        });

        var max = Math.max.apply(null, buckets.map(function (b) { return Math.abs(b.total); })) || 1;

        chartEl.innerHTML = '';
        buckets.forEach(function (b) {
            var h = Math.max(4, Math.round(Math.abs(b.total) / max * 100));
            var col = document.createElement('div');
            col.className = 'chart-col';
            col.innerHTML =
                '<div class="chart-track">' +
                '<span class="chart-bar' + (b.total < 0 ? ' ghost' : '') + '" style="--h:' + h + '%" title="' + fmtMoney(b.total) + '"></span>' +
                '</div>' +
                '<span class="chart-label">' + b.label + '</span>';
            chartEl.appendChild(col);
        });
    }

    /* ============ Ledger ============ */
    function renderLedger(entries) {
        tbody.innerHTML = '';

        if (entries.length === 0) {
            var emptyEl = document.querySelector('[data-rpt-empty]');
            if (emptyEl) {
                emptyEl.hidden = false;
                emptyEl.innerHTML =
                    '<div class="tbl-empty">' +
                    '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg></span>' +
                    '<p class="tbl-empty-title">No entries in this period</p>' +
                    '<p class="tbl-empty-copy">Try a wider date range or clearing a filter.</p>' +
                    '</div>';
            }
            return;
        } else {
            var e2 = document.querySelector('[data-rpt-empty]');
            if (e2) e2.hidden = true;
        }

        var running = 0, totalDebit = 0, totalCredit = 0;

        entries.forEach(function (s) {
            var debit = s.amount > 0 ? s.amount : 0;
            var credit = s.amount < 0 ? -s.amount : 0;
            totalDebit += debit;
            totalCredit += credit;
            running += s.amount;

            var tr = document.createElement('tr');
            tr.innerHTML =
                '<td data-label="Date">' + fmtDate(s.date) + '</td>' +
                '<td data-label="Reference"><a class="ref" href="#">' + esc(s.ref) + '</a></td>' +
                '<td data-label="Description">' +
                '<div class="desc-title">' + esc(s.customer) + '</div>' +
                '<div class="desc-sub">' + esc(s.channel) + ' · ' + esc(s.warehouse) + ' · ' + s.items + ' item' + (s.items === 1 ? '' : 's') + '</div>' +
                '</td>' +
                '<td class="r debit"  data-label="Debit">' + (debit ? fmtMoney(debit) : '—') + '</td>' +
                '<td class="r credit" data-label="Credit">' + (credit ? fmtMoney(credit) : '—') + '</td>' +
                '<td class="r balance' + (running < 0 ? ' is-negative' : '') + '" data-label="Balance">' + fmtMoney(running) + '</td>';
            tbody.appendChild(tr);
        });

        /* Summary strip */
        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-total-debit]', fmtMoney(totalDebit));
        setTxt('[data-rpt-total-credit]', fmtMoney(totalCredit));
        setTxt('[data-rpt-net]', fmtMoney(totalDebit - totalCredit));
        setTxt('[data-rpt-entries]', String(entries.length));
        setTxt('[data-rpt-ledger-count]', entries.length + ' entries');

        /* Footer */
        setTxt('[data-rpt-foot-debit]', totalDebit ? fmtMoney(totalDebit) : '—');
        setTxt('[data-rpt-foot-credit]', totalCredit ? fmtMoney(totalCredit) : '—');
        setTxt('[data-rpt-foot-balance]', fmtMoney(totalDebit - totalCredit));
    }

    /* ============ KPIs ============ */
    function renderKPIs(entries) {
        var total = 0, orderCount = 0;
        var channelTotals = {};

        entries.forEach(function (s) {
            if (s.type === 'sale') {
                total += s.amount;
                orderCount++;
            }
            channelTotals[s.channel] = (channelTotals[s.channel] || 0) + s.amount;
        });

        var topChannel = '—', topVal = -Infinity;
        Object.keys(channelTotals).forEach(function (k) {
            if (channelTotals[k] > topVal) { topVal = channelTotals[k]; topChannel = k; }
        });

        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-total]', fmtMoney(total));
        setTxt('[data-rpt-orders]', orderCount.toLocaleString());
        setTxt('[data-rpt-aov]', orderCount ? fmtMoney(total / orderCount) : '$0.00');
        setTxt('[data-rpt-top-channel]', topChannel);
    }

    /* ============ Master render ============ */
    function render() {
        var entries = getEntries();
        renderKPIs(entries);
        renderChart(entries);
        renderLedger(entries);
    }

    /* ============ Period buttons ============ */
    document.querySelectorAll('[data-rpt-periods] [data-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            state.period = btn.dataset.period;
            document.querySelectorAll('[data-rpt-periods] [data-period]').forEach(function (b) {
                b.classList.toggle('is-active', b === btn);
            });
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
        state.from = fromEl.value;
        state.to = toEl.value;
        render();
    });

    /* Pre-fill custom date inputs */
    (function () {
        var fromEl = document.querySelector('[data-rpt-from]');
        var toEl = document.querySelector('[data-rpt-to]');
        if (fromEl) fromEl.value = toISO(addDays(TODAY, -89));
        if (toEl) toEl.value = toISO(TODAY);
    })();

    /* ============ Channel filter ============ */
    var chanSel = document.querySelector('[data-rpt-channel]');
    if (chanSel) chanSel.addEventListener('change', function () {
        state.channel = chanSel.value;
        render();
    });

    /* ============ Type filter ============ */
    var typeSel = document.querySelector('[data-rpt-type]');
    if (typeSel) typeSel.addEventListener('change', function () {
        state.type = typeSel.value;
        render();
    });

    /* ============ Search ============ */
    var searchInput = document.querySelector('[data-rpt-search]');
    if (searchInput) {
        var db;
        searchInput.addEventListener('input', function () {
            clearTimeout(db);
            db = setTimeout(function () {
                state.search = searchInput.value;
                render();
            }, 200);
        });
    }

    /* ============ Print ============ */
    var printBtn = document.querySelector('[data-rpt-print]');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

    /* ============ Export CSV ============ */
    var exportBtn = document.querySelector('[data-rpt-export]');
    if (exportBtn) exportBtn.addEventListener('click', function () {
        var rows = [['Date', 'Reference', 'Customer', 'Channel', 'Warehouse', 'Debit', 'Credit', 'Balance']];
        var running = 0;
        getEntries().forEach(function (s) {
            var debit = s.amount > 0 ? s.amount : 0;
            var credit = s.amount < 0 ? -s.amount : 0;
            running += s.amount;
            rows.push([s.date, s.ref, s.customer, s.channel, s.warehouse, debit, credit, running]);
        });
        var csv = rows.map(function (r) {
            return r.map(function (c) {
                return '"' + String(c).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\n');

        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'sales-report.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    /* ============ Boot ============ */
    render();
})();
