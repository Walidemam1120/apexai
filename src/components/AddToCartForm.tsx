'use client';

import { useActionState, useMemo, useState } from 'react';
import Link from 'next/link';
import { addToCart, type CartState } from '@/app/actions/cart';
import SubmitButton from './SubmitButton';

type Props = {
  productId: string;
  sizes: string[];
  colors: string[];
  stock: number;
  retailLabel: string;
  wholesaleLabel: string;
  wholesaleMinQty: number;
  mode?: 'retail' | 'wholesale';
  labels: {
    size: string;
    color: string;
    qty: string;
    add: string;
    added: string;
    cart: string;
    wholesaleNote: string;
    outOfStock: string;
    minQty: string;
  };
};

export default function AddToCartForm({
  productId,
  sizes,
  colors,
  stock,
  retailLabel,
  wholesaleLabel,
  wholesaleMinQty,
  mode = 'retail',
  labels,
}: Props) {
  const [state, formAction] = useActionState<CartState, FormData>(addToCart, {});
  const [size, setSize] = useState(sizes[0] ?? '');
  const [color, setColor] = useState(colors[0] ?? '');
  const minQty = mode === 'wholesale' ? Math.max(wholesaleMinQty, 1) : 1;
  const [qty, setQty] = useState(minQty);

  const wholesaleActive = mode === 'wholesale' || qty >= wholesaleMinQty;
  const unitLabel = wholesaleActive ? wholesaleLabel : retailLabel;
  const maxQty = Math.max(Math.min(stock, minQty + 19), minQty);
  const qtyOptions = Array.from({ length: Math.max(maxQty - minQty + 1, 1) }, (_, index) => minQty + index);

  if (stock === 0) {
    return <div className="rounded-xl bg-ink-100 px-4 py-3 text-sm font-semibold text-ink-600">{labels.outOfStock}</div>;
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="size" value={size} />
      <input type="hidden" name="color" value={color} />

      <div>
        <span className="label">{labels.size}</span>
        <div className="flex flex-wrap gap-2">
          {sizes.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSize(option)}
              className={`min-w-11 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                size === option
                  ? 'border-ink-900 bg-ink-900 text-white'
                  : 'border-ink-200 bg-white text-ink-700 hover:border-ink-400'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="label">{labels.color}</span>
        <div className="flex flex-wrap gap-2">
          {colors.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setColor(option)}
              className={`rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                color === option
                  ? 'border-ink-900 bg-ink-900 text-white'
                  : 'border-ink-200 bg-white text-ink-700 hover:border-ink-400'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end gap-3">
        <div className="w-24">
          <label className="label" htmlFor="qty">
            {labels.qty}
          </label>
          <select
            id="qty"
            name="qty"
            className="input"
            value={qty}
            onChange={(event) => setQty(Number(event.target.value))}
          >
            {qtyOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 rounded-xl bg-ink-50 px-3.5 py-2">
          {mode === 'wholesale' && (
            <div className="text-[11px] font-semibold text-ink-500">
              {labels.minQty} {wholesaleMinQty}
            </div>
          )}
          <div className="text-sm font-extrabold text-ink-900">{unitLabel}</div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton label={labels.add} className="btn-accent flex-1" />
        {state.ok && (
          <Link href="/cart" className="text-xs font-bold text-signal-600 underline">
            {labels.cart} →
          </Link>
        )}
      </div>
      {state.ok && <p className="text-xs font-bold text-emerald-600">{labels.added}</p>}
      {state.error && <p className="text-xs font-bold text-rose-600">{state.error}</p>}
    </form>
  );
}
