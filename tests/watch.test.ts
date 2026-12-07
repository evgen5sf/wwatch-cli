import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCliArgs } from '../src/cli.ts';
import { formatWei, parseHexQuantity } from '../src/rpc.ts';
import { computeDelta, makeRecord } from '../src/watch.ts';
import { encodeRecord, parseRecord, splitLines } from '../src/jsonl.ts';

test('parses default flags', () => {
  const options = parseCliArgs(['0xabc']);
  assert.equal(options.rpc, 'http://localhost:8545');
  assert.equal(options.intervalMs, 5000);
  assert.equal(options.once, false);
});

test('rejects invalid address', () => {
  assert.throws(() => parseCliArgs(['not-an-address']), /invalid address/);
});

test('rejects short interval', () => {
  assert.throws(() => parseCliArgs(['0xabc', '--interval', '100']), /interval/);
});

test('rejects missing address', () => {
  assert.throws(() => parseCliArgs([]), /missing address/);
});

test('parses hex quantity', () => {
  assert.equal(parseHexQuantity('0x10'), 16n);
  assert.equal(formatWei(16n), '16');
});

test('first delta is zero', () => {
  assert.equal(computeDelta(null, 99n), 0n);
  assert.equal(computeDelta(99n, 120n), 21n);
});

test('builds a record', () => {
  const record = makeRecord('0xabc', 120n, 21n, 7, new Date('2025-01-01T00:00:00.000Z'));
  assert.deepEqual(record, {
    ts: '2025-01-01T00:00:00.000Z',
    address: '0xabc',
    balance: '120',
    delta: '21',
    block: 7,
  });
});

test('round-trips jsonl', () => {
  const record = makeRecord('0xabc', 1n, 0n, 1, new Date('2025-01-01T00:00:00.000Z'));
  assert.deepEqual(parseRecord(encodeRecord(record)), record);
});

test('splits lines and keeps rest', () => {
  const result = splitLines('{"a":1}\n{"b":2}\npartial');
  assert.deepEqual(result.lines, ['{"a":1}', '{"b":2}']);
  assert.equal(result.rest, 'partial');
});
