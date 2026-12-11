import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Clock, Coins, HandCoins, Hourglass, ReceiptText } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useApi';
import api, { errMsg } from '../services/api';
import { Badge, EmptyState, ErrorState, Modal, PageLoader, Pagination, Spinner } from './ui';
import PurchaseList from './PurchaseList';
import { fill, fmtDate, fmtMoney } from '../utils/format';

const COLOR = { pending: 'amber', paid: 'green', rejected: 'red' };

// The customer's purchases, bonus balance and withdrawals.
export default function CustomerBonus() {
  const { t, lang } = useLang();
  const toast = useToast();
  const bonus = useFetch('/customer/bonus');
  const [page, setPage] = useState(1);
  const purchases = useFetch('/customer/purchases', { page, limit: 6 });
  const withdrawals = useFetch('/customer/withdrawals');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const b = bonus.data?.bonus, preview = bonus.data?.preview;

  const reloadAll = () => { bonus.reload(); withdrawals.reload(); purchases.reload(); };
  const send = async () => {
    setBusy(true);
    try { await api.post('/customer/withdrawals'); toast.success(t('bonus.requested')); setConfirm(false); reloadAll(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); setConfirm(false); reloadAll(); } finally { setBusy(false); }
  };

  const status = b && (b.reason === 'pending' ? t('bonus.pending') : b.reason === 'wait' ? fill(t('bonus.wait'), { date: fmtDate(b.nextEligibleAt, lang) }) : b.reason === 'none' ? t('bonus.none') : null);
  const stat = (label, value) => <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-[11px] leading-tight text-gray-500 sm:text-xs">{label}</dt><dd className="mt-1 text-sm font-bold text-brand-900 sm:text-base">{value}</dd></div>;

  return (
    <div className="mt-6 space-y-6">
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
        <div className="bg-gradient-to-br from-brand-800 to-brand-900 p-5 text-white sm:p-6">
          <p className="flex items-center gap-2 text-sm text-brand-200"><Coins className="h-4 w-4" />{t('bonus.title')}</p>
          {bonus.error ? <p className="mt-2 text-sm">{t('common.errorGeneric')}</p> : !b ? <div className="mt-3 h-10" /> : (<>
            <p className="mt-1 text-xs text-brand-200">{t('bonus.available')}</p>
            <p className="text-3xl font-extrabold sm:text-4xl">{fmtMoney(b.available, lang)}</p>
            <p className="mt-2 text-xs text-brand-200">{fill(t('bonus.rule'), { rate: b.rates.bonusRate, months: b.rates.withdrawalMonths })}</p>
          </>)}
        </div>
        {b && (
          <div className="space-y-4 p-4 sm:p-6">
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stat(t('bonus.spent'), fmtMoney(b.totalSpent, lang))}{stat(t('bonus.earned'), fmtMoney(b.totalEarned, lang))}
              {stat(fill(t('bonus.yourShareEarned'), { p: b.rates.customerShare }), fmtMoney(b.earnedMine, lang))}{stat(fill(t('bonus.yourShareAvail'), { p: b.rates.customerShare }), fmtMoney(b.availableMine, lang))}
              {stat(t('bonus.pendingAmt'), fmtMoney(b.pending, lang))}{stat(t('bonus.received'), fmtMoney(b.received, lang))}
            </dl>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className={`flex items-start gap-2 text-sm ${b.canWithdraw ? 'text-brand-800' : 'text-gray-600'}`}>
                {b.canWithdraw ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : b.reason === 'pending' ? <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : b.reason === 'wait' ? <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />}
                <span>{status || fill(t('bonus.confirmIntro'), { amount: fmtMoney(b.available, lang) })}</span>
              </p>
              <button className="btn btn-primary shrink-0" disabled={!b.canWithdraw} onClick={() => setConfirm(true)}><HandCoins className="h-4 w-4" />{t('bonus.withdraw')}</button>
            </div>
          </div>
        )}
      </motion.section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-1 flex items-center gap-2 font-semibold text-brand-900"><ReceiptText className="h-5 w-5 text-brand-600" />{t('bonus.myPurchases')}</h2>
        {purchases.loading && !purchases.data ? <PageLoader /> : purchases.error ? <ErrorState onRetry={purchases.reload} /> : !purchases.data.items.length ? <EmptyState icon={ReceiptText} title={t('bonus.noPurchases')} /> : (<>
          <PurchaseList items={purchases.data.items} scope="customer" showBonus />
          <Pagination page={purchases.data.page} pages={purchases.data.pages} total={purchases.data.total} onPage={setPage} />
        </>)}
      </section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-1 flex items-center gap-2 font-semibold text-brand-900"><HandCoins className="h-5 w-5 text-brand-600" />{t('bonus.history')}</h2>
        {withdrawals.loading && !withdrawals.data ? <PageLoader /> : !withdrawals.data?.items?.length ? <EmptyState icon={HandCoins} title={t('bonus.noWithdrawals')} /> : (
          <ul className="divide-y divide-gray-100">
            {withdrawals.data.items.map((w) => (
              <li key={w._id} className="flex items-start justify-between gap-3 py-3">
                <div><p className="font-semibold text-gray-900">{fmtMoney(w.grossAmount, lang)}</p><p className="text-xs text-gray-500">{t('bonus.requestedOn')}: {fmtDate(w.createdAt, lang)}</p>{w.note && <p className="text-xs text-gray-500">{t('bonus.adminNote')}: {w.note}</p>}</div>
                <div className="text-right"><Badge color={COLOR[w.status]}>{t(`bonus.status${w.status[0].toUpperCase()}${w.status.slice(1)}`)}</Badge><p className="mt-1 text-xs text-gray-500">{t('bonus.youReceive')}: <b className="text-brand-800">{fmtMoney(w.customerAmount, lang)}</b></p></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={confirm} onClose={() => !busy && setConfirm(false)} title={t('bonus.confirmTitle')}
        footer={<><button className="btn btn-outline" onClick={() => setConfirm(false)} disabled={busy}>{t('common.cancel')}</button><button className="btn btn-primary" onClick={send} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('bonus.confirmBtn')}</button></>}>
        {b && preview && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">{fill(t('bonus.confirmIntro'), { amount: fmtMoney(b.available, lang) })}</p>
            <dl className="divide-y divide-gray-100 rounded-xl border border-brand-100 text-sm">
              <div className="flex items-center justify-between bg-brand-50 px-4 py-3 font-semibold text-brand-900"><dt>{fill(t('bonus.youGet'), { p: b.rates.customerShare })}</dt><dd>{fmtMoney(preview.customerAmount, lang)}</dd></div>
              <div className="flex items-center justify-between px-4 py-3 text-gray-700"><dt>{fill(t('bonus.companyGets'), { p: b.rates.companyShare })}</dt><dd>{fmtMoney(preview.companyAmount, lang)}</dd></div>
              {preview.memberAmount > 0 && <div className="flex items-center justify-between px-4 py-3 text-gray-700"><dt>{fill(t('bonus.memberGets'), { p: b.rates.memberShare })}</dt><dd>{fmtMoney(preview.memberAmount, lang)}</dd></div>}
            </dl>
            {preview.memberAmount === 0 && <p className="text-xs text-gray-500">{t('bonus.indepNote')}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
