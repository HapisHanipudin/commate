/**
 * Logs why something failed. Drizzle puts the real reason in `cause`, and its own message
 * lists every query value, encrypted tokens included.
 */
export const logError = (message: string, error: unknown) => {
  const reason = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  console.error({
    message,
    error: String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
};
