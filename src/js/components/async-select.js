(function () {
    'use strict';

    /* =========================================================
       Async select — lightweight Select2-style combobox
       • debounced search
       • async data source (swap `fetchOptions` for a real fetch)
       • arrow-key navigation, Enter to select, Escape to close
       ========================================================= */

    // -------- Simulated remote endpoint --------
    // Replace the body of fetchOptions() with:
    //   return fetch('/api/users?q=' + encodeURIComponent(query), { signal })
    //     .then(r => r.json());
    // Keep the array shape: [{ id, label, sublabel, initials }]
    var REMOTE = [
        { id: 'u1', label: 'Ayesha Rahim', sublabel: 'Operations Manager', initials: 'AR' },
        { id: 'u2', label: 'Marcus Chen', sublabel: 'Sales Lead', initials: 'MC' },
        { id: 'u3', label: 'Priya Nair', sublabel: 'Procurement', initials: 'PN' },
        { id: 'u4', label: 'Tomas Weber', sublabel: 'Warehouse Supervisor', initials: 'TW' },
        { id: 'u5', label: 'Lena Okafor', sublabel: 'Finance Analyst', initials: 'LO' },
        { id: 'u6', label: 'Diego Alvarez', sublabel: 'Logistics', initials: 'DA' },
        { id: 'u7', label: 'Hana Sato', sublabel: 'Quality Assurance', initials: 'HS' },
        { id: 'u8', label: 'Omar Haddad', sublabel: 'Field Engineer', initials: 'OH' },
        { id: 'u9', label: 'Sofia Rossi', sublabel: 'Customer Success', initials: 'SR' },
        { id: 'u10', label: 'Noah Bergman', sublabel: 'Compliance', initials: 'NB' },
        { id: 'u11', label: 'Mei Lin', sublabel: 'Data Analytics', initials: 'ML' },
        { id: 'u12', label: 'Jordan Blake', sublabel: 'Facilities', initials: 'JB' }
    ];

    function fetchOptions(query, signal) {
        return new Promise(function (resolve, reject) {
            var delay = 220 + Math.random() * 180; // simulate variable latency
            var timer = setTimeout(function () {
                var q = query.trim().toLowerCase();
                var results;
                if (!q) {
                    results = REMOTE.slice(0, 6);
                } else {
                    results = REMOTE.filter(function (o) {
                        return o.label.toLowerCase().indexOf(q) !== -1 ||
                            o.sublabel.toLowerCase().indexOf(q) !== -1;
                    }).slice(0, 8);
                }
                resolve(results);
            }, delay);

            signal.addEventListener('abort', function () {
                clearTimeout(timer);
                var err = new Error('aborted');
                err.name = 'AbortError';
                reject(err);
            });
        });
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function AsyncSelect(root) {
        this.root = root;
        this.trigger = root.querySelector('.async-select-trigger');
        this.valueEl = root.querySelector('.async-select-value');
        this.clearBtn = root.querySelector('.async-select-clear');
        this.searchInput = root.querySelector('.async-select-search input');
        this.listEl = root.querySelector('.async-select-options');
        this.statusEl = root.querySelector('.async-select-status');
        this.hiddenInput = root.querySelector('input[type="hidden"]');

        this.placeholder = root.dataset.placeholder || 'Select…';
        this.selected = null;
        this.options = [];
        this.highlightIndex = -1;
        this.abortController = null;
        this.debounceTimer = null;
        this.isOpen = false;

        this.bind();
    }

    AsyncSelect.prototype.bind = function () {
        var self = this;

        this.trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            self.isOpen ? self.close() : self.open();
        });

        this.trigger.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                if (!self.isOpen) {
                    e.preventDefault();
                    self.open();
                }
            }
        });

        this.clearBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            self.select(null);
        });

        this.searchInput.addEventListener('input', function () {
            clearTimeout(self.debounceTimer);
            self.debounceTimer = setTimeout(function () {
                self.load(self.searchInput.value);
            }, 180);
        });

        this.searchInput.addEventListener('keydown', function (e) {
            self.onSearchKeydown(e);
        });

        this.listEl.addEventListener('click', function (e) {
            var li = e.target.closest('.async-select-option');
            if (!li) return;
            var opt = self.options.find(function (o) { return o.id === li.dataset.id; });
            self.select(opt || null);
        });

        this.listEl.addEventListener('mousemove', function (e) {
            var li = e.target.closest('.async-select-option');
            if (!li) return;
            var i = Number(li.dataset.index);
            if (i !== self.highlightIndex) self.setHighlight(i);
        });

        // Close on outside click
        document.addEventListener('click', function (e) {
            if (self.isOpen && !self.root.contains(e.target)) self.close();
        });

        // Escape closes without bubbling to other handlers
        this.root.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && self.isOpen) {
                e.stopPropagation();
                self.close();
                self.trigger.focus({ preventScroll: true });
            }
        });
    };

    AsyncSelect.prototype.open = function () {
        this.isOpen = true;
        this.root.classList.add('is-open');
        this.trigger.setAttribute('aria-expanded', 'true');
        this.load(this.searchInput.value);
        var self = this;
        requestAnimationFrame(function () {
            self.searchInput.focus({ preventScroll: true });
        });
    };

    AsyncSelect.prototype.close = function () {
        this.isOpen = false;
        this.root.classList.remove('is-open');
        this.trigger.setAttribute('aria-expanded', 'false');
        this.searchInput.value = '';
        this.highlightIndex = -1;
    };

    AsyncSelect.prototype.load = function (query) {
        var self = this;
        if (this.abortController) this.abortController.abort();
        this.abortController = new AbortController();

        this.statusEl.hidden = false;
        this.statusEl.innerHTML = '<span class="async-select-spinner"></span>Loading…';
        this.listEl.innerHTML = '';

        fetchOptions(query, this.abortController.signal)
            .then(function (results) {
                self.options = results;
                self.renderOptions();
            })
            .catch(function (err) {
                if (err && err.name === 'AbortError') return;
                self.statusEl.hidden = false;
                self.statusEl.textContent = 'Could not load results.';
            });
    };

    AsyncSelect.prototype.renderOptions = function () {
        this.listEl.innerHTML = '';

        if (this.options.length === 0) {
            this.statusEl.hidden = false;
            this.statusEl.textContent = 'No matches found.';
            this.highlightIndex = -1;
            return;
        }

        this.statusEl.hidden = true;

        var self = this;
        this.options.forEach(function (opt, i) {
            var li = document.createElement('li');
            li.className = 'async-select-option';
            li.dataset.id = opt.id;
            li.dataset.index = i;
            li.setAttribute('role', 'option');

            if (self.selected && self.selected.id === opt.id) {
                li.classList.add('is-selected');
                li.setAttribute('aria-selected', 'true');
            }

            li.innerHTML =
                '<span class="async-select-option-avatar">' + escapeHtml(opt.initials) + '</span>' +
                '<span class="async-select-option-label">' + escapeHtml(opt.label) + '</span>' +
                (opt.sublabel ? '<span class="async-select-option-meta">' + escapeHtml(opt.sublabel) + '</span>' : '');

            self.listEl.appendChild(li);
        });

        this.setHighlight(0);
    };

    AsyncSelect.prototype.setHighlight = function (i) {
        this.highlightIndex = i;
        var children = this.listEl.children;
        for (var k = 0; k < children.length; k++) {
            children[k].classList.toggle('is-highlighted', k === i);
        }
        var active = children[i];
        if (active && active.scrollIntoView) {
            active.scrollIntoView({ block: 'nearest' });
        }
    };

    AsyncSelect.prototype.onSearchKeydown = function (e) {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.setHighlight(Math.min(this.highlightIndex + 1, this.options.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            this.setHighlight(Math.max(this.highlightIndex - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            var opt = this.options[this.highlightIndex];
            if (opt) this.select(opt);
        } else if (e.key === 'Tab') {
            this.close();
        }
    };

    AsyncSelect.prototype.select = function (opt) {
        if (!opt) {
            this.selected = null;
            this.valueEl.textContent = this.placeholder;
            this.valueEl.classList.add('is-placeholder');
            this.root.classList.remove('has-value');
            if (this.hiddenInput) {
                this.hiddenInput.value = '';
                this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
            this.close();
            return;
        }

        this.selected = opt;
        this.valueEl.textContent = opt.label;
        this.valueEl.classList.remove('is-placeholder');
        this.root.classList.add('has-value');
        if (this.hiddenInput) {
            this.hiddenInput.value = opt.id;
            this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
        this.close();
        this.trigger.focus({ preventScroll: true });
    };

    document.querySelectorAll('[data-async-select]').forEach(function (el) {
        new AsyncSelect(el);
    });
})();
