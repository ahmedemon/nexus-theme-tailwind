/* ---------- Local Behavior ---------- */
(function () {
    'use strict';

    /* ---------- Password reveal toggle ---------- */
    document.querySelectorAll('[data-pw-toggle]').forEach(function (btn) {
        var input = document.getElementById(btn.dataset.pwToggle);
        if (!input) return;
        var eyeOpen = btn.querySelector('[data-eye-open]');
        var eyeClosed = btn.querySelector('[data-eye-closed]');

        btn.addEventListener('click', function () {
            var show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            if (eyeOpen) eyeOpen.hidden = show;
            if (eyeClosed) eyeClosed.hidden = !show;
        });
    });

    /* ---------- Character counters ---------- */
    document.querySelectorAll('[data-counter]').forEach(function (el) {
        var out = document.querySelector('[data-counter-for="' + el.id + '"]');
        if (!out) return;
        var update = function () { out.textContent = String(el.value.length); };
        el.addEventListener('input', update);
        update();
    });

    /* ---------- Range value readout ---------- */
    document.querySelectorAll('[data-range-output]').forEach(function (el) {
        var out = document.querySelector('[data-range-value="' + el.dataset.rangeOutput + '"]');
        if (!out) return;
        var update = function () { out.textContent = el.value; };
        el.addEventListener('input', update);
        update();
    });

    /* ---------- Colour picker <-> hex text ---------- */
    var colorPicker = document.querySelector('[data-color-picker]');
    var colorText = document.querySelector('[data-color-text]');
    if (colorPicker && colorText) {
        colorPicker.addEventListener('input', function () {
            colorText.value = colorPicker.value.toUpperCase();
        });
        colorText.addEventListener('input', function () {
            var v = colorText.value.trim();
            if (!v.startsWith('#')) v = '#' + v;
            if (/^#[0-9a-fA-F]{6}$/.test(v)) colorPicker.value = v.toLowerCase();
        });
    }

    /* ---------- File dropzone ---------- */
    var drop = document.getElementById('fileDrop');
    var input = document.getElementById('fileInput');
    var list = document.getElementById('fileList');

    function fmtSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    }

    function renderFiles(files) {
        list.innerHTML = '';
        Array.prototype.forEach.call(files, function (f) {
            var chip = document.createElement('div');
            chip.className = 'file-chip';
            chip.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>' +
                '<path d="M14 2v6h6"/>' +
                '</svg>' +
                '<span class="truncate"></span>' +
                '<span class="file-chip-size"></span>';
            chip.querySelector('span').textContent = f.name;
            chip.querySelector('.file-chip-size').textContent = fmtSize(f.size);
            list.appendChild(chip);
        });
    }

    if (drop && input) {
        ['dragenter', 'dragover'].forEach(function (ev) {
            drop.addEventListener(ev, function (e) {
                e.preventDefault();
                drop.classList.add('is-dragover');
            });
        });
        ['dragleave', 'drop'].forEach(function (ev) {
            drop.addEventListener(ev, function (e) {
                e.preventDefault();
                drop.classList.remove('is-dragover');
            });
        });
        drop.addEventListener('drop', function (e) {
            if (e.dataTransfer && e.dataTransfer.files) renderFiles(e.dataTransfer.files);
        });
        input.addEventListener('change', function () {
            if (input.files) renderFiles(input.files);
        });
    }
})();
