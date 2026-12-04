(function () {
    'use strict';

    var form = document.querySelector('[data-ac-form]');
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
            .split(/\s+/)
            .map(function (w) { return w[0]; })
            .filter(Boolean)
            .join('')
            .slice(0, 2)
            .toUpperCase() || '—';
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
    var errBanner = $('[data-ac-error-banner]');
    var errList = $('[data-ac-error-list]');
    var typeGroup = $('[data-ac-type-group]');
    var companyField = $('[data-ac-company-field]');
    var indivField = $('[data-ac-individual-field]');
    var shipSame = $('[data-ac-ship-same]');
    var shipFields = $('[data-ac-ship-fields]');
    var tagsWrap = $('[data-ac-tags]');
    var tagsInput = $('[data-ac-tags-input]');
    var tagSuggestEl = $('[data-ac-tag-suggestions]');

    var fCompany = document.getElementById('ac-company-name');
    var fFullName = document.getElementById('ac-full-name');
    var fEmail = document.getElementById('ac-email');
    var fStatus = document.getElementById('ac-status');
    var fCurrency = document.getElementById('ac-currency');
    var fTerms = document.getElementById('ac-terms');
    var fCredit = document.getElementById('ac-credit-limit');
    var fBalance = document.getElementById('ac-opening-balance');
    var fBillStreet = document.getElementById('ac-bill-street');
    var fBillCity = document.getElementById('ac-bill-city');
    var fBillPostal = document.getElementById('ac-bill-postal');
    var fBillRegion = document.getElementById('ac-bill-region');
    var fBillCountry = document.getElementById('ac-bill-country');

    /* Preview refs */
    var pvAvatar = $('[data-ac-preview-avatar]');
    var pvName = $('[data-ac-preview-name]');
    var pvEmail = $('[data-ac-preview-email]');
    var pvType = $('[data-ac-preview-type]');
    var pvStatus = $('[data-ac-preview-status]');
    var pvCurrency = $('[data-ac-preview-currency]');
    var pvTerms = $('[data-ac-preview-terms]');
    var pvCredit = $('[data-ac-preview-credit]');
    var pvBalance = $('[data-ac-preview-balance]');

    /* Completion refs */
    var cmpPct = $('[data-ac-completion-pct]');
    var cmpCount = $('[data-ac-completion-count]');
    var cmpBar = $('[data-ac-completion-bar]');
    var checklist = $$('[data-ac-checklist] [data-ac-check]');

    /* ============ State ============ */
    var state = {
        type: 'company',
        tags: []
    };

    /* ============ Customer type switcher ============ */
    function applyType(type) {
        state.type = type;

        $$('.ac-type', typeGroup).forEach(function (label) {
            var input = label.querySelector('input[type="radio"]');
            label.classList.toggle('is-active', input && input.value === type);
        });

        if (companyField) companyField.hidden = type !== 'company';
        if (indivField) indivField.hidden = type !== 'individual';

        /* Clear the field not in use so stale required checks don't fight */
        if (type === 'company') {
            if (fFullName) fFullName.value = '';
        } else {
            if (fCompany) fCompany.value = '';
        }

        updatePreview();
        updateCompletion();
    }

    if (typeGroup) {
        typeGroup.addEventListener('click', function (e) {
            var label = e.target.closest('.ac-type');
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

    /* ============ Same-as-billing toggle ============ */
    function syncShipFields() {
        if (!shipSame || !shipFields) return;
        shipFields.hidden = shipSame.checked;

        if (shipSame.checked) {
            /* Prefill ship fields from billing for visual consistency, but
               they stay hidden — the server would copy them at submit time. */
            var map = {
                'ac-ship-street': 'ac-bill-street',
                'ac-ship-city': 'ac-bill-city',
                'ac-ship-postal': 'ac-bill-postal',
                'ac-ship-region': 'ac-bill-region',
                'ac-ship-country': 'ac-bill-country'
            };
            Object.keys(map).forEach(function (shipId) {
                var bill = document.getElementById(map[shipId]);
                var ship = document.getElementById(shipId);
                if (bill && ship) ship.value = bill.value;
            });
        }
    }
    if (shipSame) {
        shipSame.addEventListener('change', syncShipFields);
        ['ac-bill-street', 'ac-bill-city', 'ac-bill-postal', 'ac-bill-region', 'ac-bill-country'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.addEventListener('input', syncShipFields);
            if (el) el.addEventListener('change', syncShipFields);
        });
        syncShipFields();
    }

    /* ============ Tags ============ */
    function renderTags() {
        if (!tagsWrap || !tagsInput) return;
        /* Remove existing chips */
        $$('.ac-tag', tagsWrap).forEach(function (el) { el.remove(); });

        state.tags.forEach(function (tag, idx) {
            var chip = document.createElement('span');
            chip.className = 'ac-tag';
            chip.innerHTML =
                '<span>' + esc(tag) + '</span>' +
                '<button type="button" aria-label="Remove tag" data-ac-tag-remove="' + idx + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
                '</button>';
            tagsWrap.insertBefore(chip, tagsInput);
        });

        /* Disable matching suggestions */
        if (tagSuggestEl) {
            $$('.ac-tag-suggestion', tagSuggestEl).forEach(function (btn) {
                btn.disabled = state.tags.indexOf(btn.dataset.acTagSuggest) !== -1;
            });
        }
    }

    function addTag(value) {
        var v = String(value || '').trim();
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

        /* Paste of comma-separated list */
        tagsInput.addEventListener('paste', function (e) {
            var text = (e.clipboardData && e.clipboardData.getData('text')) || '';
            if (!/[,;]/.test(text)) return;
            e.preventDefault();
            text.split(/[,;]+/).forEach(addTag);
        });

        /* Clicking the wrapper focuses the input */
        if (tagsWrap) {
            tagsWrap.addEventListener('click', function (e) {
                if (e.target === tagsWrap) tagsInput.focus();
            });
        }

        /* Removing a chip */
        tagsWrap.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-ac-tag-remove]');
            if (!btn) return;
            var idx = Number(btn.dataset.acTagRemove);
            if (idx >= 0 && idx < state.tags.length) {
                state.tags.splice(idx, 1);
                renderTags();
            }
        });
    }

    if (tagSuggestEl) {
        tagSuggestEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-ac-tag-suggest]');
            if (!btn) return;
            addTag(btn.dataset.acTagSuggest);
        });
    }

    /* ============ Preview ============ */
    function updatePreview() {
        var isCompany = state.type === 'company';
        var displayName =
            (isCompany ? (fCompany ? fCompany.value : '') : (fFullName ? fFullName.value : '')) ||
            (isCompany ? 'New company' : 'New customer');

        if (pvAvatar) pvAvatar.textContent = initialsOf(displayName);
        if (pvName) pvName.textContent = displayName;
        if (pvEmail) pvEmail.textContent = (fEmail && fEmail.value.trim()) || '—';

        if (pvType) pvType.textContent = isCompany ? 'Company' : 'Individual';
        if (pvStatus) pvStatus.textContent = fStatus ? fStatus.value : 'Active';

        var cur = fCurrency ? fCurrency.value : 'USD';
        if (pvCurrency) pvCurrency.textContent = cur;

        var termsLabel = 'Due on receipt';
        if (fTerms) {
            var t = fTerms.value;
            termsLabel = t === '0' ? 'Due on receipt' : 'Net ' + t;
        }
        if (pvTerms) pvTerms.textContent = termsLabel;

        var symbol = currencySymbol(cur);
        var credit = Number(fCredit && fCredit.value) || 0;
        var balance = Number(fBalance && fBalance.value) || 0;

        if (pvCredit) pvCredit.textContent = symbol + credit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (pvBalance) {
            var displayBal = money(balance);
            /* Re-symbolise to chosen currency (money uses $; fine for demo) */
            pvBalance.textContent = symbol + Math.abs(balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            if (balance < 0) pvBalance.textContent = '−' + pvBalance.textContent;
            pvBalance.style.color = balance < 0 ? '#e11d48' : '';
            if (balance >= 0) pvBalance.style.color = '';
            pvBalance.classList.toggle('is-negative', balance < 0);
        }

        /* Update currency symbol inside input adornments */
        $$('[data-ac-currency-symbol]').forEach(function (el) { el.textContent = symbol; });
    }

    ['ac-company-name', 'ac-full-name', 'ac-email'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', updatePreview);
    });
    [fStatus, fCurrency, fTerms].forEach(function (el) {
        if (el) el.addEventListener('change', updatePreview);
    });
    [fCredit, fBalance].forEach(function (el) {
        if (el) el.addEventListener('input', updatePreview);
    });

    /* ============ Completion ============ */
    function computeCompletion() {
        var isCompany = state.type === 'company';
        var checks = {
            type: true,
            name: Boolean(isCompany
                ? (fCompany && fCompany.value.trim())
                : (fFullName && fFullName.value.trim())),
            email: Boolean(fEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.value.trim())),
            address: Boolean(fBillStreet && fBillStreet.value.trim() &&
                fBillCity && fBillCity.value.trim() &&
                fBillCountry && fBillCountry.value),
            wallet: Boolean((fCredit && fCredit.value !== '') ||
                (fTerms && fTerms.value !== '') ||
                (fCurrency && fCurrency.value))
        };
        return checks;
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
            li.classList.toggle('is-done', Boolean(checks[li.dataset.acCheck]));
        });
    }

    form.addEventListener('input', updateCompletion);
    form.addEventListener('change', updateCompletion);

    /* ============ Validation + submit ============ */
    function clearErrors() {
        if (errBanner) errBanner.hidden = true;
        $$('[data-ac-error-for]').forEach(function (el) { el.hidden = true; });
        $$('[data-ac-required]').forEach(function (el) { el.classList.remove('is-invalid'); });
    }

    function showErrorFor(fieldId, message) {
        var input = document.getElementById(fieldId);
        if (input) input.classList.add('is-invalid');
        var msg = $('[data-ac-error-for="' + fieldId + '"]');
        if (msg) {
            if (message) msg.lastChild.textContent = ' ' + message;
            msg.hidden = false;
        }
    }

    function validate() {
        clearErrors();
        var errors = [];
        var isCompany = state.type === 'company';

        if (isCompany) {
            if (!fCompany.value.trim()) {
                showErrorFor('ac-company-name', 'Company name is required.');
                errors.push('Company name');
            }
        } else {
            if (!fFullName.value.trim()) {
                showErrorFor('ac-full-name', 'Full name is required.');
                errors.push('Full name');
            }
        }

        if (!fEmail.value.trim()) {
            showErrorFor('ac-email', 'Email is required.');
            errors.push('Email');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.value.trim())) {
            showErrorFor('ac-email', 'Enter a valid email address.');
            errors.push('Email format');
        }

        if (errors.length) {
            if (errBanner && errList) {
                errBanner.hidden = false;
                errList.textContent = errors.join(', ') + '.';
            }
            var firstInvalid = document.querySelector('.is-invalid');
            if (firstInvalid) {
                firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(function () { firstInvalid.focus({ preventScroll: true }); }, 300);
            }
            return false;
        }
        return true;
    }

    function submitForm() {
        if (!validate()) return;

        var isCompany = state.type === 'company';
        var name = isCompany ? fCompany.value.trim() : fFullName.value.trim();
        var summary =
            'Creating customer:\n\n' +
            'Type: ' + (isCompany ? 'Company' : 'Individual') + '\n' +
            'Name: ' + name + '\n' +
            'Email: ' + fEmail.value.trim() + '\n' +
            'Status: ' + fStatus.value + '\n' +
            'Currency: ' + fCurrency.value + '\n' +
            'Terms: ' + (fTerms.value === '0' ? 'Due on receipt' : 'Net ' + fTerms.value) + '\n' +
            'Credit limit: ' + money(fCredit.value) + '\n' +
            'Opening balance: ' + money(fBalance.value) + '\n' +
            (state.tags.length ? 'Tags: ' + state.tags.join(', ') + '\n' : '');

        if (window.confirm(summary + '\n\nProceed?')) {
            window.location.href = 'customers.html';
        }
    }

    $$('[data-ac-submit]').forEach(function (btn) {
        btn.addEventListener('click', submitForm);
    });

    /* Ctrl/Cmd+S to submit */
    form.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            submitForm();
        }
    });

    /* Draft save */
    var draftBtn = $('[data-ac-save-draft]');
    if (draftBtn) draftBtn.addEventListener('click', function () {
        try {
            var draft = {
                type: state.type,
                company: fCompany.value,
                fullName: fFullName.value,
                email: fEmail.value,
                tags: state.tags.slice()
            };
            localStorage.setItem('nexus-customer-draft', JSON.stringify(draft));
            if (window.NexusUI) {
                window.NexusUI.toast('Draft saved locally. It will be restored next time you open this page.', 'success', 'Draft saved');
            }
        } catch (e) {
            if (window.NexusUI) {
                window.NexusUI.toast('Could not save the draft in this browser.', 'danger', 'Draft not saved');
            }
        }
    });

    /* Restore draft on load */
    (function restoreDraft() {
        try {
            var raw = localStorage.getItem('nexus-customer-draft');
            if (!raw) return;
            var d = JSON.parse(raw);
            if (!d) return;
            if (d.type === 'individual') {
                var ind = document.querySelector('.ac-type input[value="individual"]');
                if (ind) { ind.checked = true; applyType('individual'); }
            }
            if (d.company && fCompany) fCompany.value = d.company;
            if (d.fullName && fFullName) fFullName.value = d.fullName;
            if (d.email && fEmail) fEmail.value = d.email;
            if (Array.isArray(d.tags)) { state.tags = d.tags; renderTags(); }
        } catch (e) { }
    })();

    /* Reset form */
    var resetBtn = $('[data-ac-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
        if (!window.confirm('Reset the form? All unsaved changes will be lost.')) return;
        form.reset();
        state.tags = [];
        renderTags();
        clearErrors();
        applyType('company');
        try { localStorage.removeItem('nexus-customer-draft'); } catch (e) { }
        syncShipFields();
        updatePreview();
        updateCompletion();
    });

    /* ============ Boot ============ */
    applyType(state.type);
    renderTags();
    updatePreview();
    updateCompletion();
    syncShipFields();
})();
