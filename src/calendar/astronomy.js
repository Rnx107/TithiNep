// Where the sun and moon are, well enough for a panchang.
//
// The sun is VSOP87 as abridged in Meeus, Astronomical Algorithms (2nd
// edition) chapter 25, and the moon the abridged ELP series of chapter 47,
// with nutation (the main terms of chapter 22) and delta-T. Against the JPL
// ephemeris the sun lands within half an arc second and the moon within about
// half a minute of arc, which the moon covers in under a minute of time: far
// inside what any almanac prints.
//
// Structure follows Sajilo's Rust engine (crates/sajilo-core/src/calendar/
// astronomy.rs, MIT License, Copyright (c) 2026 Adarsha Acharya), which is
// checked against the official Nepali almanac.

const DEG = Math.PI / 180;
const J2000 = 2451545.0;

/** Julian day of a JavaScript instant (milliseconds since 1970-01-01 UTC). */
export function julianDay(ms) {
    return ms / 86400000 + 2440587.5;
}

/** Julian centuries of Terrestrial Time since J2000 for a Julian day in UT. */
export function julianCenturies(jd) {
    const year = 2000 + (jd - J2000) / 365.25;
    return (jd + deltaTSeconds(year) / 86400 - J2000) / 36525;
}

/**
 * Delta-T, the difference between Terrestrial Time and Universal Time in
 * seconds: Espenak and Meeus's polynomial fits up to 2015, then the measured
 * values, which since 2016 have crept up by a tenth of a second a year rather
 * than the faster rise their projection expected.
 */
export function deltaTSeconds(year) {
    if (year < 1900 || year >= 2150)
        return (year - 1820) ** 2 / 100 - 11.22;
    if (year < 1920) {
        const t = year - 1900;
        return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
    }
    if (year < 1941) {
        const t = year - 1920;
        return 21.20 + 0.84493 * t - 0.076100 * t ** 2 + 0.0020936 * t ** 3;
    }
    if (year < 1961) {
        const t = year - 1950;
        return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547;
    }
    if (year < 1986) {
        const t = year - 1975;
        return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718;
    }
    if (year < 2005) {
        const t = year - 2000;
        return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 +
            0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
    }
    if (year < 2015) {
        const t = year - 2000;
        return 62.92 + 0.32217 * t + 0.005589 * t ** 2;
    }
    if (year < 2019)
        return 67.64 + 0.39 * (year - 2015);
    return 69.2 + 0.1 * (year - 2025);
}

/** An angle in degrees, wrapped into [0, 360). */
export function norm360(degrees) {
    return ((degrees % 360) + 360) % 360;
}

/** Nutation in longitude, in degrees: the four largest terms of Meeus ch. 22. */
function nutation(t) {
    const omega = (125.04452 - 1934.136261 * t) * DEG;
    const sunMean = (280.4665 + 36000.7698 * t) * DEG;
    const moonMean = (218.3165 + 481267.8813 * t) * DEG;
    return (-17.20 * Math.sin(omega) - 1.32 * Math.sin(2 * sunMean) -
            0.23 * Math.sin(2 * moonMean) + 0.21 * Math.sin(2 * omega)) / 3600;
}

/**
 * Coefficients of the Earth's heliocentric longitude, in millionths of a
 * radian, from VSOP87 as abridged in Meeus table 25.B: amplitude, phase, and
 * frequency per ten Julian centuries. L0 is the longitude; L1 to L5 are its
 * derivatives, each multiplied by one more power of the time.
 */
const EARTH_L0 = [
    [175347046, 0, 0], [3341656, 4.6692568, 6283.0758500], [34894, 4.6261, 12566.1517],
    [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
    [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698],
    [1273, 2.0371, 529.6910], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
    [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
    [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523],
    [357, 2.920, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298],
    [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
    [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299],
    [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.980],
    [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114],
    [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
    [85, 1.30, 6275.96], [85, 3.67, 71430.70], [80, 1.81, 17260.15],
    [79, 3.04, 12036.46], [75, 1.76, 5088.63], [74, 3.50, 3154.69],
    [74, 4.68, 801.82], [70, 0.83, 9437.76], [62, 3.98, 8827.39],
    [56, 2.88, 7084.90], [49, 1.48, 6286.60], [48, 4.88, 19999.07],
    [45, 3.13, 14143.50],
];
const EARTH_L1 = [
    [628331966747, 0, 0], [206059, 2.678235, 6283.075850], [4303, 2.6351, 12566.1517],
    [425, 1.590, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344],
    [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
    [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
    [45, 0.40, 796.30], [36, 0.47, 775.52], [29, 2.65, 7.11],
    [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.30],
    [17, 2.99, 6275.96], [16, 0.03, 2544.31], [16, 1.43, 2146.17],
    [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
    [12, 5.27, 1194.45], [12, 2.08, 4694.00], [11, 0.77, 553.57],
    [10, 1.30, 6286.60], [10, 4.24, 1349.87], [9, 2.70, 242.73],
    [9, 5.64, 951.72], [8, 5.30, 2352.87], [6, 2.65, 9437.76],
    [6, 4.67, 4690.48],
];
const EARTH_L2 = [
    [52919, 0, 0], [289, 2.699, 6283.075], [35, 2.126, 12566.152],
    [17, 5.879, 77713.77], [3, 5.800, 5573.14], [3, 4.698, 18849.23],
    [3, 0.258, 5507.55], [2, 5.948, 5223.69], [2, 3.787, 5753.38],
    [2, 4.437, 5856.48], [1, 3.412, 6283.08], [1, 4.280, 6438.50],
];
const EARTH_L3 = [
    [289, 0, 0], [21, 4.252, 6283.076], [4, 5.59, 12566.15], [3, 3.14, 3.52],
    [1, 4.19, 77713.77], [1, 3.08, 161000.69], [1, 5.66, 6283.08],
    [1, 1.57, 775.52], [1, 4.93, 6438.49], [1, 1.23, 4701.12],
];
const EARTH_L4 = [
    [114, 0, 0], [7, 4.49, 6283.08], [2, 3.82, 12566.15], [2, 5.85, 77713.77],
    [1, 5.05, 5573.14], [1, 3.79, 18849.23], [1, 2.86, 6283.08],
    [1, 5.44, 6275.96], [1, 1.90, 6438.49], [1, 2.30, 5753.38],
];
const EARTH_L5 = [[1, 0, 0], [1, 4.06, 6283.08], [1, 2.06, 12566.15]];

function seriesSum(terms, tau) {
    let sum = 0;
    for (const [amplitude, phase, frequency] of terms)
        sum += amplitude * Math.cos(phase + frequency * tau);
    return sum;
}

/**
 * The sun's apparent tropical longitude, in degrees.
 *
 * VSOP87 as abridged in Meeus ch. 25, good to half an arc second against the
 * JPL ephemeris; then the correction to the FK5 frame, aberration and nutation.
 */
export function sunLongitude(jd) {
    const t = julianCenturies(jd);
    const tau = t / 10;
    const earth = (seriesSum(EARTH_L0, tau) +
                   seriesSum(EARTH_L1, tau) * tau +
                   seriesSum(EARTH_L2, tau) * tau ** 2 +
                   seriesSum(EARTH_L3, tau) * tau ** 3 +
                   seriesSum(EARTH_L4, tau) * tau ** 4 +
                   seriesSum(EARTH_L5, tau) * tau ** 5) / 1e8;
    const geometric = earth / DEG + 180;
    return norm360(geometric - 0.09033 / 3600 - 20.4898 / 3600 + nutation(t));
}

/**
 * Coefficients of D, M, M', F and of the term, for the moon's longitude.
 * Meeus table 47.A, in millionths of a degree; terms too small to matter in
 * a panchang are left out.
 */
const LONGITUDE = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314],
    [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
    [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322],
    [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
    [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
    [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766],
    [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665],
    [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
    [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236], [0, 1, 2, 0, -2120],
    [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
    [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110],
    [3, 0, -1, 0, -892], [2, 1, 1, 0, -810], [4, -1, -2, 0, 759],
    [0, 2, -1, 0, -713], [2, 2, -1, 0, -700], [2, 1, -2, 0, 691],
    [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
    [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399],
    [0, 0, 2, -2, -381], [1, 1, 1, 0, 351], [3, 0, -2, 0, -340],
    [4, 0, -3, 0, 330], [2, -1, 2, 0, 327], [0, 2, 1, 0, -323],
    [1, 1, -1, 0, 299], [2, 0, 3, 0, 294],
];

/** The moon's apparent tropical longitude, in degrees. */
export function moonLongitude(jd) {
    const t = julianCenturies(jd);
    const mean = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t +
        t ** 3 / 538841 - t ** 4 / 65194000;
    const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t +
        t ** 3 / 545868 - t ** 4 / 113065000;
    const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t +
        t ** 3 / 24490000;
    const mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t +
        t ** 3 / 69699 - t ** 4 / 14712000;
    const f = 93.2720950 + 483202.0175233 * t - 0.0036539 * t * t -
        t ** 3 / 3526000 + t ** 4 / 863310000;
    const a1 = 119.75 + 131.849 * t;
    const a2 = 53.09 + 479264.290 * t;
    const e = 1 - 0.002516 * t - 0.0000074 * t * t;

    let sum = 0;
    for (const [cd, cm, cmp, cf, coefficient] of LONGITUDE) {
        // Terms in the sun's anomaly shrink as the earth's orbit circularises.
        sum += coefficient * e ** Math.abs(cm) *
            Math.sin((cd * d + cm * m + cmp * mp + cf * f) * DEG);
    }
    sum += 3958 * Math.sin(a1 * DEG) + 1962 * Math.sin((mean - f) * DEG) +
        318 * Math.sin(a2 * DEG);

    return norm360(mean + sum / 1e6 + nutation(t));
}

/**
 * Lahiri (Chitrapaksha) ayanamsa: how far the tropical zodiac has drifted
 * from the sidereal one, in degrees. A straight line through the J2000 value
 * is within a hundredth of a degree for the calendar's years.
 */
export function ayanamsa(jd) {
    return 23.85306 + 0.0139663 * ((jd - J2000) / 365.25);
}

/** Moon minus sun: 0 degrees at new moon, 180 at full. Each tithi is 12 of it. */
export function elongation(jd) {
    return norm360(moonLongitude(jd) - sunLongitude(jd));
}

/** The moon's sidereal longitude, which nakshatra and rashi are read from. */
export function siderealMoon(jd) {
    return norm360(moonLongitude(jd) - ayanamsa(jd));
}

/** The sun's sidereal longitude, which the sankrantis and lunar months follow. */
export function siderealSun(jd) {
    return norm360(sunLongitude(jd) - ayanamsa(jd));
}

/**
 * When `angle` next reaches a multiple of `size` after `from` — the moment a
 * tithi, nakshatra, yoga or lunar month ends. `angle` is a Julian day to
 * degrees function that only ever increases, wrapping at 360.
 *
 * Walks forward a day at a time, then halves the day it happened in down to
 * about a second.
 */
export function nextBoundary(jd, size, angle) {
    const start = angle(jd);
    const gap = (Math.floor(start / size) + 1) * size - start;
    const gain = (fromAngle, at) => norm360(angle(at) - fromAngle);

    let low = jd;
    let covered = 0;
    let last = start;
    let high;
    for (;;) {
        high = low + 1;
        const step = gain(last, high);
        if (covered + step >= gap)
            break;
        covered += step;
        last = angle(high);
        low = high;
    }
    const base = last;
    for (let i = 0; i < 17; i++) {
        const middle = low + (high - low) / 2;
        if (covered + gain(base, middle) >= gap)
            high = middle;
        else
            low = middle;
    }
    return high;
}

/**
 * When `angle` last reached a multiple of `size` at or before `jd`. The
 * angle must gain at least `leastDailyGain` degrees a day, which tells how
 * far back a boundary can be.
 */
export function previousBoundary(jd, size, angle, leastDailyGain) {
    const start = angle(jd);
    let guess = jd - ((start % size) / leastDailyGain + 1);
    let crossing = nextBoundary(guess, size, angle);
    while (crossing > jd)
        crossing = nextBoundary(guess -= 1, size, angle);
    return crossing;
}
