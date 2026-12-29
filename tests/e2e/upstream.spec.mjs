import { test, expect } from '@playwright/test';
import { fetchNasaResource } from '../../lib/nasa-fetch';

test('transport errors omit private request details', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new Error('private request detail'); };
    await expect(fetchNasaResource('https://example.invalid', {}, { retries: 0 }))
      .rejects.toThrow(/^NASA upstream request failed$/);
  } finally {
    globalThis.fetch = original;
  }
});
