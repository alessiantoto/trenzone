import { NextResponse } from 'next/server';
import { buildPublicReviewsResponse } from '@/lib/reviews-response';

export const revalidate = 2592000;

export function generateStaticParams() {
  return [{ locale: 'ro' }, { locale: 'en' }];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ locale: string }> }
) {
  try {
    const { locale } = await context.params;
    const safeLocale = locale === 'en' ? 'en' : 'ro';
    return await buildPublicReviewsResponse(safeLocale);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load reviews';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
