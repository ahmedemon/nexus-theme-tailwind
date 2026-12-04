(function () {
    'use strict';

    var form = document.querySelector('[data-sf-form]');
    if (!form) return;

    /* ============ Helpers ============ */
    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function initialsOf(name) {
        return String(name || '')
            .split(/\s+/).map(function (w) { return w[0]; })
            .filter(Boolean).join('').slice(0, 2).toUpperCase() || '—';
    }
    function money(n) {
        var v = Number(n) || 0;
        var s = v < 0 ? '−' : '';
        return s + '$' + Math.abs(v).toLocaleString('en-US', {
            minimumFractionDigits: 2, maximumFractionDigits: 2
        });
    }
    function currencySymbol(code) {
        return ({ USD: '$', EUR: '€', GBP: '£', SGD: 'S$', AUD: 'A$', JPY: '¥', BRL: 'R$' })[code] || '$';
    }

    /* ============ DOM refs ============ */
    var errBanner = $('[data-sf-error-banner]');
    var errList = $('[data-sf-error-list]');
    var typeGroup = $('[data-sf-type-group]');
    var catGrid = $('[data-sf-cat-grid]');
    var catCount = $('[data-sf-cat-count]');

    var fName = document.getElementById('sf-name');
    var fEmail = document.getElementById('sf-email');
    var fCountry = document.getElementById('sf-country');
    var fCurrency = document.getElementById('sf-currency');
    var fTerms = document.getElementById('sf-terms');
    var fLead = document.getElementById('sf-lead');
    var fRating = document.getElementById('sf-rating');
    var fStatus = document.getElementById('sf-status');

    var tagsWrap = $('[data-sf-tags]');
    var tagsInput = $('[data-sf-tags-input]');
    var tagSuggest = $('[data-sf-tag-suggestions]');

    var pvAvatar = $('[data-sf-preview-avatar]');
    var pvName = $('[data-sf-preview-name]');
    var pvEmail = $('[data-sf-preview-email]');
    var pvType = $('[data-sf-preview-type]');
    var pvCountry = $('[data-sf-preview-country]');
    var pvCurrency = $('[data-sf-preview-currency]');
    var pvTerms = $('[data-sf-preview-terms]');
    var pvLead = $('[data-sf-preview-lead]');
    var pvCats = $('[data-sf-preview-cats]');
    var pvRating = $('[data-sf-preview-rating]');

    var cmpPct = $('[data-sf-completion-pct]');
    var cmpCount = $('[data-sf-completion-count]');
    var cmpBar = $('[data-sf-completion-bar]');
    var checklist = $$('[data-sf-checklist] [data-sf-check]');

    /* ============ State ============ */
    var state = {
        type: 'manufacturer',
        categories: [],
        tags: []
    };

    var TYPE_LABELS = {
        manufacturer: 'Manufacturer',
        distributor: 'Distributor',
        service: 'Service provider',
        individual: 'Individual'
    };

    /* ============ Supplier type switcher ============ */
    function applyType(type) {
        state.type = type;
        $$('.sup-type', typeGroup).forEach(function (label) {
            var input = label.querySelector('input[type="radio"]');
            label.classList.toggle('is-active', input && input.value === type);
        });
        updatePreview();
        updateCompletion();
    }

    if (typeGroup) {
        typeGroup.addEventListener('click', function (e) {
            var label = e.target.closest('.sup-type');
            if (!label) return;
            var input = label.querySelector('input[type="radio"]');
            if (!input) return;
            if (!input.checked) input.checked = true;
            applyType(input.value);
        });
        typeGroup.addEventListener('change', function (e) {
            if (e.target.matches('input[type="radio"]')) applyType(e.target.value);
        });
    }

    /* ============ Category pills ============ */
    function toggleCategory(cat) {
        var idx = state.categories.indexOf(cat);
        if (idx >= 0) state.categories.splice(idx, 1);
        else state.categories.push(cat);

        $$('.sup-cat-toggle', catGrid).forEach(function (btn) {
            btn.classList.toggle('is-active', state.categories.indexOf(btn.dataset.sfCat) !== -1);
        });

        if (catCount) {
            var n = state.categories.length;
            catCount.textContent = n + ' selected · ' + (n === 0 ? 'pick at least one' : n + ' categor' + (n === 1 ? 'y' : 'ies'));
        }

        updatePreview();
        updateCompletion();
    }

    if (catGrid) {
        catGrid.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-sf-cat]');
            if (!btn) return;
            toggleCategory(btn.dataset.sfCat);
        });
    }

    /* ============ Tags ============ */
    function renderTags() {
        if (!tagsWrap || !tagsInput) return;
        $$('.ac-tag', tagsWrap).forEach(function (el) { el.remove(); });

        state.tags.forEach(function (tag, idx) {
            var chip = document.createElement('span');
            chip.className = 'ac-tag';
            chip.innerHTML =
                '<span>' + esc(tag) + '</span>' +
                '<button type="button" aria-label="Remove tag" data-sf-tag-remove="' + idx + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
                '</button>';
            tagsWrap.insertBefore(chip, tagsInput);
        });

        if (tagSuggest) {
            $$('.ac-tag-suggestion', tagSuggest).forEach(function (btn) {
                btn.disabled = state.tags.indexOf(btn.dataset.sfTagSuggest) !== -1;
            });
        }
    }

    function addTag(v) {
        v = String(v || '').trim();
        if (!v) return;
        if (state.tags.indexOf(v) !== -1) return;
        if (v.length > 32) v = v.slice(0, 32);
        state.tags.push(v);
        renderTags();
    }

    if (tagsInput) {
        tagsInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
                e.preventDefault();
                addTag(tagsInput.value.replace(/[,;]$/, ''));
                tagsInput.value = '';
                return;
            }
            if (e.key === 'Backspace' && tagsInput.value === '' && state.tags.length) {
                state.tags.pop();
                renderTags();
            }
        });

        if (tagsWrap) {
            tagsWrap.addEventListener('click', function (e) {
                var btn = e.target.closest('[data-sf-tag-remove]');
                if (btn) {
                    var idx = Number(btn.dataset.sfTagRemove);
                    if (idx >= 0 && idx < state.tags.length) {
                        state.tags.splice(idx, 1);
                        renderTags();
                    }
                    return;
                }
                if (e.target === tagsWrap) tagsInput.focus();
            });
        }
    }

    if (tagSuggest) {
        tagSuggest.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-sf-tag-suggest]');
            if (!btn) return;
            addTag(btn.dataset.sfTagSuggest);
        });
    }

    /* ============ Preview ============ */
    function updatePreview() {
        var name = (fName && fName.value.trim()) || 'New supplier';
        if (pvAvatar) pvAvatar.textContent = initialsOf(name);
        if (pvName) pvName.textContent = name;
        if (pvEmail) pvEmail.textContent = (fEmail && fEmail.value.trim()) || '—';
        if (pvType) pvType.textContent = TYPE_LABELS[state.type];
        if (pvCountry) pvCountry.textContent = fCountry ? fCountry.value : '—';

        var cur = fCurrency ? fCurrency.value : 'USD';
        if (pvCurrency) pvCurrency.textContent = cur;

        var terms = fTerms ? fTerms.value : '30';
        if (pvTerms) pvTerms.textContent = terms === '0' ? 'Due on receipt' : 'Net ' + terms;

        if (pvLead) pvLead.textContent = (fLead && fLead.value) ? fLead.value + ' days' : '—';
        if (pvCats) pvCats.textContent = String(state.categories.length);
        if (pvRating) {
            var r = fRating ? Number(fRating.value) : 4;
            pvRating.textContent = r.toFixed(1) + '★';
        }
    }

    ['sf-name', 'sf-email'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', updatePreview);
    });
    [fCountry, fCurrency, fTerms, fLead, fRating].forEach(function (el) {
        if (el) el.addEventListener('change', updatePreview);
        if (el) el.addEventListener('input', updatePreview);
    });

    /* ============ Completion ============ */
    function computeCompletion() {
        return {
            type: true,
            name: Boolean(fName && fName.value.trim()),
            email: Boolean(fEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.value.trim())),
            category: state.categories.length > 0,
            commercial: Boolean(fCurrency && fTerms),
            lead: Boolean(fLead && fLead.value)
        };
    }

    function updateCompletion() {
        var checks = computeCompletion();
        var total = Object.keys(checks).length;
        var done = Object.keys(checks).filter(function (k) { return checks[k]; }).length;
        var pct = Math.round(done / total * 100);

        if (cmpPct) cmpPct.textContent = pct + '%';
        if (cmpCount) cmpCount.textContent = done + ' / ' + total;
        if (cmpBar) cmpBar.style.width = pct + '%';

        checklist.forEach(function (li) {
            li.classList.toggle('is-done', Boolean(checks[li.dataset.sfCheck]));
        });
    }

    form.addEventListener('input', updateCompletion);
    form.addEventListener('change', updateCompletion);

    /* ============ Validation ============ */
    function clearErrors() {
        if (errBanner) errBanner.hidden = true;
        $$('[data-sf-error-for]').forEach(function (el) { el.hidden = true; });
        $$('[data-sf-required]').forEach(function (el) { el.classList.remove('is-invalid'); });
    }

    function showErrorFor(fieldId, message) {
        var input = document.getElementById(fieldId);
        if (input) input.classList.add('is-invalid');
        var msg = $('[data-sf-error-for="' + fieldId + '"]');
        if (msg) {
            if (message) msg.lastChild.textContent = ' ' + message;
            msg.hidden = false;
        }
    }

    function validate() {
        clearErrors();
        var errors = [];

        if (!fName.value.trim()) {
            showErrorFor('sf-name', 'Supplier name is required.');
            errors.push('Supplier name');
        }

        if (!fEmail.value.trim()) {
            showErrorFor('sf-email', 'Email is required.');
            errors.push('Email');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.value.trim())) {
            showErrorFor('sf-email', 'Enter a valid email address.');
            errors.push('Email format');
        }

        if (state.categories.length === 0) {
            errors.push('At least one category');
        }

        if (errors.length) {
            if (errBanner && errList) {
                errBanner.hidden = false;
                errList.textContent = errors.join(', ') + '.';
            }
            var first = document.querySelector('.is-invalid');
            if (first) {
                first.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(function () { first.focus({ preventScroll: true }); }, 300);
            } else {
                errBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return false;
        }
        return true;
    }

    function submitForm() {
        if (!validate()) return;

        var name = fName.value.trim();
        var summary =
            'Creating supplier:\n\n' +
            'Type: ' + TYPE_LABELS[state.type] + '\n' +
            'Name: ' + name + '\n' +
            'Email: ' + fEmail.value.trim() + '\n' +
            'Country: ' + fCountry.value + '\n' +
            'Categories: ' + state.categories.length + '\n' +
            'Currency: ' + fCurrency.value + '\n' +
            'Terms: ' + (fTerms.value === '0' ? 'Due on receipt' : 'Net ' + fTerms.value) + '\n' +
            'Lead time: ' + fLead.value + ' days\n' +
            'Rating: ' + fRating.value + ' stars\n' +
            (state.tags.length ? 'Tags: ' + state.tags.join(', ') + '\n' : '');

        if (window.confirm(summary + '\n\nProceed?')) {
            window.location.href = 'suppliers.html';
        }
    }

    $$('[data-sf-submit]').forEach(function (btn) {
        btn.addEventListener('click', submitForm);
    });

    form.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            submitForm();
        }
    });

    /* ============ Draft ============ */
    var draftBtn = $('[data-sf-save-draft]');
    if (draftBtn) draftBtn.addEventListener('click', function () {
        try {
            localStorage.setItem('nexus-supplier-draft', JSON.stringify({
                type: state.type,
                name: fName.value,
                email: fEmail.value,
                categories: state.categories.slice(),
                tags: state.tags.slice()
            }));
            if (window.NexusUI) {
                window.NexusUI.toast('Draft saved locally. It will be restored next time you open this page.', 'success', 'Draft saved');
            }
        } catch (e) { }
    });

    (function restoreDraft() {
        try {
            var raw = localStorage.getItem('nexus-supplier-draft');
            if (!raw) return;
            var d = JSON.parse(raw);
            if (!d) return;
            if (d.type && d.type !== 'manufacturer') {
                var input = document.querySelector('.sup-type input[value="' + d.type + '"]');
                if (input) { input.checked = true; applyType(d.type); }
            }
            if (d.name && fName) fName.value = d.name;
            if (d.email && fEmail) fEmail.value = d.email;
            if (Array.isArray(d.categories)) {
                state.categories = d.categories.slice();
                $$('.sup-cat-toggle', catGrid).forEach(function (btn) {
                    btn.classList.toggle('is-active', state.categories.indexOf(btn.dataset.sfCat) !== -1);
                });
                if (catCount) catCount.textContent = state.categories.length + ' selected';
            }
            if (Array.isArray(d.tags)) { state.tags = d.tags; renderTags(); }
        } catch (e) { }
    })();

    /* ============ Reset ============ */
    var resetBtn = $('[data-sf-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
        if (!window.confirm('Reset the form? All unsaved changes will be lost.')) return;
        form.reset();
        state.categories = [];
        state.tags = [];
        $$('.sup-cat-toggle', catGrid).forEach(function (b) { b.classList.remove('is-active'); });
        if (catCount) catCount.textContent = '0 selected · pick at least one';
        renderTags();
        clearErrors();
        applyType('manufacturer');
        try { localStorage.removeItem('nexus-supplier-draft'); } catch (e) { }
        updatePreview();
        updateCompletion();
    });

    /* ============ Boot ============ */
    applyType(state.type);
    renderTags();
    updatePreview();
    updateCompletion();
})();
