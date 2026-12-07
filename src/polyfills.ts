// webOS 5 ships Chromium 68. Syntax is down-levelled by the build; these
// fill the runtime APIs our code and dependencies use that 68 lacks.
import 'core-js/actual/array/flat';
import 'core-js/actual/array/flat-map';
import 'core-js/actual/object/from-entries';
import 'core-js/actual/global-this';
import 'core-js/actual/promise/all-settled';
import 'core-js/actual/string/match-all';
