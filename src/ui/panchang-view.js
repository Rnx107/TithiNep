// What a selected day is: its date, what is observed on it, and its tithi,
// with the rest of the panchang one small step away.

import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {bsToAd, sameDay} from '../calendar/bs-converter.js';
import {KIND_LABELS, eventsOn} from '../calendar/holidays.js';
import {KARANAS, NAKSHATRAS, PAKSHAS, YOGAS, pakshaOf, panchanga, tithiName} from '../calendar/panchanga.js';
import {adDay, bsDayWithYear, nepalTime, weekdayName} from '../utils/format.js';

// Secondary text is the theme's own colour, just fainter.
export const DIM = 165;

function text(string, {dim = false, bold = false} = {}) {
    const label = new St.Label({
        text: string,
        opacity: dim ? DIM : 255,
        y_align: Clutter.ActorAlign.CENTER,
    });
    if (bold)
        label.style = 'font-weight: 700;';
    return label;
}

function row(children, {expand = true} = {}) {
    const box = new St.BoxLayout({style: 'spacing: 12px;', x_expand: expand});
    children.forEach(child => box.add_child(child));
    return box;
}

export const PanchangView = GObject.registerClass(
class PanchangView extends St.BoxLayout {
    _init(today) {
        super._init({orientation: Clutter.Orientation.VERTICAL, x_expand: true, style: 'spacing: 6px;'});

        // The day's heading, which goes back to today when activated, as the
        // shell's own calendar does: the weekday and the Gregorian date, then
        // the Nepali date, then whatever is observed on the day.
        const heading = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._dayLabel = text('', {bold: true});
        this._dayLabel.add_style_class_name('day-label');
        this._adLabel = text('', {dim: true});
        heading.add_child(row([this._dayLabel, this._adLabel]));
        this._dateLabel = text('', {bold: true});
        this._dateLabel.add_style_class_name('date-label');
        heading.add_child(this._dateLabel);
        this._eventsLabel = text('', {bold: true});
        heading.add_child(this._eventsLabel);
        this._holidayLabel = text('', {dim: true});
        heading.add_child(this._holidayLabel);
        this._todayButton = new St.Button({
            style_class: 'datemenu-today-button',
            accessible_name: 'आज',
            can_focus: true,
            x_expand: true,
            child: heading,
        });
        this.add_child(this._todayButton);


        // The tithi, at a glance
        const tithiLine = new St.BoxLayout({x_expand: true});
        this._tithiCaption = text('', {dim: true, bold: true});
        this._tithiCaption.x_expand = true;
        tithiLine.add_child(this._tithiCaption);
        // Explicit, for anyone who does not think of the heading as a button.
        this._todayJump = new St.Button({
            style_class: 'button flat',
            style: 'padding: 3px 9px; margin-right: 3px;',
            label: 'आज',
            can_focus: true,
        });
        tithiLine.add_child(this._todayJump);
        this._detailsButton = new St.Button({
            style_class: 'button flat',
            style: 'padding: 3px 9px;',
            can_focus: true,
            accessible_name: 'पञ्चाङ्ग विवरण देखाउने वा लुकाउने',
            child: row([
                new St.Label({text: 'पञ्चाङ्ग विवरण', y_align: Clutter.ActorAlign.CENTER}),
                this._detailsIcon = new St.Icon({icon_name: 'pan-end-symbolic', icon_size: 16}),
            ], {expand: false}),
        });
        this._detailsButton.connect('clicked', () => this.toggleDetails());
        tithiLine.add_child(this._detailsButton);
        this.add_child(tithiLine);
        this._tithiLabel = text('', {bold: true});
        this.add_child(this._tithiLabel);

        // The rest of the panchang, folded away until asked for.
        this._details = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true, style: 'spacing: 4px;'});
        this._detailRows = {};
        for (const caption of ['तिथि', 'नक्षत्र', 'योग', 'करण', 'सूर्योदय', 'सूर्यास्त']) {
            const value = text('');
            this._detailRows[caption] = value;
            const name = text(caption, {dim: true});
            name.x_expand = true;
            this._details.add_child(row([name, value]));
        }
        this._details.visible = false;
        this.add_child(this._details);

        this._expanded = false;
        this._today = today;
    }

    setToday(today) {
        this._today = today;
    }

    toggleDetails() {
        this._expanded = !this._expanded;
        this._details.visible = this._expanded;
        this._detailsIcon.icon_name = this._expanded ? 'pan-down-symbolic' : 'pan-end-symbolic';
    }

    /** The heading, which the popup wires to go back to today. */
    get todayButton() {
        return this._todayButton;
    }

    /** The small button that does the same. */
    get todayJump() {
        return this._todayJump;
    }

    /** Show the selected day: its heading, what is on it, and its panchang. */
    showDate(date) {
        const isToday = sameDay(date, this._today);
        this._dayLabel.text = isToday ? `आज, ${weekdayName(date)}` : weekdayName(date);
        this._dateLabel.text = bsDayWithYear(date);
        this._adLabel.text = `ईस्वी ${adDay(bsToAd(date))}`;
        // Back to today only makes sense from another day.
        this._todayButton.reactive = !isToday;
        this._todayJump.visible = !isToday;

        const events = eventsOn(date);
        this._eventsLabel.text = events.map(event => event.name).join(' · ');
        this._eventsLabel.visible = events.length > 0;
        this._holidayLabel.text = holidayLabel(events);
        this._holidayLabel.visible = events.length > 0;

        this._showPanchang(date, isToday);
    }

    _showPanchang(date, isToday) {
        const p = panchanga(bsToAd(date));
        this._tithiCaption.text = isToday ? 'आजको तिथि' : 'तिथि';
        this._tithiLabel.text = `${tithiName(p.tithi)} · ${PAKSHAS[pakshaOf(p.tithi)]} पक्ष`;

        const set = (caption, value) => (this._detailRows[caption].text = value);
        set('तिथि', `${tithiName(p.tithi)} ${PAKSHAS[pakshaOf(p.tithi)]} पक्ष, सकिने ${nepalTime(p.tithiEnd)}`);
        set('नक्षत्र', `${NAKSHATRAS[p.nakshatra]} नक्षत्र, सकिने ${nepalTime(p.nakshatraEnd)}`);
        set('योग', `${YOGAS[p.yoga]} योग, सकिने ${nepalTime(p.yogaEnd)}`);
        set('करण', `${KARANAS[p.karana]} करण, सकिने ${nepalTime(p.karanaEnd)}`);
        set('सूर्योदय', nepalTime(p.sunrise));
        set('सूर्यास्त', nepalTime(p.sunset));
    }
});

/** How a day's events are described: the holiday status if it has one, else the kind of day. */
export function holidayLabel(events) {
    if (events.length === 0)
        return '';
    if (events.some(event => event.holiday === 'nationwide'))
        return 'सार्वजनिक बिदा';
    const scoped = events.find(event => event.holiday === 'scoped');
    if (scoped)
        return `बिदा: ${scoped.scope}`;
    return KIND_LABELS[events[0].kind];
}
