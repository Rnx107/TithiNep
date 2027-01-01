import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {NepaliCalendarIndicator} from './src/ui/panel-indicator.js';

export default class NepaliCalendarExtension extends Extension {
    enable() {
        this._indicator = new NepaliCalendarIndicator();
        // In the middle of the bar, just right of the clock.
        Main.panel.addToStatusArea('nepali-calendar', this._indicator, 1, 'center');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
