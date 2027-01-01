// The panchang against recorded almanac values: twenty-four days of Hamro
// Patro for 2083, one second-precision day from ashesh.com.np, NASA's new
// moon times for 2026, and sunrise and sunset recorded at Kathmandu.

import {assertEquals, assertThat, assertClose, test} from './harness.js';
import {DAYS} from './fixtures/panchanga-2083.js';

import {KARANAS, NAKSHATRAS, NEPAL_OFFSET_SECONDS, TITHI_NAMES, YOGAS, lunarMonth, nepalMidnight,
    panchanga, solarTimes, tithiAtSunrise, tithiName, pakshaOf} from '../src/calendar/panchanga.js';
import {julianDay, nextBoundary, elongation} from '../src/calendar/astronomy.js';
import {adToBs, bsToAd, daysInMonth, shiftDays} from '../src/calendar/bs-converter.js';

/** Minutes after midnight in Nepal time on the Gregorian day of a BS date. */
function minutesAfterMidnight(bs, instant) {
    return (instant - nepalMidnight(bsToAd(bs))) / 60000;
}

/** How far an instant is from a recorded clock time, which may be this morning or the next. */
function minutesFromRecorded(bs, instant, recorded) {
    const actual = minutesAfterMidnight(bs, instant);
    return Math.min(Math.abs(actual - recorded), Math.abs(actual - recorded - 1440));
}

// Three days of the recording that do not carry the tithi at sunrise. On
// 2083-08-05 and 2083-10-05 Ekadashi held at sunrise and ended twenty and
// eighty-seven minutes later; the almanac names such a day Dwadashi, by the
// rule for keeping the Ekadashi fast. On 2083-04-05 the site has Saptami
// until 5:35 AM, but Saptami ended at 4:35, before sunrise, as JPL Horizons
// confirms: it was Ashtami all day.
const NAMED_OTHERWISE = {'4-5': 8, '8-5': 11, '10-5': 11};

export default function run() {
    test('tithi, nakshatra, yoga and karana match Hamro Patro for 2083', () => {
        for (const [month, day, recorded, nakshatra, yoga, karana, sunrise, sunset, tithiEnd, nakshatraEnd, yogaEnd] of DAYS) {
            const bs = {year: 2083, month, day};
            const p = panchanga(bsToAd(bs));
            const label = `2083-${month}-${day}`;
            const tithi = NAMED_OTHERWISE[`${month}-${day}`] ?? recorded;

            assertEquals([p.tithi, p.nakshatra, p.yoga, p.karana], [tithi, nakshatra, yoga, karana],
                `${label}: ${tithiName(tithi)} / ${NAKSHATRAS[nakshatra]} / ${YOGAS[yoga]} / ${KARANAS[karana]}`);
            // The almanac rounds, computes with its own ephemerides, and prints
            // a clock time without saying which morning it belongs to.
            assertClose(minutesAfterMidnight(bs, p.sunrise), sunrise, 3, `${label} sunrise`);
            assertClose(minutesAfterMidnight(bs, p.sunset), sunset, 3, `${label} sunset`);
            assertClose(minutesFromRecorded(bs, p.tithiEnd, tithiEnd), 0, 8, `${label} tithi ends`);
            assertClose(minutesFromRecorded(bs, p.nakshatraEnd, nakshatraEnd), 0, 8, `${label} nakshatra ends`);
            assertClose(minutesFromRecorded(bs, p.yogaEnd, yogaEnd), 0, 8, `${label} yoga ends`);
        }
    });

    test('a second-precision day: 2026-09-19, Shukla Ashtami ending 15:43:24', () => {
        // ashesh.com.np panchang widget, recorded 2026-09-19.
        const p = panchanga({year: 2026, month: 9, day: 19});
        assertEquals([p.tithi, p.nakshatra, p.yoga, p.karana], [8, 18, 2, 0], 'names');
        assertEquals([tithiName(8), NAKSHATRAS[18], YOGAS[2], KARANAS[0]],
            ['अष्टमी', 'मूल', 'आयुष्मान्', 'बव'], 'spellings');
        const bs = adToBs({year: 2026, month: 9, day: 19});
        assertClose(minutesAfterMidnight(bs, p.sunrise), 5 * 60 + 51, 1, 'sunrise 05:51');
        assertClose(minutesAfterMidnight(bs, p.sunset), 18 * 60 + 6, 1, 'sunset 18:06');
        assertClose(minutesAfterMidnight(bs, p.tithiEnd), 15 * 60 + 43 + 24 / 60, 2, 'Ashtami ends 15:43:24');
        // The widget's moon runs a few minutes ahead of the ephemeris here.
        assertClose(minutesAfterMidnight(bs, p.nakshatraEnd), 25 * 60 + 58 + 54 / 60, 15, 'Mula ends 25:58:54');
        assertThat(p.karanaEnd >= p.sunrise && p.karanaEnd <= p.tithiEnd, 'the karana ends between sunrise and the tithi');
    });

    test('new moons of 2026 fall within two minutes of the NASA catalogue', () => {
        // Fred Espenak, Six Millennium Catalog of Phases of the Moon (UTC);
        // JPL Horizons confirms every one to within a couple of minutes.
        const espenak = [
            [1, 18, 19, 52], [2, 17, 12, 1], [3, 19, 1, 23], [4, 17, 11, 52],
            [5, 16, 20, 1], [6, 15, 2, 54], [7, 14, 9, 44], [8, 12, 17, 37],
            [9, 11, 3, 27], [10, 10, 15, 50], [11, 9, 7, 2], [12, 9, 0, 52],
        ];
        for (const [month, day, hour, minute] of espenak) {
            const start = Date.UTC(2026, month - 1, day) - 2 * 86400e3;
            const newMoon = nextBoundary(julianDay(start), 360, elongation) * 86400e3 - 2440587.5 * 86400e3;
            const expected = Date.UTC(2026, month - 1, day, hour, minute);
            assertClose((newMoon - expected) / 60000, 0, 2, `new moon 2026-${month}-${day}`);
        }
    });

    test('sunrise and sunset at Kathmandu on the solstices of 2025', () => {
        // Recorded at Kathmandu: 21 June 05:09 and 19:03; 21 December 06:51 and 17:14.
        const cases = [
            [[2025, 6, 21], 5 * 60 + 9, 19 * 60 + 3],
            [[2025, 12, 21], 6 * 60 + 51, 17 * 60 + 14],
        ];
        for (const [[year, month, day], rise, set] of cases) {
            const midnight = Date.UTC(year, month - 1, day) - NEPAL_OFFSET_SECONDS * 1000;
            const times = solarTimes({year, month, day});
            assertClose((times.sunrise - midnight) / 60000, rise, 1, `${year}-${month}-${day} sunrise`);
            assertClose((times.sunset - midnight) / 60000, set, 1, `${year}-${month}-${day} sunset`);
        }
    });

    test('the lunar month: the extra month of 2083 and the ones around it', () => {
        // Hamro Patro names the months of 2083 by Nepal Sambat: the lunation of
        // 17 May to 15 June 2026 is Anala, the extra one, and the others are
        // named for their month.
        const at = (year, month, day, hour = 0) => lunarMonth(julianDay(Date.UTC(year, month - 1, day, hour)));
        const extra = at(2026, 6, 3);
        assertThat(extra.leap, 'the month of 3 June 2026 is the extra one');
        assertClose((extra.start - julianDay(Date.UTC(2026, 4, 16, 20, 1))) * 1440, 0, 2, 'starts at the 16 May new moon');
        assertClose((extra.end - julianDay(Date.UTC(2026, 5, 15, 2, 54))) * 1440, 0, 2, 'ends at the 15 June new moon');

        // The month after it is the regular one of the same name, which the
        // festivals follow; the one before is another month altogether.
        const following = at(2026, 7, 4);
        assertThat(!following.leap && following.sign === extra.sign, 'July is the regular month of the same name');
        const before = at(2026, 5, 3);
        assertThat(!before.leap && before.sign !== extra.sign, 'May is another month');
    });

    test('every day of 2083 has a tithi one on from, the same as, or far behind the last', () => {
        let previous = null;
        for (let month = 1; month <= 12; month++) {
            for (let day = 1, length = daysInMonth(2083, month); day <= length; day++) {
                const tithi = tithiAtSunrise(bsToAd({year: 2083, month, day}));
                assertThat(Number.isInteger(tithi) && tithi >= 1 && tithi <= 30, `${month}/${day}: ${tithi}`);
                if (previous !== null) {
                    // A tithi lasts over nineteen hours, so a day is one on, the
                    // same, or one skipped.
                    const step = (tithi - previous + 30) % 30;
                    assertThat(step <= 2, `from ${previous} to ${tithi} on ${month}/${day}`);
                }
                previous = tithi;
            }
        }
        // 2026-12-31 was Krishna Ashtami; a week on it is Shukla Pratipada.
        assertEquals(tithiAtSunrise(bsToAd({year: 2083, month: 9, day: 16})), 23, '2083-09-16');
        assertEquals(tithiAtSunrise(bsToAd(shiftDays({year: 2083, month: 9, day: 16}, 7))), 30, 'a week later is Amavasya');
    });

    test('names and halves', () => {
        assertEquals(tithiName(1), 'प्रतिपदा', 'first');
        assertEquals(tithiName(15), 'पूर्णिमा', 'full moon');
        assertEquals(tithiName(16), 'प्रतिपदा', 'dark half starts again');
        assertEquals(tithiName(30), 'औंसी', 'new moon');
        assertEquals(TITHI_NAMES.length, 15, 'fifteen tithis a half');
        assertEquals([pakshaOf(1), pakshaOf(15), pakshaOf(16), pakshaOf(30)], [0, 0, 1, 1], 'halves');
        assertEquals([NAKSHATRAS.length, YOGAS.length, KARANAS.length], [27, 27, 11], 'table lengths');
        assertEquals(NAKSHATRAS[0], 'अश्विनी', 'first nakshatra');
    });
}
