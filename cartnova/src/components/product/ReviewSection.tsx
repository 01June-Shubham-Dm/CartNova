'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Star, MessageSquarePlus } from 'lucide-react';
import type { Review } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { useCart } from '@/context/CartContext';

interface ReviewSectionProps {
  productId: string;
  initialReviews: Review[];
}

export default function ReviewSection({ productId, initialReviews }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const { addToast } = useCart();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) {
      addToast('Please fill in your name and review comment.', 'error');
      return;
    }

    setSubmitting(true);
    setAuthRequired(false);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          author_name: authorName.trim(),
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();

      if (res.status === 401) {
        setAuthRequired(true);
        addToast('Please sign in to submit a verified review.', 'info');
        return;
      }

      if (!res.ok) {
        addToast(data.error || 'Could not submit review.', 'error');
        return;
      }

      setReviews((prev) => [data.review, ...prev]);
      setAuthorName('');
      setComment('');
      setRating(5);
      addToast('Thank you! Your review has been published.', 'success');
    } catch {
      addToast('Network error submitting review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="mt-16 pt-12 border-t border-gray-200">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Review Form */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-gray-900" />
              <h2 className="text-lg font-bold text-gray-900">Write a Customer Review</h2>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Share your experience with this product to help fellow shoppers.
            </p>

            {authRequired && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Please{' '}
                <Link href="/auth/login" className="font-semibold underline">
                  sign in
                </Link>{' '}
                to submit a verified customer review.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5 stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`h-5 w-5 transition-colors ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300 hover:text-amber-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-name"
                  className="block text-xs font-semibold text-gray-700 mb-1.5"
                >
                  Your Name
                </label>
                <input
                  id="review-name"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g., Priya S."
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-gray-700 mb-1.5"
                >
                  Review
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What stood out about fit, build quality, or value?"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#021331] px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Review List */}
        <div className="lg:col-span-7">
          <h2 className="text-xl font-bold text-gray-900">
            Customer Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-gray-300 p-8 text-center">
              <p className="text-sm text-gray-500">
                No reviews yet. Be the first to review this product!
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                        {review.author_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {review.author_name}
                        </p>
                        <p className="text-xs text-gray-400">{formatDate(review.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-gray-600 leading-relaxed">{review.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
