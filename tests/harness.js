// A test harness small enough to read: every test is a plain function, run
// one after another, with the failures collected and printed at the end.
// The calendar code is plain JavaScript, so this runs under GJS inside the
// shell's own engine and under Node for anyone without it.

let passed = 0;
const failures = [];

/** Register and run one test. */
export function test(name, fn) {
    try {
        fn();
        passed++;
    } catch (error) {
        failures.push([name, error]);
    }
}

/** Stop with a message when something is not so. */
export function assertThat(condition, message) {
    if (!condition)
        throw new Error(message ?? 'expected truthy');
}

/** Stop unless two values are alike. */
export function assertEquals(actual, expected, message) {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b)
        throw new Error(`${message ? `${message}: ` : ''}expected ${b}, got ${a}`);
}

/** Stop unless two numbers are within `tolerance` of each other. */
export function assertClose(actual, expected, tolerance, message) {
    if (!(Math.abs(actual - expected) <= tolerance))
        throw new Error(`${message ? `${message}: ` : ''}expected ${expected} ± ${tolerance}, got ${actual}`);
}

/** Stop with a message. */
export function fail(message) {
    throw new Error(message);
}

/** Print the outcome and return the process exit code. */
export function finish(what) {
    for (const [name, error] of failures)
        console.error(`FAIL ${name}\n     ${error.message.split('\n').join('\n     ')}`);
    console.log(`${what}: ${passed} passed, ${failures.length} failed`);
    return failures.length ? 1 : 0;
}
