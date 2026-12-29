/* global http, output */
// Moves the Phone check's test server on by three days (apps/web/dev-server.ts, POST /dev/advance), so everyone in
// the test group has gone away and Sam has fallen asleep. Maestro runs this on the machine that runs the server.
const r = http.post('http://127.0.0.1:8787/dev/advance?hours=72', { body: '' });
output.advanced = r.status;
