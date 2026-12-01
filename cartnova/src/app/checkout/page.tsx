'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import {
  Lock,
  Truck,
  CreditCard,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPrice, getEffectivePrice, getPrimaryImage } from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    isHydrated,
    subtotal,
    discount,
    shipping,
    total,
    clearCart,
    addToast,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'razorpay'>('cod');
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/checkout/razorpay-status')
      .then((res) => res.json())
      .then((data) => {
        if (data?.configured) {
          setRazorpayReady(true);
        }
      })
      .catch(() => {});
  }, []);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="h-10 w-56 rounded skeleton mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-96 rounded-2xl skeleton" />
          <div className="lg:col-span-5 h-80 rounded-2xl skeleton" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-900 text-white">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-gray-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-gray-600">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600"
        >
          <span>Browse Products</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const validateForm = () => {
    if (customerName.trim().length < 2) return 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return 'Please enter a valid email address.';
    if (!/^[+\d\s()-]{7,20}$/.test(phone.trim()))
      return 'Please enter a valid phone number.';
    if (address.trim().length < 5) return 'Please enter your complete street address.';
    if (city.trim().length < 2) return 'Please enter your city.';
    if (!/^[A-Za-z0-9\s-]{4,12}$/.test(postalCode.trim()))
      return 'Please enter a valid postal / PIN code.';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (paymentMethod === 'razorpay' && !razorpayReady) {
      setError(
        'Razorpay payment keys are not configured on this server yet. Please choose Cash on Delivery or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postal_code: postalCode.trim(),
          payment_method: paymentMethod,
          items: items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not process checkout.');
        setSubmitting(false);
        return;
      }

      if (paymentMethod === 'cod') {
        clearCart();
        addToast('Order placed successfully!', 'success');
        router.push(`/checkout/confirmation?order=${encodeURIComponent(data.order.order_number)}`);
        return;
      }

      // Real Razorpay Checkout flow when configured
      if (!window.Razorpay || !data.razorpayOrder) {
        setError('Razorpay SDK failed to load. Please refresh and try again.');
        setSubmitting(false);
        return;
      }

      const options = {
        key: data.razorpayKeyId,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: 'CartNova',
        description: `Order ${data.order.order_number}`,
        order_id: data.razorpayOrder.id,
        prefill: {
          name: customerName.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              order_id: data.order.id,
              ...response,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.verified) {
            clearCart();
            addToast('Payment verified! Order confirmed.', 'success');
            router.push(
              `/checkout/confirmation?order=${encodeURIComponent(data.order.order_number)}`
            );
          } else {
            setError(verifyData.error || 'Payment verification failed.');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        theme: {
          color: '#111827',
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch {
      setError('Network error while placing order. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <>
      {razorpayReady && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
            Secure Checkout
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            Complete Your Order
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Shipping & Payment Form */}
          <div className="lg:col-span-7 space-y-6">
            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-800">
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}

            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
              <h2 className="text-lg font-bold text-gray-900">Shipping Information</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="customer-name"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-email"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="customer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="shipping-address"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Shipping Address *
                  </label>
                  <textarea
                    id="shipping-address"
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Apartment, Street, Landmark"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shipping-city"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    City *
                  </label>
                  <input
                    id="shipping-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shipping-postal"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Postal / PIN Code *
                  </label>
                  <input
                    id="shipping-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="560025"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900">Payment Method</h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-gray-900 bg-gray-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-gray-900"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-gray-900" />
                      <span className="text-sm font-semibold text-gray-900">
                        Cash on Delivery (COD)
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Available
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Pay in cash or UPI upon delivery at your doorstep.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 cursor-pointer transition-colors ${
                    paymentMethod === 'razorpay'
                      ? 'border-gray-900 bg-gray-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="razorpay"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="mt-1 accent-gray-900"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-gray-900" />
                      <span className="text-sm font-semibold text-gray-900">
                        Razorpay Online Payment (Cards, UPI, NetBanking)
                      </span>
                      {razorpayReady ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Configured
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          API Keys Required
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {razorpayReady
                        ? 'Securely pay via Razorpay Checkout with server-side signature verification.'
                        : 'Razorpay gateway integration is prepared on the backend and requires RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env.local. Simulated payments are disabled.'}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-gray-200 bg-gray-50 p-6">
              <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>

              <div className="mt-5 divide-y divide-gray-200 max-h-80 overflow-y-auto pr-1">
                {items.map(({ product, quantity }) => {
                  const unitPrice = getEffectivePrice(product);
                  return (
                    <div key={product.id} className="py-3 flex items-center gap-3.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                        <SafeImage
                          src={getPrimaryImage(product)}
                          alt={product.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500">Qty: {quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatPrice(unitPrice * quantity)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <dl className="mt-5 pt-4 border-t border-gray-200 space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-gray-900">{formatPrice(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Discount Savings</dt>
                    <dd className="font-semibold">-{formatPrice(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <dt>Shipping</dt>
                  <dd className="font-medium text-gray-900">
                    {shipping === 0 ? 'FREE' : formatPrice(shipping)}
                  </dd>
                </div>
                <div className="border-t border-gray-200 pt-3 flex justify-between text-base font-bold text-gray-900">
                  <dt>Final Total</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting || (paymentMethod === 'razorpay' && !razorpayReady)}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#021331] px-6 py-3.5 text-sm font-semibold text-white hover:bg-sky-600 transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Processing...'
                    : paymentMethod === 'razorpay'
                    ? `Pay ${formatPrice(total)} with Razorpay`
                    : `Place Order (${formatPrice(total)})`}
                </span>
              </button>
            </div>
          </aside>
        </form>
      </div>
    </>
  );
}
