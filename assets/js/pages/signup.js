(function () {
    'use strict';

    /* Theme toggle */
    document.getElementById('themeBtn').addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) {}
    });

    /* Show / hide passwords */
    document.querySelectorAll('[data-pw-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var input = document.getElementById(btn.dataset.pwToggle);
            var show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.classList.toggle('is-revealed', show);
        });
    });

    /* Password strength */
    var pw = document.getElementById('su-password');
    var strength = document.getElementById('pwStrength');
    var pwHint = document.getElementById('pwHint');

    pw.addEventListener('input', function () {
        var v = pw.value;
        var score = 0;
        if (v.length >= 8) score++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
        if (/\d/.test(v)) score++;
        if (/[^A-Za-z0-9]/.test(v)) score++;

        strength.className = 'pw-strength';
        if (!v) {
            pwHint.textContent = 'Use 8+ characters with a mix of letters, numbers and symbols.';
            pwHint.className = 'auth-hint';
            return;
        }
        if (score <= 1)      { strength.classList.add('is-weak');   pwHint.textContent = 'Weak — add more variety.';      pwHint.className = 'auth-hint is-error'; }
        else if (score === 2){ strength.classList.add('is-fair');   pwHint.textContent = 'Fair — a bit stronger, please.'; pwHint.className = 'auth-hint'; }
        else if (score === 3){ strength.classList.add('is-good');   pwHint.textContent = 'Good password.';                 pwHint.className = 'auth-hint is-ok'; }
        else                 { strength.classList.add('is-strong'); pwHint.textContent = 'Strong password.';               pwHint.className = 'auth-hint is-ok'; }
    });

    /* Confirm password */
    var confirm = document.getElementById('su-confirm');
    var confirmHint = document.getElementById('confirmHint');
    confirm.addEventListener('input', function () {
        if (!confirm.value) { confirmHint.textContent = ''; confirmHint.className = 'auth-hint'; return; }
        if (confirm.value === pw.value) {
            confirmHint.textContent = 'Passwords match.';
            confirmHint.className = 'auth-hint is-ok';
        } else {
            confirmHint.textContent = 'Passwords don\'t match yet.';
            confirmHint.className = 'auth-hint is-error';
        }
    });

    /* Submit */
    var form = document.getElementById('signupForm');
    var submit = document.getElementById('su-submit');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        submit.classList.add('is-loading');
        submit.disabled = true;
        setTimeout(function () { window.location.href = 'verify-email.html'; }, 1300);
    });

    /* Google button */
    document.getElementById('googleBtn').addEventListener('click', function () {
        window.location.href = 'verify-email.html';
    });
})();
