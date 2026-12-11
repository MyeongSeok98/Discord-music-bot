const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Collection } = require('discord.js');
const { updateStartupStatus, updateShutdownStatus } = require('../musicdata/functions/startup-status.js');

function setup(messages = []) {
  const sent = [], edited = [], warnings = [];
  const channel = {
    name: '🐱봇-상태', type: 'GUILD_TEXT',
    messages: { fetch: async () => new Collection(messages.map((m, i) => [String(i), m])) },
    send: async payload => sent.push(payload),
  };
  const guild = { channels: { fetch: async () => new Collection([['status', channel]]) } };
  return { guild, channel, sent, edited, warnings, options: {
    now: new Date('2026-11-03T12:30:00Z'), warn: text => warnings.push(text),
  } };
}

test('startup creates a status message in the development guild with Korean time', async () => {
  const s = setup();
  await updateStartupStatus(s.guild, 'bot', s.options);
  assert.equal(s.sent.length, 1);
  assert.match(s.sent[0].content, /🟢 야니네코봇 정상 운영 중이다냐/);
  assert.match(s.sent[0].content, /11월 3일 오후 9:30/);
  assert.deepEqual(s.sent[0].allowedMentions, { parse: [] });
});

test('restart edits its own previous status and ignores messages from other users', async () => {
  const edits = [];
  const s = setup([
    { author: { id: 'someone' }, content: '🟢 야니네코봇 정상 운영 중이다냐', edit: () => assert.fail('other user') },
    { author: { id: 'bot' }, content: '🟢 야니네코봇 정상 운영 중이다냐\nold', edit: async p => edits.push(p) },
  ]);
  await updateStartupStatus(s.guild, 'bot', s.options);
  assert.equal(edits.length, 1);
  assert.equal(s.sent.length, 0);
});

test('missing status channel is reported without creating a channel', async () => {
  const s = setup();
  s.channel.name = 'general';
  await updateStartupStatus(s.guild, 'bot', s.options);
  assert.equal(s.sent.length, 0);
  assert.equal(s.warnings.length, 1);
});

test('Discord permission errors do not interrupt startup', async () => {
  const s = setup();
  s.channel.messages.fetch = async () => { throw new Error('Missing Permissions'); };
  await assert.doesNotReject(updateStartupStatus(s.guild, 'bot', s.options));
  assert.match(s.warnings[0], /Missing Permissions/);
});

test('shutdown edits the online message with offline state and Korean termination time', async () => {
  const edits = [];
  const s = setup([{ author: { id: 'bot' }, content: '🟢 야니네코봇 정상 운영 중이다냐', edit: async p => edits.push(p) }]);
  await updateShutdownStatus(s.guild, 'bot', s.options);
  assert.match(edits[0].content, /🔴 야니네코봇이 잠시 쉬는 중이다냐/);
  assert.match(edits[0].content, /음악 재생: 이용 불가/);
  assert.match(edits[0].content, /종료 시각: 11월 3일 오후 9:30/);
  assert.equal(s.sent.length, 0);
});

test('restart reuses the offline message', async () => {
  const edits = [];
  const s = setup([{ author: { id: 'bot' }, content: '🔴 야니네코봇이 잠시 쉬는 중이다냐', edit: async p => edits.push(p) }]);
  await updateStartupStatus(s.guild, 'bot', s.options);
  assert.match(edits[0].content, /^🟢/);
  assert.equal(s.sent.length, 0);
});

test('shutdown does not create a new message when no status message exists', async () => {
  const s = setup();
  await updateShutdownStatus(s.guild, 'bot', s.options);
  assert.equal(s.sent.length, 0);
});
