// How dates and times are written, and where the Nepali day begins.

import {assertEquals, assertThat, test} from './harness.js';
import {adDay, bsDay, bsDayWithYear, bsMonthYear, nepalTime, weekdayName} from '../src/utils/format.js';
import {bsDateAt, nepalMidnightAfter} from '../src/utils/clock.js';
import {toNepaliDigits, toAsciiDigits} from '../src/utils/nepali-numerals.js';

export default function run() {
    test('dates are written as a Nepali calendar writes them', () => {
        const date = {year: 2083, month: 9, day: 16};
        assertEquals(bsDay(date), 'पुष १६', 'day');
        assertEquals(bsDayWithYear(date), 'पुष १६, २०८३', 'with year');
        assertEquals(bsMonthYear(2083, 9), 'पुष २०८३', 'heading');
        assertEquals(weekdayName(date), 'बिहीबार', '2026-12-31 was a Thursday');
        assertEquals(adDay({year: 2026, month: 12, day: 31}), '३१ डिसेम्बर २०२६', 'Gregorian');
        assertEquals(bsDay({year: 2083, month: 3, day: 32}), 'असार ३२', 'the long month');
    });

    test('numerals convert both ways', () => {
        assertEquals(toNepaliDigits(2083), '२०८३', 'to Nepali');
        assertEquals(toNepaliDigits('२०८३ abc'), '२०८३ abc', 'other characters pass through');
        assertEquals(toAsciiDigits('१६/२०८३'), '16/2083', 'to ASCII');
        assertEquals(toNepaliDigits('07'), '०७', 'keeps the zero');
    });

    test('times of day are Nepali', () => {
        // 2026-12-31 05:04 in Kathmandu was 23:19 UTC the evening before.
        const morning = Date.UTC(2026, 11, 30, 23, 19);
        assertEquals(nepalTime(morning), 'बिहान ५:०४', 'before noon');
        assertEquals(nepalTime(Date.UTC(2026, 11, 31, 6, 30)), 'दिउँसो १२:१५', 'just after noon');
        assertEquals(nepalTime(Date.UTC(2026, 11, 31, 10, 31)), 'साँझ ४:१६', 'evening');
        assertEquals(nepalTime(Date.UTC(2026, 11, 31, 14, 15)), 'राति ८:००', 'night');
        assertEquals(nepalTime(Date.UTC(2027, 0, 1, 0, 0)), 'बिहान ५:४५', 'UTC midnight');
    });

    test('the Nepali day runs from midnight to midnight in Nepal', () => {
        // 1 January 2027, which is Poush 17, begins in Kathmandu at 18:15 UTC on 31 December.
        const midnight = Date.UTC(2026, 11, 31, 18, 15);
        assertEquals(bsDateAt(midnight - 60000), {year: 2083, month: 9, day: 16}, 'a minute before is still Poush 16');
        assertEquals(bsDateAt(midnight), {year: 2083, month: 9, day: 17}, 'Poush 17 begins');
        assertEquals(bsDateAt(Date.UTC(2026, 11, 31, 12, 0)), {year: 2083, month: 9, day: 16}, 'midday UTC');
        assertEquals(nepalMidnightAfter(midnight - 60000), midnight, 'the next midnight');
        assertEquals(nepalMidnightAfter(midnight + 1), midnight + 86400000, 'the one after that');
        assertEquals(bsDateAt(Date.UTC(2100, 0, 1)), null, 'past the table');
    });
}
