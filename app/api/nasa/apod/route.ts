import { NextRequest, NextResponse } from 'next/server';
import { nasaLogger } from '@/lib/logger';
import { checkNasaRateLimit, getRateLimitHeaders } from '@/lib/rate-limiter';
import { dateSchema } from '@/lib/validation';
import { handleError, AppError, ERROR_CODES } from '@/lib/app-error';
import { fetchNasaResource } from '@/lib/nasa-fetch';

const CACHE_DURATION = 24 * 60 * 60; // APOD changes once per day.
const APOD_ENDPOINT = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic/';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date');

    if (date) {
      const validationResult = dateSchema.safeParse(date);
      if (!validationResult.success || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new AppError(
          `Invalid date format: ${date}`,
          ERROR_CODES.VALIDATION_ERROR,
          400,
          'Please provide date in YYYY-MM-DD format'
        );
      }

      const requestedDate = new Date(`${date}T00:00:00Z`);
      const today = new Date();
      today.setUTCHours(23, 59, 59, 999);
      if (requestedDate > today) {
        throw new AppError(
          `APOD date cannot be in the future: ${date}`,
          ERROR_CODES.VALIDATION_ERROR,
          400,
          'Astronomy Picture of the Day is only available for today or earlier'
        );
      }
    }

    const rateLimitResult = checkNasaRateLimit(request.headers);
    const rateLimitHeaders = getRateLimitHeaders(rateLimitResult);

    if (!rateLimitResult.success) {
      nasaLogger.warn(`Rate limit exceeded (${rateLimitResult.scope}) for APOD`);
      return NextResponse.json(
        {
          error: 'Too many requests. Please try again later.',
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
        },
        { status: 429, headers: rateLimitHeaders }
      );
    }

    nasaLogger.debug(`Fetching APOD${date ? ` for date: ${date}` : ''}`);

    // NASA Science serves one record at /YYMMDD and a list at the collection URL.
    const stamp = date ? date.slice(2).replaceAll('-', '') : '';
    const url = new URL(stamp, APOD_ENDPOINT);
    const lifetime = date ? CACHE_DURATION : 900;

    const response = await fetchNasaResource(
      url,
      {
        headers: {
          'User-Agent': 'Solar-System-Emulator/1.0',
          Accept: 'application/json',
        },
        next: { revalidate: lifetime },
      },
      { timeoutMs: 7_000, retries: 1 }
    );

    if (!response.ok) {
      nasaLogger.warn(`NASA APOD API error: ${response.status}`);
      throw new AppError(
        `NASA APOD API returned ${response.status}`,
        ERROR_CODES.API_ERROR,
        502,
        'Failed to fetch Astronomy Picture of the Day'
      );
    }

    const payload = await response.json();
    const data = Array.isArray(payload) ? payload[0] : payload;
    if (!data?.date || !data.title || !(data.hdurl || data.url) || (date && date !== data.date)) {
      throw new AppError('Invalid NASA APOD response', ERROR_CODES.API_ERROR, 502,
        'The requested astronomy picture is unavailable.');
    }
    const normalized = {
      date: data.date,
      title: data.title,
      explanation: data.explanation,
      media_type: data.media_type,
      url: data.hdurl || data.url,
      hdurl: data.hdurl || null,
      permalink: data.permalink || data.url || null,
      copyright: data.copyright || null,
      credit: data.credit || data.copyright || 'NASA',
      alt: data.alt || data.title || 'NASA Astronomy Picture of the Day',
      post_id: data.post_id,
    };

    nasaLogger.debug('Successfully fetched APOD data');

    return NextResponse.json(normalized, {
      headers: {
        'Cache-Control': `public, s-maxage=${lifetime}, stale-while-revalidate=60`,
        ...rateLimitHeaders,
      },
    });
  } catch (error) {
    const appError = handleError(error, 'APOD_API');
    return NextResponse.json(
      {
        error: appError.userMessage || 'Failed to fetch APOD data',
        code: appError.code,
      },
      { status: appError.statusCode }
    );
  }
}
