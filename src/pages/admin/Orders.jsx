import { useState } from 'react';
import { Pencil, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui';
import CustomerPicker from '../../components/CustomerPicker';
import { fmtDateTime, fmtMoney } from '../../utils/format';

const STATUSES = ['pending', 'completed', 'rejected', 'cancelled'];
const STATUS_COLOR = { pending: 'amber', completed: 'green', rejected: 'red', cancelled: 'gray' };

// The delivery rule used for new orders: change it, or remove it for free delivery.
function DeliveryRule() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { data, reload } = useFetch('/admin/delivery');
  const [form, setForm] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const rule = data.delivery;
  const free = !rule.min && !rule.rate;
  const put = async (body) => {
    setBusy(true);
    try { await api.put('/admin/delivery', body); toast.success(t('common.saved')); setForm(null); setRemoving(false); reload(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  const num = (k, label, max) => <Field label={label}><input required type="number" min="0" max={max} step="any" inputMode="decimal" className="input" value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} /></Field>;
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div><h2 className="font-semibold text-brand-900">{t('mk.deliveryCharge')}</h2><p className="text-sm text-gray-600">{free ? t('mk.freeDelivery') : `${t('mk.minCharge')}: ${fmtMoney(rule.min, lang)} · ${t('mk.ratePct')}: ${rule.rate}%`}</p></div>
      <div className="flex gap-2">
        <button className="btn btn-outline btn-sm" onClick={() => setForm({ min: String(rule.min), rate: String(rule.rate) })}>{free ? <Plus className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}{free ? t('mk.addCharge') : t('common.edit')}</button>
        {!free && <button className="btn btn-outline btn-sm text-red-600" onClick={() => setRemoving(true)}><Trash2 className="h-4 w-4" />{t('common.delete')}</button>}
      </div>
      {form && (
        <Modal open onClose={() => !busy && setForm(null)} title={t('mk.deliveryCharge')}>
          <form onSubmit={(e) => { e.preventDefault(); put({ min: Number(form.min), rate: Number(form.rate) }); }} className="space-y-4">
            {num('min', t('mk.minCharge'), 100000)}{num('rate', t('mk.ratePct'), 100)}
            <p className="text-xs text-gray-500">{t('mk.ruleNote')}</p>
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-outline" onClick={() => setForm(null)} disabled={busy}>{t('common.cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button></div>
          </form>
        </Modal>
      )}
      <ConfirmDialog open={removing} onClose={() => setRemoving(false)} onConfirm={() => put({ min: 0, rate: 0 })} busy={busy} message={t('mk.removeCharge')} />
    </section>
  );
}

// New order (pick buyer and product) or edit one (quantity, delivery, status).
function OrderForm({ order, onClose, onSaved }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const products = useFetch(order ? null : '/admin/products');
  const [buyer, setBuyer] = useState(null);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(String(order?.quantity ?? 1));
  const [delivery, setDelivery] = useState(order?.delivery ?? false);
  const [status, setStatus] = useState(order?.status ?? 'pending');
  const [charge, setCharge] = useState(order?.delivery ? String(order.deliveryCharge) : '');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (!order && !buyer) { toast.error(t('mk.pickBuyer')); return; }
    setBusy(true);
    try {
      await (order ? api.put(`/admin/orders/${order._id}`, { quantity: Number(quantity), delivery, status,
        // sent only when typed, so changing the quantity still recalculates it
        ...(delivery && charge !== '' && !(order.delivery && Number(charge) === order.deliveryCharge) ? { deliveryCharge: Number(charge) } : {}) })
        : api.post('/admin/orders', { buyerId: buyer._id, productId, quantity: Number(quantity), delivery }));
      toast.success(t('common.saved')); onSaved(); onClose();
    } catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={() => !busy && onClose()} title={order ? `${t('mk.editOrder')} — ${order.name}` : t('mk.newOrder')}>
      <form onSubmit={save} className="space-y-4">
        {!order && (<>
          <Field label={t('mk.buyer')}><CustomerPicker scope="admin" value={buyer} onChange={setBuyer} /></Field>
          <Field label={t('mk.product')}>
            <select required className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">—</option>
              {products.data?.items.filter((p) => p.stock > 0).map((p) => <option key={p._id} value={p._id}>{p.name} — {fmtMoney(p.price, lang)} ({t('mk.stock')}: {p.stock}) — {p.sellerId?.fullName || t('mk.company')}</option>)}
            </select>
          </Field>
        </>)}
        <Field label={t('mk.quantity')}><input required type="number" min="1" step="1" inputMode="numeric" className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} />{t('mk.byDelivery')}</label>
        {order && delivery && <Field label={t('mk.deliveryCharge')} hint={t('mk.autoCharge')}><input type="number" min="0" step="any" inputMode="decimal" className="input" value={charge} onChange={(e) => setCharge(e.target.value)} /></Field>}
        {order && <Field label={t('common.status')}><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{t(`mk.st_${s}`)}</option>)}</select></Field>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{t('common.cancel')}</button>
          <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}

function Person({ p }) {
  const { t } = useLang();
  if (!p) return <span className="font-medium text-gray-900">{t('mk.company')}</span>;
  return (
    <div className="min-w-40">
      <p className="font-medium text-gray-900">{p.fullName} <span className="font-mono text-xs text-brand-700">{p.customerNo}</span></p>
      <p className="text-xs text-gray-600"><a className="text-brand-700 underline" href={`tel:${p.phone}`}>{p.phone}</a></p>
      {p.address && <p className="text-xs text-gray-500">{p.address}</p>}
    </div>
  );
}

function OrderTable({ orders, onEdit, onDelete }) {
  const { t, lang } = useLang();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-sm">
        <thead className="border-y border-gray-100 bg-brand-50/60"><tr>
          <th className="th">{t('mk.product')}</th><th className="th">{t('mk.buyer')}</th><th className="th">{t('mk.seller')}</th>
          <th className="th text-right">{t('mk.goods')}</th><th className="th text-right">{t('mk.deliveryCharge')}</th><th className="th text-right">{t('mk.total')}</th>
          <th className="th">{t('common.status')}</th><th className="th text-right">{t('common.actions')}</th>
        </tr></thead>
        <tbody className="divide-y divide-gray-100">
          {orders.map((o) => (
            <tr key={o._id} className="align-top">
              <td className="td"><p className="font-medium text-gray-900">{o.name}</p><p className="text-xs text-gray-600">{o.quantity} {t(`mk.unit_${o.unit}`)} × {fmtMoney(o.price, lang)}</p><p className="text-xs text-gray-400">{fmtDateTime(o.createdAt, lang)}</p></td>
              <td className="td"><Person p={o.buyerId} /></td>
              <td className="td"><Person p={o.sellerId} /></td>
              <td className="td whitespace-nowrap text-right">{fmtMoney(o.total, lang)}</td>
              <td className="td whitespace-nowrap text-right">{o.delivery ? fmtMoney(o.deliveryCharge, lang) : t('mk.pickup')}</td>
              <td className="td whitespace-nowrap text-right font-semibold">{fmtMoney(o.total + (o.deliveryCharge || 0), lang)}</td>
              <td className="td"><Badge color={STATUS_COLOR[o.status]}>{t(`mk.st_${o.status}`)}</Badge></td>
              <td className="td whitespace-nowrap text-right">
                <button onClick={() => onEdit(o)} aria-label={t('common.edit')} className="rounded-lg p-2 text-gray-500 hover:bg-brand-50"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => onDelete(o)} aria-label={t('common.delete')} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Orders() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { data, error, reload } = useFetch('/admin/orders');
  const [view, setView] = useState('all'); // all | buyerId | sellerId
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null); // 'new' or an order
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;

  const q = search.trim().toLowerCase();
  const has = (...v) => v.some((x) => x?.toLowerCase().includes(q));
  const orders = data.items.filter((o) => (!status || o.status === status) && (!q || has(o.name, o.buyerId?.fullName, o.buyerId?.customerNo, o.buyerId?.phone, o.sellerId?.fullName, o.sellerId?.customerNo, o.sellerId?.phone)));
  // One block per buyer (or per seller) with that person's orders.
  const groups = view === 'all' ? [] : Object.values(orders.reduce((g, o) => { const k = o[view]?._id || 'company'; (g[k] ||= { key: k, person: o[view], orders: [] }).orders.push(o); return g; }, {}));
  const sum = (list) => list.filter((o) => o.status === 'pending' || o.status === 'completed').reduce((a, o) => a + o.total + (o.deliveryCharge || 0), 0);
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/admin/orders/${deleting._id}`); toast.success(t('common.saved')); setDeleting(null); reload(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  const table = (list) => <OrderTable orders={list} onEdit={setEditing} onDelete={setDeleting} />;

  return (
    <div className="space-y-4">
      <DeliveryRule />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-soft">
          {[['all', 'allOrders'], ['buyerId', 'byBuyer'], ['sellerId', 'bySeller']].map(([k, label]) => (
            <button key={k} onClick={() => setView(k)} aria-current={view === k ? 'page' : undefined} className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${view === k ? 'bg-brand-900 text-white' : 'text-brand-900 hover:bg-brand-50'}`}>{t(`mk.${label}`)}</button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />{t('mk.newOrder')}</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input className="input !pl-9" placeholder={t('mk.searchOrders')} aria-label={t('mk.searchOrders')} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input sm:!w-48" aria-label={t('common.status')} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{t('bonus.allStatus')}</option>{STATUSES.map((s) => <option key={s} value={s}>{t(`mk.st_${s}`)}</option>)}</select>
      </div>
      {!orders.length ? <EmptyState icon={ShoppingCart} title={t('mk.noOrders')} /> : view === 'all' ? <section className="card overflow-hidden">{table(orders)}</section> : groups.map((g) => (
        <section key={g.key} className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 p-4"><Person p={g.person} /><p className="text-sm text-gray-600">{t('mk.orderCount')}: <b>{g.orders.length}</b> · {t('mk.total')}: <b className="text-brand-900">{fmtMoney(sum(g.orders), lang)}</b></p></div>
          {table(g.orders)}
        </section>
      ))}
      {editing && <OrderForm order={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} message={deleting && `${deleting.name} — ${deleting.buyerId?.fullName || ''}`} />
    </div>
  );
}
