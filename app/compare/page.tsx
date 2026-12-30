'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readCompareProducts, saveCompareProducts, type CompareProduct } from '@/lib/product-compare';

export default function ComparePage() {
  const [products, setProducts] = useState<CompareProduct[]>([]);
  useEffect(() => {
    const load = () => setProducts(readCompareProducts());
    load();
    window.addEventListener('sth:compare', load);
    return () => window.removeEventListener('sth:compare', load);
  }, []);
  const exportCsv = () => {
    const fields: Array<keyof CompareProduct> = ['productName', 'brand', 'modelNumber', 'category', 'price', 'location', 'id'];
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [
      fields.join(','),
      ...products.map(product => fields.map(field => escape(product[field])).join(',')),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'spintradehub-product-comparison.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="compare-page">
      <header>
        <Link href="/feed">← Back to marketplace</Link>
        <h1>Compare products</h1>
        <p>Compare product, brand, model, category, price and location side by side.</p>
        {products.length >= 2 && <div className="compare-export-actions">
          <button type="button" onClick={exportCsv}>Export CSV</button>
          <button type="button" onClick={() => window.print()}>Print comparison</button>
          <button type="button" onClick={() => saveCompareProducts([])}>Clear comparison</button>
        </div>}
      </header>
      {products.length < 2 ? (
        <section className="compare-empty">
          <h2>Add at least two products</h2>
          <p>Use the Compare button on product cards or product detail pages.</p>
          <Link href="/feed">Browse products</Link>
        </section>
      ) : (
        <div className="compare-table-wrap">
          <table>
            <thead><tr><th>Details</th>{products.map(product => <th key={product.id}>
              <img src={product.imageUri || '/logo.png'} alt={product.productName} />
              <Link href={`/${encodeURIComponent(product.id)}`}>{product.productName}</Link>
            </th>)}</tr></thead>
            <tbody>
              {(['brand', 'modelNumber', 'category', 'price', 'location'] as const).map(field => (
                <tr key={field}><th>{field.replace(/([A-Z])/g, ' $1')}</th>{products.map(product => <td key={product.id}>{product[field] || 'Not provided'}</td>)}</tr>
              ))}
              <tr><th>Actions</th>{products.map(product => <td key={product.id}>
                <button type="button" onClick={() => saveCompareProducts(products.filter(item => item.id !== product.id))}>Remove</button>
                <Link href={`/${encodeURIComponent(product.id)}`}>View product</Link>
              </td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
