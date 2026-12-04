(function () {
  'use strict';

  /* ============ Sample data ============ */
  var CUSTOMERS = [
    'Delta Manufacturing', 'Orion Logistics', 'Vertex Industries', 'Northwind Traders',
    'Helios Retail Group', 'Meridian Supply Co.', 'Beacon Industrial', 'Cascade Holdings',
    'Lumen Technologies', 'Ironbridge Steel', 'Polaris Freight', 'Sable Trading'
  ];
  var STATUSES = ['Draft', 'Sent', 'Partial', 'Paid', 'Overdue', 'Void'];

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function fmtMoney(n) {
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  }

  var seed = 1337;
  function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function pick(a) { return a[Math.floor(rand() * a.length)]; }

  var TODAY = new Date(2025, 8, 22);

  var INVOICES = [];
  (function build() {
    for (var i = 0; i < 42; i++) {
      var issueOffset = -Math.floor(rand() * 120);
      var terms = [15, 30, 45, 60][Math.floor(rand() * 4)];
      var issue = addDays(TODAY, issueOffset);
      var due = addDays(issue, terms);
      var amount = Math.round(800 + rand() * 32000);
      var dueOffset = daysBetween(toISO(TODAY), toISO(due));
      var status, paid = 0;
      var roll = rand();

      if (roll < 0.12)      status = 'Draft';
      else if (roll < 0.20) status = 'Void';
      else if (roll < 0.55) { status = 'Paid'; paid = amount; }
      else if (dueOffset < 0) {
        if (roll < 0.72) { status = 'Partial'; paid = Math.round(amount * (0.2 + rand() * 0.4)); }
        else status = 'Overdue';
      } else {
        if (roll < 0.85) { status = 'Partial'; paid = Math.round(amount * (0.2 + rand() * 0.5)); }
        else status = 'Sent';
      }

      INVOICES.push({
        id: 'INV-2025-' + (1000 + i),
        customer: pick(CUSTOMERS),
        issueDate: toISO(issue),
        dueDate: toISO(due),
        amount: amount,
        paid: paid,
        status: status,
        poRef: 'PO-2025-' + (4000 + Math.floor(rand() * 900))
      });
    }
  })();

  function balance(inv) { return Math.max(0, inv.amount - inv.paid); }
  function agingBucket(inv) {
    var days = daysBetween(inv.dueDate, toISO(TODAY));
    if (days <= 0) return 'current';
    if (days <= 30) return '1-30';
    if (days <= 60) return '31-60';
    if (days <= 90) return '61-90';
    return '90+';
  }

  var STATUS_PILL = {
    Draft: 'inv-draft', Sent: 'inv-sent', Partial: 'inv-partial',
    Paid: 'inv-paid', Overdue: 'inv-overdue', Void: 'inv-void'
  };

  var BUCKETS = [
    { key: 'current', label: 'Current' },
    { key: '1-30',    label: '1–30 days' },
    { key: '31-60',   label: '31–60 days' },
    { key: '61-90',   label: '61–90 days' },
    { key: '90+',     label: '90+ days' }
  ];

  /* ============ State ============ */
  var state = {
    query: '', status: '', customer: '', aging: '',
    sortKey: 'amount', sortDir: 'desc',
    page: 1, pageSize: 10, selected: {}
  };

  /* ============ DOM refs ============ */
  var tbody        = document.querySelector('[data-inv-tbody]');
  var emptyEl      = document.querySelector('[data-inv-empty]');
  var selectAll    = document.querySelector('[data-inv-select-all]');
  var bulkBar      = document.querySelector('[data-inv-bulk-bar]');
  var bulkCount    = document.querySelector('[data-inv-bulk-count]');
  var chipsEl      = document.querySelector('[data-inv-chips]');
  var rangeInfo    = document.querySelector('[data-inv-range]');
  var paginationEl = document.querySelector('[data-inv-pagination]');
  var pageSizeSel  = document.querySelector('[data-inv-page-size]');
  var agingEl      = document.querySelector('[data-inv-aging]');
  var custSelect   = document.querySelector('[data-inv-filter="customer"]');

  var kpiOutstanding = document.querySelector('[data-inv-kpi-outstanding]');
  var kpiOverdue     = document.querySelector('[data-inv-kpi-overdue]');
  var kpiPaid        = document.querySelector('[data-inv-kpi-paid]');
  var kpiDrafts      = document.querySelector('[data-inv-kpi-drafts]');

  if (!tbody) return;   /* Bail if page markup isn't present */

  /* ============ Populate customer dropdown ============ */
  (function populateCustomers() {
    if (!custSelect) return;
    var seen = {};
    INVOICES.forEach(function (inv) {
      if (seen[inv.customer]) return;
      seen[inv.customer] = true;
      var o = document.createElement('option');
      o.value = inv.customer;
      o.textContent = inv.customer;
      custSelect.appendChild(o);
    });
  })();

  /* ============ Filtering ============ */
  function getFiltered() {
    var q = state.query.trim().toLowerCase();
    return INVOICES.filter(function (inv) {
      if (q) {
        var hay = (inv.id + ' ' + inv.customer + ' ' + inv.poRef).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (state.status && inv.status !== state.status) return false;
      if (state.customer && inv.customer !== state.customer) return false;
      if (state.aging && agingBucket(inv) !== state.aging) return false;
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

  /* ============ KPIs ============ */
  function renderKPIs() {
    var outstanding = 0, overdue = 0, paidMonth = 0, drafts = 0;
    INVOICES.forEach(function (inv) {
      if (inv.status !== 'Void') outstanding += balance(inv);
      if (inv.status === 'Overdue') overdue += balance(inv);
      if (inv.status === 'Paid') paidMonth += inv.amount;
      if (inv.status === 'Draft') drafts++;
    });
    if (kpiOutstanding) kpiOutstanding.textContent = fmtMoney(outstanding);
    if (kpiOverdue)     kpiOverdue.textContent     = fmtMoney(overdue);
    if (kpiPaid)        kpiPaid.textContent        = fmtMoney(paidMonth);
    if (kpiDrafts)      kpiDrafts.textContent      = String(drafts);
  }

  /* ============ Aging tiles ============ */
  function renderAging() {
    if (!agingEl) return;
    agingEl.innerHTML = '';
    BUCKETS.forEach(function (b) {
      var matching = INVOICES.filter(function (inv) {
        return inv.status !== 'Paid' && inv.status !== 'Void' && agingBucket(inv) === b.key;
      });
      var total = matching.reduce(function (a, inv) { return a + balance(inv); }, 0);
      var cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'aging-cell' + (state.aging === b.key ? ' is-active' : '');
      cell.dataset.bucket = b.key === 'current' ? 'current' : 'overdue';
      cell.dataset.agingKey = b.key;
      cell.innerHTML =
        '<div class="aging-label">' + b.label + '</div>' +
        '<div class="aging-value">' + fmtMoney(total) + '</div>' +
        '<div class="aging-count">' + matching.length + ' invoice' + (matching.length === 1 ? '' : 's') + '</div>';
      agingEl.appendChild(cell);
    });
  }

  /* ============ Chips ============ */
  function renderChips() {
    if (!chipsEl) return;
    var chips = [];
    if (state.query)    chips.push({ key: 'query',    label: 'Search: "' + state.query + '"' });
    if (state.status)   chips.push({ key: 'status',   label: 'Status: ' + state.status });
    if (state.customer) chips.push({ key: 'customer', label: 'Customer: ' + state.customer });
    if (state.aging) {
      var bucket = BUCKETS.find(function (b) { return b.key === state.aging; });
      chips.push({ key: 'aging', label: 'Aging: ' + (bucket ? bucket.label : state.aging) });
    }
    chipsEl.innerHTML = '';
    chips.forEach(function (c) {
      var el = document.createElement('span');
      el.className = 'filter-chip';
      el.innerHTML =
        '<span>' + c.label.replace(/</g, '&lt;') + '</span>' +
        '<button type="button" aria-label="Remove filter" data-inv-chip="' + c.key + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>';
      chipsEl.appendChild(el);
    });
  }

  /* ============ Rows ============ */
  function renderRows(pageRows) {
    tbody.innerHTML = '';
    pageRows.forEach(function (inv) {
      var isSelected = !!state.selected[inv.id];
      var bal = balance(inv);
      var isOverdue = inv.status === 'Overdue' ||
        (inv.status !== 'Paid' && inv.status !== 'Void' && daysBetween(inv.dueDate, toISO(TODAY)) > 0);

      var tr = document.createElement('tr');
      if (isSelected) tr.classList.add('is-selected');
      tr.dataset.id = inv.id;

      tr.innerHTML =
        '<td data-label="">' +
          '<label class="tbl-check">' +
            '<input type="checkbox" data-inv-check ' + (isSelected ? 'checked' : '') + ' aria-label="Select ' + inv.id + '" />' +
            '<span class="tbl-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
          '</label>' +
        '</td>' +
        '<td data-label="Invoice" class="font-semibold text-slate-800 dark:text-white font-mono">' + inv.id + '</td>' +
        '<td data-label="Customer">' + inv.customer + '</td>' +
        '<td data-label="Issue" class="text-slate-500 dark:text-slate-400">' + fmtDate(inv.issueDate) + '</td>' +
        '<td data-label="Due" class="' + (isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500 dark:text-slate-400') + '">' + fmtDate(inv.dueDate) + '</td>' +
        '<td data-label="Amount" class="text-right font-semibold">' + fmtMoney(inv.amount) + '</td>' +
        '<td data-label="Balance" class="text-right font-semibold">' + fmtMoney(bal) + '</td>' +
        '<td data-label="Status"><span class="invoice-status ' + STATUS_PILL[inv.status] + '">' + inv.status + '</span></td>' +
        '<td data-label="">' +
          '<div class="row-actions">' +
            '<a class="row-action" href="invoice-view.html?id=' + inv.id + '" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></a>' +
            '<button type="button" class="row-action" data-inv-action="send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg></button>' +
            '<button type="button" class="row-action is-danger" data-inv-action="void" aria-label="Void"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg></button>' +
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
        '<span class="tbl-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg></span>' +
        '<p class="tbl-empty-title">No invoices match these filters</p>' +
        '<p class="tbl-empty-copy">Try clearing a filter or widening the aging bucket.</p>' +
        '<button type="button" class="btn-ghost mt-2" data-inv-clear>Clear all filters</button>' +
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
    var el = document.getElementById('inv-list');
    if (el && window.scrollY > el.offsetTop + 200) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ============ Bulk + select-all ============ */
  function renderBulk() {
    if (!bulkBar || !bulkCount) return;
    var ids = Object.keys(state.selected);
    var n = ids.length;
    bulkCount.textContent = String(n);
    bulkBar.classList.toggle('is-visible', n > 0);
  }

  function renderSelectAll(pageRows) {
    if (!selectAll) return;
    var ids = pageRows.map(function (i) { return i.id; });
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
    renderAging();

    if (rangeInfo) {
      if (total === 0) {
        rangeInfo.textContent = 'No results';
      } else {
        rangeInfo.innerHTML =
          'Showing <b>' + (start + 1) + '–' + Math.min(start + state.pageSize, total) +
          '</b> of <b>' + total + '</b> invoices';
      }
    }
  }

  /* ============ Events: filters ============ */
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
    state.query = ''; state.status = ''; state.customer = ''; state.aging = '';
    state.page = 1;
    document.querySelectorAll('[data-inv-filter]').forEach(function (el) {
      if (el.dataset.invFilter !== 'sort') el.value = '';
    });
    render();
  });

  /* Chip removal */
  if (chipsEl) {
    chipsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-inv-chip]');
      if (!btn) return;
      var key = btn.dataset.invChip;
      state[key] = '';
      state.page = 1;
      var f = document.querySelector('[data-inv-filter="' + key + '"]');
      if (f) f.value = '';
      render();
    });
  }

  /* Aging tiles */
  if (agingEl) {
    agingEl.addEventListener('click', function (e) {
      var cell = e.target.closest('[data-aging-key]');
      if (!cell) return;
      var key = cell.dataset.agingKey;
      state.aging = state.aging === key ? '' : key;
      state.page = 1;
      render();
    });
  }

  /* ============ Selection ============ */
  if (selectAll) {
    selectAll.addEventListener('change', function () {
      var sorted = getSorted(getFiltered());
      var start = (state.page - 1) * state.pageSize;
      var pageRows = sorted.slice(start, start + state.pageSize);
      if (selectAll.checked) {
        pageRows.forEach(function (i) { state.selected[i.id] = true; });
      } else {
        pageRows.forEach(function (i) { delete state.selected[i.id]; });
      }
      render();
    });
  }

  tbody.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-inv-check]');
    if (!cb) return;
    var id = cb.closest('tr').dataset.id;
    if (cb.checked) state.selected[id] = true;
    else delete state.selected[id];
    render();
  });

  var bulkClear = document.querySelector('[data-inv-bulk-clear]');
  if (bulkClear) {
    bulkClear.addEventListener('click', function () {
      state.selected = {};
      render();
    });
  }

  /* ============ Bulk actions ============ */
  document.querySelectorAll('[data-inv-bulk]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.dataset.invBulk;
      var ids = Object.keys(state.selected);
      var n = ids.length;
      if (!n) return;

      if (action === 'void') {
        if (!window.confirm('Void ' + n + ' invoice' + (n === 1 ? '' : 's') + '?')) return;
        INVOICES.forEach(function (inv) { if (state.selected[inv.id]) inv.status = 'Void'; });
        state.selected = {};
      } else if (action === 'paid') {
        INVOICES.forEach(function (inv) {
          if (state.selected[inv.id]) { inv.status = 'Paid'; inv.paid = inv.amount; }
        });
        state.selected = {};
      } else {
        if (window.NexusUI) {
          window.NexusUI.toast(n + ' invoice' + (n === 1 ? '' : 's') + ' updated.', 'success', 'Bulk action complete');
        }
      }
      render();
    });
  });

  /* ============ Row actions ============ */
  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-inv-action]');
    if (!btn) return;
    var id = btn.closest('tr').dataset.id;
    var action = btn.dataset.invAction;

    if (action === 'void') {
      if (!window.confirm('Void ' + id + '?')) return;
      INVOICES.forEach(function (inv) { if (inv.id === id) inv.status = 'Void'; });
      delete state.selected[id];
      render();
    } else if (action === 'send') {
      var sent = INVOICES.find(function (inv) { return inv.id === id; });
      if (sent && sent.status === 'Draft') sent.status = 'Sent';
      render();
      if (window.NexusUI) window.NexusUI.toast(id + ' sent to ' + (sent ? sent.customer : 'the customer') + '.', 'success', 'Invoice sent');
    }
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
  var exportBtn = document.querySelector('[data-inv-export]');
  if (exportBtn) exportBtn.addEventListener('click', function () {
    var header = ['Invoice', 'Customer', 'Issue date', 'Due date', 'Amount', 'Paid', 'Balance', 'Status', 'PO reference'];
    var rows = INVOICES.map(function (inv) {
      return [inv.id, inv.customer, inv.issueDate, inv.dueDate, inv.amount, inv.paid, balance(inv), inv.status, inv.poRef];
    });
    var csv = [header].concat(rows).map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');

    downloadFile('nexus-invoices.csv', csv);
    if (window.NexusUI) window.NexusUI.toast('Exported ' + INVOICES.length + ' invoices to CSV.', 'success', 'Export ready');
  });

  /* ============ New invoice modal ============ */
  var newInvoiceModal = document.getElementById('newInvoiceModal');
  var newInvoiceForm = document.getElementById('newInvoiceForm');
  var modalCustomer = document.querySelector('[data-inv-modal-customer]');
  var invFormError = newInvoiceForm ? newInvoiceForm.querySelector('[data-inv-form-error]') : null;
  var customerOptionsBuilt = false;

  function buildModalCustomers() {
    if (!modalCustomer || customerOptionsBuilt) return;
    CUSTOMERS.forEach(function (name) {
      var o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      modalCustomer.appendChild(o);
    });
    customerOptionsBuilt = true;
  }

  function nextInvoiceId() {
    var max = 1000;
    INVOICES.forEach(function (inv) {
      var m = inv.id.match(/(\d+)$/);
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'INV-2025-' + (max + 1);
  }

  function openNewInvoice() {
    if (!newInvoiceForm) return;
    buildModalCustomers();
    newInvoiceForm.reset();
    var issue = newInvoiceForm.querySelector('[name="issueDate"]');
    var due = newInvoiceForm.querySelector('[name="dueDate"]');
    issue.value = toISO(TODAY);
    issue.max = toISO(TODAY);
    due.value = toISO(addDays(TODAY, 30));
    due.min = toISO(TODAY);
    invFormError.hidden = true;
    if (window.NexusUI) window.NexusUI.openModal(newInvoiceModal);
  }

  if (newInvoiceForm) {
    newInvoiceForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var customer = newInvoiceForm.querySelector('[name="customer"]');
      var issue = newInvoiceForm.querySelector('[name="issueDate"]');
      var due = newInvoiceForm.querySelector('[name="dueDate"]');
      var amount = newInvoiceForm.querySelector('[name="amount"]');
      var poRef = newInvoiceForm.querySelector('[name="poRef"]');
      var status = newInvoiceForm.querySelector('[name="status"]');
      var amt = Number(amount.value);
      var valid = true;

      [customer, issue, due, amount].forEach(function (field) {
        var ok = String(field.value || '').trim().length > 0;
        field.classList.toggle('nx-input-error', !ok);
        if (!ok) valid = false;
      });

      if (valid && (!isFinite(amt) || amt <= 0)) {
        amount.classList.add('nx-input-error');
        valid = false;
      }
      if (valid && due.value < issue.value) {
        due.classList.add('nx-input-error');
        invFormError.textContent = 'The due date cannot be earlier than the issue date.';
        invFormError.hidden = false;
        return;
      }

      if (!valid) {
        invFormError.textContent = 'Please complete the customer, dates and amount.';
        invFormError.hidden = false;
        return;
      }

      var id = nextInvoiceId();
      INVOICES.push({
        id: id,
        customer: customer.value,
        issueDate: issue.value,
        dueDate: due.value,
        amount: amt,
        paid: 0,
        status: status.value || 'Draft',
        poRef: (poRef.value || '').trim() || '—'
      });

      state.page = 1;
      state.query = '';
      state.status = '';
      state.customer = '';
      state.aging = '';
      render();

      if (window.NexusUI) {
        window.NexusUI.toast(id + ' created for ' + customer.value + ' (' + fmtMoney(amt) + ').', 'success', 'Invoice created');
        window.NexusUI.closeModal(newInvoiceModal);
      }
    });

    newInvoiceForm.addEventListener('input change', function (e) {
      if (e.target.matches('input, select')) {
        e.target.classList.remove('nx-input-error');
        invFormError.hidden = true;
      }
    });
  }

  var newBtn = document.querySelector('[data-inv-new]');
  if (newBtn) newBtn.addEventListener('click', openNewInvoice);

  /* ============ Boot ============ */
  render();
})();
