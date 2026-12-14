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

export async function GET() {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await payload.find({
      collection: 'spaces',
      where: { owner: { equals: user.id } },
      sort: '-createdAt',
      pagination: false,
      depth: 2,
    });

    return NextResponse.json({ spaces: (result.docs || []).map(toSpaceCard) });
  } catch (error) {
    console.error('Error fetching owned spaces:', error);
    return NextResponse.json({ error: 'Failed to fetch your spaces' }, { status: 500 });
  }
}
