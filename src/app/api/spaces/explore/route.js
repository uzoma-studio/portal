import { getPayload } from 'payload';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import config from '@payload-config';

const toSpaceCard = (space) => {
  const cover = space.coverImage?.url ? space.coverImage : space.images?.find(item => item.image?.url)?.image;
  return {
    id: space.id,
    name: space.name,
    domain: space.domain,
    createdAt: space.createdAt,
    coverImageUrl: cover?.url || null,
    backgroundColor: space.settings?.theme?.style?.backgroundColor || '#c4b5fd',
    secondaryColor: space.settings?.theme?.style?.secondaryColor || '#fbcfe8',
  };
};

export async function GET(request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const requestedPage = Number.parseInt(params.get('page') || '1', 10);
    const requestedLimit = Number.parseInt(params.get('limit') || '9', 10);
    const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 50) : 9;

    const result = await payload.find({
      collection: 'spaces',
      where: { owner: { not_equals: user.id } },
      sort: '-createdAt',
      page,
      limit,
      depth: 2,
    });

    return NextResponse.json({
      docs: (result.docs || []).map(toSpaceCard),
      hasNextPage: result.hasNextPage,
      nextPage: result.nextPage,
    });
  } catch (error) {
    console.error('Error fetching Explore spaces:', error);
    return NextResponse.json({ error: 'Failed to fetch spaces' }, { status: 500 });
  }
}
