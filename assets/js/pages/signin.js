(function () {
    'use strict';

    /* Theme toggle */
    document.getElementById('themeBtn').addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) { }
    });

    /* Show / hide password */
    document.querySelectorAll('[data-pw-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var input = document.getElementById(btn.dataset.pwToggle);
            var show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.classList.toggle('is-revealed', show);
            btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        });
    });

    /* Fake submit */
    var form = document.getElementById('signinForm');
    var submit = document.getElementById('si-submit');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        submit.classList.add('is-loading');
        submit.disabled = true;
        setTimeout(function () { window.location.href = 'index.html'; }, 1200);
    });

    /* Google button — replace with real OAuth flow */
    document.getElementById('googleBtn').addEventListener('click', function () {
        window.location.href = 'index.html';
    });
})();
