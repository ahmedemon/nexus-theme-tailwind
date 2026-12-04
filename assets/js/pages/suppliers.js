(function () {
    'use strict';

    var tbody = document.querySelector('[data-sup-tbody]');
    if (!tbody) return;

    /* ============ Helpers ============ */
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function fmtNum(n) { return n.toLocaleString(); }
    function fmtMoney(n) {
        return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    function initialsOf(name) {
        return name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    }
    function fmtDate(s) {
        var p = s.split('-');
        return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric'
        });
    }
    function todayISO() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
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

    /* ============ Categories ============ */
    var CATEGORIES = {
        raw: 'Raw materials',
        components: 'Components',
        services: 'Services',
        logistics: 'Logistics',
        packaging: 'Packaging',
        machinery: 'Machinery'
    };

    /* ============ Sample data ============ */
    var SUPPLIERS = [
        {
            id: 'SUP-20101', name: 'Ironbridge Steel Co.', country: 'United States',
            categories: ['raw', 'machinery'],
            email: 'orders@ironbridgesteel.com', phone: '+1 (412) 555-0192',
            contact: 'Marcus Chen · Sales Director',
            address: '220 Steel Works Rd, Pittsburgh, PA',
            rating: 4.7, onTime: 96, quality: 98, response: 88, pricing: 74,
            terms: 'Net 30', currency: 'USD', lead: '14 days', moq: 500,
            taxId: 'US-24-8810142', since: '2019-05-12',
            orders: 84, spend: 428900, openPOs: 6
        },
        {
            id: 'SUP-20102', name: 'Cobalt Metals Ltd.', country: 'Germany',
            categories: ['raw'],
            email: 'procurement@cobaltmetals.de', phone: '+49 30 5555 0188',
            contact: 'Lena Okafor · Procurement Manager',
            address: 'Industriestraße 84, Berlin',
            rating: 4.5, onTime: 93, quality: 96, response: 82, pricing: 78,
            terms: 'Net 45', currency: 'EUR', lead: '21 days', moq: 250,
            taxId: 'DE-88-4271039', since: '2020-08-30',
            orders: 62, spend: 312400, openPOs: 4
        },
        {
            id: 'SUP-20103', name: 'Everest Supply Chain', country: 'Singapore',
            categories: ['logistics', 'services'],
            email: 'ops@everestsc.sg', phone: '+65 6222 0144',
            contact: 'Hana Sato · Operations Lead',
            address: '8 Marina View, Level 22, Singapore',
            rating: 4.9, onTime: 98, quality: 94, response: 96, pricing: 82,
            terms: 'Net 15', currency: 'SGD', lead: '5 days', moq: 1,
            taxId: 'SG-2021-44812', since: '2021-02-04',
            orders: 148, spend: 289600, openPOs: 12
        },
        {
            id: 'SUP-20104', name: 'Redwood Materials', country: 'United States',
            categories: ['raw', 'components'],
            email: 'supply@redwoodmat.com', phone: '+1 (415) 555-0116',
            contact: 'Tomas Weber · Account Manager',
            address: '1200 Redwood Way, Redwood City, CA',
            rating: 4.3, onTime: 89, quality: 92, response: 78, pricing: 68,
            terms: 'Net 30', currency: 'USD', lead: '10 days', moq: 100,
            taxId: 'US-47-1184429', since: '2022-06-18',
            orders: 54, spend: 198300, openPOs: 5
        },
        {
            id: 'SUP-20105', name: 'Atlas Components', country: 'United Kingdom',
            categories: ['components'],
            email: 'sales@atlascomp.co.uk', phone: '+44 20 7946 0421',
            contact: 'Priya Nair · Sales Manager',
            address: '45 Borough High St, London',
            rating: 4.6, onTime: 94, quality: 95, response: 90, pricing: 76,
            terms: 'Net 30', currency: 'GBP', lead: '12 days', moq: 200,
            taxId: 'GB-2021-118442', since: '2020-11-11',
            orders: 76, spend: 246100, openPOs: 3
        },
        {
            id: 'SUP-20106', name: 'Vanguard Systems', country: 'Japan',
            categories: ['components', 'machinery'],
            email: 'ap@vanguardsys.jp', phone: '+81 3 4567 0122',
            contact: 'Mei Lin · Key Account Lead',
            address: '2-1 Marunouchi, Chiyoda-ku, Tokyo',
            rating: 4.8, onTime: 97, quality: 99, response: 92, pricing: 66,
            terms: 'Net 60', currency: 'JPY', lead: '28 days', moq: 50,
            taxId: 'JP-2019-448291', since: '2019-09-08',
            orders: 41, spend: 512700, openPOs: 8
        },
        {
            id: 'SUP-20107', name: 'Sable Trading', country: 'Australia',
            categories: ['packaging', 'services'],
            email: 'orders@sabletrading.au', phone: '+61 2 5550 0188',
            contact: 'Diego Alvarez · Logistics Lead',
            address: '12 Pitt Street, Sydney',
            rating: 4.1, onTime: 86, quality: 88, response: 72, pricing: 84,
            terms: 'Net 15', currency: 'AUD', lead: '7 days', moq: 500,
            taxId: 'AU-2022-881023', since: '2022-10-22',
            orders: 39, spend: 142800, openPOs: 2
        },
        {
            id: 'SUP-20108', name: 'Polaris Freight', country: 'Netherlands',
            categories: ['logistics'],
            email: 'purchase@polarisfreight.nl', phone: '+31 20 555 0177',
            contact: 'Omar Haddad · Operations',
            address: 'Waalhaven O.Z. 84, Rotterdam',
            rating: 4.4, onTime: 91, quality: 90, response: 86, pricing: 88,
            terms: 'Net 30', currency: 'EUR', lead: '8 days', moq: 1,
            taxId: 'NL-2020-118442', since: '2020-03-19',
            orders: 92, spend: 178400, openPOs: 7
        },
        {
            id: 'SUP-20109', name: 'Crestline Goods', country: 'France',
            categories: ['packaging'],
            email: 'contact@crestline.fr', phone: '+33 1 5555 0112',
            contact: 'Noah Bergman · Sales',
            address: '18 rue de Rivoli, Paris',
            rating: 3.9, onTime: 82, quality: 86, response: 70, pricing: 90,
            terms: 'Net 30', currency: 'EUR', lead: '10 days', moq: 1000,
            taxId: 'FR-2021-774421', since: '2021-07-15',
            orders: 33, spend: 118200, openPOs: 4
        },
        {
            id: 'SUP-20110', name: 'Meridian Supply Co.', country: 'United States',
            categories: ['raw', 'components', 'packaging'],
            email: 'orders@meridiansupply.com', phone: '+1 (415) 555-0144',
            contact: 'Sofia Rossi · Account Executive',
            address: '3400 Meridian Ave, San Jose, CA',
            rating: 4.6, onTime: 95, quality: 94, response: 88, pricing: 80,
            terms: 'Net 45', currency: 'USD', lead: '12 days', moq: 250,
            taxId: 'US-88-4271039', since: '2019-12-01',
            orders: 108, spend: 394200, openPOs: 9
        },
        {
            id: 'SUP-20111', name: 'Quarry Works', country: 'Brazil',
            categories: ['raw'],
            email: 'commercial@quarryworks.br', phone: '+55 11 5555 0198',
            contact: 'Jordan Blake · Sales Director',
            address: 'Av. Paulista 1200, São Paulo',
            rating: 3.8, onTime: 79, quality: 84, response: 66, pricing: 92,
            terms: 'Net 60', currency: 'BRL', lead: '35 days', moq: 1000,
            taxId: 'BR-2020-118442', since: '2020-04-27',
            orders: 48, spend: 226700, openPOs: 5
        },
        {
            id: 'SUP-20112', name: 'Beacon Industrial', country: 'Germany',
            categories: ['components', 'machinery'],
            email: 'sales@beaconind.de', phone: '+49 89 5555 0122',
            contact: 'Marcus Weber · Key Account',
            address: 'Leopoldstraße 45, Munich',
            rating: 4.5, onTime: 92, quality: 96, response: 84, pricing: 72,
            terms: 'Net 30', currency: 'EUR', lead: '18 days', moq: 100,
            taxId: 'DE-24-8810142', since: '2021-11-08',
            orders: 67, spend: 265800, openPOs: 4
        }
    ];

    /* Generate recent POs per supplier deterministically */
    var seed = 3318;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

    var TODAY = new Date(2025, 8, 22);

    SUPPLIERS.forEach(function (s) {
        var pos = [];
        var count = 3 + Math.floor(s.orders / 40);
        for (var i = 0; i < count; i++) {
            var day = addDays(TODAY, -Math.floor(rand() * 90));
            pos.push({
                ref: 'PO-' + (3000 + Math.floor(rand() * 9000)),
                date: toISO(day),
                amount: Math.round(1200 + rand() * 18000),
                status: rand() < 0.15 ? 'Pending' : rand() < 0.4 ? 'Received' : 'Approved'
            });
        }
        s.pos = pos.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    });

    /* ============ State ============ */
    var state = {
        query: '', category: '', country: '',
        sortKey: 'spend', sortDir: 'desc',
        page: 1, pageSize: 10, selected: {}
    };

    /* ============ DOM refs ============ */
    var cardsEl = document.querySelector('[data-sup-cards]');
    var emptyEl = document.querySelector('[data-sup-empty]');
    var selectAll = document.querySelector('[data-sup-select-all]');
    var bulkBar = document.querySelector('[data-sup-bulk-bar]');
    var bulkCount = document.querySelector('[data-sup-bulk-count]');
    var chipsEl = document.querySelector('[data-sup-chips]');
    var rangeInfo = document.querySelector('[data-sup-range]');
    var paginationEl = document.querySelector('[data-sup-pagination]');
    var pageSizeSel = document.querySelector('[data-sup-page-size]');
    var countrySel = document.querySelector('[data-sup-filter="country"]');

    /* Drawer refs */
    var drawer = document.querySelector('[data-sup-drawer]');
    var backdrop = document.querySelector('[data-sup-backdrop]');
    var dAvatar = document.querySelector('[data-sup-avatar]');
    var dName = document.querySelector('[data-sup-name]');
    var dSub = document.querySelector('[data-sup-sub]');
    var dStars = document.querySelector('[data-sup-rating-stars]');
    var dOnTime = document.querySelector('[data-sup-m-ontime]');
    var dOnTimeBar = document.querySelector('[data-sup-m-ontime-bar]');
    var dQuality = document.querySelector('[data-sup-m-quality]');
    var dQualityBar = document.querySelector('[data-sup-m-quality-bar]');
    var dResponse = document.querySelector('[data-sup-m-response]');
    var dResponseBar = document.querySelector('[data-sup-m-response-bar]');
    var dPricing = document.querySelector('[data-sup-m-pricing]');
    var dPricingBar = document.querySelector('[data-sup-m-pricing-bar]');
    var dEmail = document.querySelector('[data-sup-c-email]');
    var dPhone = document.querySelector('[data-sup-c-phone]');
    var dContact = document.querySelector('[data-sup-c-contact]');
    var dAddress = document.querySelector('[data-sup-c-address]');
    var dTerms = document.querySelector('[data-sup-d-terms]');
    var dCurrency = document.querySelector('[data-sup-d-currency]');
    var dLead = document.querySelector('[data-sup-d-lead]');
    var dMoq = document.querySelector('[data-sup-d-moq]');
    var dTax = document.querySelector('[data-sup-d-tax]');
    var dSince = document.querySelector('[data-sup-d-since]');
    var dOrders = document.querySelector('[data-sup-d-orders]');
    var dSpend = document.querySelector('[data-sup-d-spend]');
    var dOpen = document.querySelector('[data-sup-d-open]');
    var dAvg = document.querySelector('[data-sup-d-avg]');
    var dPOs = document.querySelector('[data-sup-pos]');

    var current = null;

    /* ============ Populate country dropdown ============ */
    (function () {
        if (!countrySel) return;
        var seen = {};
        SUPPLIERS.forEach(function (s) {
            if (seen[s.country]) return;
            seen[s.country] = true;
            var o = document.createElement('option');
            o.value = s.country;
            o.textContent = s.country;
            countrySel.appendChild(o);
        });
    })();

    /* ============ KPIs ============ */
    function renderKPIs() {
        var total = SUPPLIERS.length;
        var active = SUPPLIERS.filter(function (s) { return s.openPOs >= 0; }).length;
        var avgRating = total ? SUPPLIERS.reduce(function (a, s) { return a + s.rating; }, 0) / total : 0;
        var spend = SUPPLIERS.reduce(function (a, s) { return a + s.spend; }, 0);

        var setTxt = function (sel, v) {
            var el = document.querySelector(sel);
            if (el) el.textContent = v;
        };
        setTxt('[data-sup-kpi-total]', String(total));
        setTxt('[data-sup-kpi-active]', String(active));
        setTxt('[data-sup-kpi-rating]', avgRating.toFixed(1));
        setTxt('[data-sup-kpi-spend]', fmtMoney(spend));
    }

    /* ============ Top supplier cards ============ */
    function renderCards() {
        cardsEl.innerHTML = '';

        var top = SUPPLIERS.slice().sort(function (a, b) { return b.spend - a.spend; }).slice(0, 4);

        top.forEach(function (s, i) {
            var colorIdx = i % 5;
            var cls = ['', 'violet', 'emerald', 'amber', 'rose'][colorIdx];
            var initials = initialsOf(s.name);
            var primaryCat = s.categories[0];

            var tile = document.createElement('button');
            tile.type = 'button';
            tile.className = 'inv-wh' + (current && current.id === s.id ? ' is-active' : '');
            tile.dataset.supId = s.id;
            tile.innerHTML =
                '<div class="inv-wh-head">' +
                '<span class="wh-name-icon ' + cls + '" style="width:1.75rem;height:1.75rem;border-radius:.5rem;font-size:.6875rem">' + initials + '</span>' +
                '<span class="inv-wh-name">' + esc(s.name) + '</span>' +
                '</div>' +
                '<div class="inv-wh-value">' + fmtMoney(s.spend) + '</div>' +
                '<div class="inv-wh-meta">' +
                '<span><b>' + s.orders + '</b> POs</span>' +
                '<span><b>' + s.rating.toFixed(1) + '</b> ★</span>' +
                '</div>';
            cardsEl.appendChild(tile);
        });
    }

    /* ============ Filtering and sorting ============ */
    function getFiltered() {
        var q = state.query.trim().toLowerCase();
        return SUPPLIERS.filter(function (s) {
            if (q) {
                var hay = (s.name + ' ' + s.country + ' ' + s.contact + ' ' + s.email + ' ' + s.id).toLowerCase();
                if (hay.indexOf(q) === -1) return false;
            }
            if (state.category && s.categories.indexOf(state.category) === -1) return false;
            if (state.country && s.country !== state.country) return false;
            return true;
        });
    }

    function getSorted(rows) {
        var k = state.sortKey, dir = state.sortDir === 'asc' ? 1 : -1;
        return rows.slice().sort(function (a, b) {
            var av, bv;
            if (k === 'rating') { av = a.rating; bv = b.rating; }
            else if (k === 'orders') { av = a.orders; bv = b.orders; }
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
        if (state.category) chips.push({ key: 'category', label: 'Category: ' + CATEGORIES[state.category] });
        if (state.country) chips.push({ key: 'country', label: 'Country: ' + state.country });

        chipsEl.innerHTML = '';
        chips.forEach(function (c) {
            var el = document.createElement('span');
            el.className = 'filter-chip';
            el.innerHTML =
                '<span>' + esc(c.label) + '</span>' +
                '<button type="button" aria-label="Remove filter" data-sup-chip="' + c.key + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
                '</button>';
            chipsEl.appendChild(el);
        });
    }

    /* ============ Rating stars ============ */
    function renderStars(rating) {
        var full = Math.round(rating);
        var html = '';
        for (var i = 1; i <= 5; i++) {
            html += '<svg class="sup-star' + (i <= full ? '' : ' is-empty') + '" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
        }
        html += '<span class="sup-rating-num">' + rating.toFixed(1) + '</span>';
        return html;
    }

    /* ============ Table rows ============ */
    function renderRows(pageRows) {
        tbody.innerHTML = '';

        pageRows.forEach(function (s) {
            var isSelected = !!state.selected[s.id];
            var colorIdx = parseInt(s.id.slice(-2), 10) % 5;
            var cls = ['', 'violet', 'emerald', 'amber', 'rose'][colorIdx];
            var initials = initialsOf(s.name);
            var catsHtml = s.categories.map(function (c) {
                return '<span class="sup-cat" data-cat="' + c + '">' + esc(CATEGORIES[c]) + '</span>';
            }).join('');

            var tr = document.createElement('tr');
            if (isSelected) tr.classList.add('is-selected');
            tr.dataset.supId = s.id;
            tr.style.cursor = 'pointer';
            tr.innerHTML =
                '<td data-label="" data-stop>' +
                '<label class="tbl-check">' +
                '<input type="checkbox" data-sup-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + esc(s.name) + '" />' +
                '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
                '</label>' +
                '</td>' +
                '<td data-label="Supplier">' +
                '<div class="wh-name-cell">' +
                '<span class="wh-name-icon ' + cls + '">' + initials + '</span>' +
                '<div class="wh-name-body">' +
                '<div class="wh-name-title">' + esc(s.name) + '</div>' +
                '<div class="wh-name-sub font-mono">' + esc(s.id) + '</div>' +
                '</div>' +
                '</div>' +
                '</td>' +
                '<td data-label="Categories"><div class="sup-cats">' + catsHtml + '</div></td>' +
                '<td data-label="Country" class="text-slate-500 dark:text-slate-400">' + esc(s.country) + '</td>' +
                '<td data-label="Contact">' +
                '<div class="text-xs">' + esc(s.contact.split(' · ')[0]) + '</div>' +
                '<div class="text-[11px] text-slate-500 dark:text-slate-400">' + esc(s.email) + '</div>' +
                '</td>' +
                '<td data-label="Rating"><span class="sup-rating">' + renderStars(s.rating) + '</span></td>' +
                '<td data-label="POs" class="text-right">' + s.orders + '</td>' +
                '<td data-label="Spend" class="text-right font-semibold">' + fmtMoney(s.spend) + '</td>' +
                '<td data-label="Status"><span class="pill pill-success">Active</span></td>' +
                '<td data-label="" data-stop>' +
                '<div class="row-actions">' +
                '<button type="button" class="row-action" data-sup-action="open" aria-label="Open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
                '<button type="button" class="row-action" data-sup-action="edit" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' +
                '<button type="button" class="row-action is-danger" data-sup-action="archive" aria-label="Archive"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9M10 13h4"/></svg></button>' +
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
            '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg></span>' +
            '<p class="tbl-empty-title">No suppliers match these filters</p>' +
            '<p class="tbl-empty-copy">Try clearing a filter or searching for a different name.</p>' +
            '<button type="button" class="btn-ghost mt-2" data-sup-clear>Clear all filters</button>' +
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
        var el = document.getElementById('sup-list');
        if (el && window.scrollY > el.offsetTop + 200) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /* ============ Bulk + select-all ============ */
    function renderBulk() {
        var n = Object.keys(state.selected).length;
        bulkCount.textContent = String(n);
        bulkBar.classList.toggle('is-visible', n > 0);
    }

    function renderSelectAll(pageRows) {
        var ids = pageRows.map(function (s) { return s.id; });
        var on = ids.filter(function (id) { return state.selected[id]; }).length;
        selectAll.checked = ids.length > 0 && on === ids.length;
        selectAll.indeterminate = on > 0 && on < ids.length;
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

        renderSelectAll(pageRows);
        renderBulk();
        renderChips();
        renderPagination(total, pages);
        renderKPIs();
        renderCards();

        if (total === 0) {
            rangeInfo.textContent = 'No results';
        } else {
            rangeInfo.innerHTML =
                'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
                '</b> of <b>' + total + '</b> suppliers';
        }
    }

    /* ============ Filters ============ */
    var debounce;
    document.querySelectorAll('[data-sup-filter]').forEach(function (input) {
        var key = input.dataset.supFilter;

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
        if (!e.target.closest('[data-sup-clear]')) return;
        state.query = ''; state.category = ''; state.country = '';
        state.page = 1;
        document.querySelectorAll('[data-sup-filter]').forEach(function (el) {
            if (el.dataset.supFilter !== 'sort') el.value = '';
        });
        render();
    });

    if (chipsEl) {
        chipsEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-sup-chip]');
            if (!btn) return;
            var key = btn.dataset.supChip;
            state[key] = '';
            state.page = 1;
            var f = document.querySelector('[data-sup-filter="' + key + '"]');
            if (f) f.value = '';
            render();
        });
    }

    /* ============ Selection ============ */
    if (selectAll) {
        selectAll.addEventListener('change', function () {
            var sorted = getSorted(getFiltered());
            var start = (state.page - 1) * state.pageSize;
            var pageRows = sorted.slice(start, start + state.pageSize);
            if (selectAll.checked) pageRows.forEach(function (s) { state.selected[s.id] = true; });
            else pageRows.forEach(function (s) { delete state.selected[s.id]; });
            render();
        });
    }

    tbody.addEventListener('change', function (e) {
        var cb = e.target.closest('[data-sup-check]');
        if (!cb) return;
        var id = cb.closest('tr').dataset.supId;
        if (cb.checked) state.selected[id] = true;
        else delete state.selected[id];
        render();
    });

    var bulkClear = document.querySelector('[data-sup-bulk-clear]');
    if (bulkClear) {
        bulkClear.addEventListener('click', function () {
            state.selected = {};
            render();
        });
    }

    /* Bulk actions */
    document.querySelectorAll('[data-sup-bulk]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var action = btn.dataset.supBulk;
            var ids = Object.keys(state.selected);
            var n = ids.length;
            if (!n) return;

            if (action === 'archive') {
                if (!window.confirm('Archive ' + n + ' supplier' + (n === 1 ? '' : 's') + '?')) return;
                for (var i = SUPPLIERS.length - 1; i >= 0; i--) {
                    if (state.selected[SUPPLIERS[i].id]) SUPPLIERS.splice(i, 1);
                }
                state.selected = {};
                if (window.NexusUI) window.NexusUI.toast(n + ' supplier' + (n === 1 ? '' : 's') + ' archived.', 'success', 'Suppliers archived');
            } else if (action === 'po') {
                ids.forEach(function (id) {
                    var s = SUPPLIERS.find(function (x) { return x.id === id; });
                    if (!s) return;
                    if (!s.pos) s.pos = [];
                    s.pos.unshift({
                        ref: 'PO-' + String(5000 + Math.floor(Math.random() * 4999)),
                        status: 'Draft', date: todayISO(),
                        amount: Math.round(500 + Math.random() * 9000)
                    });
                    s.openPOs = (s.openPOs || 0) + 1;
                });
                state.selected = {};
                if (window.NexusUI) window.NexusUI.toast('Created ' + n + ' purchase order draft' + (n === 1 ? '' : 's') + '.', 'success', 'Purchase orders created');
            } else if (action === 'rfq') {
                state.selected = {};
                if (window.NexusUI) window.NexusUI.toast('RFQ sent to ' + n + ' supplier' + (n === 1 ? '' : 's') + '.', 'info', 'RFQ sent');
            } else {
                exportSuppliers(ids);
                return;
            }
            render();
        });
    });

    function exportSuppliers(ids) {
        var header = ['ID', 'Name', 'Country', 'Email', 'Phone', 'Contact', 'Terms', 'Currency', 'Rating', 'Orders', 'Spend', 'Open POs'];
        var rows = [header];
        SUPPLIERS.forEach(function (s) {
            if (ids && ids.length && ids.indexOf(s.id) === -1) return;
            rows.push([s.id, s.name, s.country, s.email, s.phone, s.contact, s.terms, s.currency, s.rating, s.orders, s.spend, s.openPOs]);
        });
        var csv = rows.map(function (row) {
            return row.map(function (cell) {
                return '"' + String(cell).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\r\n');

        downloadFile('nexus-suppliers.csv', csv);
        if (window.NexusUI) {
            var count = Math.max(0, rows.length - 1);
            window.NexusUI.toast('Exported ' + count + ' supplier record' + (count === 1 ? '' : 's') + ' to CSV.', 'success', 'Export ready');
        }
    }

    /* ============ Card / row clicks ============ */
    if (cardsEl) {
        cardsEl.addEventListener('click', function (e) {
            var tile = e.target.closest('[data-sup-id]');
            if (!tile) return;
            var s = SUPPLIERS.find(function (x) { return x.id === tile.dataset.supId; });
            if (s) openDrawer(s);
        });
    }

    tbody.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-sup-action]');
        var row = e.target.closest('tr[data-sup-id]');
        if (!row) return;
        var s = SUPPLIERS.find(function (x) { return x.id === row.dataset.supId; });
        if (!s) return;

        if (actionBtn) {
            var action = actionBtn.dataset.supAction;
            if (action === 'open') openDrawer(s);
            else if (action === 'edit') openSupplierModal(s);
            else if (action === 'archive') {
                if (!window.confirm('Archive ' + s.name + '?')) return;
                var idx = SUPPLIERS.indexOf(s);
                if (idx >= 0) SUPPLIERS.splice(idx, 1);
                delete state.selected[s.id];
                render();
            }
            return;
        }

        /* Ignore clicks on cells marked data-stop */
        if (e.target.closest('[data-stop]') || e.target.closest('.tbl-check')) return;

        openDrawer(s);
    });

    /* ============ Page size ============ */
    if (pageSizeSel) {
        pageSizeSel.addEventListener('change', function () {
            state.pageSize = Number(pageSizeSel.value);
            state.page = 1;
            render();
        });
    }

    /* ============ Header actions ============ */
    var exportBtn = document.querySelector('[data-sup-export]');
    if (exportBtn) exportBtn.addEventListener('click', function () {
        var rows = [['ID', 'Name', 'Country', 'Categories', 'Contact', 'Email', 'Rating', 'POs', 'Spend']];
        SUPPLIERS.forEach(function (s) {
            rows.push([s.id, s.name, s.country, s.categories.join('|'), s.contact, s.email, s.rating, s.orders, s.spend]);
        });
        var csv = rows.map(function (r) {
            return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'suppliers.csv';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    /* ============ Drawer ============ */
    function openDrawer(s) {
        if (!drawer || !s) return;
        current = s;

        var colorIdx = parseInt(s.id.slice(-2), 10) % 5;
        dAvatar.className = 'cust-avatar color-' + colorIdx;
        dAvatar.style.width = '2.5rem';
        dAvatar.style.height = '2.5rem';
        dAvatar.style.borderRadius = '0.625rem';
        dAvatar.style.fontSize = '0.875rem';
        dAvatar.textContent = initialsOf(s.name);

        dName.textContent = s.name;
        dSub.textContent = s.id + ' · ' + s.country + ' · ' + s.categories.map(function (c) { return CATEGORIES[c]; }).join(' · ');

        /* Rating stars */
        dStars.innerHTML = renderStars(s.rating).replace('class="sup-rating"', '').trim();

        /* Metrics */
        var setMetric = function (valEl, barEl, pct, invert) {
            valEl.textContent = pct + '%';
            barEl.style.width = pct + '%';
            barEl.classList.remove('is-good', 'is-warn', 'is-bad');
            var threshold = invert ? [70, 85] : [85, 70];
            if (invert) {
                if (pct >= 85) barEl.classList.add('is-good');
                else if (pct >= 70) barEl.classList.add('is-warn');
                else barEl.classList.add('is-bad');
            } else {
                if (pct >= 85) barEl.classList.add('is-good');
                else if (pct >= 70) barEl.classList.add('is-warn');
                else barEl.classList.add('is-bad');
            }
        };

        setMetric(dOnTime, dOnTimeBar, s.onTime);
        setMetric(dQuality, dQualityBar, s.quality);
        setMetric(dResponse, dResponseBar, s.response);
        setMetric(dPricing, dPricingBar, s.pricing);

        /* Contact */
        dEmail.textContent = s.email;
        dPhone.textContent = s.phone;
        dContact.textContent = s.contact;
        dAddress.textContent = s.address;

        /* Commercial */
        dTerms.textContent = s.terms;
        dCurrency.textContent = s.currency;
        dLead.textContent = s.lead;
        dMoq.textContent = s.moq.toLocaleString() + ' units';
        dTax.textContent = s.taxId;
        dSince.textContent = fmtDate(s.since);

        /* YTD */
        dOrders.textContent = s.orders.toLocaleString();
        dSpend.textContent = fmtMoney(s.spend);
        dOpen.textContent = String(s.openPOs);
        dAvg.textContent = fmtMoney(Math.round(s.spend / Math.max(1, s.orders)));

        /* Recent POs */
        dPOs.innerHTML = '';
        if (!s.pos || s.pos.length === 0) {
            dPOs.innerHTML = '<p class="text-xs text-slate-400 py-2">No recent purchase orders.</p>';
        } else {
            s.pos.forEach(function (po) {
                var row = document.createElement('div');
                row.className = 'sup-po';
                row.innerHTML =
                    '<span class="sup-po-ref">' + esc(po.ref) + '</span>' +
                    '<div class="sup-po-body">' +
                    '<div class="sup-po-title">' + esc(po.status) + '</div>' +
                    '<div class="sup-po-meta">' + fmtDate(po.date) + '</div>' +
                    '</div>' +
                    '<span class="sup-po-amount">' + fmtMoney(po.amount) + '</span>';
                dPOs.appendChild(row);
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

    document.querySelectorAll('[data-sup-close]').forEach(function (btn) {
        btn.addEventListener('click', closeDrawer);
    });
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
            closeDrawer();
        }
    });

    /* Drawer footer action */
    document.querySelectorAll('[data-sup-action="newpo"]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!current) return;
            openPurchaseOrderModal();
        });
    });

    /* ============ Supplier edit modal ============ */
    var supplierModal = document.getElementById('supplierModal');
    var supplierForm = document.getElementById('supplierForm');
    var supplierSub = document.querySelector('[data-sup-modal-sub]');
    var supplierError = supplierForm ? supplierForm.querySelector('[data-sup-form-error]') : null;
    var editingSupplier = null;

    function openSupplierModal(s) {
        if (!supplierForm) return;
        editingSupplier = s;
        supplierForm.reset();
        supplierError.hidden = true;
        supplierSub.textContent = s.id + ' · ' + s.country;
        supplierForm.elements.name.value = s.name;
        supplierForm.elements.email.value = s.email;
        supplierForm.elements.phone.value = s.phone;
        supplierForm.elements.contact.value = s.contact;
        supplierForm.elements.country.value = s.country;
        supplierForm.elements.address.value = s.address;
        supplierForm.elements.terms.value = s.terms;
        supplierForm.elements.currency.value = s.currency;
        if (window.NexusUI) window.NexusUI.openModal(supplierModal);
    }

    if (supplierForm) {
        supplierForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!editingSupplier) return;

            var name = String(supplierForm.elements.name.value || '').trim();
            var email = String(supplierForm.elements.email.value || '').trim();
            var valid = true;

            if (!name) {
                supplierForm.elements.name.classList.add('nx-input-error');
                valid = false;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                supplierForm.elements.email.classList.add('nx-input-error');
                valid = false;
            }

            if (!valid) {
                supplierError.textContent = 'Enter a supplier name and a valid email address.';
                supplierError.hidden = false;
                return;
            }

            editingSupplier.name = name;
            editingSupplier.email = email;
            editingSupplier.phone = String(supplierForm.elements.phone.value || '').trim();
            editingSupplier.contact = String(supplierForm.elements.contact.value || '').trim();
            editingSupplier.country = String(supplierForm.elements.country.value || '').trim();
            editingSupplier.address = String(supplierForm.elements.address.value || '').trim();
            editingSupplier.terms = supplierForm.elements.terms.value;
            editingSupplier.currency = supplierForm.elements.currency.value;

            render();
            if (drawer && drawer.classList.contains('is-open') && current && current.id === editingSupplier.id) {
                openDrawer(editingSupplier);
            }
            if (window.NexusUI) {
                window.NexusUI.toast(editingSupplier.name + ' updated.', 'success', 'Supplier saved');
                window.NexusUI.closeModal(supplierModal);
            }
        });

        supplierForm.addEventListener('input change', function (e) {
            if (e.target.matches('input, select')) {
                e.target.classList.remove('nx-input-error');
                supplierError.hidden = true;
            }
        });
    }

    /* ============ Purchase order modal ============ */
    var poModal = document.getElementById('purchaseOrderModal');
    var poForm = document.getElementById('purchaseOrderForm');
    var poSub = document.querySelector('[data-po-modal-sub]');
    var poError = poForm ? poForm.querySelector('[data-po-form-error]') : null;

    function openPurchaseOrderModal() {
        if (!poForm || !current) return;
        poForm.reset();
        poError.hidden = true;
        poSub.textContent = 'Raise an order with ' + current.name + '.';
        poForm.elements.date.value = todayISO();
        poForm.elements.date.min = todayISO();
        if (window.NexusUI) window.NexusUI.openModal(poModal);
    }

    if (poForm) {
        poForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!current) return;

            var amount = Number(poForm.elements.amount.value);
            var date = poForm.elements.date.value;
            var valid = true;

            if (!isFinite(amount) || amount <= 0) {
                poForm.elements.amount.classList.add('nx-input-error');
                valid = false;
            }
            if (!date) {
                poForm.elements.date.classList.add('nx-input-error');
                valid = false;
            }

            if (!valid) {
                poError.textContent = 'Enter an order value and expected date.';
                poError.hidden = false;
                return;
            }

            var ref = String(poForm.elements.ref.value || '').trim() ||
                'PO-' + String(5000 + Math.floor(Math.random() * 4999));

            if (!current.pos) current.pos = [];
            current.pos.unshift({
                ref: ref,
                status: poForm.elements.status.value,
                date: date,
                amount: amount
            });
            current.openPOs = (current.openPOs || 0) + 1;

            openDrawer(current);
            render();

            if (window.NexusUI) {
                window.NexusUI.toast(ref + ' created for ' + fmtMoney(amount) + '.', 'success', 'Purchase order created');
                window.NexusUI.closeModal(poModal);
            }
        });

        poForm.addEventListener('input change', function (e) {
            if (e.target.matches('input, select')) {
                e.target.classList.remove('nx-input-error');
                poError.hidden = true;
            }
        });
    }

    /* ============ Boot ============ */
    render();
})();
