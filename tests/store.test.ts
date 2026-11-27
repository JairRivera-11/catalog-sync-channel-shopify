import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, pubs } from './helpers.ts';

test('refresh and reconnect preserve selected destinations and a completed audit', async t => {
  const f = fixture(); t.after(() => f.store.close());
  f.jobs.startScan(); await f.jobs.waitForIdle();
  const results = f.store.getAnalytics();
  f.store.refreshPublications([...pubs].reverse());
  f.store.saveSettings('example.myshopify.com', pubs);
  assert.deepEqual(f.store.getPublications().filter(p => p.selected).map(p => p.id).sort(), pubs.map(p => p.id).sort());
  assert.deepEqual(f.store.getAnalytics(), results);
  assert.equal(f.store.getJob().scan_status, 'completed');
});

test('changing destination sets clears the audit while reordering the same selection preserves it', async t => {
  const f = fixture(); t.after(() => f.store.close());
  f.jobs.startScan(); await f.jobs.waitForIdle();
  f.store.selectPublications([...pubs].reverse().map(p => p.id));
  assert.equal(f.store.getJob().scan_status, 'completed');
  f.jobs.selectPublications([pubs[0].id]);
  assert.equal(f.store.getJob().initialized, 0);
  assert.equal(f.store.getAnalytics().total, 0);
  assert.deepEqual(f.store.getPublications().filter(p => p.selected).map(p => p.id), [pubs[0].id]);
});

test('removing a selected destination invalidates the audit and prevents publication from stale results', async t => {
  const f = fixture(); t.after(() => f.store.close());
  f.jobs.startScan(); await f.jobs.waitForIdle();
  f.store.refreshPublications([pubs[0]]);
  assert.equal(f.store.getJob().initialized, 0);
  assert.equal(f.store.getAnalytics().total, 0);
  assert.throws(() => f.jobs.startFix(), /Completa el escaneo/);
  assert.equal(f.calls.length, 0);
});
