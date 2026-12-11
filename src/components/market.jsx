// Shared pieces for the market page and the admin products page.
import { useEffect, useState } from 'react';
import { Pencil, ShoppingCart, Trash2 } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { useFetch } from '../hooks/useApi';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from './ui';
import { fmtDateTime, fmtMoney } from '../utils/format';

export const CATEGORIES = ['grocery', 'vegetables', 'dairy', 'household', 'personal', 'other'];
const UNITS = ['kg', 'litre', 'packet', 'piece', 'dozen'];

// Add or edit a product. base is '/customer/products' or '/admin/products'.
export function ProductForm({ base, product, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [f, setF] = useState(() => ({ name: '', category: 'grocery', unit: 'kg', price: '', stock: '', description: '', ...product }));
  const [busy, setBusy] = useState(false);
  const bind = (k) => ({ className: 'input', value: f[k], onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })) });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { name: f.name, category: f.category, unit: f.unit, price: f.price, stock: f.stock, description: f.description };
    try { await (product ? api.put(`${base}/${product._id}`, body) : api.post(base, body)); toast.success(t('common.saved')); onSaved(); onClose(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={() => !busy && onClose()} title={product ? t('mk.editProduct') : t('mk.addProduct')}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label={t('mk.name')} className="sm:col-span-2"><input required maxLength={120} {...bind('name')} /></Field>
        <Field label={t('mk.category')}><select {...bind('category')}>{CATEGORIES.map((c) => <option key={c} value={c}>{t(`mk.cat_${c}`)}</option>)}</select></Field>
        <Field label={t('mk.unit')}><select {...bind('unit')}>{UNITS.map((u) => <option key={u} value={u}>{t(`mk.unit_${u}`)}</option>)}</select></Field>
        <Field label={t('mk.price')}><input required type="number" min="0.01" step="0.01" inputMode="decimal" {...bind('price')} /></Field>
        <Field label={t('mk.stock')}><input required type="number" min="0" step="1" inputMode="numeric" {...bind('stock')} /></Field>
        <Field label={t('mk.description')} optional className="sm:col-span-2"><textarea rows={2} maxLength={500} {...bind('description')} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{t('common.cancel')}</button>
          <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}

// Table of products with price and number available, with edit and remove.
export function ProductTable({ base, items, showSeller, onChanged }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`${base}/${removing._id}`); toast.success(t('common.saved')); setRemoving(null); onChanged(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-gray-100 bg-brand-50/60"><tr><th className="th">{t('mk.name')}</th>{showSeller && <th className="th">{t('mk.seller')}</th>}<th className="th text-right">{t('mk.price')}</th><th className="th text-right">{t('mk.stock')}</th><th className="th text-right">{t('common.actions')}</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((p) => (
              <tr key={p._id}>
                <td className="td"><p className="font-medium text-gray-900">{p.name}</p><p className="text-xs text-gray-500">{t(`mk.cat_${p.category}`)}</p></td>
                {showSeller && <td className="td">{p.sellerId ? p.sellerId.fullName : t('mk.company')}</td>}
                <td className="td whitespace-nowrap text-right">{fmtMoney(p.price, lang)} / {t(`mk.unit_${p.unit}`)}</td>
                <td className={`td text-right font-semibold ${p.stock ? '' : 'text-red-600'}`}>{p.stock}</td>
                <td className="td whitespace-nowrap text-right">
                  <button onClick={() => setEditing(p)} aria-label={t('common.edit')} className="rounded-lg p-2 text-gray-500 hover:bg-brand-50"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setRemoving(p)} aria-label={t('common.delete')} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <ProductForm base={base} product={editing} onClose={() => setEditing(null)} onSaved={onChanged} />}
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={remove} busy={busy} message={removing?.name} />
    </div>
  );
}

const STATUS_COLOR = { pending: 'amber', completed: 'green', rejected: 'red', cancelled: 'gray' };

// side: 'buyer' (my purchases) or 'seller' (my sales). The admin has its own orders page.
export function OrderList({ base, orders, side, onChanged }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [asking, setAsking] = useState(null); // { order, status }
  const [busy, setBusy] = useState(false);
  const change = async () => {
    setBusy(true);
    try { await api.patch(`${base}/${asking.order._id}`, { status: asking.status }); toast.success(t('common.saved')); setAsking(null); onChanged(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); setAsking(null); onChanged(); } finally { setBusy(false); }
  };
  const who = (label, p) => <p className="text-xs text-gray-600">{label}: {p ? <><span className="font-medium">{p.fullName}</span> · <a className="text-brand-700 underline" href={`tel:${p.phone}`}>{p.phone}</a>{p.address ? ` · ${p.address}` : ''}</> : <span className="font-medium">{t('mk.company')}</span>}</p>;
  const action = (order, status, label, style) => <button className={`btn btn-sm ${style}`} onClick={() => setAsking({ order, status })}>{label}</button>;
  return (
    <>
      <ul className="card divide-y divide-gray-100">
        {orders.map((o) => (
          <li key={o._id} className="space-y-2 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="font-semibold text-gray-900">{o.name}</p><p className="text-sm text-gray-600">{o.quantity} {t(`mk.unit_${o.unit}`)} × {fmtMoney(o.price, lang)}</p><p className="text-xs font-medium text-brand-700">{o.delivery ? t('mk.byDelivery') : t('mk.pickup')}</p><p className="text-xs text-gray-400">{fmtDateTime(o.createdAt, lang)}</p>{o.status !== 'pending' && <p className="text-xs text-gray-500">{t(`mk.st_${o.status}`)}: {fmtDateTime(o.updatedAt, lang)}</p>}</div>
              <div className="text-right"><p className="text-lg font-bold text-brand-900">{fmtMoney(o.total + (o.deliveryCharge || 0), lang)}</p>{o.delivery && <p className="text-xs text-gray-500">{t('mk.deliveryCharge')}: {fmtMoney(o.deliveryCharge, lang)}</p>}<Badge color={STATUS_COLOR[o.status]}>{t(`mk.st_${o.status}`)}</Badge></div>
            </div>
            {side === 'seller' && who(t('mk.buyer'), o.buyerId)}
            {o.status === 'pending' && (
              <div className="flex flex-wrap justify-end gap-2">
                {side === 'buyer' ? action(o, 'cancelled', t('mk.cancelOrder'), 'btn-outline text-red-600') : <>{action(o, 'rejected', t('mk.reject'), 'btn-outline text-red-600')}{action(o, 'completed', t('mk.complete'), 'btn-primary')}</>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog open={!!asking} onClose={() => setAsking(null)} onConfirm={change} busy={busy} confirmLabel={t('mk.confirm')}
        message={asking && `${asking.order.name} — ${t(`mk.st_${asking.status}`)}`} />
    </>
  );
}

// What the logged-in customer has ordered. Refreshes by itself so changes made by the admin or seller show up.
export function MyOrders() {
  const { t } = useLang();
  const orders = useFetch('/customer/orders');
  const { reload } = orders;
  useEffect(() => {
    const timer = setInterval(reload, 15000);
    window.addEventListener('focus', reload);
    return () => { clearInterval(timer); window.removeEventListener('focus', reload); };
  }, [reload]);
  if (!orders.data) return orders.error ? <ErrorState onRetry={reload} /> : <PageLoader />;
  return orders.data.bought.length ? <OrderList base="/customer/orders" orders={orders.data.bought} side="buyer" onChanged={reload} /> : <EmptyState icon={ShoppingCart} title={t('mk.noOrders')} />;
}
