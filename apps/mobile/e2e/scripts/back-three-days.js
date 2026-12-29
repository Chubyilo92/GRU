/* global http, output */
// Puts the Phone check's test server back by the three days advance-three-days.js added. Every journey of a run
// shares one test server, so a clock left three days ahead breaks whatever plays after it: a job done with no
// connection carries the phone's own time, and the server rightly answers "too late" (found 29 Dec: m5-offline failed
// in every full run in which m6a-asleep had played first, and passed on its own).
const r = http.post('http://127.0.0.1:8787/dev/advance?hours=-72', { body: '' });
output.back = r.status;
