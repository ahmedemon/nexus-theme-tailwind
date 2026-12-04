/* ====================================================================
   [6] inventory.js
   Inventory page — warehouse tiles, stock table, adjustment modal
   ==================================================================== */
(function () {
  'use strict';

  var tbody = document.querySelector('[data-inv-tbody]');
  /* The invoices table also uses [data-inv-tbody]; require the inventory-only
     warehouse filter strip so this module never runs on the invoices page. */
  if (!tbody || !document.querySelector('[data-inv-warehouses]')) return;

  /* ---------- Catalog data ---------- */
  var CATEGORIES = {
    raw:        { label: 'Raw material',  color: '#30AFFF' },
    components: { label: 'Components',    color: '#a855f7' },
    finished:   { label: 'Finished goods',color: '#10b981' },
    consumable: { label: 'Consumables',   color: '#f59e0b' },
    packaging:  { label: 'Packaging',     color: '#64748b' }
  };

  var WAREHOUSES = [
    { key: 'main',     name: 'Main Warehouse' },
    { key: 'depot-a',  name: 'Depot A' },
    { key: 'depot-b',  name: 'Depot B' },
    { key: 'overflow', name: 'Overflow Yard' }
  ];

  var ITEMS = [
    { sku: 'SKU-4471', name: 'Aluminium Sheet 2mm',   category: 'raw',        warehouse: 'main',     qty: 18,   reorder: 40, cost: 24.50 },
    { sku: 'SKU-2290', name: 'Industrial Bearing X2', category: 'components', warehouse: 'depot-b',  qty: 34,   reorder: 60, cost: 89.00 },
    { sku: 'SKU-8803', name: 'Copper Wire 1.5mm',     category: 'raw',        warehouse: 'depot-a',  qty: 41,   reorder: 50, cost: 12.20 },
    { sku: 'SKU-1120', name: 'Hydraulic Oil 20L',     category: 'consumable', warehouse: 'main',     qty: 58,   reorder: 80, cost: 42.00 },
    { sku: 'SKU-3391', name: 'Steel Rod 12mm',        category: 'raw',        warehouse: 'main',     qty: 240,  reorder: 100, cost: 8.75 },
    { sku: 'SKU-7012', name: 'Rubber Gasket Set',     category: 'components', warehouse: 'depot-a',  qty: 0,    reorder: 25, cost: 6.40 },
    { sku: 'SKU-5501', name: 'Cardboard Box 40×30',   category: 'packaging',  warehouse: 'main',     qty: 1250, reorder: 400, cost: 0.85 },
    { sku: 'SKU-1122', name: 'Bubble Wrap Roll',      category: 'packaging',  warehouse: 'overflow', qty: 62,   reorder: 30, cost: 14.90 },
    { sku: 'SKU-0042', name: 'Assembly Frame A',      category: 'finished',   warehouse: 'main',     qty: 86,   reorder: 40, cost: 145.00 },
    { sku: 'SKU-0091', name: 'Control Unit Type B',   category: 'finished',   warehouse: 'depot-a',  qty: 12,   reorder: 20, cost: 320.00 },
    { sku: 'SKU-4488', name: 'Aluminium Extrusion 1m',category: 'raw',        warehouse: 'depot-b',  qty: 0,    reorder: 60, cost: 18.40 },
    { sku: 'SKU-2277', name: 'Fastener Kit M8',       category: 'components', warehouse: 'main',     qty: 720,  reorder: 200, cost: 1.15 },
    { sku: 'SKU-9932', name: 'Silicone Sealant 300ml',category: 'consumable', warehouse: 'depot-a',  qty: 9,    reorder: 40, cost: 5.60 },
    { sku: 'SKU-8080', name: 'Protective Foam Sheet', category: 'packaging',  warehouse: 'overflow', qty: 145,  reorder: 80, cost: 3.20 },
    { sku: 'SKU-1201', name: 'Electric Motor 1.5kW',  category: 'components', warehouse: 'main',     qty: 22,   reorder: 15, cost: 285.00 },
    { sku: 'SKU-7777', name: 'Painted Steel Panel',   category: 'finished',   warehouse: 'depot-b',  qty: 68,   reorder: 30, cost: 62.00 },
    { sku: 'SKU-3344', name: 'Coolant Fluid 5L',      category: 'consumable', warehouse: 'depot-a',  qty: 27,   reorder: 30, cost: 18.90 },
    { sku: 'SKU-5588', name: 'Pallet Wrap Roll',      category: 'packaging',  warehouse: 'main',     qty: 380,  reorder: 150, cost: 4.50 },
    { sku: 'SKU-6611', name: 'Brass Fitting 1/2"',    category: 'components', warehouse: 'depot-b',  qty: 156,  reorder: 80, cost: 7.20 },
    { sku: 'SKU-4455', name: 'Stainless Bolt M10',    category: 'components', warehouse: 'main',     qty: 42,   reorder: 100, cost: 2.30 }
  ];

  /* ---------- State ---------- */
  var state = {
    query: '',
    category: '',
    stock: '',
    warehouse: '',        // set by clicking a tile
    sortKey: 'value',
    sortDir: 'desc',
    page: 1,
    pageSize: 10,
    selected: new Set()
  };

  /* ---------- Helpers ---------- */
  function fmtMoney(n) {
    return '$' + n.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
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
  function itemValue(it) { return it.qty * it.cost; }
  function stockStatus(it) {
    if (it.qty === 0) return 'out';
    if (it.qty < it.reorder) return 'low';
    /* "over" if quantity is 3× reorder or more — a soft overstock signal */
    if (it.reorder > 0 && it.qty >= it.reorder * 3) return 'over';
    return 'ok';
  }
  function statusLabel(s) {
    return { ok: 'In stock', low: 'Low', out: 'Out', over: 'Overstock' }[s];
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- DOM refs ---------- */
  var whsEl        = document.querySelector('[data-inv-warehouses]');
  var emptyEl      = document.querySelector('[data-inv-empty]');
  var selectAll    = document.querySelector('[data-inv-select-all]');
  var bulkBar      = document.querySelector('[data-inv-bulk-bar]');
  var bulkCount    = document.querySelector('[data-inv-bulk-count]');
  var chipsEl      = document.querySelector('[data-inv-chips]');
  var rangeInfo    = document.querySelector('[data-inv-range]');
  var paginationEl = document.querySelector('[data-inv-pagination]');
  var pageSizeSel  = document.querySelector('[data-inv-page-size]');

  var kpiSku   = document.querySelector('[data-inv-kpi-skus]');
  var kpiLow   = document.querySelector('[data-inv-kpi-low]');
  var kpiOut   = document.querySelector('[data-inv-kpi-out]');
  var kpiValue = document.querySelector('[data-inv-kpi-value]');
  var totalVal = document.querySelector('[data-inv-total-value]');

  /* ---------- Warehouse tiles ---------- */
  function renderWarehouses() {
    whsEl.innerHTML = '';

    /* "All warehouses" tile */
    var totalItems = ITEMS.reduce(function (a, b) { return a + b.qty; }, 0);
    var totalValue = ITEMS.reduce(function (a, b) { return a + itemValue(b); }, 0);

    var allTile = document.createElement('button');
    allTile.type = 'button';
    allTile.className = 'inv-wh' + (state.warehouse === '' ? ' is-active' : '');
    allTile.dataset.wh = '';
    allTile.innerHTML =
      '<div class="inv-wh-head">' +
        '<span class="inv-wh-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg></span>' +
        '<span class="inv-wh-name">All warehouses</span>' +
      '</div>' +
      '<div class="inv-wh-value">' + fmtMoney(totalValue) + '</div>' +
      '<div class="inv-wh-meta"><span><b>' + totalItems.toLocaleString() + '</b> units</span><span><b>' + ITEMS.length + '</b> SKUs</span></div>';
    whsEl.appendChild(allTile);

    WAREHOUSES.forEach(function (wh) {
      var items = ITEMS.filter(function (i) { return i.warehouse === wh.key; });
      var value = items.reduce(function (a, b) { return a + itemValue(b); }, 0);
      var units = items.reduce(function (a, b) { return a + b.qty; }, 0);

      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'inv-wh' + (state.warehouse === wh.key ? ' is-active' : '');
      tile.dataset.wh = wh.key;
      tile.innerHTML =
        '<div class="inv-wh-head">' +
          '<span class="inv-wh-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg></span>' +
          '<span class="inv-wh-name">' + esc(wh.name) + '</span>' +
        '</div>' +
        '<div class="inv-wh-value">' + fmtMoney(value) + '</div>' +
        '<div class="inv-wh-meta"><span><b>' + units.toLocaleString() + '</b> units</span><span><b>' + items.length + '</b> SKUs</span></div>';
      whsEl.appendChild(tile);
    });
  }

  /* ---------- Filtering and sorting ---------- */
  function getFiltered() {
    var q = state.query.trim().toLowerCase();
    return ITEMS.filter(function (it) {
      if (q) {
        var hay = (it.sku + ' ' + it.name).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (state.category && it.category !== state.category) return false;
      if (state.warehouse && it.warehouse !== state.warehouse) return false;
      if (state.stock && stockStatus(it) !== state.stock) return false;
      return true;
    });
  }

  function getSorted(rows) {
    var key = state.sortKey;
    var dir = state.sortDir === 'asc' ? 1 : -1;
    var copy = rows.slice();

    copy.sort(function (a, b) {
      var av, bv;
      if (key === 'value') {
        av = itemValue(a);
        bv = itemValue(b);
      } else if (key === 'qty') {
        av = a.qty;
        bv = b.qty;
      } else if (key === 'name') {
        av = a.name.toLowerCase();
        bv = b.name.toLowerCase();
      } else {
        av = a[key];
        bv = b[key];
      }
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      av = String(av);
      bv = String(bv);
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
    return copy;
  }

  /* ---------- KPIs ---------- */
  function renderKPIs() {
    var low = ITEMS.filter(function (it) { return stockStatus(it) === 'low'; }).length;
    var out = ITEMS.filter(function (it) { return stockStatus(it) === 'out'; }).length;
    var value = ITEMS.reduce(function (a, b) { return a + itemValue(b); }, 0);

    kpiSku.textContent = String(ITEMS.length);
    kpiLow.textContent = String(low);
    kpiOut.textContent = String(out);
    kpiValue.textContent = fmtMoney(value);
    totalVal.textContent = fmtMoney(value);
  }

  /* ---------- Chips ---------- */
  function renderChips() {
    var chips = [];

    if (state.query) chips.push({ key: 'query', label: 'Search: "' + state.query + '"' });

    if (state.warehouse) {
      var wh = WAREHOUSES.find(function (w) { return w.key === state.warehouse; });
      chips.push({ key: 'warehouse', label: 'Warehouse: ' + (wh ? wh.name : state.warehouse) });
    }
    if (state.category) chips.push({ key: 'category', label: 'Category: ' + CATEGORIES[state.category].label });
    if (state.stock) chips.push({ key: 'stock', label: 'Stock: ' + statusLabel(state.stock) });

    chipsEl.innerHTML = '';
    chips.forEach(function (c) {
      var el = document.createElement('span');
      el.className = 'filter-chip';
      el.innerHTML =
        '<span>' + esc(c.label) + '</span>' +
        '<button type="button" aria-label="Remove filter" data-inv-chip="' + c.key + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>';
      chipsEl.appendChild(el);
    });
  }

  /* ---------- Rows ---------- */
  function renderRows(pageRows) {
    tbody.innerHTML = '';

    pageRows.forEach(function (it) {
      var isSelected = state.selected.has(it.sku);
      var status = stockStatus(it);
      var pct = it.reorder > 0 ? Math.min(100, Math.round(it.qty / (it.reorder * 1.5) * 100)) : 100;
      var cat = CATEGORIES[it.category];
      var whName = (WAREHOUSES.find(function (w) { return w.key === it.warehouse; }) || {}).name || it.warehouse;

      /* Reorder point as a percentage of the bar so we can position the tick */
      var tickPct = it.reorder > 0 ? Math.min(100, (it.reorder / (it.reorder * 1.5)) * 100) : 0;

      var tr = document.createElement('tr');
      if (isSelected) tr.classList.add('is-selected');
      tr.dataset.sku = it.sku;

      tr.innerHTML =
        '<td data-label="">' +
          '<label class="tbl-check">' +
            '<input type="checkbox" data-inv-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + esc(it.sku) + '" />' +
            '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
          '</label>' +
        '</td>' +
        '<td data-label="Item">' +
          '<div class="font-semibold text-slate-800 dark:text-white">' + esc(it.name) + '</div>' +
          '<div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono">' + esc(it.sku) + '</div>' +
        '</td>' +
        '<td data-label="Category"><span class="inv-cat" data-cat="' + it.category + '"><span class="inv-cat-dot"></span>' + esc(cat.label) + '</span></td>' +
        '<td data-label="Warehouse" class="text-slate-500 dark:text-slate-400">' + esc(whName) + '</td>' +
        '<td data-label="Stock level">' +
          '<div class="inv-stock">' +
            '<div class="inv-stock-bar"><span class="' + status + '" style="width:' + pct + '%"></span></div>' +
            '<span class="inv-stock-num"><b>' + it.qty + '</b> / ' + it.reorder + '</span>' +
          '</div>' +
        '</td>' +
        '<td data-label="On hand" class="text-right font-semibold">' + it.qty.toLocaleString() + '</td>' +
        '<td data-label="Reorder at" class="text-right text-slate-500 dark:text-slate-400">' + it.reorder + '</td>' +
        '<td data-label="Unit cost" class="text-right text-slate-500 dark:text-slate-400">' + fmtMoney(it.cost) + '</td>' +
        '<td data-label="Total value" class="text-right font-semibold">' + fmtMoney(itemValue(it)) + '</td>' +
        '<td data-label="Status"><span class="stock-status stock-' + status + '">' + statusLabel(status) + '</span></td>' +
        '<td data-label="">' +
          '<div class="row-actions">' +
            '<button type="button" class="row-action" data-inv-action="adjust" aria-label="Adjust stock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16M8 20V8l4-6 4 6v12"/></svg></button>' +
            '<button type="button" class="row-action" data-inv-action="history" aria-label="History"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button>' +
            '<button type="button" class="row-action is-danger" data-inv-action="archive" aria-label="Archive"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9M10 13h4"/></svg></button>' +
          '</div>' +
        '</td>';

      tbody.appendChild(tr);
    });
  }

  /* ---------- Empty ---------- */
  function renderEmpty() {
    emptyEl.hidden = false;
    emptyEl.innerHTML =
      '<div class="tbl-empty">' +
        '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg></span>' +
        '<p class="tbl-empty-title">No items match these filters</p>' +
        '<p class="tbl-empty-copy">Try clearing a filter or choosing a different warehouse.</p>' +
        '<button type="button" class="btn-ghost mt-2" data-inv-clear>Clear all filters</button>' +
      '</div>';
  }

  /* ---------- Pagination ---------- */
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
    var el = document.getElementById('inv-list');
    if (el && window.scrollY > el.offsetTop + 200) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ---------- Bulk + select-all ---------- */
  function renderBulk() {
    var n = state.selected.size;
    bulkCount.textContent = String(n);
    bulkBar.classList.toggle('is-visible', n > 0);
  }

  function renderSelectAll(pageRows) {
    var skus = pageRows.map(function (it) { return it.sku; });
    var on = skus.filter(function (s) { return state.selected.has(s); }).length;
    selectAll.checked = skus.length > 0 && on === skus.length;
    selectAll.indeterminate = on > 0 && on < skus.length;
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
    renderWarehouses();
    renderKPIs();

    if (total === 0) {
      rangeInfo.textContent = 'No results';
    } else {
      rangeInfo.innerHTML =
        'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
        '</b> of <b>' + total + '</b> items';
    }
  }

  /* ---------- Events: filters ---------- */
  var debounce;
  document.querySelectorAll('[data-inv-filter]').forEach(function (input) {
    var key = input.dataset.invFilter;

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

  /* Clear all */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-inv-clear]')) return;
    state.query = '';
    state.category = '';
    state.stock = '';
    state.warehouse = '';
    state.page = 1;

    document.querySelectorAll('[data-inv-filter]').forEach(function (el) {
      if (el.dataset.invFilter !== 'sort') el.value = '';
    });
    render();
  });

  /* Chip removal */
  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-inv-chip]');
    if (!btn) return;
    var key = btn.dataset.invChip;
    state[key] = '';
    state.page = 1;

    var field = document.querySelector('[data-inv-filter="' + key + '"]');
    if (field) field.value = '';

    render();
  });

  /* Warehouse tiles */
  whsEl.addEventListener('click', function (e) {
    var tile = e.target.closest('[data-wh]');
    if (!tile) return;
    var key = tile.dataset.wh;
    state.warehouse = state.warehouse === key ? '' : key;
    state.page = 1;
    render();
  });

  /* ---------- Selection ---------- */
  selectAll.addEventListener('change', function () {
    var sorted = getSorted(getFiltered());
    var start = (state.page - 1) * state.pageSize;
    var pageRows = sorted.slice(start, start + state.pageSize);
    if (selectAll.checked) pageRows.forEach(function (it) { state.selected.add(it.sku); });
    else pageRows.forEach(function (it) { state.selected.delete(it.sku); });
    render();
  });

  tbody.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-inv-check]');
    if (!cb) return;
    var sku = cb.closest('tr').dataset.sku;
    if (cb.checked) state.selected.add(sku);
    else state.selected.delete(sku);
    render();
  });

  document.querySelector('[data-inv-bulk-clear]').addEventListener('click', function () {
    state.selected.clear();
    render();
  });

  /* Bulk actions */
  document.querySelectorAll('[data-inv-bulk]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.dataset.invBulk;
      var n = state.selected.size;
      if (!n) return;

      if (action === 'archive') {
        if (!window.confirm('Archive ' + n + ' item' + (n === 1 ? '' : 's') + '?')) return;
        for (var i = ITEMS.length - 1; i >= 0; i--) {
          if (state.selected.has(ITEMS[i].sku)) ITEMS.splice(i, 1);
        }
        state.selected.clear();
      } else if (action === 'reorder') {
        if (window.NexusUI) window.NexusUI.toast('Draft purchase orders created for ' + n + ' item' + (n === 1 ? '' : 's') + '.', 'success', 'Reorder started');
      } else if (action === 'transfer') {
        if (window.NexusUI) window.NexusUI.toast('Transfer request created for ' + n + ' item' + (n === 1 ? '' : 's') + '.', 'info', 'Transfer queued');
      } else if (action === 'export') {
        exportInventory(Array.from(state.selected));
      }
      render();
    });
  });

  /* Row actions */
  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-inv-action]');
    if (!btn) return;
    var sku = btn.closest('tr').dataset.sku;
    var action = btn.dataset.invAction;

    if (action === 'adjust') {
      openAdjustModal(sku);
    } else if (action === 'history') {
      var item = findItem(sku);
      if (item && window.NexusUI) {
        window.NexusUI.toast(item.name + ': ' + item.qty + ' on hand, reorder at ' + item.reorder + ', value ' + fmtMoney(itemValue(item)) + '.', 'info', 'Stock summary');
      }
    } else if (action === 'archive') {
      if (!window.confirm('Archive ' + sku + '?')) return;
      for (var i = ITEMS.length - 1; i >= 0; i--) {
        if (ITEMS[i].sku === sku) ITEMS.splice(i, 1);
      }
      state.selected.delete(sku);
      render();
    }
  });

  /* Page size */
  pageSizeSel.addEventListener('change', function () {
    state.pageSize = Number(pageSizeSel.value);
    state.page = 1;
    render();
  });

  /* Header buttons */
  function exportInventory(skus) {
    var rows = [['SKU', 'Name', 'Category', 'Warehouse', 'On hand', 'Reorder point', 'Unit cost', 'Stock value', 'Status']];
    ITEMS.forEach(function (it) {
      if (skus && skus.length && skus.indexOf(it.sku) === -1) return;
      var wh = WAREHOUSES.find(function (w) { return w.key === it.warehouse; });
      rows.push([
        it.sku, it.name, CATEGORIES[it.category] ? CATEGORIES[it.category].label : it.category,
        wh ? wh.name : it.warehouse, it.qty, it.reorder, it.cost, itemValue(it), statusLabel(stockStatus(it))
      ]);
    });
    var csv = rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');

    downloadFile('nexus-inventory.csv', csv);
    if (window.NexusUI) {
      var count = Math.max(0, rows.length - 1);
      window.NexusUI.toast('Exported ' + count + ' item' + (count === 1 ? '' : 's') + ' to CSV.', 'success', 'Export ready');
    }
  }

  var exportBtn = document.querySelector('[data-inv-export]');
  if (exportBtn) exportBtn.addEventListener('click', function () {
    exportInventory(null);
  });

  /* ---------- New item modal ---------- */
  var newItemModal = document.getElementById('newItemModal');
  var newItemForm = document.getElementById('newItemForm');
  var newItemError = newItemForm ? newItemForm.querySelector('[data-inv-form-error]') : null;

  function openNewItemModal() {
    if (!newItemForm) return;
    newItemForm.reset();
    newItemError.hidden = true;

    var suggestion = 'SKU-' + String(Math.floor(1000 + Math.random() * 9000));
    while (ITEMS.some(function (it) { return it.sku === suggestion; })) {
      suggestion = 'SKU-' + String(Math.floor(1000 + Math.random() * 9000));
    }
    newItemForm.elements.sku.value = suggestion;
    newItemForm.elements.qty.value = 0;
    newItemForm.elements.reorder.value = 0;

    if (window.NexusUI) window.NexusUI.openModal(newItemModal);
  }

  if (newItemForm) {
    newItemForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var sku = String(newItemForm.elements.sku.value || '').trim().toUpperCase();
      var name = String(newItemForm.elements.name.value || '').trim();
      var category = newItemForm.elements.category.value;
      var warehouse = newItemForm.elements.warehouse.value;
      var qty = Number(newItemForm.elements.qty.value);
      var reorder = Number(newItemForm.elements.reorder.value);
      var cost = Number(newItemForm.elements.cost.value);
      var valid = true;

      if (!sku || ITEMS.some(function (it) { return it.sku.toUpperCase() === sku; })) {
        newItemForm.elements.sku.classList.add('nx-input-error');
        newItemError.textContent = sku ? 'That SKU already exists. Choose a unique code.' : 'Enter a SKU.';
        newItemError.hidden = false;
        valid = false;
      } else {
        newItemForm.elements.sku.classList.remove('nx-input-error');
      }

      if (!name) {
        newItemForm.elements.name.classList.add('nx-input-error');
        valid = false;
      }
      if (!isFinite(qty) || qty < 0) {
        newItemForm.elements.qty.classList.add('nx-input-error');
        valid = false;
      }
      if (!isFinite(reorder) || reorder < 0) {
        newItemForm.elements.reorder.classList.add('nx-input-error');
        valid = false;
      }
      if (!isFinite(cost) || cost <= 0) {
        newItemForm.elements.cost.classList.add('nx-input-error');
        valid = false;
      }

      if (!valid) {
        if (newItemError.hidden) {
          newItemError.textContent = 'Complete every field with valid values.';
          newItemError.hidden = false;
        }
        return;
      }

      ITEMS.unshift({
        sku: sku,
        name: name,
        category: category,
        warehouse: warehouse,
        qty: qty,
        reorder: reorder,
        cost: cost
      });

      state.page = 1;
      render();

      if (window.NexusUI) {
        window.NexusUI.toast(name + ' (' + sku + ') added to inventory.', 'success', 'Item created');
        window.NexusUI.closeModal(newItemModal);
      }
    });

    newItemForm.addEventListener('input change', function (e) {
      if (e.target.matches('input, select')) {
        e.target.classList.remove('nx-input-error');
        newItemError.hidden = true;
      }
    });
  }

  var newBtn = document.querySelector('[data-inv-new]');
  if (newBtn) newBtn.addEventListener('click', openNewItemModal);

  /* ---------- Adjustment modal ---------- */
  var modal       = document.querySelector('[data-inv-modal]');
  var modalSub    = document.querySelector('[data-inv-adjust-sub]');
  var qtyInput    = document.querySelector('[data-inv-adjust-qty]');
  var reasonInput = document.querySelector('[data-inv-adjust-reason]');
  var deltaGroup  = document.querySelector('[data-inv-delta]');
  var previewVal  = document.querySelector('[data-inv-preview]');
  var previewDel  = document.querySelector('[data-inv-preview-delta]');
  var confirmBtn  = document.querySelector('[data-inv-adjust-confirm]');

  var adjustSku = null;
  var adjustSign = -1;   /* -1 remove, +1 add, 0 set */

  function findItem(sku) {
    return ITEMS.find(function (it) { return it.sku === sku; });
  }

  function updatePreview() {
    var it = findItem(adjustSku);
    if (!it) return;
    var q = Number(qtyInput.value) || 0;
    var next;
    if (adjustSign === 0) next = q;
    else next = it.qty + adjustSign * q;
    if (next < 0) next = 0;

    previewVal.textContent = next.toLocaleString();
    previewVal.classList.remove('is-negative', 'is-positive');

    var delta = next - it.qty;
    previewDel.textContent = (delta === 0 ? '0' : (delta > 0 ? '+' : '') + delta);
    previewDel.classList.remove('is-negative', 'is-positive');
    if (delta < 0) previewDel.classList.add('is-negative');
    if (delta > 0) previewDel.classList.add('is-positive');
  }

  function openAdjustModal(sku) {
    var it = findItem(sku);
    if (!it) return;

    adjustSku = sku;
    adjustSign = -1;
    qtyInput.value = 1;
    reasonInput.selectedIndex = 0;

    modalSub.textContent = it.name + ' · ' + it.sku;
    deltaGroup.querySelectorAll('[data-delta-sign]').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.deltaSign === String(adjustSign));
    });

    updatePreview();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { qtyInput.focus(); }, 50);
  }

  function closeAdjustModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    adjustSku = null;
  }

  deltaGroup.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-delta-sign]');
    if (!btn) return;
    adjustSign = Number(btn.dataset.deltaSign);
    deltaGroup.querySelectorAll('[data-delta-sign]').forEach(function (b) {
      b.classList.toggle('is-active', b === btn);
    });
    updatePreview();
  });

  qtyInput.addEventListener('input', updatePreview);

  confirmBtn.addEventListener('click', function () {
    var it = findItem(adjustSku);
    if (!it) return;

    var q = Number(qtyInput.value) || 0;
    var next;
    if (adjustSign === 0) next = q;
    else next = it.qty + adjustSign * q;
    if (next < 0) next = 0;

    it.qty = next;
    closeAdjustModal();
    render();
  });

  document.querySelectorAll('[data-inv-modal-close]').forEach(function (btn) {
    btn.addEventListener('click', closeAdjustModal);
  });

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeAdjustModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeAdjustModal();
    }
  });

  /* ---------- Boot ---------- */
  render();
})();
