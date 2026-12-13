// Resolves a boot attempt even when the runtime never returns.

export const ASSISTANT_BOOT_MS = 8000;

export function withBootDeadline(work, ms = ASSISTANT_BOOT_MS) {
  const finished = Promise.resolve(work).then(
    (value) => ({ ok: true, value }),
    (error) => ({ ok: false, error }),
  );
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), ms);
  });
  return Promise.race([
    finished.then((result) => ({ ...result, timedOut: false })),
    timeout,
  ]).finally(() => {
    clearTimeout(timer);
  }).then((result) => ({ ...result, finished }));
}
