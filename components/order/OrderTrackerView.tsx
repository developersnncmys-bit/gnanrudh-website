'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ordersApi, type OrderTracking, type OrderShipEvent } from '@/lib/api';
import { useShop } from '@/lib/shop-store';
import { getProductHero } from '@/lib/product-images';
import { formatINR } from '@/lib/sarees';

// Maroon pill for the current order status. Mirrors the admin's status
// tones in intent: positive for Delivered, warning for in-flight, bad for
// failures, and a neutral chip for the early "payment pending" window.
function statusTone(status: string): { label: string; className: string } {
  const s = String(status || '').toLowerCase();
  if (s === 'delivered') return { label: 'Delivered', className: 'bg-peacock text-ivory' };
  if (s === 'cancelled') return { label: 'Cancelled', className: 'bg-maroon text-ivory' };
  if (s.includes('failed')) return { label: status, className: 'bg-maroon text-ivory' };
  if (s.includes('transit')) return { label: 'In transit', className: 'bg-maroon-deep text-ivory' };
  if (s === 'label generated') return { label: 'Label generated', className: 'bg-maroon-deep text-ivory' };
  if (s === 'payment pending') return { label: 'Awaiting payment', className: 'bg-ink/70 text-ivory' };
  return { label: status || 'Placed', className: 'bg-peacock text-ivory' };
}

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

// Synthesize the full timeline: start with "Order placed", then the live
// ShipEvent entries from the backend in chronological order, then (if the
// order is Delivered and no Delivered ShipEvent was emitted) a tail node
// from order.deliveredAt so the chain always ends at the latest known state.
type TimelineRow = {
  key: string;
  type: string;
  at: string;
  courier?: string | null;
  awb?: string | null;
  detail?: string | null;
  tone: 'done' | 'next' | 'pending';
};

function buildTimeline(data: OrderTracking): TimelineRow[] {
  const rows: TimelineRow[] = [];
  rows.push({
    key: 'placed',
    type: 'Order placed',
    at: data.order.placed,
    tone: 'done',
  });
  for (const ev of data.events) {
    rows.push({
      key: ev._id,
      type: ev.type,
      at: ev.at,
      courier: ev.courier,
      awb: ev.awb,
      detail: ev.detail,
      tone: 'done',
    });
  }
  const hasDeliveredEvent = data.events.some((e) => String(e.type || '').toLowerCase().includes('deliver'));
  if (data.order.deliveredAt && !hasDeliveredEvent) {
    rows.push({
      key: 'delivered',
      type: 'Delivered',
      at: data.order.deliveredAt,
      tone: 'done',
    });
  }
  return rows;
}

export default function OrderTrackerView({ id }: { id: string }) {
  const [data, setData] = useState<OrderTracking | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'unauth'>('loading');
  const [error, setError] = useState<string>('');
  const { findSaree } = useShop();

  const load = useCallback(async () => {
    try {
      const res = await ordersApi.tracking(id);
      setData(res);
      setState('ready');
    } catch (e: any) {
      const msg = e?.message || 'Could not load tracking details.';
      // The API wrapper throws a plain Error with the backend's status text;
      // sniff for 401/404 so the UI can offer a sensible next step instead
      // of a generic failure line.
      if (/401|not authenticated|sign in/i.test(msg)) {
        setState('unauth');
      } else {
        setError(msg);
        setState('error');
      }
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Re-poll every 60s while the tab is visible so a late courier webhook or
  // "Mark delivered" action from the admin shows up without a refresh. One
  // request per minute is well under any cache / rate-limit concern and the
  // payload is small (order + its ShipEvent rows).
  useEffect(() => {
    if (state !== 'ready') return undefined;
    const tick = () => { if (document.visibilityState === 'visible') load(); };
    const t = setInterval(tick, 60_000);
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [state, load]);

  const rows = useMemo(() => (data ? buildTimeline(data) : []), [data]);

  if (state === 'loading') {
    return (
      <main className="min-h-screen bg-bone/40 py-14">
        <div className="max-w-3xl mx-auto px-5 text-center text-ink/55 text-sm">Loading order details…</div>
      </main>
    );
  }

  if (state === 'unauth') {
    return (
      <main className="min-h-screen bg-bone/40 py-14">
        <div className="max-w-xl mx-auto px-5 text-center">
          <h1 className="text-2xl font-semibold text-ink">Sign in to track your order</h1>
          <p className="mt-2 text-sm text-ink/65">
            Order <span className="font-mono">{id}</span> is tied to a customer account. Sign in with the email you used at checkout to see live status.
          </p>
          <Link
            href="/account"
            className="mt-5 inline-block bg-maroon-deep text-ivory px-6 py-2.5 text-sm font-semibold tracking-wide hover:bg-maroon transition-colors"
          >
            Go to sign-in
          </Link>
        </div>
      </main>
    );
  }

  if (state === 'error' || !data) {
    return (
      <main className="min-h-screen bg-bone/40 py-14">
        <div className="max-w-xl mx-auto px-5 text-center">
          <h1 className="text-2xl font-semibold text-ink">Order not found</h1>
          <p className="mt-2 text-sm text-ink/65">{error || 'We couldn\'t find an order with that id under your account.'}</p>
          <Link
            href="/account/orders"
            className="mt-5 inline-block border border-ink/25 text-ink px-6 py-2.5 text-sm font-semibold tracking-wide hover:bg-maroon-deep hover:text-ivory transition-colors"
          >
            Your orders
          </Link>
        </div>
      </main>
    );
  }

  const { order, events } = data;
  const tone = statusTone(order.status);
  const paid = String(order.payment?.status || '').toLowerCase() === 'paid';
  const latestEvent = events[events.length - 1];
  const courier = latestEvent?.courier || order.ship?.courier || '';
  const awb = latestEvent?.awb || order.ship?.awb || '';

  return (
    <main className="min-h-screen bg-bone/40 py-10 md:py-14">
      <div className="max-w-3xl mx-auto px-5">
        {/* Header */}
        <header className="bg-white border border-ink/15 p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-ink/55">ORDER {order._id}</div>
              <h1 className="mt-1 text-2xl md:text-3xl font-semibold text-ink">Tracking</h1>
              <p className="mt-1 text-sm text-ink/65">
                Placed {fmtDateTime(order.placed)}. {order.promised ? `Promised by ${fmtDateTime(order.promised)}.` : ''}
              </p>
            </div>
            <span className={`text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 ${tone.className}`}>
              {tone.label}
            </span>
          </div>
          {(courier || awb) && (
            <dl className="mt-4 pt-4 border-t border-ink/10 grid grid-cols-2 gap-3 text-xs">
              {courier && (
                <div>
                  <dt className="font-semibold text-ink/55 uppercase tracking-wider">Courier</dt>
                  <dd className="mt-0.5 text-ink/80">{courier}</dd>
                </div>
              )}
              {awb && (
                <div>
                  <dt className="font-semibold text-ink/55 uppercase tracking-wider">AWB</dt>
                  <dd className="mt-0.5 text-ink/80 font-mono">{awb}</dd>
                </div>
              )}
            </dl>
          )}
        </header>

        {/* Timeline */}
        <section className="mt-5 bg-white border border-ink/15 p-5 md:p-7">
          <h2 className="text-sm font-bold tracking-wider uppercase text-ink/65 mb-5">Timeline</h2>
          <ol className="relative">
            {rows.map((r, i) => {
              const isLast = i === rows.length - 1;
              return (
                <li key={r.key} className="relative pl-8 pb-6 last:pb-0">
                  {!isLast && (
                    <span
                      aria-hidden
                      className="absolute left-[11px] top-5 bottom-0 w-px bg-ink/15"
                    />
                  )}
                  <span
                    aria-hidden
                    className={`absolute left-0 top-1 w-[22px] h-[22px] rounded-full border-2 ${
                      isLast ? 'bg-maroon-deep border-maroon-deep' : 'bg-white border-maroon-deep'
                    } flex items-center justify-center`}
                  >
                    {isLast && (
                      <span className="w-2 h-2 rounded-full bg-ivory" />
                    )}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-ink">{r.type}</div>
                    <div className="text-xs text-ink/55 tabular-nums mt-0.5">{fmtDateTime(r.at)}</div>
                    {(r.courier || r.awb || r.detail) && (
                      <div className="mt-1 text-xs text-ink/70">
                        {r.courier ? r.courier : ''}
                        {r.courier && r.awb ? ' · ' : ''}
                        {r.awb ? <span className="font-mono">AWB {r.awb}</span> : null}
                        {r.detail ? (
                          <div className="text-ink/55 mt-0.5">{r.detail}</div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {!paid && (
            <p className="mt-4 text-xs text-maroon-deep">
              Payment is still pending. Shipping begins once the gateway confirms the payment.
            </p>
          )}
        </section>

        {/* Items + delivery */}
        <section className="mt-5 grid md:grid-cols-2 gap-5">
          <div className="bg-white border border-ink/15 p-5">
            <h2 className="text-sm font-bold tracking-wider uppercase text-ink/65 mb-3">Items</h2>
            <ul className="divide-y divide-ink/10">
              {order.items.map((it, i) => {
                const saree = findSaree(it.pid);
                const image = saree ? getProductHero(saree) : '';
                const name = saree?.name || it.pid;
                return (
                  <li key={`${it.pid}-${i}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/shop/${it.pid}`}
                      className="relative w-14 h-18 shrink-0 overflow-hidden bg-bone"
                      style={{ aspectRatio: '3 / 4' }}
                    >
                      {image ? (
                        <Image src={image} alt={name} fill sizes="56px" className="object-cover" />
                      ) : null}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/shop/${it.pid}`}
                        className="text-sm font-semibold text-ink hover:text-maroon line-clamp-2"
                      >
                        {name}
                      </Link>
                      <div className="text-[11px] text-ink/55 mt-0.5">
                        Qty {it.qty} · {formatINR(it.price)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 pt-4 border-t border-ink/10 flex items-center justify-between text-sm font-semibold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(order.total)}</span>
            </div>
          </div>

          <div className="bg-white border border-ink/15 p-5">
            <h2 className="text-sm font-bold tracking-wider uppercase text-ink/65 mb-3">Delivery address</h2>
            {order.ship ? (
              <address className="not-italic text-sm text-ink/80 leading-relaxed">
                {order.ship.name && <><span className="font-semibold text-ink">{order.ship.name}</span><br /></>}
                {order.ship.line1 && <>{order.ship.line1}<br /></>}
                {order.ship.line2 && <>{order.ship.line2}<br /></>}
                {(order.ship.city || order.ship.state) && <>{[order.ship.city, order.ship.state].filter(Boolean).join(', ')} {order.ship.pin || ''}<br /></>}
                {order.ship.country && <>{order.ship.country}<br /></>}
                {order.ship.phone && <span className="text-ink/60">{order.ship.phone}</span>}
              </address>
            ) : (
              <p className="text-sm text-ink/55">Address not on file.</p>
            )}
            <div className="mt-5 pt-4 border-t border-ink/10">
              <div className="text-[10px] font-bold tracking-widest text-ink/55">PAYMENT</div>
              <div className="mt-1 text-sm text-ink/80">
                {order.payment?.method || '—'} · <span className={paid ? 'text-peacock' : 'text-maroon-deep'}>{order.payment?.status || '—'}</span>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-6 text-center">
          <Link
            href="/account/orders"
            className="text-sm text-ink/70 hover:text-maroon underline underline-offset-2"
          >
            ← Back to your orders
          </Link>
        </div>
      </div>
    </main>
  );
}
