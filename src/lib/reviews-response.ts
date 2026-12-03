import { NextResponse } from 'next/server';
import { getAllReviewsServer } from '@/app/actions/public-reviews';
import { formatPublicReviews } from '@/lib/utils/reviews';

export async function buildPublicReviewsResponse(locale: 'ro' | 'en') {
  const rawReviews = await getAllReviewsServer();
  const reviews = formatPublicReviews(rawReviews, 40, locale);

  return NextResponse.json(
    { reviews },
    {
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=2592000',
        'CDN-Cache-Control': 'public, s-maxage=2592000',
      },
    }
  );
}
