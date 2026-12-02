'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AccountShell from '@/components/account/AccountShell';
import { useOrders, type Order, type OrderStatus, type PayMethod, type ShipMethod } from '@/lib/orders';
import { useShop } from '@/lib/shop-store';
import { ordersApi } from '@/lib/api';
import { getProductHero } from '@/lib/product-images';
import { formatINR } from '@/lib/sarees';

const PAY_LABEL: Record<PayMethod, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  cod: 'Cash on delivery',
};

const SHIP_LABEL: Record<ShipMethod, string> = {
  standard: 'Standard',
  express: 'Express',
};

export default function OrdersPage() {
  const { orders, hydrated, cancelOrder } = useOrders();
  const router = useRouter();

  return (
    <AccountShell title="Orders">
      {!hydrated ? (
        <div className="bg-white border border-ink/10 p-10 text-center text-ink/55 text-sm">
          Loading…
        </div>
      ) : orders.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <OrderCard
                order={o}
                onCancel={() => {
                  if (typeof window === 'undefined') return;
                  const ok = window.confirm(
                    `Cancel order ${o.id}? This cannot be undone.`,
                  );
                  if (!ok) return;
                  const updated = cancelOrder(o.id, 'user');
                  if (updated) {
                    const qs = new URLSearchParams({
                      id: updated.id,
                      reason: 'user',
                    });
                    if (updated.paid) qs.set('paid', '1');
                    router.push(`/order/cancelled?${qs.toString()}`);
                  }
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}

function EmptyState() {
  return (
    <div className="bg-white border border-ink/10 p-10 md:p-14 text-center">
      <div className="mx-auto w-12 h-12 border border-ink/20 flex items-center justify-center text-ink/55">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 7.5 12 3l9 4.5v9L12 21 3 16.5v-9Z" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" />
        </svg>
      </div>
      <div className="mt-4 text-base font-semibold text-ink">No orders yet</div>
      <p className="mt-1 text-sm text-ink/65">
        When you order something it will appear here.
      </p>
      <Link
        href="/shop"
        className="mt-5 inline-block bg-maroon-deep text-ivory px-6 py-2.5 text-sm font-semibold tracking-wide hover:bg-maroon transition-colors"
      >
        Browse sarees
      </Link>
    </div>
  );
}

function OrderCard({ order, onCancel }: { order: Order; onCancel: () => void }) {
  // Server-backed orders only echo pid/qty/price per line, so name/weave/image
  // come back empty (see mapServerOrder in lib/orders.tsx). Resolve against
  // the live catalogue so cards don't render a broken <img> with the pid as
  // alt text. Falls back to whatever the order carried for legacy local orders.
  const { findSaree } = useShop();
  const placedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const isCancelled = order.status === 'cancelled';
  // Cancel is a customer-initiated abort of an unpaid / pre-shipment order.
  // After the courier picks it up (`shipped`, `delivered`, `returned`) the
  // server rejects /cancel with 409, so hide the button rather than tempting
  // the shopper into a dead-end. Paid-but-pre-shipment orders can still
  // cancel via the same flow — the unpaid guard upstream handles refunds.
  const canCancel = order.status === 'placed' || order.status === 'payment_pending';
  const canReturn = order.status === 'delivered';
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnFiled, setReturnFiled] = useState(false);

  return (
    <article className="border border-ink/15 bg-white">
      {/* Header strip */}
      <header className="flex flex-wrap items-center gap-3 px-4 lg:px-5 py-3 border-b border-ink/10 bg-bone/20">
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-bold tracking-widest text-ink/55">
            ORDER {order.id}
          </div>
          <div className="text-xs text-ink/65 mt-0.5 tabular-nums">
            Placed {placedDate} · {order.itemCount}{' '}
            {order.itemCount === 1 ? 'item' : 'items'} · {formatINR(order.total)}
          </div>
        </div>
        <StatusBadge status={order.status} paid={order.paid} />
      </header>

      {/* Body — items */}
      <div className="p-4 lg:p-5">
        <ul className="divide-y divide-ink/10">
          {order.items.map((it) => {
            const saree = findSaree(it.productId);
            const image = it.image || (saree ? getProductHero(saree) : '');
            const name = it.name && it.name !== it.productId ? it.name : saree?.name || it.productId;
            const weave = it.weave || saree?.weave || '';
            return (
            <li key={it.productId} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <Link
                href={`/shop/${it.productId}`}
                className="relative w-14 h-18 shrink-0 overflow-hidden bg-bone"
                style={{ aspectRatio: '3 / 4' }}
              >
                {image ? (
                  <Image src={image} alt={name} fill sizes="56px" className="object-cover" />
                ) : null}
              </Link>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-ink/55">{weave}</div>
                <Link
                  href={`/shop/${it.productId}`}
                  className="text-sm font-semibold text-ink hover:text-maroon line-clamp-2"
                >
                  {name}
                </Link>
                <div className="text-[11px] text-ink/55 mt-0.5">
                  Qty {it.qty} · {formatINR(it.unitPrice)}
                </div>
              </div>
              <div className="text-sm font-semibold text-ink tabular-nums shrink-0">
                {formatINR(it.unitPrice * it.qty)}
              </div>
            </li>
            );
          })}
        </ul>

        {/* Meta + actions */}
        <div className="mt-4 pt-4 border-t border-ink/10 flex flex-wrap items-end justify-between gap-3">
          <dl className="text-[11px] text-ink/65 space-y-0.5">
            <Meta label="Payment" value={PAY_LABEL[order.payMethod]} />
            <Meta label="Delivery" value={SHIP_LABEL[order.shipMethod]} />
            <Meta
              label="Ship to"
              value={`${order.address.fullName}, ${order.address.city} ${order.address.pincode}`}
            />
          </dl>
          <div className="flex items-center gap-2 flex-wrap">
            {isCancelled ? (
              <Link
                href={`/order/cancelled?id=${order.id}${order.paid ? '&paid=1' : ''}`}
                className="border border-ink/25 text-ink px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-maroon-deep hover:text-ivory transition-colors"
              >
                View details
              </Link>
            ) : (
              <>
                <Link
                  href={`/order/track/${encodeURIComponent(order.id)}`}
                  className="border border-ink/25 text-ink px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-maroon-deep hover:text-ivory transition-colors"
                >
                  Track order
                </Link>
                {canReturn && !returnFiled && (
                  <button
                    type="button"
                    onClick={() => setReturnOpen(true)}
                    className="border border-ink/25 text-ink px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-maroon-deep hover:text-ivory transition-colors"
                  >
                    Request return
                  </button>
                )}
                {returnFiled && (
                  <span className="text-[11px] font-bold tracking-wider uppercase text-peacock px-4 py-2">
                    Return requested
                  </span>
                )}
                {canCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="bg-maroon text-ivory px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-maroon-deep transition-colors"
                  >
                    Cancel order
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {returnOpen && (
        <ReturnRequestDialog
          order={order}
          onClose={() => setReturnOpen(false)}
          onFiled={() => { setReturnFiled(true); setReturnOpen(false); }}
        />
      )}
    </article>
  );
}

function StatusBadge({ status, paid }: { status: OrderStatus; paid: boolean }) {
  // Tone is chosen per lifecycle stage: neutral grey for pre-shipment,
  // peacock for in-flight and settled-happy, maroon for cancelled/returned.
  const map: Record<OrderStatus, { label: string; className: string }> = {
    payment_pending: { label: 'Awaiting payment', className: 'bg-ink/55 text-ivory' },
    placed:          { label: paid ? 'Placed' : 'Awaiting payment', className: 'bg-peacock text-ivory' },
    processing:      { label: 'Processing',  className: 'bg-peacock text-ivory' },
    shipped:         { label: 'Shipped',     className: 'bg-peacock text-ivory' },
    delivered:       { label: 'Delivered',   className: 'bg-peacock text-ivory' },
    cancelled:       { label: 'Cancelled',   className: 'bg-maroon text-ivory' },
    returned:        { label: 'Returned',    className: 'bg-maroon text-ivory' },
  };
  const { label, className } = map[status];
  return (
    <span className={`text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 ${className}`}>
      {label}
    </span>
  );
}

function ReturnRequestDialog({
  order, onClose, onFiled,
}: { order: Order; onClose: () => void; onFiled: () => void }) {
  const { findSaree } = useShop();
  const hasMany = order.items.length > 1;
  const [pid, setPid] = useState<string>(hasMany ? '' : order.items[0]?.productId || '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!reason.trim()) { setError('Please tell us why you want to return this.'); return; }
    if (hasMany && !pid) { setError('Please pick which item you want to return.'); return; }
    setBusy(true); setError(null);
    try {
      await ordersApi.requestRefund(order.id, { reason: reason.trim(), pid: pid || undefined });
      onFiled();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not submit the return request.';
      setError(msg);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-ink/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby={`ret-${order.id}-title`}>
      <div className="bg-white max-w-md w-full border border-ink/15 p-5 lg:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id={`ret-${order.id}-title`} className="text-base font-semibold text-ink">Request a return</h2>
          <button type="button" onClick={onClose} className="text-ink/55 hover:text-ink text-xl leading-none" aria-label="Close">×</button>
        </div>
        <p className="text-xs text-ink/65 mt-1">Order {order.id}. We review requests within 24 hours; if approved, a reverse pickup is scheduled.</p>

        {hasMany && (
          <label className="block mt-4 text-xs font-semibold text-ink/75">
            Which item?
            <select
              value={pid}
              onChange={(e) => setPid(e.target.value)}
              className="mt-1 block w-full border border-ink/20 px-3 py-2 text-sm bg-white"
            >
              <option value="">Select an item…</option>
              {order.items.map((it) => {
                const saree = findSaree(it.productId);
                const name = it.name && it.name !== it.productId ? it.name : saree?.name || it.productId;
                return <option key={it.productId} value={it.productId}>{name}</option>;
              })}
            </select>
          </label>
        )}

        <label className="block mt-4 text-xs font-semibold text-ink/75">
          Reason
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            placeholder="E.g. The colour is different from the photos."
            className="mt-1 block w-full border border-ink/20 px-3 py-2 text-sm bg-white"
          />
        </label>

        {error && <p className="mt-3 text-xs text-maroon">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="border border-ink/25 text-ink px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-bone transition-colors disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="bg-maroon-deep text-ivory px-4 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-maroon transition-colors disabled:opacity-60"
          >
            {busy ? 'Submitting…' : 'Submit request'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1.5">
      <dt className="font-semibold text-ink/70 min-w-[60px]">{label}:</dt>
      <dd className="text-ink/75">{value}</dd>
    </div>
  );
}
