import { useRef, useState } from 'react';
import { CalendarDays, FileUp, Plus, Receipt, Trash2, X } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { Field, Spinner } from './ui';
import { fmtMoney } from '../utils/format';

const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ name: '', price: '', qty: '1' });
const num = (v) => Number(String(v).replace(/,/g, ''));
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const BILL_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

// Records one purchase for the chosen customer: a list of products (name, price, quantity)
// and/or the bill itself. Used by staff and by the admin.
export default function PurchaseForm({ scope, customer, onSaved }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const fileInput = useRef(null);
  const [mode, setMode] = useState('list'); // 'list' = enter products, 'bill' = bill + total only
  const [rows, setRows] = useState([blank()]);
  const [amount, setAmount] = useState('');
  const [billNo, setBillNo] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const lineTotal = (r) => round2((num(r.price) || 0) * (Math.floor(num(r.qty)) || 0));
  const total = mode === 'list' ? round2(rows.reduce((s, r) => s + lineTotal(r), 0)) : round2(num(amount) || 0);
  const setRow = (i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  const pickFile = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (!BILL_TYPES.includes(f.type)) { setErrors((x) => ({ ...x, bill: t('purch.fileType') })); e.target.value = ''; return; }
    if (f.size > 5 * 1024 * 1024) { setErrors((x) => ({ ...x, bill: t('purch.fileTooBig') })); e.target.value = ''; return; }
    setErrors((x) => ({ ...x, bill: undefined })); setFile(f);
  };
  const clearFile = () => { setFile(null); if (fileInput.current) fileInput.current.value = ''; };

  const validate = () => {
    const e = {};
    if (mode === 'list') {
      const rowErr = rows.map((r) => {
        const x = {};
        if (!r.name.trim()) x.name = t('purch.nameRequired');
        if (!(num(r.price) > 0)) x.price = t('purch.priceInvalid');
        if (!(Number.isInteger(num(r.qty)) && num(r.qty) >= 1)) x.qty = t('purch.qtyInvalid');
        return x;
      });
      if (rowErr.some((x) => Object.keys(x).length)) e.rows = rowErr;
    } else {
      if (!(num(amount) > 0)) e.amount = t('purch.amountInvalid');
      if (!file) e.bill = t('purch.billRequired');
    }
    if (date > today()) e.date = t('validation.required');
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate(); setErrors(e);
    if (Object.keys(e).length) return;
    const fd = new FormData();
    fd.append('customerId', customer._id);
    if (mode === 'list') fd.append('items', JSON.stringify(rows.map((r) => ({ name: r.name.trim(), price: num(r.price), qty: num(r.qty) }))));
    else fd.append('totalAmount', String(num(amount)));
    if (billNo.trim()) fd.append('billNo', billNo.trim());
    fd.append('purchasedAt', date); fd.append('note', note.trim());
    if (file) fd.append('bill', file);
    setBusy(true);
    try {
      const { data } = await api.post(`/${scope}/purchases`, fd);
      toast.success(t('purch.saved'));
      setRows([blank()]); setAmount(''); setBillNo(''); setNote(''); setDate(today()); clearFile(); setErrors({});
      onSaved?.(data.purchase);
    } catch (err) {
      const d = err.response?.data?.details;
      if (d && typeof d === 'object') setErrors({ amount: d.totalAmount, bill: d.bill, billNo: d.billNo, date: d.purchasedAt, general: d.items || d.customerId });
      toast.error(errMsg(err, t('common.errorGeneric')));
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="inline-flex rounded-xl bg-brand-100 p-0.5 text-sm font-medium" role="group">
        {[['list', t('purch.listMode')], ['bill', t('purch.billOnly')]].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setErrors({}); }}
            className={`min-h-10 rounded-[10px] px-3 py-1.5 text-left text-xs leading-tight sm:text-sm ${mode === k ? 'bg-brand-800 text-white shadow-sm' : 'text-brand-900 hover:bg-brand-200'}`}>{label}</button>
        ))}
      </div>

      {mode === 'list' ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-brand-900">{t('purch.products')}</h3>
          {rows.map((r, i) => {
            const er = errors.rows?.[i] || {};
            return (
              <div key={i} className="space-y-2 rounded-2xl border border-brand-100 bg-brand-50/40 p-3">
                <div className="flex items-start gap-2">
                  <Field className="min-w-0 flex-1" error={er.name}><input className={`input ${er.name ? 'input-error' : ''}`} placeholder={t('purch.productName')} aria-label={t('purch.productName')} maxLength={120} value={r.name} onChange={(e) => setRow(i, 'name', e.target.value)} /></Field>
                  {rows.length > 1 && <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label={t('purch.removeProduct')} className="btn btn-ghost btn-sm !min-h-11 !min-w-11 !px-2 text-red-600"><Trash2 className="h-4 w-4" /></button>}
                </div>
                <div className="grid grid-cols-[1fr_5.5rem] gap-2 sm:grid-cols-[1fr_6rem_8rem]">
                  <Field error={er.price}><input className={`input ${er.price ? 'input-error' : ''}`} type="number" min="0" step="0.01" inputMode="decimal" placeholder={t('purch.price')} aria-label={t('purch.price')} value={r.price} onChange={(e) => setRow(i, 'price', e.target.value)} /></Field>
                  <Field error={er.qty}><input className={`input ${er.qty ? 'input-error' : ''}`} type="number" min="1" step="1" inputMode="numeric" placeholder={t('purch.qty')} aria-label={t('purch.qty')} value={r.qty} onChange={(e) => setRow(i, 'qty', e.target.value)} /></Field>
                  <p className="col-span-2 flex min-h-11 items-center justify-end text-sm text-gray-600 sm:col-span-1">{t('purch.lineTotal')}: <b className="ml-1 text-brand-900">{fmtMoney(lineTotal(r), lang)}</b></p>
                </div>
              </div>
            );
          })}
          {rows.length < 100 && <button type="button" onClick={() => setRows((rs) => [...rs, blank()])} className="btn btn-outline btn-sm"><Plus className="h-4 w-4" />{t('purch.addProduct')}</button>}
        </div>
      ) : (
        <Field label={t('purch.totalAmount')} error={errors.amount}><input className={`input ${errors.amount ? 'input-error' : ''}`} type="number" min="0" step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      )}

      <div className="flex items-center justify-between rounded-2xl bg-brand-800 px-4 py-3 text-white">
        <span className="flex items-center gap-2 text-sm"><Receipt className="h-4 w-4 text-brand-300" />{t('purch.total')}</span>
        <span className="text-xl font-bold">{fmtMoney(total, lang)}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('purch.billNo')} optional error={errors.billNo}><input className={`input ${errors.billNo ? 'input-error' : ''}`} maxLength={60} value={billNo} onChange={(e) => setBillNo(e.target.value)} /></Field>
        <Field label={t('purch.date')} error={errors.date}>
          <div className="relative"><CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input type="date" max={today()} className={`input ${errors.date ? 'input-error' : ''}`} value={date} onChange={(e) => setDate(e.target.value || today())} /></div>
        </Field>
      </div>

      <Field label={t('purch.bill')} optional={mode === 'list'} hint={t('purch.billHint')} error={errors.bill}>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" id="bill-file" onChange={pickFile} />
        {file ? (
          <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-white p-2.5 text-sm">
            <FileUp className="h-5 w-5 shrink-0 text-brand-600" /><span className="min-w-0 flex-1 truncate">{file.name}</span>
            <button type="button" onClick={clearFile} aria-label={t('purch.removeBill')} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"><X className="h-4 w-4" /></button>
          </div>
        ) : <button type="button" onClick={() => fileInput.current?.click()} className="btn btn-outline w-full sm:w-auto"><FileUp className="h-4 w-4" />{t('purch.uploadBill')}</button>}
      </Field>

      <Field label={t('purch.note')} optional><textarea rows={2} maxLength={300} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>

      {errors.general && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.general}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy && <Spinner className="h-4 w-4" />}{t('purch.save')}</button>
    </form>
  );
}
