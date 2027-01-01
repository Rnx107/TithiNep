// Holidays: the government's list for 2083, what the festival rules
// reproduce and where they differ, and which days are off for whom.

import {assertEquals, assertThat, test} from './harness.js';
import {OFFICIAL_YEARS} from '../src/calendar/holiday-data.js';
import {LUNAR_FESTIVALS, festivalsOfYear} from '../src/calendar/festivals.js';
import {adToBs, bsToSerial, bsToAd, daysInMonth} from '../src/calendar/bs-converter.js';
import {KIND_LABELS, eventsOn, upcoming} from '../src/calendar/holidays.js';
import {FIRST_YEAR, LAST_YEAR} from '../src/calendar/bs-data.js';


const bs = (year, month, day) => ({year, month, day});
const ymd = date => [date.year, date.month, date.day];

/** The BS dates, earliest first, that the rules give for a festival in a year. */
function ruleDates(year, key) {
    return festivalsOfYear(year).filter(festival => festival.key === key).map(festival => festival.date);
}

/** The one Gregorian [year, month, day] a rule gives, failing unless the festival comes round once. */
function gregorianRuleDate(year, key) {
    const dates = ruleDates(year, key);
    assertThat(dates.length === 1, `${key} ${year} comes round once, not ${dates.length} times`);
    return ymd(bsToAd(dates[0]));
}

export default function run() {
    test('the published list for 2083 converts to the dates the government gave', () => {
        // Home Ministry notice of 2082/11/18, with its Gregorian dates.
        const rows = [
            [1, 1, 2026, 4, 14], [1, 18, 2026, 5, 1], [2, 15, 2026, 5, 29],
            [5, 12, 2026, 8, 28], [5, 13, 2026, 8, 29], [5, 19, 2026, 9, 4], [5, 29, 2026, 9, 14],
            [6, 3, 2026, 9, 19], [6, 9, 2026, 9, 25], [6, 18, 2026, 10, 4], [6, 25, 2026, 10, 11],
            [6, 31, 2026, 10, 17], [7, 6, 2026, 10, 23],
            [7, 22, 2026, 11, 8], [7, 26, 2026, 11, 12], [7, 25, 2026, 11, 11], [7, 29, 2026, 11, 15],
            [8, 17, 2026, 12, 3], [9, 9, 2026, 12, 24], [9, 10, 2026, 12, 25], [9, 15, 2026, 12, 30],
            [9, 27, 2027, 1, 11], [10, 1, 2027, 1, 15], [10, 16, 2027, 1, 30], [10, 24, 2027, 2, 7],
            [10, 28, 2027, 2, 11], [11, 7, 2027, 2, 19], [11, 22, 2027, 3, 6], [11, 24, 2027, 3, 8],
            [11, 25, 2027, 3, 9], [12, 7, 2027, 3, 21], [12, 8, 2027, 3, 22], [12, 23, 2027, 4, 6],
        ];
        for (const [month, day, year, adMonth, adDay] of rows) {
            const date = bs(2083, month, day);
            assertEquals(ymd(bsToAd(date)), [year, adMonth, adDay], `2083-${month}-${day}`);
            assertEquals(adToBs({year, month: adMonth, day: adDay}), date, `${year}-${adMonth}-${adDay}`);
        }

        // Every entry of the list is on the day it names, marked as published.
        for (const entry of OFFICIAL_YEARS[2083].entries) {
            const events = eventsOn(bs(2083, entry.date[0], entry.date[1]));
            assertThat(events.some(event => event.name === entry.name && event.official), `${entry.name} on ${entry.date}`);
            assertThat(events.filter(event => (event.key ?? null) === (entry.key ?? null) && (entry.key || event.name === entry.name)).length === 1,
                `${entry.name} is listed once on ${entry.date}`);
        }
    });

    test('the rules reproduce the published dates of 2083, except the days the committee moved', () => {
        // What the sunrise tithi gives differs from what the Panchanga
        // Nirnayak Samiti fixed on exactly these days in 2083: each is a
        // tithi boundary within hours of sunrise, where its reckoning is the
        // authority. The published date is the one shown.
        const moved = {
            'fulpati': [6, 31], 'maha-ashtami': [7, 1], 'vijaya-dashami': [7, 3],
            'dhan-trayodashi': [7, 20], 'laxmi-puja': [7, 22], 'fagu-purnima': [12, 7], 'holi-terai': [12, 8],
        };
        const differing = [];
        let agreeing = 0;
        for (const festival of festivalsOfYear(2083)) {
            const published = OFFICIAL_YEARS[2083].entries.find(entry => entry.key === festival.key);
            if (!published)
                continue;
            if (published.date[0] === festival.date.month && published.date[1] === festival.date.day)
                agreeing++;
            else
                differing.push(festival.key);
        }
        assertThat(agreeing >= 17, `${agreeing} festivals agree`);
        assertEquals(differing.sort(), Object.keys(moved).sort(), 'exactly the moved days differ');
        for (const [key, [month, day]] of Object.entries(moved)) {
            const events = eventsOn(bs(2083, month, day));
            assertThat(events.some(event => event.key === key && event.official), `${key} is shown on its published day`);
            assertThat(!events.some(event => event.key === key && !event.official), `${key} is not also shown on its computed day`);
        }
        // A sample of what does agree.
        assertEquals(ymd(ruleDates(2083, 'ghatasthapana')[0]), [2083, 6, 25], 'Ghatasthapana');
        assertEquals(ymd(ruleDates(2083, 'maha-navami')[0]), [2083, 7, 3], 'Maha Navami');
        assertEquals(ymd(ruleDates(2083, 'bhai-tika')[0]), [2083, 7, 25], 'Bhai Tika');
        assertEquals(ymd(ruleDates(2083, 'shivaratri')[0]), [2083, 11, 22], 'Maha Shivaratri, by midnight');
        assertEquals(ymd(ruleDates(2083, 'teej')[0]), [2083, 5, 29], 'Teej');
    });

    test('the rules reproduce published dates of earlier years', () => {
        // Dates as published at the time (NPNS notices and widely reported
        // almanac dates), in Gregorian.
        const published = [
            [2082, 'ghatasthapana', 2025, 9, 22], [2082, 'fulpati', 2025, 9, 29],
            [2082, 'maha-ashtami', 2025, 9, 30], [2082, 'maha-navami', 2025, 10, 1],
            [2082, 'vijaya-dashami', 2025, 10, 2], [2082, 'kag-tihar', 2025, 10, 19],
            [2082, 'laxmi-puja', 2025, 10, 21], [2082, 'bhai-tika', 2025, 10, 23],
            [2082, 'buddha-jayanti', 2025, 5, 12], [2082, 'janai-purnima', 2025, 8, 9],
            [2082, 'teej', 2025, 8, 26], [2082, 'nag-panchami', 2025, 7, 29],
            [2082, 'shivaratri', 2026, 2, 15],
            [2081, 'ghatasthapana', 2024, 10, 3], [2081, 'vijaya-dashami', 2024, 10, 13],
            [2081, 'buddha-jayanti', 2024, 5, 23], [2081, 'gai-puja', 2024, 11, 1],
            [2081, 'bhai-tika', 2024, 11, 3], [2081, 'shivaratri', 2025, 2, 26],
            [2080, 'ghatasthapana', 2023, 10, 15], [2080, 'vijaya-dashami', 2023, 10, 24],
            [2080, 'buddha-jayanti', 2023, 5, 5], [2080, 'janai-purnima', 2023, 8, 31],
            [2080, 'shivaratri', 2024, 3, 8],
        ];
        for (const [year, key, adYear, adMonth, adDay] of published)
            assertEquals(gregorianRuleDate(year, key), [adYear, adMonth, adDay], `${key} ${year}`);

        // Laxmi Puja is the one the committee has moved before: in 2081 it
        // fixed Kartik 15 (31 October 2024), the day before the Amavasya the
        // sunrise rule gives.
        assertEquals(gregorianRuleDate(2081, 'laxmi-puja'), [2024, 11, 1], 'Laxmi Puja 2081 by rule');
    });

    test('every festival comes round once a year', () => {
        // Ram Navami of the 2080 almanac fell on Baishakh 4, 2081 (17 April
        // 2024), so 2080 is the one year without it; the others all have it.
        assertEquals(ruleDates(2081, 'ram-navami').map(ymd), [[2081, 1, 5], [2081, 12, 24]],
            'Ram Navami falls twice in 2081: 18 April 2024 and 6 April 2025');
        assertEquals(ruleDates(2080, 'ram-navami'), [], 'none in the 2080 year');
        for (let year = 2080; year <= LAST_YEAR; year++) {
            const festivals = festivalsOfYear(year);
            for (const {key} of LUNAR_FESTIVALS) {
                const count = ruleDates(year, key).length;
                if (key === 'ram-navami')
                    assertThat(count <= 2, `Ram Navami at most twice in ${year}`);
                else
                    assertThat(count === 1, `${key} comes round once in ${year}, not ${count} times`);
            }
            for (const key of ['gai-jatra', 'rishi-panchami', 'holi-terai', 'shivaratri'])
                assertThat(ruleDates(year, key).length >= 1, `${key} in ${year}`);
            for (const festival of festivalsOfYear(year))
                assertEquals(festival.date.year, year, `${festival.key} falls in its year`);
            // The Tihar bright half follows the dark half within days, and
            // Dashami is nine days after Ghatasthapana.
            const after = (a, b) => bsToSerial(ruleDates(year, b)[0]) - bsToSerial(ruleDates(year, a)[0]);
            const tiharGap = after('laxmi-puja', 'bhai-tika');
            // Pratipada is now and then skipped, so Bhai Tika follows one to three days on.
            assertThat(tiharGap >= 1 && tiharGap <= 3, `Bhai Tika ${tiharGap} days after Laxmi Puja in ${year}`);
            // Tithis may repeat or be skipped at sunrise, so Dashami is eight to
            // ten days on from Ghatasthapana.
            const dashainLength = after('ghatasthapana', 'vijaya-dashami');
            assertThat(dashainLength >= 8 && dashainLength <= 10, `Dashami ${dashainLength} days on in ${year}`);
        }
    });

    test('holidays are classified, not assumed', () => {
        const byKey = (date, key) => eventsOn(date).find(event => event.key === key);

        // Teej is a holiday for women only; Akshaya Tritiya and Nag Panchami
        // are festivals the government did not declare off.
        assertEquals([byKey(bs(2083, 5, 29), 'teej').holiday, byKey(bs(2083, 5, 29), 'teej').scope],
            ['scoped', 'महिला'], 'Teej');
        assertEquals(byKey(bs(2083, 1, 7), 'akshaya-tritiya').holiday, null, 'Akshaya Tritiya');
        assertEquals(byKey(bs(2083, 5, 1), 'nag-panchami').holiday, null, 'Nag Panchami');
        assertEquals(byKey(bs(2083, 5, 29), 'teej').kind, 'religious', 'a religious festival');
        assertEquals(byKey(bs(2083, 10, 16), 'martyrs-day').kind, 'national', 'a national day');
        assertEquals(byKey(bs(2083, 9, 15), 'tamu-lhosar').kind, 'cultural', 'a cultural festival');

        // The Dashain and Tihar holiday weeks are off nationwide, the days
        // after them are not.
        for (let day = 1; day <= daysInMonth(2083, 6); day++) {
            const status = eventsOn(bs(2083, 6, day))[0]?.holiday ?? null;
            const expected = [3, 25, 31].includes(day) ? 'nationwide' : [9, 18].includes(day) ? 'scoped' : null;
            assertEquals(status, expected, `Asoj ${day}`);
        }
        for (let day = 1; day <= 6; day++)
            assertEquals(eventsOn(bs(2083, 7, day))[0]?.holiday, 'nationwide', `Kartik ${day}`);
        for (let day = 7; day <= 21; day++)
            assertEquals(eventsOn(bs(2083, 7, day))[0]?.holiday ?? null, null, `Kartik ${day}`);
        for (let day = 22; day <= 26; day++)
            assertEquals(eventsOn(bs(2083, 7, day))[0]?.holiday, 'nationwide', `Kartik ${day}`);
        assertEquals(eventsOn(bs(2083, 7, 27)), [], 'the day after Tihar');

        // Without a published list nothing is a holiday, whatever the festival.
        for (let month = 1; month <= 12; month++) {
            for (let day = 1, length = daysInMonth(2084, month); day <= length; day++) {
                for (const event of eventsOn(bs(2084, month, day))) {
                    assertEquals([event.holiday, event.official], [null, false], `${event.name} in 2084`);
                    assertThat(['religious', 'cultural', 'national'].includes(event.kind), `${event.name} has a kind`);
                    assertThat(event.holiday !== 'scoped' || typeof event.scope === 'string', `${event.name} says for whom`);
                }
            }
        }
        // Christmas is pinned to 25 December: Poush 10 in 2083.
        assertEquals(byKey(bs(2083, 9, 10), 'christmas').official, true, 'Christmas 2083');
        assertThat(eventsOn(bs(2084, 9, 10)).some(event => event.key === 'christmas'), 'Christmas 2084 is on Poush 10 too');
    });

    test('upcoming lists the next days that have something on', () => {
        const from = bs(2083, 9, 17);
        const next = upcoming(from, 5);
        assertEquals(next.map(day => ymd(day.date)),
            [[2083, 9, 27], [2083, 10, 1], [2083, 10, 16], [2083, 10, 24], [2083, 10, 28]], 'from Poush 17');
        assertEquals(next[0].events.map(event => event.name), ['पृथ्वीजयन्ती · राष्ट्रिय एकता दिवस'], 'first');
        assertEquals([next[0].holiday, next[4].holiday, next[4].scope],
            ['nationwide', 'scoped', 'शैक्षिक संस्था'], 'holiday status carries through');
        assertEquals(ymd(next[1].ad), [2027, 1, 15], 'with its Gregorian date');
        assertEquals(ymd(upcoming(from, 1)[0].date), [2083, 9, 27], 'count is honoured');
        assertEquals(ymd(upcoming(bs(2083, 10, 1), 2)[0].date), [2083, 10, 1], 'a day with something on includes itself');
        assertEquals(ymd(upcoming(bs(2083, 10, 2), 1)[0].date), [2083, 10, 16], 'one without starts after itself');

        // Across the new year the computed festivals of 2084 follow, with no
        // holiday status of their own.
        const across = upcoming(bs(2083, 12, 23), 3);
        assertEquals(across.map(day => ymd(day.date)), [[2083, 12, 23], [2084, 1, 1], [2084, 1, 2]], 'into 2084');
        assertEquals([across[0].holiday, across[1].holiday, across[2].holiday], ['scoped', null, null], 'status');
        assertEquals(across[2].events[0].name, 'रामनवमी', 'a computed festival');

        assertThat(upcoming(bs(LAST_YEAR, 12, daysInMonth(LAST_YEAR, 12)), 5).length < 5, 'the table runs out');
    });

    test('every kind of event has a Nepali name', () => {
        const kinds = new Set();
        for (const year of [2083, 2084]) {
            for (let month = 1; month <= 12; month++) {
                for (let day = 1, length = daysInMonth(year, month); day <= length; day++)
                    for (const event of eventsOn(bs(year, month, day)))
                        kinds.add(event.kind);
            }
        }
        assertEquals([...kinds].sort(), ['cultural', 'national', 'religious'], 'all three kinds occur');
        assertEquals([KIND_LABELS.religious, KIND_LABELS.cultural, KIND_LABELS.national],
            ['धार्मिक पर्व', 'सांस्कृतिक पर्व', 'राष्ट्रिय दिवस'], 'labels');
    });

    test('the shell modules import only names the calendar modules export', () => {
        // The shell's module loader throws on a missing export at enable time,
        // which no test of the calendar modules alone would notice. GJS has
        // no way to read a file as text without GObject introspection, so
        // this check runs under Node only.
        if (typeof process === 'undefined')
            return;
        const {readFileSync} = process.getBuiltinModule('node:fs');
        const source = url => readFileSync(url, 'utf8');
        const exportsOf = text => [
            ...[...text.matchAll(/export\s+(?:const|let|var|function|class)\s+([A-Za-z0-9_]+)/g)].map(m => m[1]),
            ...[...text.matchAll(/export\s*\{([^}]*)\}/g)].flatMap(m =>
                m[1].split(',').map(name => name.trim().split(/\s+as\s+/).pop()).filter(Boolean)),
        ];

        const root = new URL('../src/', import.meta.url);
        for (const file of ['ui/panel-indicator.js', 'ui/calendar-popup.js', 'ui/panchang-view.js', 'ui/calendar-grid.js']) {
            const module = source(new URL(file, root));
            for (const [, names, path] of module.matchAll(/import\s*\{([^}]*)\}\s*from\s*'((?!resource:)[^']+)'/g)) {
                const exported = exportsOf(source(new URL(path, new URL(file, root))));
                for (const name of names.split(',').map(n => n.trim()).filter(Boolean))
                    assertThat(exported.includes(name), `${file}: ${path} exports ${name}`);
            }
        }
        // The entry point, too.
        const entry = source(new URL('../extension.js', import.meta.url));
        assertThat(/from '\.\/src\/ui\/panel-indicator\.js'/.test(entry), 'extension.js imports the indicator');
        assertThat(exportsOf(source(new URL('ui/panel-indicator.js', root))).includes('NepaliCalendarIndicator'),
            'which it exports');
    });

    test('dates outside the table are rejected', () => {
        assertThat(throwsRangeError(() => eventsOn(bs(2091, 1, 1))), 'year after the table');
        assertThat(throwsRangeError(() => upcoming(bs(FIRST_YEAR - 1, 12, 30), 3)), 'year before the table');
        assertThat(throwsRangeError(() => eventsOn(bs(2083, 8, 30))), 'Mangsir has 29 days');
    });
}

function throwsRangeError(fn) {
    try {
        fn();
    } catch (error) {
        return error instanceof RangeError;
    }
    return false;
}
