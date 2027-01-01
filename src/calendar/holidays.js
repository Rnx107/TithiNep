// What is observed on a Bikram Sambat day, and whether the government has
// declared it a holiday.
//
// Three sources are layered, in order of authority: the published list for a
// year (holiday-data.js), the festivals worked out from the moon
// (festivals.js), and the days that fall on the same date every year. A
// festival the published list already dates is not computed again, and only
// the published list makes anything a holiday.

import {
    CULTURAL,
    FIXED_DAYS,
    FIXED_GREGORIAN_DAYS,
    NATIONAL,
    OFFICIAL_YEARS,
    RELIGIOUS,
} from './holiday-data.js';
import {festivalsOfYear} from './festivals.js';
import {LAST_YEAR} from './bs-data.js';
import {adToBs, bsToAd, bsToSerial, compareBs, serialToBs, shiftDays} from './bs-converter.js';

const NO_EVENTS = [];

/** What kind of day an event marks, in Nepali. */
export const KIND_LABELS = {
    [RELIGIOUS]: 'धार्मिक पर्व',
    [CULTURAL]: 'सांस्कृतिक पर्व',
    [NATIONAL]: 'राष्ट्रिय दिवस',
};

/** The days a published entry covers, from its date to its `to` if it has one. */
function daysCovered(year, entry) {
    const dates = [];
    const last = entry.to ?? entry.date;
    for (let date = {year, month: entry.date[0], day: entry.date[1]};
        compareBs(date, {year, month: last[0], day: last[1]}) <= 0;
        date = shiftDays(date, 1))
        dates.push(date);
    return dates;
}

/** The Gregorian fixed days that fall in a Bikram Sambat year. */
function gregorianDaysOf(year) {
    const start = bsToAd({year, month: 1, day: 1}).year;
    const days = [];
    for (const fixed of FIXED_GREGORIAN_DAYS) {
        for (const adYear of [start - 1, start, start + 1]) {
            let date;
            try {
                date = adToBs({year: adYear, month: fixed.date[0], day: fixed.date[1]});
            } catch (error) {
                continue; // before or after the table
            }
            if (date.year === year)
                days.push({...fixed, date});
        }
    }
    return days;
}

const indexes = new Map();

/** A year's events indexed by BS serial, built once and kept for the last few years looked at. */
function yearIndex(year) {
    let index = indexes.get(year);
    if (!index) {
        index = buildYear(year);
        indexes.set(year, index);
        if (indexes.size > 6)
            indexes.delete(indexes.keys().next().value);
    }
    return index;
}

function buildYear(year) {
    const byDay = new Map();
    const add = (date, event) => {
        const serial = bsToSerial(date);
        if (!byDay.has(serial))
            byDay.set(serial, []);
        byDay.get(serial).push(event);
    };

    const official = OFFICIAL_YEARS[year];
    const entries = official
        ? official.entries.map(entry => [entry, daysCovered(year, entry)])
        : [];

    // Which days the government declared off comes first, so every event on
    // such a day can say so. A nationwide day stays nationwide even if a
    // scoped one shares the date.
    const holidays = new Map();
    for (const [entry, dates] of entries) {
        if (!entry.holiday)
            continue;
        for (const date of dates) {
            const serial = bsToSerial(date);
            if (entry.holiday === 'nationwide' || !holidays.has(serial))
                holidays.set(serial, entry.holiday);
        }
    }
    const status = date => holidays.get(bsToSerial(date)) ?? null;

    const dated = new Set();
    for (const [entry, dates] of entries) {
        if (entry.key)
            dated.add(entry.key);
        for (const date of dates)
            add(date, {key: entry.key ?? null, name: entry.name, kind: entry.kind,
                holiday: status(date), scope: entry.scope ?? null, official: true});
    }

    for (const {key, name, kind, date} of festivalsOfYear(year)) {
        if (dated.has(key))
            continue;
        add(date, {key, name, kind, holiday: status(date), scope: null, official: false});
    }

    for (const {key, name, kind, date} of [
        ...FIXED_DAYS.map(fixed => ({...fixed, date: {year, month: fixed.date[0], day: fixed.date[1]}})),
        ...gregorianDaysOf(year),
    ]) {
        if (dated.has(key))
            continue;
        add(date, {key, name, kind, holiday: status(date), scope: null, official: official !== undefined});
    }

    // Named festivals first; the range entries that only say which festival
    // season the day belongs to come last.
    const season = event => event.key === 'dashain' || event.key === 'tihar';
    for (const events of byDay.values())
        events.sort((a, b) => Number(season(a)) - Number(season(b)));

    return {byDay, days: [...byDay.keys()].sort((a, b) => a - b)};
}

/** Position of the first element of a sorted array that is at least `value`. */
function lowerBound(array, value) {
    let low = 0;
    let high = array.length;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (array[middle] < value)
            low = middle + 1;
        else
            high = middle;
    }
    return low;
}

/**
 * The events of a Bikram Sambat day, each
 * {key, name, kind, holiday, scope, official}: `holiday` is 'nationwide',
 * 'scoped' or null, and `scope` says for whom a scoped day is off.
 *
 * @throws {RangeError} for a date outside the table
 */
export function eventsOn(date) {
    return yearIndex(date.year).byDay.get(bsToSerial(date)) ?? NO_EVENTS;
}

/**
 * The next `count` days from `from` on that have something on them, earliest
 * first: {date, ad, events, holiday, scope}. Fewer if the table runs out.
 *
 * @throws {RangeError} for a date outside the table
 */
export function upcoming(from, count) {
    const result = [];
    let year = from.year;
    let position = lowerBound(yearIndex(year).days, bsToSerial(from));

    while (result.length < count && year <= LAST_YEAR) {
        const index = yearIndex(year);
        if (position >= index.days.length) {
            year += 1;
            position = 0;
            continue;
        }
        const date = serialToBs(index.days[position++]);
        const events = index.byDay.get(bsToSerial(date));
        result.push({
            date,
            ad: bsToAd(date),
            events,
            holiday: holidayOf(events),
            scope: events.find(event => event.scope)?.scope ?? null,
        });
    }
    return result;
}

function holidayOf(events) {
    if (events.some(event => event.holiday === 'nationwide'))
        return 'nationwide';
    return events.some(event => event.holiday === 'scoped') ? 'scoped' : null;
}
