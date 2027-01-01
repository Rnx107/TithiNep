// The popup under the top-bar button: the selected day, the month, and
// what is coming up.

import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {sameDay} from '../calendar/bs-converter.js';
import {upcoming} from '../calendar/holidays.js';
import {adDay, bsDay, weekdayName} from '../utils/format.js';
import {NepaliCalendarGrid} from './calendar-grid.js';
import {DIM, PanchangView, holidayLabel} from './panchang-view.js';

const UPCOMING_DAYS = 5;

export const NepaliCalendarPopup = GObject.registerClass(
class NepaliCalendarPopup extends St.BoxLayout {
    _init(today) {
        super._init({
            orientation: Clutter.Orientation.VERTICAL,
            style: 'spacing: 9px;',
            x_expand: true,
        });

        this._today = today;

        this._day = new PanchangView(today);
        this._day.todayButton.connect('clicked', () => this.showToday());
        this._day.todayJump.connect('clicked', () => this.showToday());
        this.add_child(this._day);

        this._calendar = new NepaliCalendarGrid(today);
        this._calendar.connect('date-selected', (calendar, date) => this._day.showDate(date));
        this.add_child(this._calendar);

        this.add_child(new PopupMenu.PopupSeparatorMenuItem());

        this._upcoming = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style: 'spacing: 6px;',
            x_expand: true,
        });
        this.add_child(this._upcoming);
        this._fillUpcoming();

        this._day.showDate(today);
    }

    /** Catch up with the clock. A new day brings the calendar back to it. */
    refresh(today) {
        const newDay = !sameDay(today, this._today);
        this._today = today;
        this._day.setToday(today);
        this._calendar.setToday(today);
        this._fillUpcoming();
        if (newDay)
            this.showToday();
        else
            this._day.showDate(this._calendar.selectedDate);
    }

    showToday() {
        this._calendar.setSelectedDate(this._today);
        this._day.showDate(this._today);
    }

    /** The next few days that have something on them, with what kind of day each is. */
    _fillUpcoming() {
        this._upcoming.destroy_all_children();
        const title = new St.Label({
            text: 'आउँदै गरेका चाडपर्व',
            style: 'font-weight: 700; padding: 3px 0;',
        });
        this._upcoming.add_child(title);

        for (const day of upcoming(this._today, UPCOMING_DAYS)) {
            const names = new St.BoxLayout({
                orientation: Clutter.Orientation.VERTICAL,
                style: 'spacing: 2px;',
                x_expand: true,
            });
            names.add_child(new St.Label({
                text: day.events.map(event => event.name).join(' · '),
                style: 'font-weight: 700;',
            }));
            names.add_child(new St.Label({
                text: `${bsDay(day.date)}, ${weekdayName(day.date)} · ${adDay(day.ad)}`,
                opacity: DIM,
            }));
            const kind = new St.Label({text: holidayLabel(day.events), opacity: DIM, y_align: Clutter.ActorAlign.CENTER});
            const line = new St.BoxLayout({style: 'spacing: 12px;', x_expand: true});
            line.add_child(names);
            line.add_child(kind);
            this._upcoming.add_child(line);
        }
    }
});
