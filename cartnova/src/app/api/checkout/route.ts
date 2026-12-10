import { NextResponse } from 'next/server';
import { getAuthSession } from '@/lib/auth';
import { getDemoStore, nextDemoId } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import {
  FREE_SHIPPING_THRESHOLD,
  generateOrderNumber,
  getEffectivePrice,
  STANDARD_SHIPPING_FEE,
} from '@/lib/utils';
import type { Product } from '@/lib/types';

interface CheckoutItemInput {
  product_id: string;
  quantity: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const customer_name = String(body?.customer_name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const phone = String(body?.phone || '').trim();
    const address = String(body?.address || '').trim();
    const city = String(body?.city || '').trim();
    const postal_code = String(body?.postal_code || '').trim();
    const payment_method = body?.payment_method === 'razorpay' ? 'razorpay' : 'cod';
    const items: CheckoutItemInput[] = Array.isArray(body?.items) ? body.items : [];

    if (
      customer_name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^[+\d\s()-]{7,20}$/.test(phone) ||
      address.length < 5 ||
      city.length < 2 ||
      postal_code.length < 4
    ) {
      return NextResponse.json({ error: 'Please complete all shipping fields accurately.' }, { status: 400 });
    }

    if (items.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const publicRazorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    if (payment_method === 'razorpay' && (!razorpayKeyId || !razorpayKeySecret || !publicRazorpayKey)) {
      return NextResponse.json(
        {
          error:
            'Razorpay gateway is not configured on this environment. Please choose Cash on Delivery or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
        },
        { status: 503 }
      );
    }

    const supabase = createServiceSupabaseClient();
    if (!supabase) {
      if (payment_method === 'razorpay') {
        return NextResponse.json(
          { error: 'Demo mode supports Cash on Delivery. Configure Supabase + Razorpay for online payments.' },
          { status: 400 }
        );
      }

      const store = getDemoStore();
      const productMap = new Map(
        store.products.filter((p) => p.is_active).map((p) => [p.id, p])
      );
      let origSub = 0;
      let sub = 0;
      const verifiedItems: { product: Product; quantity: number; unitPrice: number }[] = [];

      for (const item of items) {
        const qty = Number(item.quantity);
        const product = productMap.get(String(item.product_id));
        if (!product || !Number.isInteger(qty) || qty < 1) {
          return NextResponse.json({ error: 'One or more products in your cart are unavailable.' }, { status: 400 });
        }
        if (product.stock < qty) {
          return NextResponse.json(
            { error: `Insufficient stock for ${product.name} (${product.stock} left).` },
            { status: 400 }
          );
        }
        const unitPrice = getEffectivePrice(product);
        origSub += Number(product.price) * qty;
        sub += unitPrice * qty;
        verifiedItems.push({ product, quantity: qty, unitPrice });
      }

      const disc = Math.max(0, origSub - sub);
      const ship = sub >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
      const tot = sub + ship;
      const orderId = nextDemoId('ord');
      const orderNum = generateOrderNumber();

      const createdOrder = {
        id: orderId,
        order_number: orderNum,
        user_id: null,
        status: 'confirmed' as const,
        customer_name,
        email,
        phone,
        address,
        city,
        postal_code,
        payment_method: 'cod' as const,
        payment_status: 'pending' as const,
        subtotal: sub,
        shipping: ship,
        discount: disc,
        total: tot,
        created_at: new Date().toISOString(),
        items: verifiedItems.map(({ product, quantity, unitPrice }) => ({
          id: nextDemoId('oi'),
          order_id: orderId,
          product_id: product.id,
          product_name: product.name,
          quantity,
          price: unitPrice,
        })),
      };

      store.orders.unshift(createdOrder);
      for (const { product, quantity } of verifiedItems) {
        product.stock = Math.max(0, product.stock - quantity);
      }

      return NextResponse.json(
        { order: createdOrder, razorpayOrder: null, razorpayKeyId: null },
        { status: 201 }
      );
    }

    const productIds = [...new Set(items.map((i) => String(i.product_id)))];
    const { data: dbProducts, error: productsError } = await supabase
      .from('products')
      .select('*')
      .in('id', productIds)
      .eq('is_active', true);

    if (productsError || !dbProducts) {
      return NextResponse.json({ error: 'Could not verify cart products.' }, { status: 500 });
    }

    const productMap = new Map<string, Product>();
    for (const p of dbProducts as Product[]) {
      productMap.set(p.id, p);
    }

    let originalSubtotal = 0;
    let subtotal = 0;
    const verifiedItems: { product: Product; quantity: number; unitPrice: number }[] = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      const product = productMap.get(String(item.product_id));
      if (!product || !Number.isInteger(qty) || qty < 1) {
        return NextResponse.json(
          { error: 'One or more products in your cart are unavailable.' },
          { status: 400 }
        );
      }
      if (product.stock < qty) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name} (${product.stock} left).` },
          { status: 400 }
        );
      }
      const unitPrice = getEffectivePrice(product);
      originalSubtotal += Number(product.price) * qty;
      subtotal += unitPrice * qty;
      verifiedItems.push({ product, quantity: qty, unitPrice });
    }

    const discount = Math.max(0, originalSubtotal - subtotal);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const total = subtotal + shipping;

    const { user } = await getAuthSession();
    const orderNumber = generateOrderNumber();

    let razorpayOrder: { id: string; amount: number; currency: string } | null = null;
    if (payment_method === 'razorpay' && razorpayKeyId && razorpayKeySecret) {
      const authHeader = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
      const rpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(total * 100),
          currency: 'INR',
          receipt: orderNumber,
        }),
      });

      if (!rpRes.ok) {
        return NextResponse.json(
          { error: 'Failed to initialize Razorpay payment order.' },
          { status: 502 }
        );
      }
      razorpayOrder = await rpRes.json();
    }

    const { data: createdOrder, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        status: payment_method === 'cod' ? 'confirmed' : 'pending',
        customer_name,
        email,
        phone,
        address,
        city,
        postal_code,
        payment_method,
        payment_status: 'pending',
        razorpay_order_id: razorpayOrder?.id ?? null,
        subtotal,
        shipping,
        discount,
        total,
      })
      .select()
      .single();

    if (orderError || !createdOrder) {
      return NextResponse.json({ error: 'Could not create order.' }, { status: 500 });
    }

    const orderItemsPayload = verifiedItems.map(({ product, quantity, unitPrice }) => ({
      order_id: createdOrder.id,
      product_id: product.id,
      product_name: product.name,
      quantity,
      price: unitPrice,
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(orderItemsPayload);
    if (itemsError) {
      return NextResponse.json({ error: 'Failed to record order items.' }, { status: 500 });
    }

    // Decrement stock immediately for COD orders (for Razorpay, decrement on verified payment)
    if (payment_method === 'cod') {
      await Promise.all(
        verifiedItems.map(({ product, quantity }) =>
          supabase
            .from('products')
            .update({ stock: Math.max(0, product.stock - quantity) })
            .eq('id', product.id)
        )
      );
    }

    return NextResponse.json(
      {
        order: createdOrder,
        razorpayOrder,
        razorpayKeyId: payment_method === 'razorpay' ? publicRazorpayKey : null,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid checkout payload.' }, { status: 400 });
  }
}
