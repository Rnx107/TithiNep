// Devanagari digits, as used in Nepali dates: ० १ २ ३ ४ ५ ६ ७ ८ ९.

const NEPALI = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

/**
 * A number or a string of ASCII digits as Devanagari digits. Anything else in
 * the string passes through unchanged.
 */
export function toNepaliDigits(value) {
    return String(value).replace(/[0-9]/g, digit => NEPALI[Number(digit)]);
}

/** A string of Devanagari digits back to ASCII digits. */
export function toAsciiDigits(text) {
    return text.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x0966));
}
