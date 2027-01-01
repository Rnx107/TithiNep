// Which Nepali day an instant falls on, and when that day gives way to the
// next. Nepal keeps one time all year, so its day boundary is a fixed offset
// from UTC and needs no time zone database.

import {NEPAL_OFFSET_SECONDS} from '../calendar/panchanga.js';
import {adToBs, serialToGregorian} from '../calendar/bs-converter.js';

const DAY = 86400000;

/**
 * The Bikram Sambat date at an instant, by Nepal's clock, or null when that
 * is outside the calendar's table.
 */
export function bsDateAt(ms) {
    const serial = Math.floor((ms + NEPAL_OFFSET_SECONDS * 1000) / DAY);
    try {
        return adToBs(serialToGregorian(serial));
    } catch (error) {
        if (error instanceof RangeError)
            return null;
        throw error;
    }
}

/** The instant at which the Nepali day containing `ms` ends. */
export function nepalMidnightAfter(ms) {
    const day = Math.floor((ms + NEPAL_OFFSET_SECONDS * 1000) / DAY);
    return (day + 1) * DAY - NEPAL_OFFSET_SECONDS * 1000;
}
