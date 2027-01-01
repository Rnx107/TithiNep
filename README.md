# Nepali Calendar (TithiNep)

A Bikram Sambat calendar for GNOME Shell, built to feel like something GNOME
itself could have shipped. The top bar shows today's date in Nepali script
and numerals — पुष १७, २०८३ — where the clock's neighbour would sit, and
clicking it opens a month calendar with the day's tithi and panchang and the
holidays to come.

Everything is computed offline, from bundled data and published astronomy,
in a handful of small modules with no runtime dependencies beyond GNOME
itself. Nothing runs between one Nepali midnight and the next except one
timer.

## What it shows

- **Top bar**: only the date — पुष १७, २०८३ — no icon, no padding. It turns
  over at Nepal's midnight (UTC+5:45, all year), and catches up after sleep
  or a changed clock.
- **The popup**: today at the top (weekday, BS date, Gregorian date), the
  tithi at a glance — नवमी · कृष्ण पक्ष — with a पञ्चाङ्ग विवरण expander for
  nakshatra, yoga, karana and the sunrise and sunset in Kathmandu. Below, a
  six-week month grid with today in the theme's accent colour, a grey ring
  on the selected day, and a small dot under days with something observed.
  At the bottom, आउँदै गरेका चाडपर्व: the next five days with events, each
  marked सार्वजनिक बिदा, बिदा: *for whom*, or by the kind of day it is.
- **Today button** when you have browsed away from today; month arrows and
  scroll-wheel navigation across BS years; everything keyboard-reachable and
  labelled for a screen reader; styling, light and dark, from the theme.

## How it is built

```
extension.js               enable/disable; adds the indicator to the panel
src/ui/panel-indicator.js  the top-bar button, one timer to next midnight
src/ui/calendar-popup.js   the popup: day view, month, upcoming
src/ui/calendar-grid.js    the month grid, laid out like the shell's own
src/ui/panchang-view.js    the selected day's details
src/calendar/bs-data.js    month lengths, BS 1992–2090
src/calendar/bs-converter.js  BS ↔ AD by day serials; weekdays; navigation
src/calendar/panchanga.js  tithi/nakshatra/yoga/karana at Kathmandu sunrise
src/calendar/astronomy.js  sun and moon (Meeus), validated against JPL DE441
src/calendar/festivals.js  festivals by lunar month and sunrise tithi
src/calendar/holidays.js   what is observed on a day, and who is off
src/calendar/holiday-data.js  the government's published list for 2083
src/utils/                 Nepali numerals, date and time words, day clock
tests/                     run with: node tests/run.js  (or: gjs -m tests/run.js)
```

## Accuracy, honestly stated

- **BS ↔ AD**: the month-length table (BS 1992–2090) comes from
  [Sajilo](https://github.com/adarshaacharya/sajilo) (MIT), cross-checked
  against the independent [NepDate](https://github.com/sanamhub/nepdate-typescript)
  table for 1999–2086; every month boundary in that span is tested. Sources
  disagree on a few internal boundaries in 1998 and 2062 and from 2087, which
  is beyond the years anyone can publish reliably today.
- **Tithi and panchang**: the sun is VSOP87 as abridged in Meeus, the moon
  the abridged ELP of Meeus chapter 47 — within half an arc second (sun) and
  half a minute of arc (moon) of the JPL DE441 ephemeris, which the moon
  covers in under a minute of time. Sunrise and sunset follow NOAA's
  algorithm for Kathmandu; times match recorded values to the minute.
  Against Hamro Patro's printed panchang for 2083, all 24 recorded days
  agree on tithi, nakshatra, yoga and karana, with end times within a few
  minutes; against ashesh.com.np's second-precision day (2026-09-19) the
  tithi end matches to under two minutes. Against NepDate's day-by-day data
  for BS 2082–2083, 728 of 730 days match exactly; the two exceptions are
  days whose tithi boundary fell two to five minutes before sunrise, where
  JPL Horizons confirms this engine's value and NepDate's data is a minute
  or two behind.
- **Holidays and festivals**: the [government's published list for
  2083](https://moha.gov.np/page/government-and-public-holidays-in-2083)
  (Home Ministry notice २०८२/११/१८) is data, taken verbatim, with every
  entry's classification kept: nationwide holidays, holidays scoped to a
  community, women, the valley or educational institutions, and the rest
  marked as religious, cultural or national days without any holiday claim.
  Nothing is labelled a public holiday unless the government said so. The
  Dashain and Tihar dates follow the [Nepal Panchanga Nirnayak
  Samiti](https://npns.gov.np/content/20/dashain-2083-subhasaait/)'s notices.
  Eid, Bhoto Jatra, Saruwa Pawani and Guru Nanak Jayanti are omitted because
  the government fixes their dates later each year; pretending to know them
  would be fabrication.
- **Other years**: festivals fall back to a rule — the day whose sunrise
  tithi, in the regular lunar month that began with the sun in a given sign,
  carries the festival; Maha Shivaratri by midnight instead. This reproduces
  the published dates of 2080–2082 and most of 2083. The committee moves a
  few days a year by its own (Ketakiya) reckoning — in 2083, Fulpati, Maha
  Ashtami, Vijaya Dashami, Dhan Trayodashi, Laxmi Puja and both Holis — and
  where a published list exists it always wins. Published almanacs before
  2082 were computed with Surya-Siddhanta methods and differ from modern
  ephemerides by minutes; treat pre-2082 computed festivals as close, not
  gospel.

## Install

No root, no build:

```
mkdir -p ~/.local/share/gnome-shell/extensions/nepali-calendar@tithinep
cp -r extension.js metadata.json src ~/.local/share/gnome-shell/extensions/nepali-calendar@tithinep/
gnome-extensions enable nepali-calendar@tithinep
```

then log out and back in (a Wayland session cannot reload the shell in
place). The packaged form is a ZIP:

```
./pack.sh          # writes dist/nepali-calendar@tithinep.zip
```

which installs the same way from GNOME Extensions' ⋮ → *Install from file*,
or `unzip dist/*.zip -d ~/.local/share/gnome-shell/extensions/nepali-calendar@tithinep/`.

`gnome-extensions disable nepali-calendar@tithinep` removes the button and
every timer and signal handler it owns; `reset` uninstalls.

## Testing

`node tests/run.js` (or `gjs -m tests/run.js`) runs everything offline:

- every month boundary of BS 1992–2086 against the independent table, both
  directions, plus full round-trips of all days and weekday cross-checks;
- the panchang against recorded almanac days, new moons against NASA's
  catalogue, the extra month of 2083, and the year's tithi continuity;
- the 2083 holiday list against the gazette's own Gregorian dates, the rule
  engine against published festival dates of 2080–2083, holiday
  classification, and what the `upcoming` list shows;
- the Nepali formatting of dates, times and numerals, and the day boundary
  at UTC+5:45.

## Licences

Code: GPL-3.0-or-later (see LICENSE). The month-length table in
`src/calendar/bs-data.js` and the recorded almanac fixture derive from
[Sajilo](https://github.com/adarshaacharya/sajilo) (MIT, © 2026 Adarsha
Acharya) and carry their attribution in their headers; NepDate's data was
used for cross-checking only. The festival and holiday dates are the
published decisions of the Government of Nepal and the Panchanga Nirnayak
Samiti.
