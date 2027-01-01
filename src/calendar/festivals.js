// Festivals that follow the moon, worked out for any Bikram Sambat year.
//
// A festival is the day whose sunrise tithi, in the regular lunar month that
// began with the sun in a given sign, is a given tithi: Dashami of the month
// that began in Virgo, for instance, is Vijaya Dashami. If the tithi is at
// two sunrises in a row the festival is on the first; if it falls between two
// sunrises and names no day, the day it holds at noon stands in. Maha
// Shivaratri goes by midnight instead: the night Chaturdashi holds at its
// middle is the festival's.
//
// This is the rule the daily tithi column of an almanac follows, and it
// reproduces the published dates of the festivals in most years. The
// Panchanga Nirnayak Samiti moves a few days a year by its own reckoning
// (Fulpati, Maha Ashtami, Vijaya Dashami and Laxmi Puja in 2083), which is
// why the published dates in holiday-data.js take precedence over these.

import {bsToAd, bsToSerial, daysInMonth, shiftDays} from './bs-converter.js';
import {elongation, julianDay} from './astronomy.js';
import {lunarMonth, nepalMidnight, solarTimes} from './panchanga.js';
import {CULTURAL, RELIGIOUS} from './holiday-data.js';

// The sign the sun was in when the lunar month began: Mesha is Aries.
// The sign the sun was in at the new moon that began the lunar month, which
// is how the month takes its name: Mesha is Aries, so the month that began
// with the sun there is Vaishakha.
const MESHA = 0;
const KARKA = 3;
const SIMHA = 4;
const KANYA = 5;
const TULA = 6;
const VRISHCHIKA = 7;
const MAKARA = 9;
const KUMBHA = 10;
const MEENA = 11;

const CHATURDASHI = 29;

/** Festivals by lunar month and tithi at sunrise. */
export const LUNAR_FESTIVALS = [
    {key: 'akshaya-tritiya', name: 'अक्षय तृतीया', sign: MESHA, tithi: 3},
    {key: 'buddha-jayanti', name: 'बुद्धजयन्ती', sign: MESHA, tithi: 15},
    {key: 'ubhauli', name: 'उभौली', sign: MESHA, tithi: 15, kind: CULTURAL},
    {key: 'nag-panchami', name: 'नागपञ्चमी', sign: KARKA, tithi: 5},
    {key: 'janai-purnima', name: 'जनैपूर्णिमा', sign: KARKA, tithi: 15},
    {key: 'janmashtami', name: 'श्रीकृष्णजन्माष्टमी', sign: KARKA, tithi: 23},
    {key: 'teej', name: 'हरितालिका तीज', sign: SIMHA, tithi: 3},
    {key: 'ghatasthapana', name: 'घटस्थापना', sign: KANYA, tithi: 1},
    {key: 'fulpati', name: 'फुलपाति', sign: KANYA, tithi: 7},
    {key: 'maha-ashtami', name: 'महाष्टमी', sign: KANYA, tithi: 8},
    {key: 'maha-navami', name: 'महानवमी', sign: KANYA, tithi: 9},
    {key: 'vijaya-dashami', name: 'विजया दशमी', sign: KANYA, tithi: 10},
    {key: 'dhan-trayodashi', name: 'धन्त्रयोदशी', sign: KANYA, tithi: 28},
    {key: 'kag-tihar', name: 'कागतिहार', sign: KANYA, tithi: 28},
    {key: 'kukur-tihar', name: 'कुकुरतिहार · नरकचतुर्दशी', sign: KANYA, tithi: 29},
    {key: 'laxmi-puja', name: 'लक्ष्मीपूजा', sign: KANYA, tithi: 30},
    {key: 'gai-puja', name: 'गाईपूजा', sign: KANYA, tithi: 30},
    {key: 'govardhan-puja', name: 'गोवर्धनपूजा', sign: TULA, tithi: 1},
    {key: 'mha-puja', name: 'म्हपूजा', sign: TULA, tithi: 1, kind: CULTURAL},
    {key: 'bhai-tika', name: 'भाइटीका', sign: TULA, tithi: 2},
    {key: 'chhath', name: 'छठपर्व', sign: TULA, tithi: 6},
    {key: 'dhanya-purnima', name: 'धान्यपूर्णिमा', sign: VRISHCHIKA, tithi: 15},
    {key: 'basanta-panchami', name: 'वसन्त पञ्चमी', sign: MAKARA, tithi: 5},
    {key: 'fagu-purnima', name: 'फागु पूर्णिमा', sign: KUMBHA, tithi: 15},
    {key: 'ram-navami', name: 'रामनवमी', sign: MEENA, tithi: 9},
];

/** Festivals a fixed number of days after another one. */
const OFFSET_FESTIVALS = [
    {key: 'gai-jatra', name: 'गाईजात्रा', after: 'janai-purnima', days: 1, kind: CULTURAL},
    {key: 'rishi-panchami', name: 'ऋषिपञ्चमी', after: 'teej', days: 1},
    {key: 'holi-terai', name: 'तराई होली', after: 'fagu-purnima', days: 1},
];

const cache = new Map();

/**
 * The festivals of a Bikram Sambat year, earliest first, each
 * {key, name, kind, date}. A festival that falls twice in the year, as Ram
 * Navami does when the same lunar month comes round at both ends, is listed
 * twice. Computed once per year and kept for the last few years looked at.
 */
export function festivalsOfYear(year) {
    let festivals = cache.get(year);
    if (!festivals) {
        festivals = compute(year);
        cache.set(year, festivals);
        if (cache.size > 6)
            cache.delete(cache.keys().next().value);
    }
    return festivals;
}

function compute(year) {
    const days = scanDays(year);
    const festivals = [];

    for (const {sign, tithi, key, name} of LUNAR_FESTIVALS) {
        for (const run of monthRuns(days, sign)) {
            const day = festivalDay(days, run, tithi);
            if (day)
                festivals.push({key, name, kind: kindOf(key), date: day.date});
        }
    }

    for (const {key, name, after, days: offset, kind} of OFFSET_FESTIVALS) {
        for (const base of festivals.filter(festival => festival.key === after)) {
            const date = shiftDays(base.date, offset);
            if (date && date.year === year)
                festivals.push({key, name, kind: kind ?? RELIGIOUS, date});
        }
    }

    for (const run of monthRuns(days, MAKARA)) {
        // Night runs from sunset to the next sunrise; the festival is the day
        // whose night has Chaturdashi at its middle. A short Chaturdashi can
        // hold at sunrise and at neither midnight: then sunrise decides, as
        // for the other festivals.
        let nights = run.filter(day => {
            if (day.tithi !== CHATURDASHI && day.tithi !== CHATURDASHI - 1)
                return false;
            const next = days[day.i + 1];
            return next && tithiAt((day.sunset + next.sunrise) / 2) === CHATURDASHI;
        });
        if (nights.length === 0)
            nights = [festivalDay(days, run, CHATURDASHI)].filter(Boolean);
        for (const day of nights)
            festivals.push({key: 'shivaratri', name: 'महाशिवरात्रि', kind: RELIGIOUS, date: day.date});
    }

    return festivals.sort((a, b) => bsToSerial(a.date) - bsToSerial(b.date));
}

/** The kind of a festival from the table, religious unless it says otherwise. */
function kindOf(key) {
    return LUNAR_FESTIVALS.find(festival => festival.key === key).kind ?? RELIGIOUS;
}

/**
 * The runs of consecutive days of the year that lie in the regular lunar
 * month that began with the sun in `sign`. The month can come round twice in
 * one year, at its two ends, so there may be two runs.
 */
function monthRuns(days, sign) {
    const runs = [];
    let run = null;
    days.forEach((day, i) => {
        if (day.sign !== sign || day.leap) {
            run = null;
        } else {
            if (!run) {
                run = [];
                runs.push(run);
            }
            run.push({...day, i});
        }
    });
    return runs;
}

/** The tithi current at an instant: 1 to 30, counting from shukla pratipada. */
function tithiAt(ms) {
    return Math.floor(elongation(julianDay(ms)) / 12) + 1;
}

/**
 * Every day of the year with its sunrise tithi and the lunar month it is in.
 * The month is only worked out again once a new moon has passed, which shows
 * as the moon's lead over the sun dropping back.
 */
function scanDays(year) {
    const days = [];
    let month = null;
    let lastAngle = -1;
    for (let monthNumber = 1; monthNumber <= 12; monthNumber++) {
        for (let day = 1, length = daysInMonth(year, monthNumber); day <= length; day++) {
            const date = {year, month: monthNumber, day};
            const {sunrise, sunset} = solarTimes(bsToAd(date));
            const angle = elongation(julianDay(sunrise));
            if (angle < lastAngle)
                month = null;
            lastAngle = angle;
            if (month === null)
                month = lunarMonth(julianDay(sunrise));
            days.push({date, sunrise, sunset, tithi: Math.floor(angle / 12) + 1,
                sign: month.sign, leap: month.leap});
        }
    }
    return days;
}

/**
 * The day of one run of a lunar month whose sunrise tithi is `tithi`.
 *
 * A tithi that names two days in a row keeps the festival on the first. One that runs
 * from sunrise to sunrise without being at either names no day: then the day
 * it holds at noon, or failing that at sunset, carries the festival. Only the
 * run's own days and the two just outside it are considered.
 */
function festivalDay(days, run, tithi) {
    const atSunrise = run.filter(day => day.tithi === tithi);
    if (atSunrise.length > 0)
        return atSunrise[0];

    const first = run[0].i;
    const last = run[run.length - 1].i;
    const adjacent = [];
    for (let i = Math.max(0, first - 1); i < Math.min(days.length, last + 2); i++)
        if (days[i].tithi === tithi - 1 || days[i].tithi === tithi + 1 ||
            (tithi === 1 && days[i].tithi === 30) || (tithi === 30 && days[i].tithi === 1))
            adjacent.push(days[i]);
    return adjacent.find(day => tithiAt(nepalMidnight(bsToAd(day.date)) + 12 * 3600e3) === tithi) ??
        adjacent.find(day => tithiAt(day.sunset) === tithi) ?? null;
}

