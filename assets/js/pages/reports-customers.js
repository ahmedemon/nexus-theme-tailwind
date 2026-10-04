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

    var seed = 5519;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function pick(a) { return a[Math.floor(rand() * a.length)]; }

    var CUSTOMERS = ['Delta Manufacturing', 'Orion Logistics', 'Vertex Industries', 'Northwind Traders', 'Helios Retail Group', 'Meridian Supply Co.', 'Beacon Industrial', 'Cascade Holdings', 'Lumen Technologies', 'Ironbridge Steel', 'Polaris Freight', 'Sable Trading', 'Quarry Works', 'Atlas Components', 'Harborline Ltd.', 'Vanguard Systems'];
    var CHANNELS = ['Web', 'Retail', 'Wholesale', 'Partner'];
    var WAREHOUSES = ['Main Warehouse', 'Depot A', 'Depot B'];

    var TODAY = new Date(2025, 8, 22);
    var MAX_DAYS = 120;

    var ENTRIES = [];
    (function () {
        for (var d = 0; d < MAX_DAYS; d++) {
            var date = addDays(TODAY, -d);
            var isWeekend = date.getDay() === 0 || date.getDay() === 6;
            var count = isWeekend ? 0 : 1 + Math.floor(rand() * 4);
            for (var i = 0; i < count; i++) {
                var isRefund = rand() < 0.07;
                var amount = Math.round(200 + rand() * 8500);
                ENTRIES.push({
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
        /* Sort by customer, then date, so groups read naturally */
        ENTRIES.sort(function (a, b) {
            if (a.customer !== b.customer) return a.customer < b.customer ? -1 : 1;
            return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
    })();

    var state = { period: '90d', from: '', to: '', channel: '', customer: '', search: '' };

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
        return ENTRIES.filter(function (s) {
            if (s.date < r.from || s.date > r.to) return false;
            if (state.channel && s.channel !== state.channel) return false;
            if (state.customer && s.customer !== state.customer) return false;
            if (q) {
                var hay = (s.ref + ' ' + s.customer + ' ' + s.warehouse).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            return true;
        });
    }

    function renderChart(entries) {
        var chartEl = document.querySelector('[data-rpt-chart]');
        if (!chartEl) return;

        /* For the customer report the chart shows the top customers by
           net revenue in the current period, not a time series. */
        var totals = {};
        entries.forEach(function (s) {
            totals[s.customer] = (totals[s.customer] || 0) + s.amount;
        });
        var keys = Object.keys(totals).sort(function (a, b) { return totals[b] - totals[a]; }).slice(0, 12);

        if (!keys.length) {
            chartEl.innerHTML = '<p style="padding:1rem;font-size:.8125rem;color:#94a3b8">No data for this period.</p>';
            return;
        }

        var max = Math.max.apply(null, keys.map(function (k) { return Math.abs(totals[k]); })) || 1;
        chartEl.innerHTML = '';
        keys.forEach(function (k) {
            var v = totals[k];
            var h = Math.max(4, Math.round(Math.abs(v) / max * 100));
            var col = document.createElement('div');
            col.className = 'chart-col';
            col.innerHTML =
                '<div class="chart-track">' +
                '<span class="chart-bar' + (v < 0 ? ' ghost' : '') + '" style="--h:' + h + '%" title="' + esc(k) + ' — ' + fmtMoney(v) + '"></span>' +
                '</div>' +
                '<span class="chart-label" title="' + esc(k) + '">' + esc(k.split(' ')[0]) + '</span>';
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
                    '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span>' +
                    '<p class="tbl-empty-title">No customer activity in this period</p>' +
                    '<p class="tbl-empty-copy">Try a wider date range or a different customer.</p>' +
                    '</div>';
            }
            return;
        } else {
            var e2 = document.querySelector('[data-rpt-empty]');
            if (e2) e2.hidden = true;
        }

        /* Group by customer */
        var groups = {};
        entries.forEach(function (s) {
            if (!groups[s.customer]) groups[s.customer] = [];
            groups[s.customer].push(s);
        });

        var totalDebit = 0, totalCredit = 0;
        var running = 0;

        Object.keys(groups).sort().forEach(function (cust) {
            var groupNet = 0;
            var groupCount = groups[cust].length;

            /* Group header row */
            var head = document.createElement('tr');
            head.className = 'is-group';
            head.innerHTML = '<td colspan="6">' + esc(cust) + ' · ' + groupCount + ' entr' + (groupCount === 1 ? 'y' : 'ies') + '</td>';
            tbody.appendChild(head);

            groups[cust].forEach(function (s) {
                var debit = s.amount > 0 ? s.amount : 0;
                var credit = s.amount < 0 ? -s.amount : 0;
                totalDebit += debit;
                totalCredit += credit;
                groupNet += s.amount;
                running += s.amount;

                var tr = document.createElement('tr');
                tr.innerHTML =
                    '<td data-label="Date">' + fmtDate(s.date) + '</td>' +
                    '<td data-label="Reference"><a class="ref" href="#">' + esc(s.ref) + '</a></td>' +
                    '<td data-label="Description">' +
                    '<div class="desc-title">' + esc(s.channel) + ' order</div>' +
                    '<div class="desc-sub">' + s.items + ' item' + (s.items === 1 ? '' : 's') + ' · ' + esc(s.warehouse) + '</div>' +
                    '</td>' +
                    '<td class="r debit"  data-label="Debit">' + (debit ? fmtMoney(debit) : '—') + '</td>' +
                    '<td class="r credit" data-label="Credit">' + (credit ? fmtMoney(credit) : '—') + '</td>' +
                    '<td class="r balance' + (running < 0 ? ' is-negative' : '') + '" data-label="Balance">' + fmtMoney(running) + '</td>';
                tbody.appendChild(tr);
            });
        });

        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-total-debit]', fmtMoney(totalDebit));
        setTxt('[data-rpt-total-credit]', fmtMoney(totalCredit));
        setTxt('[data-rpt-net]', fmtMoney(totalDebit - totalCredit));
        setTxt('[data-rpt-entries]', String(entries.length));
        setTxt('[data-rpt-ledger-count]', entries.length + ' entries across ' + Object.keys(groups).length + ' customers');
        setTxt('[data-rpt-foot-debit]', totalDebit ? fmtMoney(totalDebit) : '—');
        setTxt('[data-rpt-foot-credit]', totalCredit ? fmtMoney(totalCredit) : '—');
        setTxt('[data-rpt-foot-balance]', fmtMoney(totalDebit - totalCredit));
    }

    function renderKPIs(entries) {
        var total = 0, orderCount = 0;
        var custTotals = {};
        var custSet = {};

        entries.forEach(function (s) {
            if (s.type === 'sale') {
                total += s.amount;
                orderCount++;
            }
            custTotals[s.customer] = (custTotals[s.customer] || 0) + s.amount;
            custSet[s.customer] = true;
        });

        var custCount = Object.keys(custSet).length;
        var top = '—', topVal = -Infinity;
        Object.keys(custTotals).forEach(function (k) {
            if (custTotals[k] > topVal) { topVal = custTotals[k]; top = k; }
        });

        var setTxt = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
        setTxt('[data-rpt-cust-count]', custCount.toLocaleString());
        setTxt('[data-rpt-orders]', orderCount.toLocaleString());
        setTxt('[data-rpt-avg]', custCount ? fmtMoney(total / custCount) : '$0.00');
        setTxt('[data-rpt-top]', top);
    }

    function render() {
        var entries = getEntries();
        renderKPIs(entries);
        renderChart(entries);
        renderLedger(entries);
    }

    /* Populate customer dropdown once */
    (function () {
        var sel = document.querySelector('[data-rpt-customer]');
        if (!sel) return;
        CUSTOMERS.slice().sort().forEach(function (c) {
            var o = document.createElement('option');
            o.value = c; o.textContent = c;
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

    var chanSel = document.querySelector('[data-rpt-channel]');
    if (chanSel) chanSel.addEventListener('change', function () { state.channel = chanSel.value; render(); });

    var custSel = document.querySelector('[data-rpt-customer]');
    if (custSel) custSel.addEventListener('change', function () { state.customer = custSel.value; render(); });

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
        var rows = [['Customer', 'Date', 'Reference', 'Channel', 'Warehouse', 'Debit', 'Credit', 'Balance']];
        var running = 0;
        var sorted = getEntries().slice().sort(function (a, b) {
            if (a.customer !== b.customer) return a.customer < b.customer ? -1 : 1;
            return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
        sorted.forEach(function (s) {
            var debit = s.amount > 0 ? s.amount : 0;
            var credit = s.amount < 0 ? -s.amount : 0;
            running += s.amount;
            rows.push([s.customer, s.date, s.ref, s.channel, s.warehouse, debit, credit, running]);
        });
        var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'customers-report.csv';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    render();
})();
