// Run every test file: gjs -m tests/run.js  (or: node tests/run.js)

import {finish} from './harness.js';

import runConversion from './conversion.test.js';
import runPanchanga from './panchanga.test.js';
import runHolidays from './holidays.test.js';
import runFormat from './format.test.js';

runConversion();
runPanchanga();
runHolidays();
runFormat();

const code = finish('TithiNep tests');
if (code !== 0) {
    if (typeof process !== 'undefined')
        process.exit(code); // Node
    else
        imports.system.exit(code); // GJS
}
