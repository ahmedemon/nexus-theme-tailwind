(function () {
    'use strict';

    /* Theme toggle */
    document.getElementById('themeBtn').addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) {}
    });

    /* Pull email from localStorage if you saved it on signup */
    var email = '';
    try { email = localStorage.getItem('nexus-signup-email') || ''; } catch (e) {}
    if (email) document.getElementById('verifyEmail').textContent = email;

    /* OTP behaviour */
    var inputs = Array.prototype.slice.call(document.querySelectorAll('.otp-input'));
    var hint = document.getElementById('otpHint');

    function refreshFilled() {
        inputs.forEach(function (i) {
            i.classList.toggle('is-filled', i.value !== '');
        });
    }

    inputs.forEach(function (input, idx) {
        input.addEventListener('input', function (e) {
            var v = e.target.value.replace(/\D/g, '').slice(0, 1);
            e.target.value = v;
            refreshFilled();
            if (v && idx < inputs.length - 1) inputs[idx + 1].focus();
        });

        input.addEventListener('keydown', function (e) {
            if (e.key === 'Backspace' && !e.target.value && idx > 0) {
                inputs[idx - 1].focus();
                inputs[idx - 1].value = '';
                refreshFilled();
            }
            if (e.key === 'ArrowLeft'  && idx > 0) inputs[idx - 1].focus();
            if (e.key === 'ArrowRight' && idx < inputs.length - 1) inputs[idx + 1].focus();
        });

        input.addEventListener('paste', function (e) {
            var text = (e.clipboardData || window.clipboardData).getData('text') || '';
            var digits = text.replace(/\D/g, '').slice(0, 6).split('');
            if (!digits.length) return;
            e.preventDefault();
            digits.forEach(function (d, i) { if (inputs[i]) inputs[i].value = d; });
            refreshFilled();
            var next = Math.min(digits.length, inputs.length - 1);
            inputs[next].focus();
        });

        input.addEventListener('focus', function () { input.select(); });
    });

    /* Resend with 30s cooldown */
    var resendBtn = document.getElementById('resendBtn');
    resendBtn.addEventListener('click', function () {
        var seconds = 30;
        resendBtn.disabled = true;
        var original = resendBtn.textContent;
        var tick = function () {
            if (seconds <= 0) {
                resendBtn.disabled = false;
                resendBtn.textContent = original;
                return;
            }
            resendBtn.innerHTML = 'Resend in <span class="cooldown">' + seconds + 's</span>';
            seconds--;
            setTimeout(tick, 1000);
        };
        tick();
    });

    /* Submit */
    var form = document.getElementById('verifyForm');
    var submit = document.getElementById('vf-submit');
    var stepCode = document.getElementById('step-code');
    var stepSuccess = document.getElementById('step-success');

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var code = inputs.map(function (i) { return i.value; }).join('');

        if (code.length < 6) {
            hint.textContent = 'Please enter all 6 digits.';
            hint.className = 'auth-hint is-error';
            return;
        }

        submit.classList.add('is-loading');
        submit.disabled = true;

        setTimeout(function () {
            /* Demo: accept any 6-digit code */
            stepCode.classList.add('auth-hide');
            stepSuccess.classList.remove('auth-hide');
        }, 1100);
    });
})();
