type Waiter = { resolve: (release: () => void) => void; cleanup: () => void };

let isLocked = false;
const waiters: Waiter[] = [];

const createRelease = () => {
  let isReleased = false;
  return () => {
    if (isReleased) return;
    isReleased = true;
    const next = waiters.shift();
    if (next) {
      next.cleanup();
      next.resolve(createRelease());
    } else {
      isLocked = false;
    }
  };
};

/** Takes the lock only when it is free. */
export function tryServerChange(): (() => void) | null {
  if (isLocked) return null;
  isLocked = true;
  return createRelease();
}

/** Waits for the lock, with optional cancellation and wait limit. */
export function acquireServerChange(options: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<() => void> {
  if (options.signal?.aborted) return Promise.reject(Object.assign(new Error('The wait was cancelled.'), { code: 'ABORT' }));
  if (!isLocked) {
    isLocked = true;
    return Promise.resolve(createRelease());
  }
  return new Promise((resolve, reject) => {
    let timer: NodeJS.Timeout | undefined;
    const waiter: Waiter = {
      resolve,
      cleanup: () => {
        if (timer) clearTimeout(timer);
        options.signal?.removeEventListener('abort', onAbort);
      },
    };
    const remove = () => {
      const index = waiters.indexOf(waiter);
      if (index >= 0) waiters.splice(index, 1);
    };
    const fail = (code: 'ABORT' | 'TIMEOUT') => {
      waiter.cleanup();
      remove();
      reject(Object.assign(new Error(code === 'TIMEOUT' ? 'The server change did not finish in time.' : 'The wait was cancelled.'), { code }));
    };
    const onAbort = () => fail('ABORT');
    waiters.push(waiter);
    options.signal?.addEventListener('abort', onAbort, { once: true });
    if (options.timeoutMs !== undefined) timer = setTimeout(() => fail('TIMEOUT'), options.timeoutMs);
  });
}
