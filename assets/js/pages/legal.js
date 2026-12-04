/* =========================================================
   Legal pages
   Scroll-spy for the section navigation.
   ========================================================= */
(function ($) {
    'use strict';
    if (!$) return;

    var $links = $('.legal-nav a');
    var $sections = $('.legal-doc section');
    if (!$links.length || !$sections.length) return;

    function setActive(id) {
        $links.removeClass('is-active').removeAttr('aria-current');
        $links.filter('[href="#' + id + '"]').addClass('is-active').attr('aria-current', 'true');
    }

    function onScroll() {
        var offset = window.scrollY + 120;
        var current = $sections.first().attr('id');
        $sections.each(function () {
            if (this.offsetTop <= offset) current = this.id;
        });
        if (current) setActive(current);
    }

    $links.on('click', function () {
        setActive(($(this).attr('href') || '').replace('#', ''));
    });

    $(window).on('scroll resize', onScroll);
    onScroll();

    if (location.hash) {
        var id = location.hash.slice(1);
        var $section = $('#' + id);
        if ($section.length) {
            window.setTimeout(function () {
                var top = $section.offset().top - 88;
                $('html, body').scrollTop(Math.max(top, 0));
                setActive(id);
            }, 60);
        }
    }
})(window.jQuery);
