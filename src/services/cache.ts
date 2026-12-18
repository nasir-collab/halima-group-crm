import { mutate } from 'swr';

// 3-minute default SWR deduplication / TTL (matches requirement: 3-minute cache TTL)
export const SWR_CACHE_OPTIONS = {
  dedupingInterval: 180_000,
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
};

// In-memory LockService equivalent to prevent duplicate submissions / concurrent writes
const activeLocks = new Map<string, Promise<unknown>>();

export async function withLock<T>(lockKey: string, task: () => Promise<T>): Promise<T> {
  if (activeLocks.has(lockKey)) {
    throw new Error('Operation already in progress. Duplicate submission prevented.');
  }
  const promise = (async () => {
    try {
      return await task();
    } finally {
      activeLocks.delete(lockKey);
    }
  })();
  activeLocks.set(lockKey, promise);
  return promise;
}

// Cache invalidation helper for SWR keys
export async function invalidateKeys(...prefixes: string[]) {
  await mutate(
    (key) => {
      if (typeof key !== 'string') return false;
      if (prefixes.length === 0) return true;
      return prefixes.some((p) => key.startsWith(p));
    },
    undefined,
    { revalidate: true }
  );
}
