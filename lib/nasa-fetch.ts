import { AppError, ERROR_CODES } from '@/lib/app-error';

const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_RETRIES = 1;
const BASE_RETRY_DELAY_MS = 250;
const TRANSIENT_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

type NasaFetchOptions = {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
};

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const retryDelayFor = (response: Response | null, attempt: number, baseDelay: number) => {
  const retryAfter = response?.headers.get('retry-after');
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(seconds * 1_000, 2_000);
    }
  }

  return Math.min(baseDelay * 2 ** attempt, 1_500);
};

/**
 * Fetch a NASA resource with a hard timeout and one conservative retry for
 * transient upstream failures. Next.js cache/revalidation options are preserved
 * through the supplied fetch init object.
 */
export async function fetchNasaResource(
  input: string | URL,
  init: FetchInit = {},
  options: NasaFetchOptions = {},
) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retries = options.retries ?? DEFAULT_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? BASE_RETRY_DELAY_MS;
  let lastResponse: Response | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    // Keep the deadline active through body consumption, even after headers arrive.
    const timeout = AbortSignal.timeout(timeoutMs);

    try {
      const response = await fetch(input, {
        ...init,
        signal: init.signal ? AbortSignal.any([timeout, init.signal]) : timeout,
      });

      lastResponse = response;
      const retryAfter = Number(response.headers.get('retry-after'));
      if (!TRANSIENT_STATUSES.has(response.status) || attempt === retries || retryAfter > 2) {
        return response;
      }
      await response.body?.cancel();
    } catch (error) {
      if (init.signal?.aborted) throw error;
      lastError = error;
      if (attempt === retries) break;
    }

    await sleep(retryDelayFor(lastResponse, attempt, retryDelayMs));
  }

  const message = lastError instanceof Error ? lastError.message : 'NASA upstream request failed';

  const sanitizedMessage = message.replace(/([?&]api_key=)[^&]+/gi, '$1***');

  throw new AppError(
    `NASA upstream request failed: ${sanitizedMessage}`,
    ERROR_CODES.API_ERROR,
    502,
    'NASA data is temporarily unavailable. Please try again shortly.',
  );
}

// NASA returns several image renditions in varying order. Prefer a useful
// gallery resolution over thumbnails or multi-megabyte original files.
export function nasaImageUrl(links: { href?: string; render?: string }[] = []) {
  const images = links.filter(
    (link) =>
      link.render === 'image' && link.href?.startsWith('https://images-assets.nasa.gov/image/'),
  );
  for (const variant of ['~medium.', '~large.', '~small.', '~thumb.']) {
    const match = images.find((link) => link.href?.includes(variant));
    if (match) return match.href;
  }
  return images[0]?.href;
}
