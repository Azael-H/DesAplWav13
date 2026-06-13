// Rate limiter en memoria: bloquea tras MAX_ATTEMPTS intentos fallidos
// en una ventana de WINDOW_MS milisegundos.

interface AttemptRecord {
  count: number;
  firstAttempt: number;
  blockedUntil?: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const BLOCK_MS = 15 * 60 * 1000;  // bloqueo de 15 minutos

const attempts = new Map<string, AttemptRecord>();

export function recordFailedAttempt(email: string): void {
  const now = Date.now();
  const record = attempts.get(email);

  if (!record) {
    attempts.set(email, { count: 1, firstAttempt: now });
    return;
  }

  // Si la ventana expiró, reiniciamos
  if (now - record.firstAttempt > WINDOW_MS) {
    attempts.set(email, { count: 1, firstAttempt: now });
    return;
  }

  record.count += 1;

  if (record.count >= MAX_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_MS;
  }

  attempts.set(email, record);
}

export function isBlocked(email: string): { blocked: boolean; minutesLeft?: number } {
  const record = attempts.get(email);
  if (!record?.blockedUntil) return { blocked: false };

  const now = Date.now();
  if (now < record.blockedUntil) {
    const minutesLeft = Math.ceil((record.blockedUntil - now) / 60000);
    return { blocked: true, minutesLeft };
  }

  // Bloqueo expiró — limpiamos
  attempts.delete(email);
  return { blocked: false };
}

export function clearAttempts(email: string): void {
  attempts.delete(email);
}
