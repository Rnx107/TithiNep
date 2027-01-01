// A Bikram Sambat month, laid out and styled like the shell's own calendar,
// so it takes the theme's typography, today's accent and focus rings.

import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {daysInMonth, sameDay, shiftDays, shiftMonth, weekdayOfBs} from '../calendar/bs-converter.js';
import {eventsOn} from '../calendar/holidays.js';
import {WEEKDAYS_LONG_NE, WEEKDAYS_NE} from '../calendar/names.js';
import {bsMonthYear} from '../utils/format.js';
import {toNepaliDigits} from '../utils/nepali-numerals.js';

const SATURDAY = 6;

// The shell's calendar always shows six weeks, to keep the menu's height
// steady as the months change.
const WEEKS = 6;

export const NepaliCalendarGrid = GObject.registerClass({
    Signals: {'date-selected': {param_types: [GObject.TYPE_JSOBJECT]}},
}, class NepaliCalendarGrid extends St.Widget {
    _init(today) {
        super._init({
            style_class: 'calendar',
            layout_manager: new Clutter.GridLayout(),
            reactive: true,
        });

        // The month on show, and the day picked in it.
        this._year = today.year;
        this._month = today.month;
        this._selectedDate = today;
        this._today = today;

        this._buildHeader();

        if (Clutter.ScrollController) {
            // Since GNOME 46: a swipe through the months.
            const scrollController = new Clutter.ScrollController({
                flags: Clutter.ScrollControllerFlags.DISCRETE |
                    Clutter.ScrollControllerFlags.SCROLL_HORIZONTAL |
                    Clutter.ScrollControllerFlags.SCROLL_VERTICAL,
            });
            scrollController.connect('scroll', (controller, sprite, source, dx, dy) => {
                this._changeMonth(dx < 0 || dy < 0 ? -1 : 1);
            });
            this.add_action(scrollController);
        }

        this._rebuild();
    }

    get selectedDate() {
        return this._selectedDate;
    }

    setSelectedDate(date) {
        this._selectedDate = date;
        if (date.year !== this._year || date.month !== this._month) {
            this._year = date.year;
            this._month = date.month;
            this._rebuild();
        } else {
            this._updateSelection();
        }
    }

    /** Mark a new today, rebuilding the month if it changed. */
    setToday(today) {
        if (sameDay(today, this._today))
            return;
        this._today = today;
        this._rebuild();
    }

    _buildHeader() {
        const layout = this.layout_manager;

        // Top line of the calendar '<| पुष २०८३ |>'
        this._topBox = new St.BoxLayout({style_class: 'calendar-month-header'});
        layout.attach(this._topBox, 0, 0, 7, 1);

        this._backButton = new St.Button({
            style_class: 'calendar-change-month-back pager-button',
            icon_name: 'pan-start-symbolic',
            accessible_name: 'अघिल्लो महिना',
            can_focus: true,
        });
        this._topBox.add_child(this._backButton);
        this._backButton.connect('clicked', () => this._changeMonth(-1));

        this._monthLabel = new St.Label({
            style_class: 'calendar-month-label',
            can_focus: true,
            x_align: Clutter.ActorAlign.CENTER,
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._topBox.add_child(this._monthLabel);

        this._forwardButton = new St.Button({
            style_class: 'calendar-change-month-forward pager-button',
            icon_name: 'pan-end-symbolic',
            accessible_name: 'अर्को महिना',
            can_focus: true,
        });
        this._topBox.add_child(this._forwardButton);
        this._forwardButton.connect('clicked', () => this._changeMonth(1));

        // The week runs from Sunday, as a Nepali calendar's does.
        WEEKDAYS_NE.forEach((text, column) => {
            const label = new St.Label({
                style_class: 'calendar-day-heading',
                text,
                can_focus: true,
            });
            label.accessible_name = WEEKDAYS_LONG_NE[column];
            layout.attach(label, column, 1, 1, 1);
        });

        // The children after this are days, and go when the month changes.
        this._firstDayIndex = this.get_n_children();
    }

    _changeMonth(delta) {
        const target = shiftMonth(this._year, this._month, delta);
        if (!target)
            return; // the calendar's table ends here
        this._year = target.year;
        this._month = target.month;
        this._selectedDate = {year: target.year, month: target.month, day: 1};
        this._rebuild();
        this.emit('date-selected', this._selectedDate);
    }

    _rebuild() {
        // Remove everything but the header and the weekday labels
        const children = this.get_children();
        for (let i = this._firstDayIndex; i < children.length; i++)
            children[i].destroy();

        this._dayButtons = [];
        this._monthLabel.text = bsMonthYear(this._year, this._month);
        // The months either side of the calendar's table have no buttons.
        const hasBefore = shiftMonth(this._year, this._month, -1);
        const hasAfter = shiftMonth(this._year, this._month, 1);
        this._backButton.reactive = hasBefore;
        this._backButton.can_focus = hasBefore;
        this._forwardButton.reactive = hasAfter;
        this._forwardButton.can_focus = hasAfter;
        if (daysInMonth(this._year, this._month) === null)
            return;

        // Start at the Sunday before the month, or on its first day if that
        // is a Sunday; the days before and after belong to other months and
        // are greyed out, as the shell's calendar greys them. Cells that fall
        // outside the calendar's table stay empty.
        const first = {year: this._year, month: this._month, day: 1};
        const leading = weekdayOfBs(first);
        const layout = this.layout_manager;
        for (let cell = 0; cell < WEEKS * 7; cell++) {
            const date = shiftDays(first, cell - leading);
            if (!date)
                continue;
            const button = this._makeDayButton(date, Math.floor(cell / 7), cell % 7);
            layout.attach(button, cell % 7, Math.floor(cell / 7) + 2, 1, 1);
            this._dayButtons.push(button);
        }

        this._updateSelection();
    }

    _makeDayButton(date, row, column) {
        const button = new St.Button({
            label: toNepaliDigits(date.day),
            can_focus: true,
        });
        button.date = date;
        button.connect('clicked', () => this._onDayClicked(button));

        const isToday = sameDay(this._today, date);
        button.accessible_name =
            `${bsMonthYear(date.year, date.month)}, ${WEEKDAYS_LONG_NE[column]} ${toNepaliDigits(date.day)} गते${isToday ? ' (आज)' : ''}`;

        // Hack used in lieu of border-collapse - see gnome-shell.css
        let styleClass = 'calendar-day';
        styleClass += weekdayOfBs(date) === SATURDAY ? ' calendar-weekend' : ' calendar-weekday';
        if (row === 0)
            styleClass = `calendar-day-top ${styleClass}`;
        if (column === 0)
            styleClass = `calendar-day-left ${styleClass}`;

        if (isToday)
            styleClass += ' calendar-today';
        else if (date.year !== this._year || date.month !== this._month)
            styleClass += ' calendar-other-month';

        // A dot under the day, as the shell marks a day with events.
        if (eventsOn(date).length > 0)
            styleClass += ' calendar-day-with-events';

        button.style_class = styleClass;
        return button;
    }

    _onDayClicked(button) {
        this.setSelectedDate(button.date);
        this.emit('date-selected', button.date);
    }

    _updateSelection() {
        this._dayButtons.forEach(button => {
            if (sameDay(button.date, this._selectedDate))
                button.add_style_pseudo_class('selected');
            else
                button.remove_style_pseudo_class('selected');
        });
    }
});
