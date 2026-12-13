// Retry only temporary provider failures, with a small bounded backoff.
export async function withRetry(operation, { attempts = 3, wait = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try { return await operation(); }
    catch (error) {
      const code = Number(error.code || error.status || error.detail?.error?.code);
      const transient = [429, 500, 502, 503, 504].includes(code) || error.status === 'UNAVAILABLE';
      if (!transient || attempt === attempts - 1) throw error;
      await wait(1000 * 2 ** attempt);
    }
  }
}
