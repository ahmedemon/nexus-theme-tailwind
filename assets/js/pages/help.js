/* =========================================================
   Help Center
   Search filtering, FAQ accordion and contact form feedback.
   ========================================================= */
(function ($) {
    'use strict';
    if (!$) return;

    var $search = $('#helpSearch');
    var $categories = $('[data-help-categories] .help-cat');
    var $faqItems = $('[data-help-faq] .help-faq-item');
    var $categoryEmpty = $('[data-help-empty]');
    var $faqEmpty = $('[data-help-faq-empty]');

    function normalise(value) {
        return (value || '').toLowerCase().replace(/\s+/g, ' ').trim();
    }

    function filterHelp(query) {
        var q = normalise(query);

        var categoryMatches = 0;
        $categories.each(function () {
            var $card = $(this);
            var haystack = normalise($card.attr('data-help-text') + ' ' + $card.text());
            var match = !q || haystack.indexOf(q) !== -1;
            $card.prop('hidden', !match);
            if (match) categoryMatches += 1;
        });
        $categoryEmpty.prop('hidden', categoryMatches !== 0);

        var faqMatches = 0;
        $faqItems.each(function () {
            var $item = $(this);
            var haystack = normalise($item.attr('data-help-text') + ' ' + $item.text());
            var match = !q || haystack.indexOf(q) !== -1;
            $item.prop('hidden', !match);
            if (match) faqMatches += 1;
        });
        $faqEmpty.prop('hidden', faqMatches !== 0);

        return { categories: categoryMatches, faq: faqMatches };
    }

    $search.on('input', function () {
        filterHelp($(this).val());
    });

    $('[data-help-search-form]').on('submit', function (e) {
        e.preventDefault();
        var result = filterHelp($search.val());
        if (result.faq || result.categories) {
            var $target = result.faq ? $('#faq') : $('[data-help-categories]');
            var top = $target.offset().top - 88;
            $('html, body').animate({ scrollTop: Math.max(top, 0) }, 260);
        } else if (window.NexusUI && window.NexusUI.toast) {
            window.NexusUI.toast('No articles matched “' + $.trim($search.val()) + '”. Try a broader keyword.', 'warning', 'No results');
        }
    });

    /* FAQ accordion */
    $('[data-help-faq]').on('click', '.help-faq-q', function () {
        var $button = $(this);
        var $item = $button.closest('.help-faq-item');
        var isOpen = $item.hasClass('is-open');
        $item.toggleClass('is-open', !isOpen);
        $button.attr('aria-expanded', String(!isOpen));
    });

    /* Deep links from category cards and popular links */
    $(document).on('click', '[data-help-jump]', function (e) {
        var term = normalise($(this).attr('data-help-jump'));
        var $match = null;

        $faqItems.each(function () {
            if (!$match && normalise($(this).attr('data-help-text')).indexOf(term) !== -1) {
                $match = $(this);
            }
        });

        if ($match) {
            e.preventDefault();
            $search.val($(this).text().trim());
            filterHelp($search.val());

            $faqItems.removeClass('is-open').find('.help-faq-q').attr('aria-expanded', 'false');
            $match.addClass('is-open').find('.help-faq-q').attr('aria-expanded', 'true');

            var top = $match.offset().top - 88;
            $('html, body').animate({ scrollTop: Math.max(top, 0) }, 280);
            $match.find('.help-faq-q').trigger('focus');
        }
    });

    /* Contact form */
    var $form = $('#helpContactForm');
    var $formError = $form.find('[data-help-form-error]');

    $form.on('submit', function (e) {
        e.preventDefault();

        var valid = true;
        $form.find('[required]').each(function () {
            var $field = $(this);
            var value = $.trim($field.val() || '');
            var fieldValid = value.length > 0;

            if (fieldValid && $field.attr('type') === 'email') {
                fieldValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            }

            if (!fieldValid) {
                valid = false;
                $field.addClass('nx-input-error');
            } else {
                $field.removeClass('nx-input-error');
            }
        });

        if (!valid) {
            $formError.text('Please complete every required field and use a valid email address.').prop('hidden', false);
            $form.find('.nx-input-error').first().trigger('focus');
            return;
        }

        $formError.prop('hidden', true);

        if (window.NexusUI && window.NexusUI.toast) {
            window.NexusUI.toast('Thanks — your message is on its way. We reply within one business day.', 'success', 'Message sent');
        }

        $form[0].reset();
        $form.find('select[name="topic"]').val('');
    });

    $form.on('input change', '[required]', function () {
        $(this).removeClass('nx-input-error');
        if (!$form.find('.nx-input-error').length) $formError.prop('hidden', true);
    });

    /* Keep the URL hash in sync for shareable sections. */
    if (location.hash) {
        var id = location.hash.slice(1);
        var $section = $('#' + id);
        if ($section.length) {
            window.setTimeout(function () {
                var top = $section.offset().top - 88;
                $('html, body').scrollTop(Math.max(top, 0));
            }, 60);
        }
    }
})(window.jQuery);
