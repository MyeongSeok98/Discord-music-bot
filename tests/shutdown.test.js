const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { registerShutdown } = require('../musicdata/functions/shutdown.js');

test('Ctrl+C waits for status update before cleanup and ignores duplicate signals', async () => {
  const proc = new EventEmitter(), calls = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const done = new Promise(resolve => { proc.exit = code => { calls.push(code); resolve(); }; });
  registerShutdown({ processLike: proc, notify: async () => { calls.push('notify'); await pending; },
    cleanup: async () => calls.push('cleanup'), warn: () => {} });
  proc.emit('SIGINT');
  proc.emit('SIGINT');
  assert.deepEqual(calls, ['notify']);
  release();
  await done;
  assert.deepEqual(calls, ['notify', 'cleanup', 0]);
});

test('failed notification still cleans up and exits', async () => {
  const proc = new EventEmitter(), calls = [];
  const done = new Promise(resolve => { proc.exit = resolve; });
  registerShutdown({ processLike: proc, notify: async () => { throw new Error('offline'); },
    cleanup: async () => calls.push('cleanup'), warn: () => {} });
  proc.emit('SIGINT');
  assert.equal(await done, 0);
  assert.deepEqual(calls, ['cleanup']);
});

test('stalled notification cannot indefinitely block termination', async () => {
  const proc = new EventEmitter();
  const done = new Promise(resolve => { proc.exit = resolve; });
  registerShutdown({ processLike: proc, notify: () => new Promise(() => {}),
    cleanup: async () => {}, timeoutMs: 10, warn: () => {} });
  proc.emit('SIGINT');
  assert.equal(await done, 0);
});
