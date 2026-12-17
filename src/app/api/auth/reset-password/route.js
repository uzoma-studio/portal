import { NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';

export async function POST(req) {
  try {
    const { token, password } = await req.json();
    if (typeof token !== 'string' || !token || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Use a valid reset link and a password of at least 8 characters.' }, { status: 400 });
    }

    const payload = await getPayload({ config });
    await payload.resetPassword({
      collection: 'users',
      data: { token, password },
      overrideAccess: true,
    });

    return NextResponse.json({ message: 'Password updated successfully.' });
  } catch (error) {
    return NextResponse.json({ error: 'This reset link is invalid or has expired. Request a new one and try again.' }, { status: 400 });
  }
}
