import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, ShoppingCart, Store } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce, useFetch } from '../hooks/useApi';
import api, { errMsg } from '../services/api';
import { EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../components/ui';
import { CATEGORIES, MyOrders, OrderList, ProductForm, ProductTable } from '../components/market';
import { fill, fmtMoney } from '../utils/format';

function BuyModal({ product, rules, onClose, onBought }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [qty, setQty] = useState('1');
  const [delivery, setDelivery] = useState(false);
  const goods = Math.round(product.price * (Number(qty) || 0) * 100) / 100;
  const charge = delivery ? Math.max(rules.min, Math.round(goods * rules.rate) / 100) : 0;
  const [busy, setBusy] = useState(false);
  const buy = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/customer/orders', { productId: product._id, quantity: Number(qty), delivery }); toast.success(t('mk.ordered')); onBought(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={() => !busy && onClose()} title={product.name}>
      <form onSubmit={buy} className="space-y-4">
        <p className="text-sm text-gray-600">{fmtMoney(product.price, lang)} / {t(`mk.unit_${product.unit}`)} · {t('mk.stock')}: {product.stock}</p>
        <Field label={t('mk.quantity')}><input required autoFocus type="number" min="1" max={product.stock} step="1" inputMode="numeric" className="input" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-sm text-gray-700"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} /><span>{t('mk.wantDelivery')}<span className="block text-xs text-gray-500">{fill(t('mk.deliveryRule'), rules)}</span></span></label>
        <dl className="space-y-1 rounded-xl bg-brand-50/70 p-3 text-sm">
          <div className="flex justify-between"><dt>{t('mk.goods')}</dt><dd>{fmtMoney(goods, lang)}</dd></div>
          <div className="flex justify-between"><dt>{t('mk.deliveryCharge')}</dt><dd>{fmtMoney(charge, lang)}</dd></div>
          <div className="flex justify-between text-base font-bold text-brand-900"><dt>{t('mk.total')}</dt><dd>{fmtMoney(goods + charge, lang)}</dd></div>
        </dl>
        <p className="text-xs text-gray-500">{t('mk.payNote')}</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{t('common.cancel')}</button>
          <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('mk.order')}</button>
        </div>
      </form>
    </Modal>
  );
}

function Shop() {
  const { t, lang } = useLang();
  const { customer } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [buying, setBuying] = useState(null);
  const q = useDebounce(search);
  const own = useFetch(customer ? '/customer/products' : null); // your own listings are left out of the Buy list
  const list = useFetch('/public/products', { search: q || undefined, category: category || undefined });
  const items = list.data?.items.filter((p) => !own.data?.items.some((x) => x._id === p._id)) || [];
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input className="input !pl-9" placeholder={t('mk.search')} aria-label={t('mk.search')} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input sm:!w-52" aria-label={t('mk.category')} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('mk.allCategories')}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(`mk.cat_${c}`)}</option>)}
        </select>
      </div>
      {list.error ? <ErrorState onRetry={list.reload} /> : !list.data || (customer && !own.data && !own.error) ? <PageLoader /> : !items.length ? <EmptyState icon={Store} title={t('mk.noProducts')} /> : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
              <li key={p._id} className="card flex flex-col gap-2 p-4">
                <div><p className="font-semibold text-gray-900">{p.name}</p><p className="text-xs text-gray-500">{t(`mk.cat_${p.category}`)}</p></div>
                {p.description && <p className="text-sm text-gray-600">{p.description}</p>}
                <div className="mt-auto flex items-end justify-between gap-2 pt-1">
                  <div><p className="text-xl font-bold text-brand-900">{fmtMoney(p.price, lang)}<span className="text-xs font-normal text-gray-500"> / {t(`mk.unit_${p.unit}`)}</span></p>
                    <p className={`text-xs ${p.stock ? 'text-gray-500' : 'font-semibold text-red-600'}`}>{p.stock ? `${t('mk.stock')}: ${p.stock}` : t('mk.soldOut')}</p></div>
                  {!customer ? <Link to="/login" className="btn btn-outline btn-sm">{t('mk.loginToBuy')}</Link>
                      : <button className="btn btn-primary btn-sm" disabled={!p.stock} onClick={() => setBuying(p)}><ShoppingCart className="h-4 w-4" />{t('mk.buy')}</button>}
                </div>
              </li>
          ))}
        </ul>
      )}
      {buying && <BuyModal product={buying} rules={list.data.delivery} onClose={() => setBuying(null)} onBought={() => { setBuying(null); list.reload(); }} />}
    </>
  );
}

function Selling() {
  const { t } = useLang();
  const mine = useFetch('/customer/products');
  const orders = useFetch('/customer/orders');
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-brand-900">{t('mk.myProducts')}</h2><button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t('mk.addProduct')}</button></div>
      {mine.error ? <ErrorState onRetry={mine.reload} /> : !mine.data ? <PageLoader /> : !mine.data.items.length ? <EmptyState icon={Store} title={t('mk.noMine')} /> : <ProductTable base="/customer/products" items={mine.data.items} onChanged={() => { mine.reload(); orders.reload(); }} />}
      <h2 className="font-semibold text-brand-900">{t('mk.sales')}</h2>
      {orders.error ? <ErrorState onRetry={orders.reload} /> : !orders.data ? <PageLoader /> : !orders.data.sold.length ? <EmptyState icon={ShoppingCart} title={t('mk.noOrders')} /> : <OrderList base="/customer/orders" orders={orders.data.sold} side="seller" onChanged={() => { orders.reload(); mine.reload(); }} />}
      {adding && <ProductForm base="/customer/products" onClose={() => setAdding(false)} onSaved={mine.reload} />}
    </>
  );
}

export default function Market() {
  const { t } = useLang();
  const { customer } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = customer ? params.get('tab') || 'shop' : 'shop';
  return (
    <div className="min-h-[60vh] bg-brand-50/60 px-4 py-8 sm:px-6">
      <div className="container-x max-w-5xl space-y-4">
        <div><h1 className="flex items-center gap-2 text-2xl font-bold text-brand-900"><Store className="h-6 w-6 text-brand-600" />{t('mk.title')}</h1><p className="mt-1 text-sm text-gray-600">{t('mk.subtitle')}</p></div>
        {customer && (
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-soft">
            {[['shop', 'tabShop'], ['sell', 'tabSell'], ['orders', 'tabOrders']].map(([k, label]) => (
              <button key={k} onClick={() => setParams(k === 'shop' ? {} : { tab: k })} aria-current={tab === k ? 'page' : undefined}
                className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-semibold ${tab === k ? 'bg-brand-900 text-white' : 'text-brand-900 hover:bg-brand-50'}`}>{t(`mk.${label}`)}</button>
            ))}
          </div>
        )}
        {tab === 'sell' ? <Selling /> : tab === 'orders' ? <MyOrders /> : <Shop />}
      </div>
    </div>
  );
}
