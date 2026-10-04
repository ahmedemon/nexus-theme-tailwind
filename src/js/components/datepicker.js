/* ====================================================================
   [4/4] datepicker.js
   Datepicker component: single + range, keyboard nav (globals: DatePicker, pad2, startOfDay, ...)
   ==================================================================== */

/* =========================================================
   Datepicker
   • Single + range modes
   • Input-field trigger (readonly text input)
   • Keyboard nav: arrows, Enter, Escape, Page Up/Down
   • Month / year jump views
   ========================================================= */

var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var WEEKDAYS_SUN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
var WEEKDAYS_MON = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function pad2(n) { return n < 10 ? '0' + n : String(n); }

function startOfDay(d) {
    var x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
}

function sameDay(a, b) {
    if (!a || !b) return false;
    return a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();
}

function addDays(d, n) {
    var x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
}

function toISO(d) {
    if (!d) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function parseISO(s) {
    if (!s) return null;
    var parts = String(s).split('-');
    if (parts.length !== 3) return null;
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function formatHuman(d, fmt) {
    if (!d) return '';
    var day = d.getDate();
    var mon = d.getMonth();
    var yr = d.getFullYear();
    return fmt
        .replace(/yyyy/g, yr)
        .replace(/yy/g, String(yr).slice(-2))
        .replace(/MMMM/g, MONTHS_LONG[mon])
        .replace(/MMM/g, MONTHS_SHORT[mon])
        .replace(/MM/g, pad2(mon + 1))
        .replace(/M/g, mon + 1)
        .replace(/dd/g, pad2(day))
        .replace(/d/g, day);
}

function DatePicker(root) {
    this.root = root;

    /* New input-based structure */
    this.field = root.querySelector('.datepicker-field');
    this.input = root.querySelector('.datepicker-input');
    this.clearBtn = root.querySelector('.datepicker-clear');

    /* Panel + inner elements (unchanged) */
    this.panel = root.querySelector('.datepicker-panel');
    this.titleBtn = root.querySelector('[data-dp-title]');
    this.weekdaysEl = root.querySelector('.dp-weekdays');
    this.gridEl = root.querySelector('.dp-grid');
    this.monthsEl = root.querySelector('.dp-months');
    this.yearsEl = root.querySelector('.dp-years');
    this.viewDays = root.querySelector('.dp-view-days');
    this.viewMonths = root.querySelector('.dp-view-months');
    this.viewYears = root.querySelector('.dp-view-years');
    this.prevBtn = root.querySelector('[data-dp-prev]');
    this.nextBtn = root.querySelector('[data-dp-next]');
    this.todayBtn = root.querySelector('[data-dp-today]');
    this.clearFoot = root.querySelector('[data-dp-clear]');
    this.hiddenInput = root.querySelector('input[type="hidden"]');

    this.mode = root.dataset.mode || 'single';
    this.placeholder = root.dataset.placeholder || 'Pick a date…';
    this.format = root.dataset.format || 'MMM d, yyyy';
    this.weekStart = Number(root.dataset.weekStart || 0);

    this.selected = null;
    this.rangeStart = null;
    this.rangeEnd = null;
    this.hoverDate = null;

    var today = startOfDay(new Date());
    this.viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
    this.focused = new Date(today);

    this.isOpen = false;
    this._suppressOpen = false;   // prevents focus() from re-opening after select/clear
    this.view = 'days';  // 'days' | 'months' | 'years'

    this.bind();
}

DatePicker.prototype.bind = function () {
    var self = this;

    /* -------- Open on focus / click of the input -------- */
    this.input.addEventListener('focus', function () {
        if (!self.isOpen) self.open();
    });

    this.input.addEventListener('click', function () {
        if (!self.isOpen) self.open();
    });

    /* -------- Keyboard on the input -------- */
    this.input.addEventListener('keydown', function (e) {
        if (self.isOpen) {
            self.onKeydown(e);
        } else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            self.open();
        }
    });

    /* -------- Panel navigation -------- */
    this.prevBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.shiftMonth(-1);
    });

    this.nextBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.shiftMonth(1);
    });

    this.titleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.setView(self.view === 'days' ? 'months' : 'days');
    });

    this.todayBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.selectDate(startOfDay(new Date()));
    });

    this.clearFoot.addEventListener('click', function (e) {
        e.stopPropagation();
        self.clear();
        self.refocusInput();
    });

    /* -------- Clear button (inside the field) -------- */
    this.clearBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        self.clear();
        self.refocusInput();
    });

    /* -------- Hover preview for range -------- */
    this.gridEl.addEventListener('mouseover', function (e) {
        var cell = e.target.closest('.dp-day');
        if (!cell || self.mode !== 'range') return;
        if (!self.rangeStart || self.rangeEnd) return;
        var d = parseISO(cell.dataset.iso);
        if (d && !sameDay(d, self.hoverDate)) {
            self.hoverDate = d;
            self.render();
        }
    });

    /* -------- Day click -------- */
    this.gridEl.addEventListener('click', function (e) {
        var cell = e.target.closest('.dp-day');
        if (!cell || cell.disabled) return;
        var d = parseISO(cell.dataset.iso);
        if (d) self.selectDate(d);
    });

    /* -------- Month / year pickers -------- */
    this.monthsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.dp-month');
        if (!btn) return;
        self.viewDate.setMonth(Number(btn.dataset.month));
        self.focused = new Date(self.viewDate);
        self.setView('days');
    });

    this.yearsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.dp-year');
        if (!btn) return;
        self.viewDate.setFullYear(Number(btn.dataset.year));
        self.focused = new Date(self.viewDate);
        self.setView('months');
    });

    /* -------- Outside click closes -------- */
    document.addEventListener('click', function (e) {
        if (self.isOpen && !self.root.contains(e.target)) self.close();
    });

    /* -------- Sync initial value (empty by default) -------- */
    this.updateTriggerValue();
};

/* =========================================================
   Open / close
   ========================================================= */

DatePicker.prototype.open = function () {
    if (this._suppressOpen) return;
    if (this.isOpen) return;

    this.isOpen = true;
    this.root.classList.add('is-open');
    this.input.setAttribute('aria-expanded', 'true');
    this.setView('days');

    /* Align panel to the right if it would overflow the viewport */
    this.panel.classList.remove('align-right');
    var rect = this.field.getBoundingClientRect();
    var panelW = 280;
    if (rect.left + panelW > window.innerWidth - 12) {
        this.panel.classList.add('align-right');
    }

    /* Centre the calendar on the current selection (or today) */
    var anchor = this.mode === 'range'
        ? (this.rangeStart || this.focused)
        : (this.selected || this.focused);
    if (anchor) {
        this.viewDate = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
        this.focused = startOfDay(anchor);
    }

    this.render();
    /* NOTE: focus deliberately stays on the input */
};

DatePicker.prototype.close = function () {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.remove('is-open');
    this.input.setAttribute('aria-expanded', 'false');
};

/* Refocus the input after an action without re-opening the panel */
DatePicker.prototype.refocusInput = function () {
    var self = this;
    this._suppressOpen = true;
    this.input.focus({ preventScroll: true });
    Promise.resolve().then(function () { self._suppressOpen = false; });
};

/* =========================================================
   Views
   ========================================================= */

DatePicker.prototype.setView = function (view) {
    this.view = view;
    this.viewDays.classList.toggle('is-active', view === 'days');
    this.viewMonths.classList.toggle('is-active', view === 'months');
    this.viewYears.classList.toggle('is-active', view === 'years');
    this.render();
};

DatePicker.prototype.shiftMonth = function (delta) {
    this.viewDate.setMonth(this.viewDate.getMonth() + delta);
    this.render();
};

/* =========================================================
   Selection
   ========================================================= */

DatePicker.prototype.selectDate = function (date) {
    if (this.mode === 'range') {
        if (!this.rangeStart || this.rangeEnd) {
            this.rangeStart = date;
            this.rangeEnd = null;
            this.hoverDate = null;
        } else {
            if (date < this.rangeStart) {
                this.rangeEnd = this.rangeStart;
                this.rangeStart = date;
            } else {
                this.rangeEnd = date;
            }
            this.hoverDate = null;
        }
        this.updateTriggerValue();
        this.render();
        if (this.rangeEnd) {
            this.close();
            this.refocusInput();
        }
    } else {
        this.selected = date;
        this.focused = startOfDay(date);
        this.updateTriggerValue();
        this.render();
        this.close();
        this.refocusInput();
    }
};

DatePicker.prototype.clear = function () {
    this.selected = null;
    this.rangeStart = null;
    this.rangeEnd = null;
    this.hoverDate = null;
    this.updateTriggerValue();
    this.render();
    this.close();
};

/* =========================================================
   Value sync (input.value + hidden ISO)
   ========================================================= */

DatePicker.prototype.updateTriggerValue = function () {
    var text = '';
    var iso = '';

    if (this.mode === 'range') {
        if (this.rangeStart && this.rangeEnd) {
            text = formatHuman(this.rangeStart, this.format) + ' – ' +
                formatHuman(this.rangeEnd, this.format);
            iso = toISO(this.rangeStart) + '/' + toISO(this.rangeEnd);
        } else if (this.rangeStart) {
            text = formatHuman(this.rangeStart, this.format) + ' – …';
            iso = toISO(this.rangeStart);
        }
    } else {
        text = this.selected ? formatHuman(this.selected, this.format) : '';
        iso = toISO(this.selected);
    }

    /* Write into the visible input (placeholder shows when empty) */
    this.input.value = text;
    this.root.classList.toggle('has-value', Boolean(iso));

    /* Hidden input that forms read */
    if (this.hiddenInput) {
        this.hiddenInput.value = iso;
        this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
};

/* =========================================================
   Rendering
   ========================================================= */

DatePicker.prototype.render = function () {
    if (this.view === 'days') {
        this.renderDays();
    } else if (this.view === 'months') {
        this.renderMonths();
    } else {
        this.renderYears();
    }
};

DatePicker.prototype.renderMonths = function () {
    this.titleBtn.textContent = String(this.viewDate.getFullYear());
    this.monthsEl.innerHTML = '';
    var current = this.viewDate.getMonth();
    for (var m = 0; m < 12; m++) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-month' + (m === current ? ' is-current' : '');
        btn.dataset.month = m;
        btn.textContent = MONTHS_SHORT[m];
        this.monthsEl.appendChild(btn);
    }
};

DatePicker.prototype.renderYears = function () {
    var yr = this.viewDate.getFullYear();
    var start = yr - 6;
    this.titleBtn.textContent = start + ' – ' + (start + 11);
    this.yearsEl.innerHTML = '';
    for (var i = 0; i < 12; i++) {
        var y = start + i;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-year' + (y === yr ? ' is-current' : '');
        btn.dataset.year = y;
        btn.textContent = y;
        this.yearsEl.appendChild(btn);
    }
};

DatePicker.prototype.renderDays = function () {
    var year = this.viewDate.getFullYear();
    var month = this.viewDate.getMonth();

    this.titleBtn.textContent = MONTHS_LONG[month] + ' ' + year;

    /* Weekday header */
    var labels = this.weekStart === 1 ? WEEKDAYS_MON : WEEKDAYS_SUN;
    this.weekdaysEl.innerHTML = '';
    labels.forEach(function (lbl) {
        var span = document.createElement('span');
        span.className = 'dp-weekday';
        span.textContent = lbl;
        this.weekdaysEl.appendChild(span);
    }, this);

    /* Grid */
    var first = new Date(year, month, 1);
    var offset = (first.getDay() - this.weekStart + 7) % 7;
    var start = addDays(first, -offset);
    var today = startOfDay(new Date());

    /* Normalize range for comparison */
    var rStart = this.rangeStart;
    var rEnd = this.rangeEnd;
    if (this.mode === 'range' && rStart && !rEnd && this.hoverDate) {
        if (this.hoverDate < rStart) {
            rStart = this.hoverDate;
            rEnd = this.rangeStart;
        } else {
            rEnd = this.hoverDate;
        }
    }

    this.gridEl.innerHTML = '';

    for (var i = 0; i < 42; i++) {
        var d = addDays(start, i);
        var iso = toISO(d);
        var isOutside = d.getMonth() !== month;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-day';
        btn.dataset.iso = iso;
        btn.textContent = d.getDate();
        btn.setAttribute('role', 'gridcell');
        btn.tabIndex = -1;   /* prevent tab focus stealing */

        if (isOutside) btn.classList.add('is-outside');
        if (sameDay(d, today)) btn.classList.add('is-today');

        if (this.mode === 'range') {
            if (rStart && rEnd) {
                if (sameDay(d, rStart) && sameDay(d, rEnd)) {
                    btn.classList.add('is-selected', 'is-range-start', 'is-range-end');
                } else if (sameDay(d, rStart)) {
                    btn.classList.add('is-selected', 'is-range-start');
                } else if (sameDay(d, rEnd)) {
                    btn.classList.add('is-selected', 'is-range-end');
                } else if (d > rStart && d < rEnd) {
                    btn.classList.add('is-range-mid');
                }
            } else if (rStart && sameDay(d, rStart)) {
                btn.classList.add('is-selected', 'is-range-start');
            }
        } else {
            if (sameDay(d, this.selected)) btn.classList.add('is-selected');
        }

        this.gridEl.appendChild(btn);
    }
};

/* =========================================================
   Keyboard handling (input has focus)
   ========================================================= */

DatePicker.prototype.onKeydown = function (e) {
    if (this.view !== 'days') {
        if (e.key === 'Escape') {
            e.preventDefault();
            this.setView('days');
        }
        return;
    }

    var delta = 0;
    var handled = true;

    switch (e.key) {
        case 'ArrowLeft': delta = -1; break;
        case 'ArrowRight': delta = 1; break;
        case 'ArrowUp': delta = -7; break;
        case 'ArrowDown': delta = 7; break;

        case 'PageUp':
            e.preventDefault();
            this.shiftMonth(e.shiftKey ? -12 : -1);
            return;

        case 'PageDown':
            e.preventDefault();
            this.shiftMonth(e.shiftKey ? 12 : 1);
            return;

        case 'Home':
            e.preventDefault();
            this.focused = new Date(this.focused.getFullYear(), this.focused.getMonth(), 1);
            this.ensureInView();
            this.render();
            return;

        case 'End':
            e.preventDefault();
            var last = new Date(this.focused.getFullYear(), this.focused.getMonth() + 1, 0);
            this.focused = last;
            this.ensureInView();
            this.render();
            return;

        case 'Enter':
        case ' ':
            e.preventDefault();
            this.selectDate(startOfDay(this.focused));
            return;

        case 'Escape':
            e.preventDefault();
            this.close();
            /* focus already on the input — nothing more to do */
            return;

        case 'Tab':
            this.close();
            return;

        default:
            handled = false;
    }

    if (handled && delta !== 0) {
        e.preventDefault();
        this.focused = addDays(this.focused, delta);
        this.ensureInView();
        this.render();
    }
};

DatePicker.prototype.ensureInView = function () {
    if (this.focused.getMonth() !== this.viewDate.getMonth() ||
        this.focused.getFullYear() !== this.viewDate.getFullYear()) {
        this.viewDate = new Date(this.focused.getFullYear(), this.focused.getMonth(), 1);
    }
};

/* =========================================================
   Boot
   ========================================================= */

document.querySelectorAll('[data-datepicker]').forEach(function (el) {
    new DatePicker(el);
});
