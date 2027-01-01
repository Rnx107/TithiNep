// Bikram Sambat <-> Gregorian conversion.
//
// A BS date is a plain {year, month, day} object with month 1 = Baishakh. A
// "serial" is a day count: BS serials count days from 1992-01-01 BS, Gregorian
// serials count days from 1970-01-01 AD. Both are whole numbers, so no time
// zone, DST or leap second can touch a conversion.

import {FIRST_YEAR, LAST_YEAR, MONTH_LENGTHS} from './bs-data.js';

/** Gregorian serial of 1992-01-01 BS. */
const EPOCH = gregorianToSerial(1935, 4, 13);

/** Days from the start of the table to the first day of each year. */
const YEAR_START = [0];
for (const lengths of MONTH_LENGTHS)
    YEAR_START.push(YEAR_START[YEAR_START.length - 1] +
                    lengths.reduce((sum, n) => sum + n, 0));

/** Number of days the whole table covers. */
export const TOTAL_DAYS = YEAR_START[YEAR_START.length - 1];

/**
 * Days from 1970-01-01 to a proleptic Gregorian date, without validating it.
 *
 * Howard Hinnant's algorithm, https://howardhinnant.github.io/date_algorithms.html
 */
export function gregorianToSerial(year, month, day) {
    if (month <= 2)
        year -= 1;
    const era = Math.floor(year / 400);
    const yoe = year - era * 400;
    const mp = (month + 9) % 12;
    const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
}

/** The inverse of gregorianToSerial: a Gregorian serial to {year, month, day}. */
export function serialToGregorian(serial) {
    let z = serial + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) -
                            Math.floor(doe / 146096)) / 365);
    const year = yoe + era * 400;
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const month = mp < 10 ? mp + 3 : mp - 9;
    return {year: month <= 2 ? year + 1 : year, month, day};
}

/** Length of a Gregorian month, accounting for leap years. */
export function gregorianMonthLength(year, month) {
    switch (month) {
    case 2:
        return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
        return 30;
    default:
        return 31;
    }
}

/** Whether a {year, month, day} object names a real Gregorian date. */
export function isGregorianDate({year, month, day}) {
    return Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) &&
        month >= 1 && month <= 12 && day >= 1 && day <= gregorianMonthLength(year, month);
}

/**
 * Days in a BS month, or null for a month outside the bundled table.
 */
export function daysInMonth(year, month) {
    if (!Number.isInteger(year) || !Number.isInteger(month) ||
        year < FIRST_YEAR || year > LAST_YEAR || month < 1 || month > 12)
        return null;
    return MONTH_LENGTHS[year - FIRST_YEAR][month - 1];
}

/** Whether a {year, month, day} object names a real date inside the table. */
export function isBsDate({year, month, day}) {
    const length = daysInMonth(year, month);
    return length !== null && Number.isInteger(day) && day >= 1 && day <= length;
}

function checkBs(date) {
    if (!isBsDate(date))
        throw new RangeError(`Not a supported Bikram Sambat date: ${date.year}-${date.month}-${date.day}`);
}

/**
 * A BS date to its serial, counting from 1992-01-01 BS.
 *
 * @throws {RangeError} for a date outside the table
 */
export function bsToSerial(date) {
    checkBs(date);
    const lengths = MONTH_LENGTHS[date.year - FIRST_YEAR];
    let serial = YEAR_START[date.year - FIRST_YEAR] + date.day - 1;
    for (let month = 1; month < date.month; month++)
        serial += lengths[month - 1];
    return serial;
}

/**
 * A serial in [0, TOTAL_DAYS) to its BS date.
 *
 * @throws {RangeError} for a serial outside the table
 */
export function serialToBs(serial) {
    if (!Number.isInteger(serial) || serial < 0 || serial >= TOTAL_DAYS)
        throw new RangeError(`Bikram Sambat serial out of range: ${serial}`);

    // The last year that starts at or before the serial.
    let low = 0;
    let high = YEAR_START.length - 1;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (YEAR_START[middle] <= serial)
            low = middle;
        else
            high = middle;
    }

    const year = FIRST_YEAR + low;
    const lengths = MONTH_LENGTHS[low];
    let remaining = serial - YEAR_START[low];
    let month = 1;
    while (remaining >= lengths[month - 1])
        remaining -= lengths[month++ - 1];
    return {year, month, day: remaining + 1};
}

/**
 * A BS date to the Gregorian date it falls on.
 *
 * @throws {RangeError} for a date outside the table
 */
export function bsToAd(date) {
    return serialToGregorian(bsToSerial(date) + EPOCH);
}

/**
 * A Gregorian date to the BS date it falls on.
 *
 * @throws {RangeError} for an unreal date or one outside the table
 */
export function adToBs(date) {
    if (!isGregorianDate(date))
        throw new RangeError(`Not a Gregorian date: ${date.year}-${date.month}-${date.day}`);
    return serialToBs(gregorianToSerial(date.year, date.month, date.day) - EPOCH);
}

/**
 * Day of the week of a BS date: 0 for Sunday through 6 for Saturday.
 *
 * @throws {RangeError} for a date outside the table
 */
export function weekdayOfBs(date) {
    // Serials before 1970 are negative and JavaScript's % keeps the sign, so
    // wrap twice rather than once.
    return ((bsToSerial(date) + EPOCH + 4) % 7 + 7) % 7;
}

/**
 * The month `delta` months away from (year, month), as {year, month}, or null
 * when that month is outside the table.
 */
export function shiftMonth(year, month, delta) {
    const index = (year - FIRST_YEAR) * 12 + (month - 1) + delta;
    if (index < 0 || index >= (LAST_YEAR - FIRST_YEAR + 1) * 12)
        return null;
    return {year: FIRST_YEAR + Math.floor(index / 12), month: index % 12 + 1};
}

/**
 * The day `delta` days away from a BS date, or null when that leaves the table.
 */
export function shiftDays(date, delta) {
    const serial = bsToSerial(date) + delta;
    return serial >= 0 && serial < TOTAL_DAYS ? serialToBs(serial) : null;
}

/**
 * Whether two BS dates are the same day.
 */
export function sameDay(a, b) {
    return a.year === b.year && a.month === b.month && a.day === b.day;
}

/** 1 if a is after b, -1 if before, 0 if the same day. */
export function compareBs(a, b) {
    return Math.sign(bsToSerial(a) - bsToSerial(b));
}
