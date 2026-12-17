import { NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';

export async function POST(req) {
  try {
    const { email } = await req.json();
    if (typeof email !== 'string' || !email.trim()) {
      return NextResponse.json({ error: 'Enter your email address.' }, { status: 400 });
    }

    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM_ADDRESS) {
      return NextResponse.json({ error: 'Password reset email is not configured yet.' }, { status: 503 });
    }

    const payload = await getPayload({ config });
    await payload.forgotPassword({
      collection: 'users',
      data: { email: email.trim() },
    });

    // Keep the response identical whether or not the address belongs to an account.
    return NextResponse.json({
      message: 'If an account exists for that email, a password reset link will be sent.',
    });
  } catch (error) {
    console.error('Password reset request failed:', error);
    return NextResponse.json({ error: 'Could not request a password reset. Please try again.' }, { status: 500 });
  }
}
