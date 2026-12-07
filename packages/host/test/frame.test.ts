// The pure part of the shared frame: which icon the sync status gets. The DOM of the header,
// the sync button and the toast is checked in the apps' browser checks (Chromium only).
import { describe, expect, test } from 'vitest';
import { detailsAction, syncDisplay, worstStatus } from '../src/frame/sync-display';

describe('syncDisplay', () => {
  const at = '2026-11-20T09:00:00.000Z';
  test('each status and the connection', () => {
    expect(syncDisplay(undefined, true)).toBe('local');
    expect(syncDisplay({ kind: 'device-only' }, true)).toBe('local');
    expect(syncDisplay({ kind: 'in-step', at }, true)).toBe('synced');
    expect(syncDisplay({ kind: 'syncing' }, true)).toBe('syncing');
    expect(syncDisplay({ kind: 'never' }, true)).toBe('never');
    expect(syncDisplay({ kind: 'failed', failure: 'other' }, true)).toBe('failed');
  });
  test('offline is not an error: the failure is not shown as one', () => {
    expect(syncDisplay({ kind: 'failed', failure: 'unreachable' }, false)).toBe('offline');
    expect(syncDisplay({ kind: 'never' }, false)).toBe('offline');
    expect(syncDisplay({ kind: 'in-step', at }, false)).toBe('synced');
  });
});

describe('worstStatus', () => {
  const at = '2026-11-20T09:00:00.000Z';
  test('the status that needs attention most wins', () => {
    expect(worstStatus([])).toBeUndefined();
    expect(worstStatus([undefined])).toBeUndefined();
    expect(worstStatus([{ kind: 'device-only' }, { kind: 'in-step', at }])).toEqual({
      kind: 'in-step',
      at,
    });
    expect(worstStatus([{ kind: 'in-step', at }, { kind: 'never' }])).toEqual({ kind: 'never' });
    expect(worstStatus([{ kind: 'never' }, { kind: 'syncing' }])).toEqual({ kind: 'syncing' });
    const failed = { kind: 'failed', failure: 'other' } as const;
    expect(worstStatus([{ kind: 'syncing' }, failed, { kind: 'in-step', at }])).toEqual(failed);
  });
});

describe('detailsAction', () => {
  const both = { setUp: true, syncNow: true };
  test('on this device only: Set up sync, never Sync now (issue 97)', () => {
    expect(detailsAction('local', both)).toBe('set-up');
    expect(detailsAction('local', { setUp: false, syncNow: true })).toBe('none');
  });
  test('with a storage: the app’s Sync now, if it has one, never Set up sync', () => {
    for (const state of ['never', 'syncing', 'synced', 'failed', 'offline'] as const) {
      expect(detailsAction(state, both)).toBe('sync-now');
      expect(detailsAction(state, { setUp: true, syncNow: false })).toBe('none');
    }
  });
});
