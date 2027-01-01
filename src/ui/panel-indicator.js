// The top-bar button: today's Bikram Sambat date, and the popup behind it.

import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {bsDateAt, nepalMidnightAfter} from '../utils/clock.js';
import {bsDayWithYear} from '../utils/format.js';
import {NepaliCalendarPopup} from './calendar-popup.js';

const SECOND = 1000;

export const NepaliCalendarIndicator = GObject.registerClass(
class NepaliCalendarIndicator extends PanelMenu.Button {
    _init() {
        super._init(0.5, 'नेपाली पात्रो');

        this._label = new St.Label({text: ''});
        this._label.clutter_text.y_align = Clutter.ActorAlign.CENTER;
        this.add_child(this._label);
        this.label_actor = this._label;

        // The shell will not open an empty menu, and announces the opening
        // before it animates: so the menu holds one container from the start,
        // and the popup is built into it as the menu first opens. Every later
        // opening catches the popup up with the clock.
        this._popup = null;
        this._popupItem = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false});
        this._popupItem.style = 'padding: 6px 12px 9px;';
        this.menu.addMenuItem(this._popupItem);
        this.menu.connectObject('open-state-changed', (menu, isOpen) => {
            if (isOpen)
                this._refreshPopup();
        }, this);

        this._updateLabel();
        this._scheduleUpdate();

        // A changed time zone or a clock moved while the machine was asleep
        // moves the moment the day turns over.
        this._interfaceSettings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._interfaceSettings.connectObject('changed::timezone',
            () => this._reschedule(), this);

        this._sleepSignal = Gio.DBus.system.signal_subscribe(
            'org.freedesktop.login1', 'org.freedesktop.login1.Manager', 'PrepareForSleep',
            '/org/freedesktop/login1', null, Gio.DBusSignalFlags.NONE,
            (connection, sender, path, iface, signal, params) => {
                const [sleeping] = params.deepUnpack();
                if (!sleeping)
                    this._reschedule();
            });
    }

    destroy() {
        this._removeTimer();
        Gio.DBus.system.signal_unsubscribe(this._sleepSignal);
        // The handlers tied to this object go with it.
        super.destroy();
    }

    _today() {
        return bsDateAt(Date.now());
    }

    _updateLabel() {
        const today = this._today();
        this._label.text = today ? bsDayWithYear(today) : '—';
        this.accessible_name = today ? `नेपाली पात्रो, आज ${bsDayWithYear(today)}` : 'नेपाली पात्रो';
    }

    // One timer, to a moment after the coming midnight in Nepal. Nothing runs
    // between midnights.
    _scheduleUpdate() {
        this._removeTimer();
        const now = Date.now();
        const seconds = Math.max(1, Math.ceil((nepalMidnightAfter(now) - now) / SECOND) + 1);
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, seconds, () => {
            this._timer = 0;
            this._updateLabel();
            this._scheduleUpdate();
            return GLib.SOURCE_REMOVE;
        });
    }

    _reschedule() {
        this._updateLabel();
        this._scheduleUpdate();
    }

    _removeTimer() {
        if (this._timer) {
            GLib.source_remove(this._timer);
            this._timer = 0;
        }
    }

    _refreshPopup() {
        const today = this._today();
        if (!today)
            return; // the clock is set outside the calendar's years
        if (!this._popup) {
            this._popup = new NepaliCalendarPopup(today);
            this._popupItem.add_child(this._popup);
        }
        this._popup.refresh(today);
    }
});
