import { useState } from 'react';
import { Plus, Store } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui';
import { ProductForm, ProductTable } from '../../components/market';

export default function AdminMarket() {
  const { t } = useLang();
  const products = useFetch('/admin/products');
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-brand-900">{t('mk.allProducts')}</h2><button className="btn btn-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t('mk.addProduct')}</button></div>
      {products.error ? <ErrorState onRetry={products.reload} /> : !products.data ? <PageLoader /> : !products.data.items.length ? <EmptyState icon={Store} title={t('mk.noProducts')} /> : <ProductTable base="/admin/products" items={products.data.items} showSeller onChanged={products.reload} />}
      {adding && <ProductForm base="/admin/products" onClose={() => setAdding(false)} onSaved={products.reload} />}
    </div>
  );
}
