// `npm test` runs tests/*.test.js only, so this entry pulls in the suites in
// tests/snapshot/ (they hold the fixtures beside them).
import './snapshot/color.test.js';
import './snapshot/normalize.test.js';
import './snapshot/snapshot.test.js';
import './snapshot/diff.test.js';
import './snapshot/fixtures.test.js';
