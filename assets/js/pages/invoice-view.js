(function () {
  'use strict';

  var doc = document.querySelector('[data-invoice-doc]');
  if (!doc) return;

  /* ============ Sample invoice (demo) ============ */
  var INVOICE = {
    id: 'INV-2025-1042',
    customer: 'Delta Manufacturing',
    status: 'Overdue',
    issueDate: '2025-09-01',
    dueDate: '2025-10-01',
    terms: 30,
    poRef: 'PO-2025-4471',
    lines: [
      { name: 'Aluminium Sheet 2mm',   sku: 'SKU-4471', qty: 120, price: 24.50, tax: 8 },
      { name: 'Industrial Bearing X2', sku: 'SKU-2290', qty: 40,  price: 89.00, tax: 8 },
      { name: 'Copper Wire 1.5mm',     sku: 'SKU-8803', qty: 250, price: 12.20, tax: 8 },
      { name: 'Hydraulic Oil 20L',     sku: 'SKU-1120', qty: 24,  price: 42.00, tax: 8 },
      { name: 'Steel Rod 12mm',        sku: 'SKU-3391', qty: 80,  price: 8.75,  tax: 8 }
    ],
    discountPct: 2,
    shipping: 240,
    notes: 'Thank you for your business. Late payments are subject to a 1.5% monthly finance charge.',
    payments: [
      { date: '2025-09-15', amount: 4500, method: 'Wire transfer', ref: 'WIRE-881201' },
      { date: '2025-09-20', amount: 2000, method: 'Wire transfer', ref: 'WIRE-881522' }
    ]
  };

  /* Optional ?id= override so list links feel real */
  var params = new URLSearchParams(location.search);
  if (params.get('id')) INVOICE.id = params.get('id');

  function fmtMoney(n) {
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtDate(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric'
    });
  }
  function fmtDateShort(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setVal(sel, val) {
    var el = document.querySelector(sel);
    if (el) el.textContent = val;
  }

  /* ============ Totals ============ */
  var subtotal = 0, discount = 0, tax = 0;
  INVOICE.lines.forEach(function (l) {
    var lineSub  = l.qty * l.price;
    var lineDisc = lineSub * (INVOICE.discountPct / 100);
    var lineTax  = (lineSub - lineDisc) * (l.tax / 100);
    subtotal += lineSub;
    discount += lineDisc;
    tax      += lineTax;
    l._lineTotal = lineSub - lineDisc + lineTax;
  });
  var total     = subtotal - discount + tax + INVOICE.shipping;
  var paidTotal = INVOICE.payments.reduce(function (a, p) { return a + p.amount; }, 0);
  var balance   = Math.max(0, total - paidTotal);

  /* ============ Head ============ */
  setVal('[data-invoice-title]',    'Invoice ' + INVOICE.id);
  setVal('[data-invoice-subtitle]', INVOICE.customer + ' · due ' + fmtDateShort(INVOICE.dueDate));
  setVal('[data-invoice-number]',   INVOICE.id);
  setVal('[data-invoice-customer]', INVOICE.customer);
  setVal('[data-invoice-issue]',    fmtDateShort(INVOICE.issueDate));
  setVal('[data-invoice-due]',      fmtDateShort(INVOICE.dueDate));

  var statusEl = document.querySelector('[data-invoice-status]');
  if (statusEl) {
    var statusClass = {
      Draft: 'inv-draft', Sent: 'inv-sent', Partial: 'inv-partial',
      Paid: 'inv-paid', Overdue: 'inv-overdue', Void: 'inv-void'
    }[INVOICE.status];
    statusEl.className = 'invoice-status ' + statusClass;
    statusEl.textContent = INVOICE.status;
  }

  /* ============ Lines ============ */
  var linesEl = document.querySelector('[data-invoice-lines]');
  if (linesEl) {
    linesEl.innerHTML = '';
    INVOICE.lines.forEach(function (l) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' +
          '<div class="invoice-line-title">' + esc(l.name) + '</div>' +
          '<div class="invoice-line-meta">' + esc(l.sku) + '</div>' +
        '</td>' +
        '<td class="r">' + l.qty + '</td>' +
        '<td class="r">' + fmtMoney(l.price) + '</td>' +
        '<td class="r">' + l.tax + '%</td>' +
        '<td class="r" style="font-weight:700">' + fmtMoney(l._lineTotal) + '</td>';
      linesEl.appendChild(tr);
    });
  }

  /* ============ Totals ============ */
  setVal('[data-invoice-subtotal]', fmtMoney(subtotal));
  setVal('[data-invoice-discount]', '−' + fmtMoney(discount));
  setVal('[data-invoice-tax]',      fmtMoney(tax));
  setVal('[data-invoice-shipping]', fmtMoney(INVOICE.shipping));
  setVal('[data-invoice-total]',    fmtMoney(total));
  setVal('[data-invoice-notes]',    INVOICE.notes);

  /* ============ Rail ============ */
  setVal('[data-rail-amount]',  fmtMoney(total));
  setVal('[data-rail-paid]',    fmtMoney(paidTotal));
  setVal('[data-rail-balance]', fmtMoney(balance));

  var paidPct = total > 0 ? Math.round((paidTotal / total) * 100) : 0;
  var barEl = document.querySelector('[data-rail-paid-bar]');
  if (barEl) barEl.style.width = paidPct + '%';
  setVal('[data-rail-paid-pct]', paidPct + '%');

  /* ============ Payments ============ */
  var paymentsEl = document.querySelector('[data-invoice-payments]');
  if (paymentsEl) {
    if (!INVOICE.payments.length) {
      paymentsEl.innerHTML = '<p style="font-size:.8125rem;color:#94a3b8;padding:.5rem 0;">No payments recorded yet.</p>';
    } else {
      paymentsEl.innerHTML = '';
      INVOICE.payments.forEach(function (p) {
        var item = document.createElement('div');
        item.className = 'pay-history-item';
        item.innerHTML =
          '<span class="pay-history-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
          '<div class="pay-history-body">' +
            '<div class="pay-history-title">' + esc(p.method) + '</div>' +
            '<div class="pay-history-meta">' + fmtDateShort(p.date) + ' · ' + esc(p.ref) + '</div>' +
          '</div>' +
          '<div class="pay-history-amount">+' + fmtMoney(p.amount) + '</div>';
        paymentsEl.appendChild(item);
      });
    }
  }

  /* ============ Print ============ */
  /* The button already has onclick="window.print()" — this is a
     belt-and-braces extra binding in case anyone removes it. */
  document.querySelectorAll('[data-inv-print]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      window.print();
    });
  });

  /* ============ Other actions ============ */
  document.querySelectorAll('[data-inv-send]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var domain = INVOICE.customer.toLowerCase().replace(/[^a-z]+/g, '') + '@example.com';
      window.alert('Sending ' + INVOICE.id + ' to ' + INVOICE.customer + ' (' + domain + ')');
    });
  });

  var remindBtn = document.querySelector('[data-inv-remind]');
  if (remindBtn) remindBtn.addEventListener('click', function () {
    window.alert('Payment reminder sent for ' + INVOICE.id + '.');
  });

  var recordBtn = document.querySelector('[data-inv-record-payment]');
  if (recordBtn) recordBtn.addEventListener('click', function () {
    window.alert('Record payment form not implemented yet.');
  });

  var dupBtn = document.querySelector('[data-inv-duplicate]');
  if (dupBtn) dupBtn.addEventListener('click', function () {
    window.alert('Duplicating ' + INVOICE.id + ' as a new draft.');
  });

  var voidBtn = document.querySelector('[data-inv-void]');
  if (voidBtn) voidBtn.addEventListener('click', function () {
    if (!window.confirm('Void ' + INVOICE.id + '? This cannot be undone.')) return;
    if (statusEl) {
      statusEl.className = 'invoice-status inv-void';
      statusEl.textContent = 'Void';
    }
  });
})();
