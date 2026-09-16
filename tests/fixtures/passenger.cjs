// Emulates only Passenger's socket handoff for local E2E; this is not a real Apache/Passenger test.
const assert = require('node:assert/strict');
const { Server } = require('node:http');
const listen = Server.prototype.listen;
let configured = false;
global.PhusionPassenger = {
  configure(options) {
    assert.deepEqual(options, { autoInstall: false });
    configured = true;
  },
};
Server.prototype.listen = function (endpoint, callback) {
  assert.equal(configured, true);
  assert.equal(endpoint, 'passenger');
  return listen.call(this, Number(process.env.PORT), '127.0.0.1', callback);
};
