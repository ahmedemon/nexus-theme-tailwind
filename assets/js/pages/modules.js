/* ====================================================================
   [modules.js]
   Shared UI behaviour for the ERP module screens.
   Progressive enhancement only — every table and panel renders
   without JavaScript; the script adds filtering, feedback and
   small design-demo interactions.
   ==================================================================== */
(function ($) {
    'use strict';
    if (!$) return;

    var UI = window.NexusUI || {};
    function notify(message, type, title) {
        if (UI.toast) UI.toast(message, type || 'success', title);
    }

    /* ------------------------------------------------------------
       Table filtering scoped to [data-module-scope]
       ------------------------------------------------------------ */
    function applyFilters($scope) {
        var query = ($scope.find('[data-module-search]').val() || '').toLowerCase().trim();
        var status = $scope.find('[data-module-status]').val() || '';
        var type = $scope.find('[data-module-type]').val() || '';
        var visible = 0;

        $scope.find('[data-module-table] tbody tr').each(function () {
            var $row = $(this);
            var text = $row.text().toLowerCase();
            var rowStatus = ($row.attr('data-status') || '').toLowerCase();
            var rowType = ($row.attr('data-type') || '').toLowerCase();
            var match = (!query || text.indexOf(query) !== -1) &&
                (!status || rowStatus === status.toLowerCase()) &&
                (!type || rowType === type.toLowerCase());
            $row.toggle(match);
            if (match) visible += 1;
        });

        var $empty = $scope.find('[data-module-empty]');
        if ($empty.length) $empty.prop('hidden', visible !== 0);

        $scope.find('[data-module-count]').text(visible);
    }

    $(document).on('input change', '[data-module-search], [data-module-status], [data-module-type]', function () {
        applyFilters($(this).closest('[data-module-scope]'));
    });

    $(document).on('click', '[data-module-clear]', function (e) {
        e.preventDefault();
        var $scope = $(this).closest('[data-module-scope]');
        $scope.find('[data-module-search]').val('');
        $scope.find('[data-module-status]').val('');
        $scope.find('[data-module-type]').val('');
        applyFilters($scope);
    });

    /* ------------------------------------------------------------
       Design-demo buttons: export, create, approve, preview
       ------------------------------------------------------------ */
    $(document).on('click', '[data-demo-toast]', function (e) {
        var href = $(this).attr('href');
        if (href === '#') e.preventDefault();
        var message = $(this).attr('data-demo-toast') || 'This action is part of the design preview.';
        var type = $(this).attr('data-demo-type') || 'success';
        notify(message, type, $(this).attr('data-demo-title') || 'Design preview');
    });

    $(document).on('submit', 'form[data-module-form]', function (e) {
        e.preventDefault();
        var $form = $(this);
        var label = $form.attr('data-module-form') || 'Record';
        notify(label + ' saved to the design preview. No data leaves this browser.', 'success', 'Saved');
        $form.find('input[type="text"], input[type="search"], input[type="number"], textarea').val('');
        if (UI.closeModal) UI.closeModal($form.closest('.nx-modal'));
    });

    /* Approve / reject a row without leaving the page. */
    $(document).on('click', '[data-module-approve]', function (e) {
        e.preventDefault();
        var $btn = $(this);
        var $row = $btn.closest('tr');
        var label = $btn.attr('data-module-approve') || 'Document';
        $row.attr('data-status', 'approved');
        $row.find('[data-module-state]').removeClass('pill-warn pill-danger').addClass('pill-success').text('Approved');
        $row.find('[data-module-approve], [data-module-reject]').prop('disabled', true).addClass('opacity-50');
        notify(label + ' approved.', 'success', 'Workflow updated');
    });

    $(document).on('click', '[data-module-reject]', function (e) {
        e.preventDefault();
        var $row = $(this).closest('tr');
        var label = $(this).attr('data-module-reject') || 'Document';
        $row.attr('data-status', 'rejected');
        $row.find('[data-module-state]').removeClass('pill-warn pill-success').addClass('pill-danger').text('Rejected');
        $row.find('[data-module-approve], [data-module-reject]').prop('disabled', true).addClass('opacity-50');
        notify(label + ' was rejected.', 'warning', 'Workflow updated');
    });

    /* ------------------------------------------------------------
       Bulk selection inside a module table
       ------------------------------------------------------------ */
    $(document).on('change', '[data-module-check-all]', function () {
        $(this).closest('table').find('[data-module-check]').prop('checked', this.checked);
    });

    /* ------------------------------------------------------------
       SMS composer character counter
       ------------------------------------------------------------ */
    function updateSmsCounter() {
        $('[data-sms-message]').each(function () {
            var $msg = $(this);
            var len = ($msg.val() || '').length;
            var $count = $('[data-sms-count]');
            $count.text(len + ' / 160');
            $count.toggleClass('text-rose-500', len > 160).toggleClass('text-slate-400', len <= 160);
        });
    }
    $(document).on('input', '[data-sms-message]', updateSmsCounter);
    $(function () { updateSmsCounter(); });

    /* ------------------------------------------------------------
       Simple module switcher for pages that use compact pills
       ------------------------------------------------------------ */
    $(document).on('click', '[data-module-chip]', function () {
        var group = $(this).attr('data-chip-group') || 'default';
        $('[data-module-chip][data-chip-group="' + group + '"]').removeClass('is-active');
        $(this).addClass('is-active');
    });

    /* ------------------------------------------------------------
       Initial state
       ------------------------------------------------------------ */
    $(function () {
        $('[data-module-scope]').each(function () {
            applyFilters($(this));
        });

        /* Guarantee a visible panel even if markup omits the active class. */
        $('.tab-panel').each(function () {
            var $panel = $(this);
            var $group = $panel.parent();
            if (!$group.find('.tab-panel.active').length) {
                $group.find('.tab-panel').first().addClass('active');
            }
        });
    });
})(window.jQuery);
