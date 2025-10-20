const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface RetryOptions {
  maxRetries?: number;
  retryDelay?: number;
  timeout?: number;
  onRetry?: (attempt: number, error: unknown) => void;
}

const executeWithTimeout = async <T>(fn: () => Promise<T>, timeout?: number): Promise<T> => {
  if (!timeout || timeout <= 0) {
    return fn();
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('Request timed out'));
        }, timeout);
      }),
    ]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
};

export const requestWithRetry = async <T>(fn: () => Promise<T>, options: RetryOptions = {}): Promise<T> => {
  const { maxRetries = 0, retryDelay = 0, timeout, onRetry } = options;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await executeWithTimeout(fn, timeout);
    } catch (error) {
      if (attempt >= maxRetries) {
        throw error;
      }

      if (onRetry) {
        try {
          onRetry(attempt + 1, error);
        } catch {
          // ignore callback errors
        }
      }

      if (retryDelay > 0) {
        await wait(retryDelay);
      }
    }
  }

  throw new Error('requestWithRetry exhausted without result');
};

const inFlightRequests = new Map<string, Promise<unknown>>();

export const deduplicateRequest = async <T>(key: string, factory: () => Promise<T>): Promise<T> => {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key) as Promise<T>;
  }

  const promise = factory().finally(() => {
    inFlightRequests.delete(key);
  });

  inFlightRequests.set(key, promise);
  return promise;
};

export const createManagedRequest = <TArg, TResult>(
  fn: (arg: TArg) => Promise<TResult>,
  throttleMs = 0,
  retryOptions?: RetryOptions,
) => {
  let lastInvocation = 0;
  let pending: Promise<TResult> | null = null;

  const invoke = (arg: TArg) => requestWithRetry(() => fn(arg), retryOptions);

  return async (arg: TArg): Promise<TResult> => {
    if (pending) {
      return pending;
    }

    const now = Date.now();
    const delta = now - lastInvocation;
    if (throttleMs > 0 && delta < throttleMs) {
      await wait(throttleMs - delta);
    }

    lastInvocation = Date.now();
    pending = invoke(arg);

    try {
      return await pending;
    } finally {
      pending = null;
    }
  };
};

export const REQUEST_CONFIGS = {
  CHAT_UNREAD: {
    throttle: 1500,
    retry: {
      maxRetries: 2,
      retryDelay: 1000,
      timeout: 15000,
    } as RetryOptions,
  },
};

export const createApiErrorHandler =
  (fallbackMessage: string) =>
  (error: unknown): string => {
    if (error instanceof Error && error.message) {
      return error.message;
    }
    if (typeof error === 'string' && error.trim().length > 0) {
      return error.trim();
    }
    if (error && typeof error === 'object') {
      const maybeMessage = (error as Record<string, unknown>).message;
      if (typeof maybeMessage === 'string' && maybeMessage.trim().length > 0) {
        return maybeMessage.trim();
      }
    }
    return fallbackMessage;
  };

type PollerTask<TArgs extends unknown[]> = (...args: TArgs) => Promise<void> | void;

interface SmartPollerOptions {
  interval: number;
  immediate?: boolean;
}

export class SmartPoller<TArgs extends unknown[] = []> {
  private timer: ReturnType<typeof setTimeout> | null = null;

  private running = false;

  private lastArgs: TArgs | null = null;

  constructor(private readonly task: PollerTask<TArgs>, private readonly options: SmartPollerOptions) {}

  start(...args: TArgs) {
    this.lastArgs = args;
    if (this.running) {
      return;
    }
    this.running = true;
    if (this.options.immediate) {
      void this.execute();
    } else {
      this.schedule();
    }
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  isRunning() {
    return this.running;
  }

  private schedule() {
    if (!this.running) {
      return;
    }
    const delayMs = Math.max(0, this.options.interval);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.execute();
    }, delayMs);
  }

  private async execute() {
    if (!this.running) {
      return;
    }

    try {
      const args = this.lastArgs ?? ([] as unknown as TArgs);
      await this.task(...args);
    } catch (error) {
      console.warn('SmartPoller task failed', error);
    } finally {
      if (this.running) {
        this.schedule();
      }
    }
  }
}
