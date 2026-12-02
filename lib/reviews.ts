'use client';

import { useCallback, useEffect, useState } from 'react';
import { reviewsApi, ApiError, type ServerPublicReview } from './api';
import { useAuth } from './auth';

export type Review = {
  id: string;
  productId: string;
  name: string;
  rating: number; // 1..5
  comment: string;
  createdAt: number;
  verified: boolean;
  // Response from the house, authored by an admin via the Reviews page.
  // Empty string when the team hasn't replied to this review yet.
  reply: string;
};

type SubmitInput = { rating: number; comment: string };
type SubmitResult = { ok: boolean; error?: string; pending?: boolean };

const mapServerReview = (r: ServerPublicReview, productId: string): Review => ({
  id: String(r._id),
  productId,
  name: r.name || 'Verified Buyer',
  rating: Number(r.rating) || 0,
  comment: r.text || '',
  createdAt: Date.parse(r.at) || Date.now(),
  verified: Boolean(r.verified),
  reply: r.reply || '',
});

/**
 * useReviews — hook for a PDP's customer-review block.
 *
 * - Published reviews are fetched from the backend (public endpoint).
 * - Any signed-in customer can submit a review on any product — no
 *   order or delivery check. Admin moderation gates publication, so
 *   nothing lands on the PDP until it's approved.
 * - `canReview` is true when the customer is signed in and hasn't
 *   already reviewed this product. Guests see the button in a
 *   "Sign in to write a review" state.
 */
export function useReviews(productId: string) {
  const { user, hydrated: authHydrated } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Public published reviews for this product.
  useEffect(() => {
    let cancelled = false;
    setHydrated(false);
    reviewsApi.list({ pid: productId, limit: 50 })
      .then((res) => {
        if (cancelled) return;
        setReviews((res.items || []).map((r) => mapServerReview(r, productId)));
      })
      .catch(() => { if (!cancelled) setReviews([]); })
      .finally(() => { if (!cancelled) setHydrated(true); });
    return () => { cancelled = true; };
  }, [productId]);

  // "Has this customer already reviewed this product?" — guests skip
  // the call entirely; signed-in customers get a single lookup so the
  // PDP can switch the button into an "Already reviewed" state without
  // waiting for a failed submission.
  useEffect(() => {
    if (!authHydrated) return;
    if (!user) { setAlreadyReviewed(false); return; }
    let cancelled = false;
    reviewsApi.mine({ pid: productId })
      .then((res) => { if (!cancelled) setAlreadyReviewed((res.items || []).length > 0); })
      .catch(() => { if (!cancelled) setAlreadyReviewed(false); });
    return () => { cancelled = true; };
  }, [productId, user, authHydrated]);

  const submit = useCallback(async (input: SubmitInput): Promise<SubmitResult> => {
    if (!user) return { ok: false, error: 'Sign in to write a review.' };
    if (alreadyReviewed) return { ok: false, error: 'You have already reviewed this product.' };
    const rating = Math.round(Number(input.rating) || 0);
    if (!(rating >= 1 && rating <= 5)) return { ok: false, error: 'Please pick a rating from 1 to 5.' };
    setSubmitting(true);
    try {
      await reviewsApi.create({
        pid: productId,
        rating,
        text: String(input.comment || '').trim(),
      });
      setAlreadyReviewed(true);
      // The review is Pending until the admin approves — don't add it
      // to the public list yet.
      return { ok: true, pending: true };
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not submit review. Please try again.';
      return { ok: false, error: message };
    } finally {
      setSubmitting(false);
    }
  }, [productId, user, alreadyReviewed]);

  const count = reviews.length;
  const average = count
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
    : 0;
  const canReview = Boolean(user) && !alreadyReviewed;

  return { reviews, hydrated, count, average, canReview, alreadyReviewed, submit, submitting, signedIn: Boolean(user) };
}
