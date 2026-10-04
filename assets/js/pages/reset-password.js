(function () {
    'use strict';

    /* Theme toggle */
    document.getElementById('themeBtn').addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) {}
    });

    var stepRequest = document.getElementById('step-request');
    var stepSent = document.getElementById('step-sent');
    var emailInput = document.getElementById('rp-email');
    var sentTo = document.getElementById('sentTo');
    var submit = document.getElementById('rp-submit');

    document.getElementById('resetForm').addEventListener('submit', function (e) {
        e.preventDefault();
        submit.classList.add('is-loading');
        submit.disabled = true;

        setTimeout(function () {
            sentTo.textContent = emailInput.value || 'your email';
            stepRequest.classList.add('auth-hide');
            stepSent.classList.remove('auth-hide');
            submit.classList.remove('is-loading');
            submit.disabled = false;
        }, 1000);
    });

    document.getElementById('editBtn').addEventListener('click', function () {
        stepSent.classList.add('auth-hide');
        stepRequest.classList.remove('auth-hide');
        emailInput.focus();
    });

    document.getElementById('resendBtn').addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        btn.style.opacity = '0.7';
        setTimeout(function () {
            btn.disabled = false;
            btn.style.opacity = '';
        }, 3000);
    });
})();
