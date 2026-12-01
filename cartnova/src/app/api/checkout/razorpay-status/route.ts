import { NextResponse } from 'next/server';

export async function GET() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET
  );

  return NextResponse.json({ configured });
}
