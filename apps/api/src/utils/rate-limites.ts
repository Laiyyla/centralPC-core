type LoginAttempt = {
  count: number;
  firstAttempt: number;
};

const attempts = new Map<string, LoginAttempt>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;

export function checkRateLimit(identifier: string): {
  allowed: boolean;
  remaining: number;
} {
  const now = Date.now();
  const attempt = attempts.get(identifier);

  if (!attempt) {
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }

  if (now - attempt.firstAttempt > WINDOW_MS) {
    attempts.delete(identifier);
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }

  if (attempt.count >= MAX_ATTEMPTS) {
    return { allowed: false, remaining: 0 };
  }

  return { allowed: true, remaining: MAX_ATTEMPTS - attempt.count };
}

export function recordFailedAttempt(identifier: string): void {
  const now = Date.now();
  const attempt = attempts.get(identifier);

  if (!attempt || now - attempt.firstAttempt > WINDOW_MS) {
    if (attempts.size >= MAX_ENTRIES) {
      const oldest = attempts.keys().next().value;
      if (oldest) attempts.delete(oldest);
    }
    attempts.set(identifier, { count: 1, firstAttempt: now });
    return;
  }

  attempt.count++;
}

export function resetRateLimit(identifier: string): void {
  attempts.delete(identifier);
}

const interval = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of attempts.entries()) {
    if (now - value.firstAttempt > WINDOW_MS) {
      attempts.delete(key);
    }
  }
}, WINDOW_MS);

interval.unref();

