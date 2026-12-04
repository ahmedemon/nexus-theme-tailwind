/* =========================================================
   Dashboard quick actions
   ========================================================= */
(function ($) {
    'use strict';
    if (!$) return;

    var $form = $('#purchaseOrderForm');
    if (!$form.length) return;

    var $error = $form.find('[data-po-error]');

    /* Default delivery date: two weeks from today. */
    var dateInput = $form.find('input[name="delivery"]')[0];
    if (dateInput && !dateInput.value) {
        var d = new Date();
        d.setDate(d.getDate() + 14);
        dateInput.value = d.toISOString().slice(0, 10);
        dateInput.min = new Date().toISOString().slice(0, 10);
    }

    $form.on('submit', function (e) {
        e.preventDefault();

        var valid = true;
        $form.find('[required]').each(function () {
            var $field = $(this);
            if (!$.trim($field.val())) {
                valid = false;
                $field.addClass('nx-input-error');
            } else {
                $field.removeClass('nx-input-error');
            }
        });

        if (!valid) {
            $error.text('Please complete the supplier, warehouse, item, quantity and delivery date.').prop('hidden', false);
            $form.find('.nx-input-error').first().trigger('focus');
            return;
        }

        $error.prop('hidden', true);

        var item = $form.find('select[name="item"]').val().split('·')[0].trim();
        var qty = $form.find('input[name="quantity"]').val();
        var supplier = $form.find('select[name="supplier"]').val();

        if (window.NexusUI && window.NexusUI.toast) {
            window.NexusUI.toast('Draft PO for ' + qty + ' × ' + item + ' sent to ' + supplier + '.', 'success', 'Purchase order created');
        }

        $form[0].reset();
        if (dateInput) {
            var next = new Date();
            next.setDate(next.getDate() + 14);
            dateInput.value = next.toISOString().slice(0, 10);
        }
        if (window.NexusUI && window.NexusUI.closeModal) {
            window.NexusUI.closeModal($('#purchaseOrderModal'));
        }
    });

    $form.on('input change', '[required]', function () {
        if ($.trim($(this).val())) {
            $(this).removeClass('nx-input-error');
            if (!$form.find('.nx-input-error').length) $error.prop('hidden', true);
        }
    });
})(window.jQuery);
