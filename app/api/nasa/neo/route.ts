import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { env } from '@/lib/env';
import { checkNasaRateLimit, getRateLimitHeaders } from '@/lib/rate-limiter';
import { AppError, ERROR_CODES } from '@/lib/app-error';
import { fetchNasaResource } from '@/lib/nasa-fetch';

const DAY = 86_400_000;
const MAX_DAYS = 7;
const feedSchema = z.object({
  element_count: z.number().int().nonnegative(),
  near_earth_objects: z.record(
    z.iso.date(),
    z.array(
      z.object({
        id: z.string().regex(/^\d+$/),
        name: z.string().min(1),
        estimated_diameter: z
          .object({
            meters: z.object({
              estimated_diameter_min: z.number().positive(),
              estimated_diameter_max: z.number().positive(),
            }),
          })
          .nullish()
          .catch(undefined),
        close_approach_data: z.array(
          z.object({
            orbiting_body: z.string(),
            epoch_date_close_approach: z.number().int(),
            miss_distance: z.object({ kilometers: z.coerce.number().positive() }),
            relative_velocity: z.object({ kilometers_per_second: z.coerce.number().positive() }),
          }),
        ),
      }),
    ),
  ),
});

function normalize(feed: z.infer<typeof feedSchema>, startDate: string, endDate: string) {
  const encounters = Object.values(feed.near_earth_objects)
    .flat()
    .flatMap((body) =>
      body.close_approach_data.flatMap((approach) => {
        if (approach.orbiting_body !== 'Earth') return [];
        const approachTime = new Date(approach.epoch_date_close_approach).toISOString();
        const day = approachTime.slice(0, 10);
        if (day < startDate || day > endDate) return [];
        const sizes = body.estimated_diameter?.meters;
        return [
          {
            id: body.id,
            diameterM:
              sizes && sizes.estimated_diameter_min <= sizes.estimated_diameter_max
                ? { min: sizes.estimated_diameter_min, max: sizes.estimated_diameter_max }
                : undefined,
            name: body.name,
            approachTime,
            distanceKm: approach.miss_distance.kilometers,
            speedKmS: approach.relative_velocity.kilometers_per_second,
            url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=' + body.id,
          },
        ];
      }),
    );
  return {
    startDate,
    endDate,
    source: 'NASA NeoWs · JPL',
    sourceUrl: 'https://cneos.jpl.nasa.gov/ca/',
    encounters: encounters.sort((a, b) => a.approachTime.localeCompare(b.approachTime)),
  };
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const compact = params.get('view') === 'encounters';
  const startDate = params.get('start_date') ?? new Date().toISOString().slice(0, 10);
  // NeoWs includes forecasts. APOD's past-only date constraint does not apply.
  const invalid = () =>
    NextResponse.json(
      {
        error: 'Request one to seven consecutive UTC dates in YYYY-MM-DD format.',
        code: ERROR_CODES.VALIDATION_ERROR,
      },
      { status: 400 },
    );
  if (!z.iso.date().safeParse(startDate).success) return invalid();
  const start = Date.parse(startDate);
  const endDate =
    params.get('end_date') ??
    (compact ? new Date(start + (MAX_DAYS - 1) * DAY).toISOString().slice(0, 10) : startDate);
  if (!z.iso.date().safeParse(endDate).success) return invalid();
  const duration = Date.parse(endDate) - start;
  if (duration < 0 || duration >= MAX_DAYS * DAY) return invalid();

  const rate = checkNasaRateLimit(request.headers);
  // Cache the date-specific upstream query only. A relative 'today' response
  // must roll over at UTC midnight and must never share client rate-limit headers.
  const headers = { ...getRateLimitHeaders(rate), 'Cache-Control': 'no-store' };
  if (!rate.success) {
    return NextResponse.json(
      {
        error: 'Too many requests. Please try again later.',
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      },
      { status: 429, headers },
    );
  }

  try {
    const url = new URL('https://api.nasa.gov/neo/rest/v1/feed');
    url.searchParams.set('start_date', startDate);
    url.searchParams.set('end_date', endDate);
    url.searchParams.set('api_key', env.NASA_API_KEY);
    const response = await fetchNasaResource(
      url,
      { headers: { Accept: 'application/json' }, next: { revalidate: 1800 } },
      { timeoutMs: 6_000, retries: 0 },
    );
    if (!response.ok) throw new AppError('NeoWs unavailable', ERROR_CODES.API_ERROR, 502);
    // Both feed navigation links and each object's self link echo the server key.
    const data = JSON.parse(await response.text(), (key, value) =>
      key === 'links' ? undefined : value,
    );
    const feed = feedSchema.parse(data);
    return NextResponse.json(compact ? normalize(feed, startDate, endDate) : data, { headers });
  } catch {
    return NextResponse.json(
      { error: 'NASA encounter data is temporarily unavailable.', code: ERROR_CODES.API_ERROR },
      { status: 502, headers },
    );
  }
}
