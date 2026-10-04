/* ====================================================================
   [2/4] calendar.js
   Calendar page (only runs when #calMonthGrid exists)
   ==================================================================== */

(function () {
    'use strict';

    /* Guard: run only on the calendar page */
    if (!document.getElementById('calMonthGrid')) return;

    /* =========================================================
       Constants
       ========================================================= */
    var CALENDARS = {
        work: { name: 'Work', color: '#30AFFF' },
        personal: { name: 'Personal', color: '#10b981' },
        meeting: { name: 'Meetings', color: '#a855f7' },
        holiday: { name: 'Holidays', color: '#f59e0b' },
        deadline: { name: 'Deadlines', color: '#f43f5e' }
    };
    var START_HOUR = 6;   // day/week view starts at 6 AM
    var END_HOUR = 22;  // ends at 10 PM
    var HOUR_PX = 56;  // 3.5rem, matches the CSS grid
    var DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var DOW_TINY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    /* =========================================================
       Helpers
       ========================================================= */
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function minutes(hhmm) { var p = hhmm.split(':'); return (+p[0]) * 60 + (+p[1]); }
    function fmtTime(hhmm) {
        var p = hhmm.split(':');
        var h = +p[0];
        var ampm = h >= 12 ? 'PM' : 'AM';
        var h12 = h % 12 || 12;
        return h12 + ':' + p[1] + ' ' + ampm;
    }
    function offset(d) {
        var x = new Date();
        x.setDate(x.getDate() + d);
        return x;
    }

    /* =========================================================
       Seed events (relative to today so they always appear)
       ========================================================= */
    var EVENTS = [
        { id: 1, title: 'Team standup', date: iso(offset(0)), start: '09:00', end: '09:30', cal: 'meeting', location: 'Zoom' },
        { id: 2, title: 'Design review', date: iso(offset(0)), start: '11:00', end: '12:00', cal: 'work', location: 'Meeting room A' },
        { id: 3, title: 'Lunch with Karim', date: iso(offset(0)), start: '13:00', end: '14:00', cal: 'personal', location: 'Cafe Arabica' },
        { id: 4, title: 'Sprint planning', date: iso(offset(0)), start: '15:00', end: '16:30', cal: 'meeting', location: 'Conference 2' },
        { id: 5, title: 'Invoice #1042 due', date: iso(offset(0)), start: '17:00', end: '17:30', cal: 'deadline' },

        { id: 6, title: 'Client call — Delta', date: iso(offset(1)), start: '10:00', end: '11:00', cal: 'meeting', location: 'Google Meet' },
        { id: 7, title: 'Gym', date: iso(offset(1)), start: '18:00', end: '19:00', cal: 'personal', location: 'Fitness First' },
        { id: 8, title: 'Deploy v4.2', date: iso(offset(1)), start: '20:00', end: '21:00', cal: 'work' },

        { id: 9, title: 'Quarterly review', date: iso(offset(2)), start: '09:30', end: '11:00', cal: 'meeting' },
        { id: 10, title: 'Supplier payment', date: iso(offset(2)), start: '12:00', end: '12:30', cal: 'deadline' },
        { id: 11, title: 'Doctor appointment', date: iso(offset(2)), start: '16:00', end: '17:00', cal: 'personal' },

        { id: 12, title: 'Roadmap workshop', date: iso(offset(3)), start: '10:00', end: '12:00', cal: 'work' },
        { id: 13, title: 'Holiday — no work', date: iso(offset(3)), start: '00:00', end: '23:59', cal: 'holiday' },

        { id: 14, title: 'All-hands', date: iso(offset(4)), start: '15:00', end: '16:00', cal: 'meeting' },
        { id: 15, title: 'Submit tax docs', date: iso(offset(4)), start: '17:00', end: '18:00', cal: 'deadline' },

        { id: 16, title: 'Weekend brunch', date: iso(offset(5)), start: '11:00', end: '13:00', cal: 'personal' },
        { id: 17, title: 'Family time', date: iso(offset(6)), start: '10:00', end: '16:00', cal: 'personal' },

        { id: 18, title: 'Investor update', date: iso(offset(-1)), start: '14:00', end: '15:30', cal: 'meeting' },
        { id: 19, title: 'Code review', date: iso(offset(-1)), start: '16:00', end: '17:00', cal: 'work' },

        { id: 20, title: 'Payroll run', date: iso(offset(-2)), start: '09:00', end: '10:00', cal: 'work' },
        { id: 21, title: 'Team offsite', date: iso(offset(8)), start: '09:00', end: '18:00', cal: 'work' },
        { id: 22, title: 'Product launch', date: iso(offset(10)), start: '10:00', end: '11:00', cal: 'meeting' },
        { id: 23, title: 'Renew SSL cert', date: iso(offset(12)), start: '14:00', end: '14:30', cal: 'deadline' },
        { id: 24, title: 'Marketing sync', date: iso(offset(14)), start: '11:00', end: '12:00', cal: 'meeting' }
    ];
    var nextId = 100;

    /* =========================================================
       State
       ========================================================= */
    var state = {
        view: 'month',
        cursor: new Date(),               // anchor date for the current view
        selected: new Date(),
        filters: { work: true, personal: true, meeting: true, holiday: true, deadline: true }
    };

    /* =========================================================
       DOM refs
       ========================================================= */
    var elTitle = document.getElementById('calTitle');
    var elSub = document.getElementById('calSub');
    var elMonthGrid = document.getElementById('calMonthGrid');
    var elWeekHead = document.getElementById('calWeekHead');
    var elWeekGutter = document.getElementById('calWeekGutter');
    var elWeekBody = document.getElementById('calWeekBody');
    var elDayHead = document.getElementById('calDayHead');
    var elDayGutter = document.getElementById('calDayGutter');
    var elDayBody = document.getElementById('calDayBody');
    var elAgenda = document.getElementById('calAgenda');
    var elMiniGrid = document.getElementById('miniGrid');
    var elMiniTitle = document.getElementById('miniTitle');
    var elFilters = document.getElementById('calFilters');
    var elUpcoming = document.getElementById('calUpcoming');

    /* =========================================================
       Data helpers
       ========================================================= */
    function eventsOn(date) {
        var key = iso(date);
        return EVENTS
            .filter(function (e) { return e.date === key && state.filters[e.cal]; })
            .sort(function (a, b) { return minutes(a.start) - minutes(b.start); });
    }

    function visibleEvents() {
        return EVENTS.filter(function (e) { return state.filters[e.cal]; });
    }

    /* =========================================================
       Month view
       ========================================================= */
    function renderMonth() {
        var cursor = state.cursor;
        var year = cursor.getFullYear();
        var month = cursor.getMonth();
        var first = new Date(year, month, 1);
        var start = addDays(first, -first.getDay());  // back to Sunday
        var today = startOfDay(new Date());

        elMonthGrid.innerHTML = '';

        for (var i = 0; i < 42; i++) {
            var day = addDays(start, i);
            var outside = day.getMonth() !== month;
            var cell = document.createElement('div');
            cell.className = 'cal-cell' + (outside ? ' is-outside' : '') + (sameDay(day, today) ? ' is-today' : '');
            cell.dataset.date = iso(day);

            var num = document.createElement('span');
            num.className = 'cal-cell-num';
            num.textContent = day.getDate();
            cell.appendChild(num);

            var list = document.createElement('div');
            list.className = 'cal-events';
            var dayEvents = eventsOn(day);
            var shown = dayEvents.slice(0, 3);

            shown.forEach(function (ev) {
                list.appendChild(makeEventChip(ev));
            });
            if (dayEvents.length > 3) {
                var more = document.createElement('span');
                more.className = 'cal-more';
                more.textContent = '+' + (dayEvents.length - 3) + ' more';
                list.appendChild(more);
            }

            cell.appendChild(list);
            elMonthGrid.appendChild(cell);
        }

        elTitle.textContent = MONTHS[month] + ' ' + year;
        elSub.textContent = countInMonth(year, month) + ' events this month';
    }

    function makeEventChip(ev) {
        var chip = document.createElement('div');
        chip.className = 'cal-event-chip';
        chip.dataset.cal = ev.cal;
        chip.dataset.eventId = ev.id;
        chip.innerHTML = '<span>' + escapeHtml(ev.title) + '</span>';
        if (ev.start && ev.cal !== 'holiday') {
            var t = document.createElement('span');
            t.className = 'time';
            t.textContent = fmtTime(ev.start);
            chip.appendChild(t);
        }
        return chip;
    }

    function countInMonth(y, m) {
        return visibleEvents().filter(function (e) {
            var d = new Date(e.date + 'T00:00:00');
            return d.getFullYear() === y && d.getMonth() === m;
        }).length;
    }

    /* =========================================================
       Week view
       ========================================================= */
    function renderWeek() {
        var cursor = state.cursor;
        var start = addDays(cursor, -cursor.getDay());  // back to Sunday
        var today = startOfDay(new Date());

        /* Head */
        elWeekHead.innerHTML = '<div class="cal-corner"></div>';
        for (var i = 0; i < 7; i++) {
            var day = addDays(start, i);
            var head = document.createElement('div');
            head.className = 'cal-col-head' + (sameDay(day, today) ? ' is-today' : '');
            head.innerHTML =
                '<p class="cal-col-dow">' + DOW_SHORT[day.getDay()] + '</p>' +
                '<p class="cal-col-day">' + day.getDate() + '</p>';
            elWeekHead.appendChild(head);
        }

        /* Gutter */
        renderTimeGutter(elWeekGutter);

        /* Body */
        elWeekBody.innerHTML = '';
        for (var d = 0; d < 7; d++) {
            var dayDate = addDays(start, d);
            var col = document.createElement('div');
            col.className = 'cal-day-col' + (sameDay(dayDate, today) ? ' is-today' : '');
            col.dataset.date = iso(dayDate);

            eventsOn(dayDate).forEach(function (ev) {
                col.appendChild(makeEventBlock(ev));
            });

            /* Now line on today only */
            if (sameDay(dayDate, today)) {
                var now = new Date();
                var mins = now.getHours() * 60 + now.getMinutes();
                if (mins >= START_HOUR * 60 && mins <= END_HOUR * 60) {
                    var line = document.createElement('div');
                    line.className = 'cal-now-line';
                    line.style.top = ((mins - START_HOUR * 60) / 60 * HOUR_PX) + 'px';
                    col.appendChild(line);
                }
            }

            elWeekBody.appendChild(col);
        }

        elTitle.textContent = MONTHS[start.getMonth()] + ' ' + start.getFullYear();
        elSub.textContent = 'Week of ' + start.getDate() + ' ' + MONTHS[start.getMonth()].slice(0, 3);
    }

    /* =========================================================
       Day view
       ========================================================= */
    function renderDay() {
        var day = state.cursor;
        var today = startOfDay(new Date());

        elDayHead.innerHTML =
            '<div class="cal-corner"></div>' +
            '<div class="cal-col-head' + (sameDay(day, today) ? ' is-today' : '') + '">' +
            '<p class="cal-col-dow">' + DOW_SHORT[day.getDay()] + '</p>' +
            '<p class="cal-col-day">' + day.getDate() + '</p>' +
            '</div>';

        renderTimeGutter(elDayGutter);

        elDayBody.innerHTML = '';
        var col = document.createElement('div');
        col.className = 'cal-day-col' + (sameDay(day, today) ? ' is-today' : '');
        col.dataset.date = iso(day);

        eventsOn(day).forEach(function (ev) {
            col.appendChild(makeEventBlock(ev));
        });

        if (sameDay(day, today)) {
            var now = new Date();
            var mins = now.getHours() * 60 + now.getMinutes();
            if (mins >= START_HOUR * 60 && mins <= END_HOUR * 60) {
                var line = document.createElement('div');
                line.className = 'cal-now-line';
                line.style.top = ((mins - START_HOUR * 60) / 60 * HOUR_PX) + 'px';
                col.appendChild(line);
            }
        }

        elDayBody.appendChild(col);

        elTitle.textContent = DOW_SHORT[day.getDay()] + ', ' + day.getDate() + ' ' + MONTHS[day.getMonth()];
        elSub.textContent = eventsOn(day).length + ' events scheduled';
    }

    function renderTimeGutter(gutter) {
        gutter.innerHTML = '';
        gutter.style.height = ((END_HOUR - START_HOUR) * HOUR_PX) + 'px';
        for (var h = START_HOUR; h <= END_HOUR; h++) {
            var label = document.createElement('span');
            label.className = 'cal-time-label';
            label.style.top = ((h - START_HOUR) * HOUR_PX) + 'px';
            var ampm = h >= 12 ? 'PM' : 'AM';
            var h12 = h % 12 || 12;
            label.textContent = h12 + ' ' + ampm;
            gutter.appendChild(label);
        }
    }

    function makeEventBlock(ev) {
        var startMin = minutes(ev.start);
        var endMin = Math.max(startMin + 20, minutes(ev.end));
        var top = (startMin - START_HOUR * 60) / 60 * HOUR_PX;
        var height = (endMin - startMin) / 60 * HOUR_PX - 2;

        var block = document.createElement('div');
        block.className = 'cal-event-block';
        block.dataset.cal = ev.cal;
        block.dataset.eventId = ev.id;
        block.style.top = Math.max(0, top) + 'px';
        block.style.height = height + 'px';
        block.innerHTML =
            '<span class="t">' + fmtTime(ev.start) + '</span>' +
            '<span class="n">' + escapeHtml(ev.title) + '</span>';
        return block;
    }

    /* =========================================================
       Agenda view
       ========================================================= */
    function renderAgenda() {
        var today = startOfDay(new Date());
        var start = addDays(today, -7);
        elAgenda.innerHTML = '';

        var hasAny = false;

        for (var i = 0; i < 30; i++) {
            var day = addDays(start, i);
            var list = eventsOn(day);
            if (!list.length) continue;
            hasAny = true;

            var wrap = document.createElement('div');
            wrap.className = 'cal-agenda-day';

            var dateCol = document.createElement('div');
            dateCol.className = 'cal-agenda-date' + (sameDay(day, today) ? ' is-today' : '');
            dateCol.innerHTML =
                '<p class="cal-agenda-dow">' + DOW_SHORT[day.getDay()] + '</p>' +
                '<p class="cal-agenda-num">' + day.getDate() + '</p>';
            wrap.appendChild(dateCol);

            var listCol = document.createElement('div');
            listCol.className = 'cal-agenda-list';
            list.forEach(function (ev) {
                listCol.appendChild(makeAgendaItem(ev));
            });
            wrap.appendChild(listCol);
            elAgenda.appendChild(wrap);
        }

        if (!hasAny) {
            elAgenda.innerHTML = '<p class="cal-agenda-empty">Nothing scheduled in this range.</p>';
        }

        var now = new Date();
        elTitle.textContent = 'Agenda';
        elSub.textContent = 'Next 30 days from ' + now.getDate() + ' ' + MONTHS[now.getMonth()].slice(0, 3);
    }

    function makeAgendaItem(ev) {
        var item = document.createElement('div');
        item.className = 'cal-agenda-item';
        item.dataset.cal = ev.cal;
        item.dataset.eventId = ev.id;
        item.innerHTML =
            '<span class="cal-agenda-bar"></span>' +
            '<span class="cal-agenda-time">' + (ev.cal === 'holiday' ? 'All day' : fmtTime(ev.start) + ' – ' + fmtTime(ev.end)) + '</span>' +
            '<span class="cal-agenda-body">' +
            '<span class="cal-agenda-title">' + escapeHtml(ev.title) + '</span>' +
            '<span class="cal-agenda-meta">' +
            '<span>' + CALENDARS[ev.cal].name + '</span>' +
            (ev.location ? '<span>· ' + escapeHtml(ev.location) + '</span>' : '') +
            '</span>' +
            '</span>';
        return item;
    }

    /* =========================================================
       Mini calendar
       ========================================================= */
    function renderMini() {
        var cursor = state.cursor;
        var year = cursor.getFullYear();
        var month = cursor.getMonth();
        var first = new Date(year, month, 1);
        var start = addDays(first, -first.getDay());
        var today = startOfDay(new Date());

        elMiniTitle.textContent = MONTHS[month].slice(0, 3) + ' ' + year;

        var html = DOW_TINY.map(function (d) {
            return '<span class="mini-dow">' + d + '</span>';
        }).join('');

        for (var i = 0; i < 42; i++) {
            var day = addDays(start, i);
            var outside = day.getMonth() !== month;
            var isToday = sameDay(day, today);
            var isSelected = sameDay(day, state.selected);
            var hasEvent = visibleEvents().some(function (e) { return e.date === iso(day); });

            var cls = 'mini-day';
            if (outside) cls += ' is-outside';
            if (isToday) cls += ' is-today';
            if (isSelected && !isToday) cls += ' is-selected';
            if (hasEvent) cls += ' has-event';

            html += '<button type="button" class="' + cls + '" data-mini-date="' + iso(day) + '">' + day.getDate() + '</button>';
        }

        elMiniGrid.innerHTML = html;
    }

    /* =========================================================
       Filters + Upcoming
       ========================================================= */
    function renderFilters() {
        var html = '';
        Object.keys(CALENDARS).forEach(function (key) {
            var c = CALENDARS[key];
            var count = EVENTS.filter(function (e) { return e.cal === key; }).length;
            html +=
                '<label class="cal-filter">' +
                '<input type="checkbox" data-filter-cal="' + key + '"' + (state.filters[key] ? ' checked' : '') + ' />' +
                '<span class="cal-filter-dot" style="background:' + c.color + '"></span>' +
                '<span>' + c.name + '</span>' +
                '<span class="cal-filter-count">' + count + '</span>' +
                '</label>';
        });
        elFilters.innerHTML = html;
    }

    function renderUpcoming() {
        var today = startOfDay(new Date());
        var upcoming = visibleEvents()
            .filter(function (e) {
                var d = new Date(e.date + 'T00:00:00');
                return d >= today;
            })
            .sort(function (a, b) {
                if (a.date !== b.date) return a.date < b.date ? -1 : 1;
                return minutes(a.start) - minutes(b.start);
            })
            .slice(0, 5);

        if (!upcoming.length) {
            elUpcoming.innerHTML = '<p class="cal-agenda-empty" style="padding:.5rem">Nothing coming up.</p>';
            return;
        }

        elUpcoming.innerHTML = upcoming.map(function (ev) {
            var d = new Date(ev.date + 'T00:00:00');
            var dayLabel = sameDay(d, today) ? 'Today' : DOW_SHORT[d.getDay()] + ' ' + d.getDate();
            return '' +
                '<div class="cal-upcoming-item" data-cal="' + ev.cal + '" data-event-id="' + ev.id + '">' +
                '<span class="cal-upcoming-bar" style="background:' + CALENDARS[ev.cal].color + '"></span>' +
                '<div class="cal-upcoming-body">' +
                '<p class="cal-upcoming-title">' + escapeHtml(ev.title) + '</p>' +
                '<p class="cal-upcoming-meta">' + dayLabel + ' · ' + (ev.cal === 'holiday' ? 'All day' : fmtTime(ev.start)) + '</p>' +
                '</div>' +
                '</div>';
        }).join('');
    }

    /* =========================================================
       Master render
       ========================================================= */
    function render() {
        if (state.view === 'month') renderMonth();
        else if (state.view === 'week') renderWeek();
        else if (state.view === 'day') renderDay();
        else renderAgenda();

        renderMini();
        renderFilters();
        renderUpcoming();
    }

    /* =========================================================
       Navigation
       ========================================================= */
    function shift(delta) {
        var d = new Date(state.cursor);
        if (state.view === 'month') {
            d.setMonth(d.getMonth() + delta);
            d.setDate(1);
        } else if (state.view === 'week') {
            d.setDate(d.getDate() + delta * 7);
        } else if (state.view === 'day') {
            d.setDate(d.getDate() + delta);
        } else {
            d.setDate(d.getDate() + delta * 7);
        }
        state.cursor = d;
        state.selected = d;
        render();
    }

    document.getElementById('calPrev').addEventListener('click', function () { shift(-1); });
    document.getElementById('calNext').addEventListener('click', function () { shift(1); });
    document.getElementById('calToday').addEventListener('click', function () {
        state.cursor = new Date();
        state.selected = new Date();
        render();
    });
    document.getElementById('miniPrev').addEventListener('click', function () {
        var d = new Date(state.cursor);
        d.setMonth(d.getMonth() - 1);
        state.cursor = d;
        render();
    });
    document.getElementById('miniNext').addEventListener('click', function () {
        var d = new Date(state.cursor);
        d.setMonth(d.getMonth() + 1);
        state.cursor = d;
        render();
    });

    /* View switcher */
    document.querySelectorAll('[data-view]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var view = btn.dataset.view;
            state.view = view;

            document.querySelectorAll('[data-view]').forEach(function (b) {
                b.classList.toggle('is-active', b === btn);
            });
            document.querySelectorAll('[data-view-panel]').forEach(function (p) {
                p.classList.toggle('is-active', p.dataset.viewPanel === view);
            });
            render();
        });
    });

    /* =========================================================
       Filter toggles
       ========================================================= */
    elFilters.addEventListener('change', function (e) {
        var input = e.target.closest('[data-filter-cal]');
        if (!input) return;
        var key = input.dataset.filterCal;
        state.filters[key] = input.checked;
        render();
    });

    /* =========================================================
       Click targets
       ========================================================= */
    /* Mini calendar day */
    elMiniGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-mini-date]');
        if (!btn) return;
        var d = new Date(btn.dataset.miniDate + 'T00:00:00');
        state.cursor = d;
        state.selected = d;
        render();
    });

    /* Event chips/blocks/agenda items — open detail modal */
    document.addEventListener('click', function (e) {
        var target = e.target.closest('[data-event-id]');
        if (!target) return;
        var id = Number(target.dataset.eventId);
        var ev = EVENTS.find(function (x) { return x.id === id; });
        if (ev) openEventModal(ev);
    });

    /* Clicking an empty day cell in month view */
    elMonthGrid.addEventListener('click', function (e) {
        if (e.target.closest('[data-event-id]')) return;
        var cell = e.target.closest('[data-date]');
        if (!cell) return;
        state.cursor = new Date(cell.dataset.date + 'T00:00:00');
        state.selected = state.cursor;
        /* Jump to day view for this date */
        state.view = 'day';
        document.querySelectorAll('[data-view]').forEach(function (b) {
            b.classList.toggle('is-active', b.dataset.view === 'day');
        });
        document.querySelectorAll('[data-view-panel]').forEach(function (p) {
            p.classList.toggle('is-active', p.dataset.viewPanel === 'day');
        });
        render();
    });

    /* =========================================================
       Event detail modal
       ========================================================= */
    var eventModal = document.getElementById('eventModal');
    var evColorDot = document.getElementById('evColorDot');
    var evTitle = document.getElementById('evTitle');
    var evSub = document.getElementById('evSub');
    var evBody = document.getElementById('evBody');
    var currentEvent = null;

    function openEventModal(ev) {
        currentEvent = ev;
        var c = CALENDARS[ev.cal];
        evColorDot.style.background = c.color;
        evTitle.textContent = ev.title;
        evSub.textContent = c.name + ' calendar';
        evBody.innerHTML =
            '<div class="cal-detail-row">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
            '<div><div class="cal-detail-label">When</div>' +
            new Date(ev.date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) +
            ' · ' + (ev.cal === 'holiday' ? 'All day' : fmtTime(ev.start) + ' – ' + fmtTime(ev.end)) +
            '</div>' +
            '</div>' +
            (ev.location ? (
                '<div class="cal-detail-row">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
                '<div><div class="cal-detail-label">Where</div>' + escapeHtml(ev.location) + '</div>' +
                '</div>'
            ) : '') +
            '<div class="cal-detail-row">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 2"/></svg>' +
            '<div><div class="cal-detail-label">Duration</div>' +
            (ev.cal === 'holiday' ? 'All day' : (minutes(ev.end) - minutes(ev.start)) + ' minutes') +
            '</div>' +
            '</div>';
        eventModal.classList.add('is-open');
    }

    document.getElementById('evEditBtn').addEventListener('click', function () {
        if (!currentEvent) return;
        /* Prefill the new event modal and swap into it */
        closeAllModals();
        openNewModal(currentEvent);
    });

    /* =========================================================
       New event modal
       ========================================================= */
    var newModal = document.getElementById('newModal');
    var neTitle = document.getElementById('ne-title');
    var neDate = document.getElementById('ne-date');
    var neStart = document.getElementById('ne-start');
    var neEnd = document.getElementById('ne-end');
    var neLocation = document.getElementById('ne-location');
    var neNotes = document.getElementById('ne-notes');
    var neColors = document.getElementById('neColors');
    var neCreate = document.getElementById('neCreate');
    var chosenCal = 'work';

    /* Build the colour picker once */
    neColors.innerHTML = Object.keys(CALENDARS).map(function (key) {
        var c = CALENDARS[key];
        return '<button type="button" class="cal-color-option' + (key === 'work' ? ' is-active' : '') + '" ' +
            'data-cal-choice="' + key + '" aria-label="' + c.name + '" ' +
            'style="background:' + c.color + '"></button>';
    }).join('');

    neColors.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cal-choice]');
        if (!btn) return;
        chosenCal = btn.dataset.calChoice;
        neColors.querySelectorAll('.cal-color-option').forEach(function (b) {
            b.classList.toggle('is-active', b === btn);
        });
    });

    function openNewModal(prefill) {
        neTitle.value = prefill ? prefill.title : '';
        neDate.value = prefill ? prefill.date : iso(state.selected);
        neStart.value = prefill ? prefill.start : '09:00';
        neEnd.value = prefill ? prefill.end : '10:00';
        neLocation.value = prefill ? (prefill.location || '') : '';
        neNotes.value = '';
        chosenCal = prefill ? prefill.cal : 'work';
        neColors.querySelectorAll('.cal-color-option').forEach(function (b) {
            b.classList.toggle('is-active', b.dataset.calChoice === chosenCal);
        });

        /* Rename button when editing */
        neCreate.innerHTML = prefill
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="width:.875rem;height:.875rem"><path d="M20 6 9 17l-5-5"/></svg>Save changes'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="width:.875rem;height:.875rem"><path d="M12 5v14M5 12h14"/></svg>Create event';

        newModal.classList.add('is-open');
        setTimeout(function () { neTitle.focus(); }, 50);
    }

    document.getElementById('calNewBtn').addEventListener('click', function () {
        openNewModal(null);
    });

    neCreate.addEventListener('click', function () {
        var title = neTitle.value.trim();
        if (!title) { neTitle.focus(); return; }

        if (currentEvent) {
            /* Update existing */
            currentEvent.title = title;
            currentEvent.date = neDate.value;
            currentEvent.start = neStart.value;
            currentEvent.end = neEnd.value;
            currentEvent.location = neLocation.value;
            currentEvent.cal = chosenCal;
            currentEvent = null;
        } else {
            EVENTS.push({
                id: nextId++,
                title: title,
                date: neDate.value,
                start: neStart.value,
                end: neEnd.value,
                location: neLocation.value,
                cal: chosenCal
            });
        }

        closeAllModals();
        render();
    });

    /* =========================================================
       Modal close behaviour
       ========================================================= */
    function closeAllModals() {
        document.querySelectorAll('.cal-modal.is-open').forEach(function (m) {
            m.classList.remove('is-open');
        });
    }

    document.querySelectorAll('.cal-modal').forEach(function (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target.closest('[data-close-cal-modal]') || e.target === modal) {
                closeAllModals();
            }
        });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAllModals();
    });

    /* =========================================================
       Utility
       ========================================================= */
    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* =========================================================
       Boot
       ========================================================= */
    render();
})();
