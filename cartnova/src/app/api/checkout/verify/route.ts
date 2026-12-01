import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const order_id = String(body?.order_id || '');
    const razorpay_order_id = String(body?.razorpay_order_id || '');
    const razorpay_payment_id = String(body?.razorpay_payment_id || '');
    const razorpay_signature = String(body?.razorpay_signature || '');

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: 'Razorpay is not configured.' }, { status: 503 });
    }

    if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
    const expBuffer = Buffer.from(expectedSignature, 'utf8');

    const isValid =
      sigBuffer.length === expBuffer.length && crypto.timingSafeEqual(sigBuffer, expBuffer);

    const supabase = createServiceSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Server database unavailable.' }, { status: 503 });
    }

    if (!isValid) {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed', status: 'cancelled' })
        .eq('id', order_id);

      return NextResponse.json({ error: 'Invalid payment signature.', verified: false }, { status: 400 });
    }

    // Update order to paid + confirmed
    await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        status: 'confirmed',
        razorpay_payment_id,
      })
      .eq('id', order_id)
      .eq('razorpay_order_id', razorpay_order_id);

    // Decrement stock for items in this order
    const { data: items } = await supabase
      .from('order_items')
      .select('product_id, quantity')
      .eq('order_id', order_id);

    if (items) {
      for (const item of items) {
        const { data: prod } = await supabase
          .from('products')
          .select('stock')
          .eq('id', item.product_id)
          .single();

        if (prod) {
          await supabase
            .from('products')
            .update({ stock: Math.max(0, Number(prod.stock) - Number(item.quantity)) })
            .eq('id', item.product_id);
        }
      }
    }

    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json({ error: 'Payment verification error.' }, { status: 400 });
  }
}
