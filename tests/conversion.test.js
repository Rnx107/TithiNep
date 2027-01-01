// Bikram Sambat <-> Gregorian conversion, against published reference dates
// and the independent month-boundary table in fixtures/bs-month-boundaries.js.

import {assertEquals, assertThat, test} from './harness.js';
import {MONTHS} from './fixtures/bs-month-boundaries.js';

import {FIRST_YEAR, LAST_YEAR, MONTH_LENGTHS, PROVISIONAL_FROM} from '../src/calendar/bs-data.js';
import {
    TOTAL_DAYS,
    adToBs,
    bsToAd,
    bsToSerial,
    compareBs,
    daysInMonth,
    gregorianToSerial,
    isBsDate,
    isGregorianDate,
    sameDay,
    serialToBs,
    serialToGregorian,
    shiftDays,
    shiftMonth,
    weekdayOfBs,
} from '../src/calendar/bs-converter.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function throwsRangeError(fn) {
    try {
        fn();
    } catch (error) {
        return error instanceof RangeError;
    }
    return false;
}

export default function run() {
    test('published reference dates convert in both directions', () => {
        // Each is a date both sources for the table agree on; most are New
        // Years, which depend on every year length before them.
        const cases = [
            [[1992, 1, 1], [1935, 4, 13]],
            [[2000, 1, 1], [1943, 4, 14]],
            [[2065, 2, 15], [2008, 5, 28]],
            [[2072, 6, 3], [2015, 9, 20]],
            [[2077, 1, 1], [2020, 4, 13]],
            [[2080, 1, 1], [2023, 4, 14]],
            [[2081, 1, 1], [2024, 4, 13]],
            [[2082, 1, 1], [2025, 4, 14]],
            [[2083, 1, 1], [2026, 4, 14]],
            [[2083, 4, 30], [2026, 8, 15]],
            [[2084, 1, 1], [2027, 4, 14]],
        ];
        for (const [bs, ad] of cases) {
            const bsDate = {year: bs[0], month: bs[1], day: bs[2]};
            const adDate = {year: ad[0], month: ad[1], day: ad[2]};
            assertEquals(bsToAd(bsDate), adDate, `${bs.join('-')} to AD`);
            assertEquals(adToBs(adDate), bsDate, `${ad.join('-')} to BS`);
        }
    });

    test('the table is well formed', () => {
        assertEquals(MONTH_LENGTHS.length, LAST_YEAR - FIRST_YEAR + 1, 'one row per year');
        for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
            const lengths = MONTH_LENGTHS[year - FIRST_YEAR];
            assertEquals(lengths.length, 12, `${year} has twelve months`);
            assertThat(lengths.every(n => n >= 29 && n <= 32), `${year}: ${lengths}`);
            const total = lengths.reduce((a, b) => a + b, 0);
            assertThat(total === 365 || total === 366, `${year} totals ${total} days`);
        }
        assertThat(PROVISIONAL_FROM > 2083, 'the current year is published');
    });

    test('every month boundary matches the independent reference', () => {
        for (const [year, months] of Object.entries(MONTHS)) {
            for (let month = 1; month <= 12; month++) {
                const [firstAd, lastAd, weekday, length] = months[month - 1];
                const y = Number(year);
                assertEquals(daysInMonth(y, month), length, `${year}-${month} length`);

                const first = {year: y, month, day: 1};
                const last = {year: y, month, day: length};
                const toAd = date => bsToAd(date);
                assertEquals(toAd(first), {...parseAd(firstAd)}, `${year}-${month}-1`);
                assertEquals(toAd(last), {...parseAd(lastAd)}, `${year}-${month}-${length}`);
                assertEquals(WEEKDAYS[weekdayOfBs(first)], weekday, `${year}-${month}-1 weekday`);

                assertEquals(adToBs(parseAd(firstAd)), first, `${firstAd} to BS`);
                assertEquals(adToBs(parseAd(lastAd)), last, `${lastAd} to BS`);
            }
        }
    });

    test('every date survives BS to AD to BS unchanged', () => {
        for (let serial = 0; serial < TOTAL_DAYS; serial++) {
            const bs = serialToBs(serial);
            assertEquals(bsToSerial(bs), serial, 'serial');
            assertEquals(adToBs(bsToAd(bs)), bs, `day ${serial}`);
        }
    });

    test('consecutive days stay consecutive across months and years', () => {
        for (let year = FIRST_YEAR; year < LAST_YEAR; year++) {
            const end = {year, month: 12, day: daysInMonth(year, 12)};
            assertEquals(shiftDays(end, 1), {year: year + 1, month: 1, day: 1}, `after ${year}`);
            assertEquals(bsToSerial({year: year + 1, month: 1, day: 1}) - bsToSerial(end), 1, `${year} joins`);
        }
        // The first and last days of the table convert and stop there.
        const first = {year: FIRST_YEAR, month: 1, day: 1};
        const last = {year: LAST_YEAR, month: 12, day: daysInMonth(LAST_YEAR, 12)};
        assertEquals(shiftDays(first, -1), null, 'before the table');
        assertEquals(shiftDays(last, 1), null, 'after the table');
        assertEquals(bsToSerial(last), TOTAL_DAYS - 1, 'last serial');
    });

    test('weekdays follow the Gregorian calendar', () => {
        // 2026-08-15 is a Saturday, and a week later is a Saturday too.
        assertEquals(weekdayOfBs({year: 2083, month: 4, day: 30}), 6, '2083-04-30');
        assertEquals(weekdayOfBs({year: 2083, month: 5, day: 6}), 6, '2083-05-06');
        assertEquals(weekdayOfBs({year: 2083, month: 9, day: 16}), 4, '2083-09-16 is a Friday');
        // Cross-check against a date arithmetic that knows nothing of BS.
        const unixDay = Math.floor(Date.UTC(2026, 11, 31) / 86400000);
        const ad = bsToAd({year: 2083, month: 9, day: 16});
        assertEquals([ad.year, ad.month, ad.day], [2026, 12, 31], 'today');
        assertEquals(weekdayOfBs({year: 2083, month: 9, day: 16}), (unixDay + 4) % 7, 'from Unix');
    });

    test('invalid and out-of-range dates are rejected', () => {
        assertThat(!isBsDate({year: 2083, month: 4, day: 32}), 'day past the month');
        assertThat(!isBsDate({year: 2083, month: 4, day: 0}), 'day zero');
        assertThat(!isBsDate({year: 2083, month: 13, day: 1}), 'month 13');
        assertThat(!isBsDate({year: 2083, month: 0, day: 1}), 'month 0');
        assertThat(!isBsDate({year: 2083, month: 4, day: 1.5}), 'fractional day');
        assertThat(!isBsDate({year: LAST_YEAR + 1, month: 1, day: 1}), 'year after the table');
        assertThat(!isBsDate({year: FIRST_YEAR - 1, month: 12, day: 30}), 'year before the table');
        assertEquals(daysInMonth(2091, 1), null, 'no lengths past the table');
        assertEquals(daysInMonth(2083, 12), 30, '2083 Chaitra has 30 days');
        assertEquals(daysInMonth(2083, 3), 32, '2083 Asar has 32 days');
        assertEquals(daysInMonth(2083, 8), 29, '2083 Mangsir has 29 days');
        assertEquals(daysInMonth(2083, 9), 30, '2083 Poush has 30 days');
        assertEquals(daysInMonth(2083, 10), 29, '2083 Magh has 29 days');

        assertThat(throwsRangeError(() => bsToAd({year: 2083, month: 4, day: 32})), 'BS day 32');
        assertThat(throwsRangeError(() => bsToAd({year: 2091, month: 1, day: 1})), 'BS 2091');
        assertThat(throwsRangeError(() => adToBs({year: 2026, month: 2, day: 29})), 'AD 2026-02-29');
        assertThat(throwsRangeError(() => adToBs({year: 1935, month: 4, day: 12})), 'day before the table');
        assertThat(throwsRangeError(() => adToBs({year: 0, month: 13, day: 1})), 'month 13');
        assertThat(throwsRangeError(() => serialToBs(TOTAL_DAYS)), 'serial past the table');
        assertThat(throwsRangeError(() => serialToBs(-1)), 'negative serial');

        assertThat(isBsDate({year: 2083, month: 3, day: 32}), 'Asar 2083 has 32 days');
        assertThat(isGregorianDate({year: 2024, month: 2, day: 29}), 'leap day');
        assertThat(!isGregorianDate({year: 2100, month: 2, day: 29}), 'century is not a leap year');
        assertThat(isGregorianDate({year: 2000, month: 2, day: 29}), '400-year leap day');
        // The first and last days of the table are real Gregorian dates.
        assertEquals(bsToAd({year: FIRST_YEAR, month: 1, day: 1}), {year: 1935, month: 4, day: 13}, 'first day');
        assertEquals(weekdayOfBs({year: FIRST_YEAR, month: 1, day: 1}), 6, '1992-01-01 was a Saturday');
        assertThat(isGregorianDate(bsToAd({year: LAST_YEAR, month: 12, day: daysInMonth(LAST_YEAR, 12)})), 'last day');
    });

    test('Gregorian serial arithmetic is self-consistent', () => {
        assertEquals(gregorianToSerial(1970, 1, 1), 0, 'the epoch');
        assertEquals(serialToGregorian(0), {year: 1970, month: 1, day: 1}, 'the epoch');
        assertEquals(gregorianToSerial(2000, 3, 1), 11017, 'after a leap February');
        assertEquals(serialToGregorian(11017), {year: 2000, month: 3, day: 1}, 'round trip');
        for (let serial = -45920; serial < 70000; serial += 7) {
            const {year, month, day} = serialToGregorian(serial);
            assertEquals(gregorianToSerial(year, month, day), serial, `serial ${serial}`);
        }
    });

    test('month navigation crosses years in both directions', () => {
        assertEquals(shiftMonth(2083, 12, 1), {year: 2084, month: 1}, 'into next year');
        assertEquals(shiftMonth(2083, 1, -1), {year: 2082, month: 12}, 'into last year');
        assertEquals(shiftMonth(2083, 6, -6), {year: 2082, month: 12}, 'six back');
        assertEquals(shiftMonth(2083, 6, 12), {year: 2084, month: 6}, 'a year ahead');
        assertEquals(shiftMonth(2083, 6, 0), {year: 2083, month: 6}, 'no change');
        assertEquals(shiftMonth(1992, 1, -1), null, 'before the table');
        assertEquals(shiftMonth(2090, 12, 1), null, 'after the table');
    });

    test('comparing and matching dates', () => {
        const a = {year: 2083, month: 9, day: 16};
        const b = {year: 2083, month: 10, day: 1};
        const c = {year: 2084, month: 1, day: 1};
        assertEquals(compareBs(a, b), -1, 'a before b');
        assertEquals(compareBs(b, a), 1, 'b after a');
        assertEquals(compareBs(a, {...a}), 0, 'same day');
        assertEquals(compareBs(b, c), -1, 'across years');
        assertThat(sameDay(a, {...a}), 'copy is the same day');
        assertThat(!sameDay(a, b), 'other day is not');
        assertEquals(shiftDays({year: 2083, month: 9, day: 30}, 1), {year: 2083, month: 10, day: 1}, 'into Magh');
    });
}

function parseAd(text) {
    const [y, m, d] = text.split('-').map(Number);
    return {year: y, month: m, day: d};
}
