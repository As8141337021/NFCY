'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { useToast } from '@/components/Toast';

/** A card that is printed to order has to be told what to look like. */
const FINISHES = {
  portrait: [
    { name: 'Black matte', swatch: 'black' },
    { name: 'Silver matte', swatch: 'silver' },
  ],
  metal: [
    { name: 'Black', swatch: 'black' },
    { name: 'Grey', swatch: 'silver' },
    { name: 'Rose Gold', swatch: 'rose-gold' },
    { name: 'Golden', swatch: 'golden' },
  ],
} as const;

export default function AddToCart({
  productId,
  name,
  priceMinor,
  label,
  inStock,
  finishType,
}: {
  productId: string;
  name: string;
  priceMinor: number;
  label: string;
  inStock: boolean;
  finishType?: keyof typeof FINISHES;
}) {
  const { add } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const finishes = finishType ? FINISHES[finishType] : [];
  const [finish, setFinish] = useState<string>(finishType === 'metal' ? 'Rose Gold' : finishes[0]?.name ?? '');

  if (!inStock) {
    return (
      <button type="button" className="btn btn-quiet full" disabled aria-disabled="true">
        Out of stock
      </button>
    );
  }

  return (
    <div className="stack-sm">
      {finishType ? (
        <div className="finish-pick" role="radiogroup" aria-label="Card finish">
          {finishes.map(({ name: option, swatch }) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={finish === option}
              className={`finish-opt${finish === option ? ' on' : ''}`}
              onClick={() => setFinish(option)}
            >
              <span className={`finish-dot ${swatch}`} aria-hidden="true" />
              {option}
            </button>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        className="btn btn-accent full"
        onClick={() => {
          add({
            productId,
            quantity: 1,
            name,
            priceMinor,
            customization: finishType ? { finish } : null,
          });
          setAdded(true);
          toast(finishType ? `${name}, ${finish.toLowerCase()}, added to your cart` : `${name} added to your cart`);
          setTimeout(() => setAdded(false), 2500);
        }}
      >
        {added ? 'Added' : label}
      </button>
      {added ? (
        <button type="button" className="btn btn-ghost full" onClick={() => router.push('/checkout')}>
          Go to checkout
        </button>
      ) : null}
    </div>
  );
}
