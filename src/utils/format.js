// Nepali ways of writing a date and a time. Pure functions, so the tests can
// run them without a display.

import {AD_MONTHS_NE, BS_MONTHS_NE, WEEKDAYS_LONG_NE} from '../calendar/names.js';
import {weekdayOfBs} from '../calendar/bs-converter.js';
import {NEPAL_OFFSET_SECONDS} from '../calendar/panchanga.js';
import {toNepaliDigits} from './nepali-numerals.js';

/** A BS date as in the top bar: पुष १६. */
export function bsDay(date) {
    return `${BS_MONTHS_NE[date.month - 1]} ${toNepaliDigits(date.day)}`;
}

/** A BS date with its year: पुष १६, २०८३. */
export function bsDayWithYear(date) {
    return `${bsDay(date)}, ${toNepaliDigits(date.year)}`;
}

/** A month heading: पुष २०८३. */
export function bsMonthYear(year, month) {
    return `${BS_MONTHS_NE[month - 1]} ${toNepaliDigits(year)}`;
}

/** A Gregorian date in Nepali: ३१ डिसेम्बर २०२६. */
export function adDay(ad) {
    return `${toNepaliDigits(ad.day)} ${AD_MONTHS_NE[ad.month - 1]} ${toNepaliDigits(ad.year)}`;
}

/** The weekday of a BS date, in full: बिहीबार. */
export function weekdayName(date) {
    return WEEKDAYS_LONG_NE[weekdayOfBs(date)];
}

const MINUTE = 60000;

/** The parts of an instant by Nepal's clock: {hour, minute}, 24-hour. */
export function nepalClock(ms) {
    const minutes = Math.floor((ms + NEPAL_OFFSET_SECONDS * 1000) / MINUTE) % 1440;
    return {hour: Math.floor(minutes / 60), minute: minutes % 60};
}

/** An instant as a time of day in Nepali: साँझ ६:०५. */
export function nepalTime(ms) {
    const {hour, minute} = nepalClock(ms);
    const period = hour < 12 ? 'बिहान' : hour < 16 ? 'दिउँसो' : hour < 19 ? 'साँझ' : 'राति';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${period} ${toNepaliDigits(hour12)}:${toNepaliDigits(String(minute).padStart(2, '0'))}`;
}
