(function () {
    'use strict';

    /* ---------- Tab navigation ---------- */
    var navButtons = document.querySelectorAll('[data-set-tab]');
    var panels = document.querySelectorAll('[data-set-panel]');

    navButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var target = btn.dataset.setTab;

            navButtons.forEach(function (b) {
                b.classList.toggle('is-active', b === btn);
            });
            panels.forEach(function (p) {
                p.classList.toggle('is-active', p.dataset.setPanel === target);
            });

            /* Deep-link the tab in the URL */
            if (history.replaceState) {
                history.replaceState(null, '', '#' + target);
            }
        });
    });

    /* Open tab from URL hash on load */
    var hash = (location.hash || '').replace('#', '');
    if (hash) {
        var match = document.querySelector('[data-set-tab="' + hash + '"]');
        if (match) match.click();
    }

    /* ---------- Segmented controls (visual only) ---------- */
    document.querySelectorAll('[data-segment]').forEach(function (group) {
        group.querySelectorAll('button').forEach(function (btn) {
            btn.addEventListener('click', function () {
                group.querySelectorAll('button').forEach(function (b) {
                    b.classList.toggle('is-active', b === btn);
                });

                /* Live theme preview */
                if (group.dataset.segment === 'theme') {
                    var choice = btn.dataset.themeChoice;
                    var prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
                    var dark = choice === 'dark' || (choice === 'system' && prefersDark);
                    document.documentElement.classList.toggle('dark', dark);
                    try { localStorage.setItem('nexus-theme', dark ? 'dark' : 'light'); } catch (e) { }
                }
            });
        });
    });

    /* ---------- Accent swatches (visual only) ---------- */
    document.querySelectorAll('.set-swatch').forEach(function (sw) {
        sw.addEventListener('click', function () {
            document.querySelectorAll('.set-swatch').forEach(function (s) {
                s.classList.toggle('is-active', s === sw);
            });
        });
    });

    /* ---------- Save buttons + toast ---------- */
    var toast = document.getElementById('setToast');
    var toastText = document.getElementById('setToastText');
    var toastTimer;

    function showToast(msg) {
        toastText.textContent = msg || 'Settings saved';
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toast.classList.remove('is-visible');
        }, 2400);
    }

    document.querySelectorAll('[data-save]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            showToast('Changes saved');
        });
    });

    /* ---------- Avatar upload ---------- */
    var avatarInput = document.getElementById('avatarInput');
    var avatarPreview = document.getElementById('avatarPreview');
    var avatarUploadBtn = document.getElementById('avatarUploadBtn');
    var avatarRemoveBtn = document.getElementById('avatarRemoveBtn');
    var avatarMeta = document.getElementById('avatarMeta');

    var DEFAULT_AVATAR_TEXT = 'AR';
    var DEFAULT_AVATAR_META = 'JPG, PNG or WebP. Max 2 MB. Recommended 400×400.';
    var MAX_BYTES = 2 * 1024 * 1024;   // 2 MB

    if (avatarUploadBtn && avatarInput) {
        /* Open the file picker */
        avatarUploadBtn.addEventListener('click', function () {
            avatarInput.click();
        });

        /* Handle the chosen file */
        avatarInput.addEventListener('change', function () {
            var file = avatarInput.files && avatarInput.files[0];
            if (!file) return;

            /* Validate type */
            if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
                avatarMeta.textContent = 'Only JPG, PNG or WebP images are allowed.';
                avatarMeta.style.color = '#e11d48';
                avatarInput.value = '';
                return;
            }

            /* Validate size */
            if (file.size > MAX_BYTES) {
                avatarMeta.textContent = 'That file is larger than 2 MB.';
                avatarMeta.style.color = '#e11d48';
                avatarInput.value = '';
                return;
            }

            /* Preview */
            var reader = new FileReader();
            reader.onload = function (e) {
                avatarPreview.innerHTML = '<img src="' + e.target.result + '" alt="Profile photo" />';
                avatarMeta.textContent = file.name + ' · ' + (file.size / 1024).toFixed(0) + ' KB';
                avatarMeta.style.color = '';
                showToast('Photo updated');
            };
            reader.onerror = function () {
                avatarMeta.textContent = 'Could not read that file. Try again.';
                avatarMeta.style.color = '#e11d48';
            };
            reader.readAsDataURL(file);
        });
    }

    /* Remove photo */
    if (avatarRemoveBtn) {
        avatarRemoveBtn.addEventListener('click', function () {
            if (!avatarPreview.querySelector('img')) return;   // nothing to remove
            avatarPreview.innerHTML = DEFAULT_AVATAR_TEXT;
            avatarInput.value = '';
            avatarMeta.textContent = DEFAULT_AVATAR_META;
            avatarMeta.style.color = '';
            showToast('Photo removed');
        });
    }

})();
