/* ====================================================================
   [5] sales-orders.js
   Create form (line editor + totals) and list page (filter + table)
   ==================================================================== */

/* ---------------------------------------------------------
   Sales order — CREATE
   --------------------------------------------------------- */
(function () {
    'use strict';

    var linesEl = document.querySelector('[data-so-lines]');
    if (!linesEl) return;

    var template = document.getElementById('so-line-template');
    var addBtn = document.querySelector('[data-so-add-line]');
    var emptyEl = document.querySelector('[data-so-lines-empty]');
    var shipInput = document.querySelector('[data-so-shipping]');
    var custSel = document.querySelector('[data-so-customer]');
    var custCard = document.querySelector('[data-so-customer-card]');

    var sum = {
        subtotal: document.querySelector('[data-sum-subtotal]'),
        discount: document.querySelector('[data-sum-discount]'),
        tax: document.querySelector('[data-sum-tax]'),
        total: document.querySelector('[data-sum-total]')
    };

    function money(n) {
        if (!isFinite(n)) n = 0;
        return '$' + n.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function recalc() {
        var subtotal = 0, discount = 0, tax = 0;
        var lines = linesEl.querySelectorAll('[data-line]');

        lines.forEach(function (line) {
            var qty = Number(line.querySelector('[data-field="qty"]').value) || 0;
            var price = Number(line.querySelector('[data-field="price"]').value) || 0;
            var disc = Number(line.querySelector('[data-field="discount"]').value) || 0;
            var taxPct = Number(line.querySelector('[data-field="tax"]').value) || 0;

            var lineSub = qty * price;
            var lineDisc = lineSub * disc / 100;
            var lineTax = (lineSub - lineDisc) * taxPct / 100;
            var lineNet = lineSub - lineDisc + lineTax;

            var totalEl = line.querySelector('[data-line-total]');
            if (totalEl) totalEl.textContent = money(lineNet);

            subtotal += lineSub;
            discount += lineDisc;
            tax += lineTax;
        });

        var shipping = shipInput ? (Number(shipInput.value) || 0) : 0;
        var grand = subtotal - discount + tax + shipping;

        if (sum.subtotal) sum.subtotal.textContent = money(subtotal);
        if (sum.discount) sum.discount.textContent = '−' + money(discount);
        if (sum.tax) sum.tax.textContent = money(tax);
        if (sum.total) sum.total.textContent = money(grand);

        if (emptyEl) emptyEl.hidden = lines.length > 0;
    }

    function addLine(data) {
        var node = template.content.cloneNode(true);
        var line = node.querySelector('[data-line]');

        if (data) {
            line.querySelector('[data-field="product"]').value = data.product || '';
            line.querySelector('[data-field="sku"]').value = data.sku || '';
            line.querySelector('[data-field="qty"]').value = data.qty || 1;
            line.querySelector('[data-field="price"]').value = data.price || 0;
            line.querySelector('[data-field="discount"]').value = data.discount || 0;
            line.querySelector('[data-field="tax"]').value = data.tax || 0;
        }

        linesEl.appendChild(line);

        if (!data) {
            var first = line.querySelector('[data-field="product"]');
            if (first) first.focus();
        }
        recalc();
    }

    /* Events */
    linesEl.addEventListener('input', recalc);

    linesEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-line-remove]');
        if (!btn) return;
        var line = btn.closest('[data-line]');
        if (line) line.remove();
        recalc();
    });

    if (addBtn) addBtn.addEventListener('click', function () { addLine(); });
    if (shipInput) shipInput.addEventListener('input', recalc);

    /* Customer selection → reveal the customer card */
    if (custSel && custCard) {
        custSel.addEventListener('change', function () {
            var opt = custSel.options[custSel.selectedIndex];
            if (!opt || !opt.value) {
                custCard.hidden = true;
                return;
            }
            custCard.querySelector('[data-cust-initials]').textContent = opt.dataset.initials || '—';
            custCard.querySelector('[data-cust-name]').textContent = opt.dataset.name || opt.text;
            custCard.querySelector('[data-cust-email]').textContent = opt.dataset.email || '';
            custCard.querySelector('[data-cust-terms]').textContent = opt.dataset.terms || '';
            custCard.querySelector('[data-cust-balance]').textContent = opt.dataset.balance || '';
            custCard.hidden = false;
        });
    }

    /* Seed two lines for a friendlier first paint */
    addLine({ product: 'Aluminium Sheet 2mm', sku: 'SKU-4471', qty: 12, price: 24.50, discount: 0, tax: 8 });
    addLine({ product: 'Industrial Bearing X2', sku: 'SKU-2290', qty: 4, price: 89.00, discount: 5, tax: 8 });

    recalc();
})();
