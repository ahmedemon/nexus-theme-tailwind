(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var group = document.querySelector('.so-pay-methods');
    if (!group) return;

    console.log('[payment] switcher initialised');

    var panels = document.querySelectorAll('[data-so-pay-panel]');

    function applyMethod(value) {
      group.querySelectorAll('.so-pay-method').forEach(function (label) {
        var input = label.querySelector('input[type="radio"]');
        label.classList.toggle('is-active', Boolean(input) && input.value === value);
      });
      panels.forEach(function (p) {
        var match = p.getAttribute('data-so-pay-panel') === value;
        p.hidden = !match;
        p.style.display = match ? '' : 'none';
      });
      console.log('[payment] switched to', value);
    }

    // Delegated click — catches every click inside the group,
    // regardless of which child element the user actually clicked on.
    group.addEventListener('click', function (e) {
      var label = e.target.closest('.so-pay-method');
      if (!label || !group.contains(label)) return;
      var input = label.querySelector('input[type="radio"]');
      if (!input || input.disabled) return;
      if (!input.checked) input.checked = true;
      applyMethod(input.value);
    });

    // Keyboard — arrow keys / space fire change without a click.
    group.querySelectorAll('input[type="radio"]').forEach(function (input) {
      input.addEventListener('change', function () {
        if (input.checked) applyMethod(input.value);
      });
    });

    // Initial paint
    var checked = group.querySelector('input[type="radio"]:checked');
    if (checked) applyMethod(checked.value);

    // Payment status → deposit field
    var status = document.querySelector('[data-so-pay-status]');
    var deposit = document.querySelector('[data-so-deposit-row]');
    if (status && deposit) {
      var sync = function () {
        var show = status.value === 'partial';
        deposit.hidden = !show;
        deposit.style.display = show ? '' : 'none';
      };
      status.addEventListener('change', sync);
      sync();
    }
  });
})();
