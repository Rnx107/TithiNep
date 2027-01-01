// The panchang: tithi, nakshatra, yoga and karana, with sunrise and sunset.
//
// Every value is computed, so every date works offline. The panchang is read
// at sunrise, as almanacs print it: the tithi of a day is the one current when
// the sun comes up in Kathmandu. A tithi that begins and ends between two
// sunrises gives no day its name, and one that spans two sunrises names both.
//
// Names follow the Nepal Panchanga Nirnayak Samiti calendar as published by
// Hamro Patro. Structure follows Sajilo's Rust engine (MIT License,
// Copyright (c) 2026 Adarsha Acharya).

import {
    elongation,
    julianDay,
    nextBoundary,
    norm360,
    previousBoundary,
    siderealMoon,
    siderealSun,
} from './astronomy.js';

/** Kathmandu, the place the Nepali almanac is computed for. */
export const KATHMANDU = {latitude: 27.7172, longitude: 85.324};

/** Nepal is five hours forty-five minutes ahead of UTC, with no summer time. */
export const NEPAL_OFFSET_SECONDS = 20700;

const DEG = Math.PI / 180;
const TITHI_SPAN = 12;
const STAR_SPAN = 360 / 27;

/** Tithis of the bright half; the dark half repeats all but the last. */
export const TITHI_NAMES = [
    'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी',
    'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
];
/** The new moon, which ends the dark half. */
export const AMAVASYA = 'औंसी';

/** The halves of the lunar month: waxing and waning. */
export const PAKSHAS = ['शुक्ल', 'कृष्ण'];

export const NAKSHATRAS = [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु',
    'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वफाल्गुनी', 'उत्तरफाल्गुनी', 'हस्त', 'चित्रा',
    'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढा', 'उत्तराषाढा',
    'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वभाद्रपद', 'उत्तरभाद्रपद', 'रेवती',
];

export const YOGAS = [
    'विष्कम्भ', 'प्रीति', 'आयुष्मान्', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा',
    'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि',
    'व्यतीपात', 'वरीयान्', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल',
    'ब्रह्म', 'ऐन्द्र', 'वैधृति',
];

/** The seven karanas that repeat through the month, then the four fixed ones. */
export const KARANAS = [
    'बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि',
    'शकुनि', 'चतुष्पद', 'नाग', 'किंस्तुघ्न',
];

/** The twelfth of the zodiac the moon is in, by name. */
export const RASHIS = [
    'मेष', 'वृष', 'मिथुन', 'कर्कट', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु',
    'मकर', 'कुम्भ', 'मीन',
];

/** The name of tithi number `tithi` (1 to 30), without its paksha. */
export function tithiName(tithi) {
    if (tithi === 30)
        return AMAVASYA;
    return TITHI_NAMES[(tithi - 1) % 15];
}

/** The paksha of a tithi number: 0 for shukla, 1 for krishna. */
export function pakshaOf(tithi) {
    return tithi >= 16 ? 1 : 0;
}

/** Sunrise and sunset in Kathmandu on a Gregorian civil day, as instants. */
export function solarTimes(gregorian) {
    // The algorithm is written in terms of west longitude; coordinates here
    // are east-positive. Getting the sign wrong moves sunrise by hours.
    const west = -KATHMANDU.longitude;
    // The algorithm runs off the day's UTC noon so the day number cannot land
    // on a neighbouring date through the time zone offset.
    const noon = gregorianToJulian(gregorian);
    // The published form rounds `noon + longitude / 360` up, which east of
    // Greenwich lands on tomorrow; noon is a whole number of days from J2000.
    const day = Math.round(noon - 2451545.0);
    const meanSolarNoon = 2451545.0 + 0.0009 + west / 360 + day;

    const anomaly = norm360(357.5291 + 0.98560028 * (meanSolarNoon - 2451545.0));
    const centre = 1.9148 * Math.sin(anomaly * DEG) +
        0.0200 * Math.sin(2 * anomaly * DEG) + 0.0003 * Math.sin(3 * anomaly * DEG);
    const ecliptic = norm360(anomaly + centre + 180 + 102.9372);
    const transit = meanSolarNoon + 0.0053 * Math.sin(anomaly * DEG) -
        0.0069 * Math.sin(2 * ecliptic * DEG);

    const sinDeclination = Math.sin(ecliptic * DEG) * Math.sin(23.44 * DEG);
    const declination = Math.asin(sinDeclination);
    // The sun's centre 0.83 degrees below the horizon, the usual correction
    // for refraction and the sun's own radius.
    const cosHourAngle = (Math.sin(-0.83 * DEG) -
        Math.sin(KATHMANDU.latitude * DEG) * sinDeclination) /
        (Math.cos(KATHMANDU.latitude * DEG) * Math.cos(declination));
    if (cosHourAngle < -1 || cosHourAngle > 1)
        return null; // the sun does not rise or does not set

    const hourAngle = Math.acos(cosHourAngle) / DEG;
    return {
        sunrise: julianToMs(transit - hourAngle / 360),
        sunset: julianToMs(transit + hourAngle / 360),
    };
}

/** Milliseconds since the epoch for the Gregorian civil day's midnight in Kathmandu. */
export function nepalMidnight(gregorian) {
    return Date.UTC(gregorian.year, gregorian.month - 1, gregorian.day) - NEPAL_OFFSET_SECONDS * 1000;
}

/**
 * The tithi current at sunrise on a Gregorian civil day: 1 to 30, where
 * shukla pratipada is 1, purnima 15 and amavasya 30.
 */
export function tithiAtSunrise(gregorian) {
    const {sunrise} = solarTimes(gregorian);
    return Math.floor(elongation(julianDay(sunrise)) / TITHI_SPAN) + 1;
}

/**
 * The lunar month containing a day: when it began and ends (as Julian days,
 * new moon to new moon), which sign the sun was in when it began, and whether
 * it is the extra month.
 *
 * A lunar month takes its name from the sign the sun is in at the new moon
 * that starts it, and the sun moves on to the next sign before the month
 * ends. Once every two or three years a month goes by with no such move: that
 * one is the extra month (adhika masa), the same name as the month after it,
 * and festivals wait for that one.
 */
export function lunarMonth(jd) {
    const start = previousBoundary(jd, 360, elongation, 9);
    const end = nextBoundary(start + 1e-6, 360, elongation);
    const sign = Math.floor(siderealSun(start) / 30) % 12;
    return {start, end, sign, leap: Math.floor(siderealSun(end) / 30) % 12 === sign};
}

/**
 * The day's panchang, read at sunrise.
 *
 * `tithi`, `nakshatra`, `yoga` and `karana` index their name tables; each
 * `*End` is the instant that one gives way to the next.
 */
export function panchanga(gregorian) {
    const {sunrise, sunset} = solarTimes(gregorian);
    const jd = julianDay(sunrise);
    const angle = elongation(jd);
    const star = siderealMoon(jd);
    const yogaAngle = norm360(star + siderealSun(jd));
    // Sixty half-tithis a month: the first and last three are fixed karanas,
    // the fifty-six between cycle through the seven movable ones.
    const half = Math.floor(angle / (TITHI_SPAN / 2));

    return {
        sunrise,
        sunset,
        tithi: Math.floor(angle / TITHI_SPAN) + 1,
        tithiEnd: julianToMs(nextBoundary(jd, TITHI_SPAN, elongation)),
        nakshatra: Math.floor(star / STAR_SPAN) % 27,
        nakshatraEnd: julianToMs(nextBoundary(jd, STAR_SPAN, siderealMoon)),
        yoga: Math.floor(yogaAngle / STAR_SPAN) % 27,
        yogaEnd: julianToMs(nextBoundary(jd, STAR_SPAN,
            at => norm360(siderealMoon(at) + siderealSun(at)))),
        karana: half === 0 ? 10 : half >= 57 ? half - 50 : (half - 1) % 7,
        karanaEnd: julianToMs(nextBoundary(jd, TITHI_SPAN / 2, elongation)),
    };
}

/** Midday of a Gregorian civil day, as a Julian day. */
function gregorianToJulian({year, month, day}) {
    return julianDay(Date.UTC(year, month - 1, day, 12));
}

/** A Julian day to milliseconds since the epoch. */
function julianToMs(jd) {
    return (jd - 2440587.5) * 86400000;
}
