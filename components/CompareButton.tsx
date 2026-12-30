'use client';

import { useEffect, useState } from 'react';
import { readCompareProducts, toggleCompareProduct, type CompareProduct } from '@/lib/product-compare';
import { trackEvent } from '@/lib/web-analytics';

export default function CompareButton({ product }: { product: CompareProduct }) {
  const [selected, setSelected] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const update = () => setSelected(readCompareProducts().some(item => item.id === product.id));
    update();
    window.addEventListener('sth:compare', update);
    return () => window.removeEventListener('sth:compare', update);
  }, [product.id]);
  return (
    <>
      <button
        type="button"
        aria-pressed={selected}
        className="compare-button"
        onClick={(event) => {
          event.stopPropagation();
          try {
            setSelected(toggleCompareProduct(product));
            setError('');
            trackEvent('compare_product', product.id);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to update comparison.');
          }
        }}
      >
        {selected ? '✓ Comparing' : '⇄ Compare'}
      </button>
      {error && <small role="alert" className="compare-error">{error}</small>}
    </>
  );
}
