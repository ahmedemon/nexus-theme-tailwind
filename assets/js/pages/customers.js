(function () {
  'use strict';

  var tbody = document.querySelector('[data-cust-tbody]');
  if (!tbody) return;

  /* ============ Sample data ============ */
  var SEED_CUSTOMERS = [
    { name: 'Delta Manufacturing',   email: 'orders@deltamfg.com',      ltv: 128400, orders: 42, since: '2021-03-14' },
    { name: 'Orion Logistics',       email: 'purchase@orionlog.io',     ltv:  96400, orders: 31, since: '2020-11-02' },
    { name: 'Vertex Industries',     email: 'ap@vertexind.com',         ltv: 214800, orders: 58, since: '2019-07-22' },
    { name: 'Northwind Traders',     email: 'orders@northwind.co',      ltv:  52300, orders: 19, since: '2022-05-08' },
    { name: 'Helios Retail Group',   email: 'buyer@heliosretail.com',   ltv: 187600, orders: 47, since: '2020-02-19' },
    { name: 'Meridian Supply Co.',   email: 'orders@meridiansupply.com',ltv:  71800, orders: 24, since: '2021-09-12' },
    { name: 'Beacon Industrial',     email: 'purchasing@beaconind.com', ltv:  44600, orders: 15, since: '2022-01-04' },
    { name: 'Cascade Holdings',      email: 'ap@cascadehold.com',       ltv:  89800, orders: 28, since: '2021-06-30' },
    { name: 'Lumen Technologies',    email: 'procurement@lumen.io',     ltv: 156200, orders: 39, since: '2020-08-16' },
    { name: 'Ironbridge Steel',      email: 'orders@ironbridge.com',    ltv:  68200, orders: 22, since: '2021-11-25' },
    { name: 'Polaris Freight',       email: 'buyers@polarisfreight.com',ltv:  93400, orders: 33, since: '2020-04-11' },
    { name: 'Sable Trading',         email: 'po@sabletrading.com',      ltv:  38100, orders: 14, since: '2022-09-02' },
    { name: 'Quarry Works',          email: 'orders@quarryworks.co',    ltv: 122900, orders: 36, since: '2019-12-08' },
    { name: 'Atlas Components',      email: 'sales@atlascomp.com',      ltv:  57700, orders: 18, since: '2021-08-21' },
    { name: 'Harborline Ltd.',       email: 'accounts@harborline.io',   ltv:  44200, orders: 12, since: '2023-02-15' },
    { name: 'Vanguard Systems',      email: 'orders@vanguardsys.com',   ltv: 178300, orders: 44, since: '2019-05-27' },
    { name: 'Cobalt Metals',         email: 'purchasing@cobaltmetals.co',ltv: 112500, orders: 29, since: '2020-10-03' },
    { name: 'Everest Supply',        email: 'procure@everestsupply.com',ltv:  64700, orders: 21, since: '2022-03-19' },
    { name: 'Crestline Goods',       email: 'buyers@crestline.co',      ltv:  81900, orders: 26, since: '2021-01-30' },
    { name: 'Redwood Materials',     email: 'ap@redwoodmaterials.com',  ltv: 143700, orders: 41, since: '2020-06-07' }
  ];

  var seed = 2025;
  function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function fmtMoney(n, opts) {
    opts = opts || {};
    var sign = '';
    if (n < 0 && opts.signed) { sign = '−'; n = Math.abs(n); }
    return sign + '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtMoneyShort(n) {
    var abs = Math.abs(n);
    var s = abs >= 1e6 ? '$' + (abs / 1e6).toFixed(1) + 'M'
           : abs >= 1e3 ? '$' + (abs / 1e3).toFixed(1) + 'k'
           : '$' + Math.round(abs);
    return (n < 0 ? '−' : '') + s;
  }
  function initialsOf(name) {
    return name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function colorClass(i) { return 'color-' + (i % 5); }

  var TODAY = new Date(2025, 8, 22);

  /* Build customers with wallets */
  var CUSTOMERS = SEED_CUSTOMERS.map(function (c, i) {
    /* Positive balance = credit (they prepaid)
       Negative balance = they owe us */
    var roll = rand();
    var balance;
    if (roll < 0.30)      balance = Math.round(500 + rand() * 4500);         // credit
    else if (roll < 0.55) balance = -Math.round(200 + rand() * 8000);        // due
    else                  balance = 0;

    var limit = [10000, 25000, 50000][Math.floor(rand() * 3)];
    var onHold = rand() < 0.2 ? Math.round(100 + rand() * 900) : 0;
    var status;
    if (onHold > 0) status = 'On hold';
    else if (rand() < 0.85) status = 'Active';
    else status = 'Inactive';

    return {
      id: 'CUST-' + String(10100 + i).slice(-5),
      name: c.name,
      email: c.email,
      since: c.since,
      ltv: c.ltv,
      orders: c.orders,
      balance: balance,
      creditLimit: limit,
      onHold: onHold,
      status: status,
      colorIdx: i % 5
    };
  });

  /* Wallet transactions — generated deterministically per customer */
  function txnsFor(cust) {
    var txns = [];
    var count = 4 + Math.floor(Math.abs(cust.balance) / 2000) % 4;
    var kinds = [
      { kind: 'credit', title: 'Payment received', desc: 'Wire transfer', sign: +1 },
      { kind: 'credit', title: 'Wallet top-up',    desc: 'Customer prepayment', sign: +1 },
      { kind: 'debit',  title: 'Applied to invoice', desc: 'Auto-reconciled', sign: -1 },
      { kind: 'debit',  title: 'Refund issued',    desc: 'Order cancellation', sign: -1 },
      { kind: 'hold',   title: 'Funds on hold',    desc: 'Pending verification', sign: -1 }
    ];
    var cursor = new Date(TODAY);
    for (var i = 0; i < count; i++) {
      var k = kinds[Math.floor(rand() * kinds.length)];
      cursor = addDays(cursor, -(2 + Math.floor(rand() * 12)));
      txns.push({
        kind: k.kind,
        title: k.title,
        desc: k.desc,
        date: toISO(cursor),
        amount: Math.round((200 + rand() * 3500)) * (k.kind === 'credit' ? 1 : -1)
      });
    }
    return (cust.extraTxns || []).concat(txns);
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  /* ============ State ============ */
  var state = {
    query: '', status: '', balance: '',
    sortKey: 'balance', sortDir: 'desc',
    page: 1, pageSize: 10, selected: {}
  };

  /* ============ DOM refs ============ */
  var emptyEl      = document.querySelector('[data-cust-empty]');
  var selectAll    = document.querySelector('[data-cust-select-all]');
  var bulkBar      = document.querySelector('[data-cust-bulk-bar]');
  var bulkCount    = document.querySelector('[data-cust-bulk-count]');
  var chipsEl      = document.querySelector('[data-cust-chips]');
  var rangeInfo    = document.querySelector('[data-cust-range]');
  var paginationEl = document.querySelector('[data-cust-pagination]');
  var pageSizeSel  = document.querySelector('[data-cust-page-size]');

  var kpiCredit = document.querySelector('[data-cust-kpi-credit]');
  var kpiDue    = document.querySelector('[data-cust-kpi-due]');
  var kpiHold   = document.querySelector('[data-cust-kpi-hold]');
  var kpiActive = document.querySelector('[data-cust-kpi-active]');

  /* Wallet drawer refs */
  var drawer       = document.querySelector('[data-wallet-drawer]');
  var backdrop     = document.querySelector('[data-wallet-backdrop]');
  var wAvatar      = document.querySelector('[data-wallet-avatar]');
  var wName        = document.querySelector('[data-wallet-name]');
  var wSub         = document.querySelector('[data-wallet-sub]');
  var wBalanceCard = document.querySelector('[data-wallet-balance-card]');
  var wBalance     = document.querySelector('[data-wallet-balance]');
  var wBalanceHint = document.querySelector('[data-wallet-balance-hint]');
  var wLimit       = document.querySelector('[data-wallet-limit]');
  var wHold        = document.querySelector('[data-wallet-hold]');
  var wUsage       = document.querySelector('[data-wallet-usage]');
  var wUsageBar    = document.querySelector('[data-wallet-usage-bar]');
  var wTxns        = document.querySelector('[data-wallet-transactions]');

  var current = null;

  /* ============ KPIs ============ */
  function renderKPIs() {
    var credit = 0, due = 0, hold = 0, active = 0;
    CUSTOMERS.forEach(function (c) {
      if (c.balance > 0) credit += c.balance;
      if (c.balance < 0) due += Math.abs(c.balance);
      hold += c.onHold;
      if (c.status === 'Active') active++;
    });
    if (kpiCredit) kpiCredit.textContent = fmtMoney(credit);
    if (kpiDue)    kpiDue.textContent    = fmtMoney(due);
    if (kpiHold)   kpiHold.textContent   = fmtMoney(hold);
    if (kpiActive) kpiActive.textContent = String(active);
  }

  /* ============ Filtering and sorting ============ */
  function getFiltered() {
    var q = state.query.trim().toLowerCase();
    return CUSTOMERS.filter(function (c) {
      if (q) {
        var hay = (c.id + ' ' + c.name + ' ' + c.email).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (state.status && c.status !== state.status) return false;
      if (state.balance === 'credit' && c.balance <= 0) return false;
      if (state.balance === 'due'    && c.balance >= 0) return false;
      if (state.balance === 'zero'   && c.balance !== 0) return false;
      return true;
    });
  }

  function getSorted(rows) {
    var k = state.sortKey, dir = state.sortDir === 'asc' ? 1 : -1;
    return rows.slice().sort(function (a, b) {
      var av = a[k], bv = b[k];
      if (k === 'name') {
        av = String(av).toLowerCase();
        bv = String(bv).toLowerCase();
      }
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      av = String(av); bv = String(bv);
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }

  /* ============ Chips ============ */
  function renderChips() {
    if (!chipsEl) return;
    var chips = [];
    if (state.query)   chips.push({ key: 'query',   label: 'Search: "' + state.query + '"' });
    if (state.status)  chips.push({ key: 'status',  label: 'Status: ' + state.status });
    if (state.balance) {
      var map = { credit: 'Has credit', due: 'Owes money', zero: 'Settled' };
      chips.push({ key: 'balance', label: 'Balance: ' + map[state.balance] });
    }
    chipsEl.innerHTML = '';
    chips.forEach(function (c) {
      var el = document.createElement('span');
      el.className = 'filter-chip';
      el.innerHTML =
        '<span>' + esc(c.label) + '</span>' +
        '<button type="button" aria-label="Remove filter" data-cust-chip="' + c.key + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>';
      chipsEl.appendChild(el);
    });
  }

  /* ============ Wallet pill ============ */
  function walletPill(balance) {
    var cls, label, icon;
    if (balance > 0) {
      cls = 'wallet-credit';
      label = fmtMoney(balance);
      icon = '<path d="M12 2v20M17 6.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.6 5 3 5 1.1 5 3-2.2 3-5 3-5-1.1-5-3"/>';
    } else if (balance < 0) {
      cls = 'wallet-due';
      label = '−' + fmtMoney(Math.abs(balance));
      icon = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
    } else {
      cls = 'wallet-zero';
      label = '$0.00';
      icon = '<path d="M20 6 9 17l-5-5"/>';
    }
    return '<span class="wallet-pill ' + cls + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg>' + label + '</span>';
  }

  /* ============ Rows ============ */
  function renderRows(pageRows) {
    tbody.innerHTML = '';
    pageRows.forEach(function (c) {
      var isSelected = !!state.selected[c.id];
      var tr = document.createElement('tr');
      if (isSelected) tr.classList.add('is-selected');
      tr.dataset.id = c.id;
      tr.setAttribute('data-clickable', 'true');
      tr.style.cursor = 'pointer';

      tr.innerHTML =
        '<td data-label="" data-stop>' +
          '<label class="tbl-check">' +
            '<input type="checkbox" data-cust-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + esc(c.name) + '" />' +
            '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
          '</label>' +
        '</td>' +
        '<td data-label="Customer">' +
          '<div class="cust-cell">' +
            '<span class="cust-avatar ' + colorClass(c.colorIdx) + '">' + initialsOf(c.name) + '</span>' +
            '<div class="cust-body">' +
              '<div class="cust-name">' + esc(c.name) + '</div>' +
              '<div class="cust-email">' + esc(c.email) + '</div>' +
            '</div>' +
          '</div>' +
        '</td>' +
        '<td data-label="ID" class="font-mono text-xs text-slate-500 dark:text-slate-400">' + c.id + '</td>' +
        '<td data-label="Since" class="text-slate-500 dark:text-slate-400">' + fmtDate(c.since) + '</td>' +
        '<td data-label="Orders" class="text-right">' + c.orders + '</td>' +
        '<td data-label="Lifetime" class="text-right font-semibold">' + fmtMoneyShort(c.ltv) + '</td>' +
        '<td data-label="Wallet">' + walletPill(c.balance) + '</td>' +
        '<td data-label="Status"><span class="pill ' + (c.status === 'Active' ? 'pill-success' : c.status === 'On hold' ? 'pill-warn' : 'pill-info') + '">' + c.status + '</span></td>' +
        '<td data-label="" data-stop>' +
          '<div class="row-actions">' +
            '<button type="button" class="row-action" data-cust-action="wallet" aria-label="Wallet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 13h2"/><path d="M2 10h20"/></svg></button>' +
            '<button type="button" class="row-action" data-cust-action="view" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
          '</div>' +
        '</td>';
      tbody.appendChild(tr);
    });
  }

  /* ============ Empty ============ */
  function renderEmpty() {
    if (!emptyEl) return;
    emptyEl.hidden = false;
    emptyEl.innerHTML =
      '<div class="tbl-empty">' +
        '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>' +
        '<p class="tbl-empty-title">No customers match these filters</p>' +
        '<p class="tbl-empty-copy">Try clearing a filter or searching for a different name.</p>' +
        '<button type="button" class="btn-ghost mt-2" data-cust-clear>Clear all filters</button>' +
      '</div>';
  }

  /* ============ Pagination ============ */
  function renderPagination(total, totalPages) {
    if (!paginationEl) return;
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
    var el = document.getElementById('cust-list');
    if (el && window.scrollY > el.offsetTop + 200) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ============ Bulk + select-all ============ */
  function renderBulk() {
    if (!bulkBar || !bulkCount) return;
    var n = Object.keys(state.selected).length;
    bulkCount.textContent = String(n);
    bulkBar.classList.toggle('is-visible', n > 0);
  }

  function renderSelectAll(pageRows) {
    if (!selectAll) return;
    var ids = pageRows.map(function (c) { return c.id; });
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
      if (emptyEl) emptyEl.hidden = true;
      renderRows(pageRows);
    }

    renderSelectAll(pageRows);
    renderBulk();
    renderChips();
    renderPagination(total, pages);
    renderKPIs();

    if (rangeInfo) {
      if (total === 0) rangeInfo.textContent = 'No results';
      else rangeInfo.innerHTML =
        'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
        '</b> of <b>' + total + '</b> customers';
    }
  }

  /* ============ Filters ============ */
  var debounce;
  document.querySelectorAll('[data-cust-filter]').forEach(function (input) {
    var key = input.dataset.custFilter;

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
    if (!e.target.closest('[data-cust-clear]')) return;
    state.query = ''; state.status = ''; state.balance = '';
    state.page = 1;
    document.querySelectorAll('[data-cust-filter]').forEach(function (el) {
      if (el.dataset.custFilter !== 'sort') el.value = '';
    });
    render();
  });

  if (chipsEl) {
    chipsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cust-chip]');
      if (!btn) return;
      var key = btn.dataset.custChip;
      state[key] = '';
      state.page = 1;
      var f = document.querySelector('[data-cust-filter="' + key + '"]');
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
      if (selectAll.checked) pageRows.forEach(function (c) { state.selected[c.id] = true; });
      else pageRows.forEach(function (c) { delete state.selected[c.id]; });
      render();
    });
  }

  tbody.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-cust-check]');
    if (!cb) return;
    var id = cb.closest('tr').dataset.id;
    if (cb.checked) state.selected[id] = true;
    else delete state.selected[id];
    render();
  });

  var bulkClear = document.querySelector('[data-cust-bulk-clear]');
  if (bulkClear) {
    bulkClear.addEventListener('click', function () {
      state.selected = {};
      render();
    });
  }

  /* ============ Bulk actions ============ */
  document.querySelectorAll('[data-cust-bulk]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.dataset.custBulk;
      var n = Object.keys(state.selected).length;
      if (!n) return;

      if (action === 'archive') {
        if (!window.confirm('Archive ' + n + ' customer' + (n === 1 ? '' : 's') + '?')) return;
        for (var i = CUSTOMERS.length - 1; i >= 0; i--) {
          if (state.selected[CUSTOMERS[i].id]) CUSTOMERS.splice(i, 1);
        }
        state.selected = {};
      } else if (action === 'credit') {
        openWalletAction('add', n);
        return;
      } else {
        if (window.NexusUI) {
          window.NexusUI.toast(n + ' customer' + (n === 1 ? '' : 's') + ' updated.', 'success', 'Bulk action complete');
        }
        return;
      }
      render();
    });
  });

  /* ============ Row click / row actions ============ */
  tbody.addEventListener('click', function (e) {
    var actionBtn = e.target.closest('[data-cust-action]');
    var row = e.target.closest('tr[data-id]');
    if (!row) return;

    var id = row.dataset.id;
    var customer = CUSTOMERS.find(function (c) { return c.id === id; });
    if (!customer) return;

    /* If a row action was clicked, honour it. Otherwise if it's a
       click on the row body, open the wallet drawer. */
    if (actionBtn) {
      var action = actionBtn.dataset.custAction;
      if (action === 'wallet') openWallet(customer);
      else if (action === 'view') openWallet(customer);
      return;
    }

    /* Don't open the drawer when clicking the checkbox cell */
    if (e.target.closest('[data-stop]') || e.target.closest('.tbl-check')) return;

    openWallet(customer);
  });

  /* ============ Page size ============ */
  if (pageSizeSel) {
    pageSizeSel.addEventListener('change', function () {
      state.pageSize = Number(pageSizeSel.value);
      state.page = 1;
      render();
    });
  }

  /* ============ Topbar actions ============ */
  var exportBtn = document.querySelector('[data-cust-export]');
  if (exportBtn) exportBtn.addEventListener('click', function () {
    var header = ['ID', 'Name', 'Email', 'Status', 'Lifetime value', 'Orders', 'Balance', 'Credit limit', 'On hold'];
    var rows = CUSTOMERS.map(function (c) {
      return [c.id, c.name, c.email, c.status, c.ltv, c.orders, c.balance, c.creditLimit, c.onHold];
    });
    var csv = [header].concat(rows).map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');

    downloadFile('nexus-customers.csv', csv, 'text/csv;charset=utf-8');
    if (window.NexusUI) window.NexusUI.toast('Exported ' + CUSTOMERS.length + ' customer records to CSV.', 'success', 'Export ready');
  });
  var newBtn = document.querySelector('[data-cust-new]');
  if (newBtn) newBtn.addEventListener('click', function () {
    window.location.href = 'add-customer.html';
  });

  /* ============ WALLET DRAWER ============ */
  function openWallet(customer) {
    if (!drawer || !customer) return;
    current = customer;

    /* Header */
    wAvatar.className = 'cust-avatar ' + colorClass(customer.colorIdx);
    wAvatar.style.width = '2.5rem';
    wAvatar.style.height = '2.5rem';
    wAvatar.style.borderRadius = '0.625rem';
    wAvatar.style.fontSize = '0.875rem';
    wAvatar.textContent = initialsOf(customer.name);
    wName.textContent = customer.name;
    wSub.textContent = customer.id + ' · ' + customer.email;

    /* Balance hero */
    var balance = customer.balance;
    wBalanceCard.classList.toggle('is-due', balance < 0);
    wBalance.textContent = fmtMoney(Math.abs(balance), { signed: false });
    if (balance > 0) {
      wBalanceHint.textContent = 'Available credit for future orders';
    } else if (balance < 0) {
      wBalanceHint.textContent = 'Outstanding amount due';
    } else {
      wBalanceHint.textContent = 'Account fully settled';
    }

    /* Breakdown */
    wLimit.textContent = fmtMoney(customer.creditLimit);
    wHold.textContent = fmtMoney(customer.onHold);
    wHold.classList.toggle('is-warn', customer.onHold > 0);

    /* Usage bar */
    var used = balance < 0 ? Math.min(100, Math.round(Math.abs(balance) / customer.creditLimit * 100)) : 0;
    wUsage.textContent = used + '% of ' + fmtMoneyShort(customer.creditLimit);
    wUsageBar.style.width = used + '%';
    wUsageBar.classList.remove('is-warn', 'is-danger');
    if (used >= 80) wUsageBar.classList.add('is-danger');
    else if (used >= 50) wUsageBar.classList.add('is-warn');

    /* Transactions */
    var txns = txnsFor(customer);
    if (!txns.length) {
      wTxns.innerHTML = '<p class="wallet-empty">No wallet activity yet.</p>';
    } else {
      wTxns.innerHTML = '';
      txns.forEach(function (t) {
        var iconPath = t.kind === 'credit'
          ? '<path d="M12 5v14M19 12H5"/>'
          : t.kind === 'debit'
            ? '<path d="M5 12h14"/>'
            : '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>';
        var amountCls = t.kind === 'credit' ? 'is-credit' : t.kind === 'debit' ? 'is-debit' : 'is-hold';
        var prefix = t.kind === 'credit' ? '+' : t.kind === 'debit' ? '−' : '−';

        var item = document.createElement('div');
        item.className = 'wallet-txn';
        item.innerHTML =
          '<span class="wallet-txn-icon ' + amountCls + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + iconPath + '</svg></span>' +
          '<div class="wallet-txn-body">' +
            '<div class="wallet-txn-title">' + esc(t.title) + '</div>' +
            '<div class="wallet-txn-meta">' + fmtDate(t.date) + ' · ' + esc(t.desc) + '</div>' +
          '</div>' +
          '<span class="wallet-txn-amount ' + amountCls + '">' + prefix + fmtMoney(Math.abs(t.amount)) + '</span>';
        wTxns.appendChild(item);
      });
    }

    /* Open */
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeWallet() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
    current = null;
  }

  document.querySelectorAll('[data-wallet-close]').forEach(function (btn) {
    btn.addEventListener('click', closeWallet);
  });
  if (backdrop) backdrop.addEventListener('click', closeWallet);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
      closeWallet();
    }
  });

  /* Drawer actions */
  var walletModal = document.getElementById('walletActionModal');
  var walletForm = document.getElementById('walletActionForm');
  var walletTitle = document.getElementById('walletActionTitle');
  var walletSub = document.querySelector('[data-wallet-action-sub]');
  var walletSubmit = document.querySelector('[data-wallet-action-submit]');
  var walletError = walletForm ? walletForm.querySelector('[data-wallet-form-error]') : null;
  var walletMode = 'add';
  var walletBulk = 0;

  function openWalletAction(mode, bulkCount) {
    if (!walletForm) return;
    walletMode = mode;
    walletBulk = bulkCount || 0;
    var isRefund = mode === 'refund';

    if (walletBulk) {
      walletTitle.textContent = 'Add credit to ' + walletBulk + ' customer' + (walletBulk === 1 ? '' : 's');
      walletSub.textContent = 'Apply the same wallet top-up to every selected account.';
      walletSubmit.textContent = 'Add credit';
    } else {
      if (!current) return;
      walletTitle.textContent = isRefund ? 'Issue a refund' : 'Add wallet credit';
      walletSub.textContent = isRefund
        ? 'Refund ' + current.name + ' from their wallet balance.'
        : 'Top up the wallet for ' + current.name + '.';
      walletSubmit.textContent = isRefund ? 'Issue refund' : 'Add credit';
    }

    walletForm.reset();
    walletError.hidden = true;
    if (window.NexusUI && window.NexusUI.openModal) window.NexusUI.openModal(walletModal);
  }

  if (walletForm) {
    walletForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var amountField = walletForm.querySelector('[name="amount"]');
      var noteField = walletForm.querySelector('[name="note"]');
      var amt = Number(amountField.value);

      if (!isFinite(amt) || amt <= 0) {
        walletError.textContent = 'Enter an amount greater than zero.';
        walletError.hidden = false;
        amountField.focus();
        return;
      }

      var note = (noteField.value || '').trim();

      if (walletBulk) {
        var count = 0;
        CUSTOMERS.forEach(function (c) {
          if (!state.selected[c.id]) return;
          if (!c.extraTxns) c.extraTxns = [];
          c.balance += amt;
          c.extraTxns.unshift({
            kind: 'credit', title: 'Wallet top-up',
            desc: note || 'Bulk manual credit', date: toISO(TODAY), amount: amt
          });
          count += 1;
        });
        state.selected = {};
        render();
        if (window.NexusUI) {
          window.NexusUI.toast('Added ' + fmtMoney(amt) + ' to ' + count + ' customer wallet' + (count === 1 ? '' : 's') + '.', 'success', 'Bulk credit applied');
          window.NexusUI.closeModal(walletModal);
        }
        walletBulk = 0;
        return;
      }

      if (!current) return;
      if (!current.extraTxns) current.extraTxns = [];

      if (walletMode === 'refund') {
        current.balance -= amt;
        current.extraTxns.unshift({
          kind: 'debit', title: 'Refund issued',
          desc: note || 'Customer refund', date: toISO(TODAY), amount: -amt
        });
        if (window.NexusUI) window.NexusUI.toast('Refunded ' + fmtMoney(amt) + ' to ' + current.name + '.', 'success', 'Refund issued');
      } else {
        current.balance += amt;
        current.extraTxns.unshift({
          kind: 'credit', title: 'Wallet top-up',
          desc: note || 'Manual credit', date: toISO(TODAY), amount: amt
        });
        if (window.NexusUI) window.NexusUI.toast('Added ' + fmtMoney(amt) + ' to ' + current.name + "'s wallet.", 'success', 'Credit added');
      }

      render();
      openWallet(current);
      if (window.NexusUI) window.NexusUI.closeModal(walletModal);
    });
  }

  document.querySelectorAll('[data-wallet-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!current) return;
      var action = btn.dataset.walletAction;

      if (action === 'add' || action === 'refund') {
        openWalletAction(action);
      } else if (action === 'hold') {
        if (current.onHold > 0) {
          current.onHold = 0;
          if (current.status === 'On hold') current.status = 'Active';
        } else {
          current.onHold = 250;
          current.status = 'On hold';
        }
        render();
        openWallet(current);
        if (window.NexusUI) {
          window.NexusUI.toast(current.onHold > 0 ? 'A hold was placed on the wallet.' : 'The wallet hold was released.', 'info', 'Wallet updated');
        }
      } else if (action === 'statement') {
        var lines = [
          'NexusERP - Customer statement',
          'Generated: ' + fmtDate(toISO(TODAY)),
          '',
          'Customer: ' + current.name,
          'Account:  ' + current.id,
          'Email:    ' + current.email,
          'Status:   ' + current.status,
          'Balance:  ' + fmtMoney(current.balance),
          'Limit:    ' + fmtMoney(current.creditLimit),
          '',
          'Recent activity'
        ];
        txnsFor(current).forEach(function (t) {
          lines.push(fmtDate(t.date) + '  ' + t.title + '  ' + (t.amount >= 0 ? '+' : '-') + fmtMoney(Math.abs(t.amount)) + '  (' + t.desc + ')');
        });
        downloadFile('statement-' + current.id + '.txt', lines.join('\r\n'));
        if (window.NexusUI) window.NexusUI.toast('Statement for ' + current.name + ' downloaded.', 'success', 'Statement ready');
      }
    });
  });

  var txnAllLink = document.querySelector('[data-wallet-txn-all]');
  if (txnAllLink) {
    txnAllLink.addEventListener('click', function () {
      /* Real navigation to the full customer ledger; let the browser handle it. */
      if (current) {
        try { sessionStorage.setItem('nexus-customer-focus', current.id); } catch (e) { }
      }
    });
  }

  /* ============ Boot ============ */
  render();
})();
