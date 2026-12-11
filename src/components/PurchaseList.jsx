import { Badge } from './ui';
import BillLink from './BillLink';
import { useLang } from '../context/LangContext';
import { fmtDate, fmtMoney } from '../utils/format';

// A purchase as an expandable row: summary on top, products and bill inside.
// `scope` is the API area used to open the bill; `showBonus` / `showStaff` depend on who is looking.
export default function PurchaseList({ items, scope, showBonus, showStaff, showCustomer, actions }) {
  const { t, lang } = useLang();
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((p) => (
        <li key={p._id} className="py-3">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                {showCustomer && p.customerId && <p className="truncate text-sm font-semibold text-gray-900">{p.customerId.fullName} <span className="font-mono text-xs font-semibold text-brand-700">{p.customerId.customerNo}</span></p>}
                <p className="text-xs text-gray-500">{fmtDate(p.purchasedAt, lang)}{p.billNo ? ` · #${p.billNo}` : ''}{p.items?.length ? ` · ${p.items.length} ${t('purch.items')}` : ''}</p>
                {showStaff && p.enteredBy?.name && <p className="text-xs text-gray-400">{t('purch.enteredBy')}: {p.enteredBy.role === 'admin' ? t('purch.byAdmin') : p.enteredBy.name}</p>}
              </div>
              <div className="shrink-0 text-right">
                <p className="font-bold text-brand-900">{fmtMoney(p.totalAmount, lang)}</p>
                {showBonus && p.bonusAmount !== undefined && <p className="text-xs font-medium text-brand-600">{t('bonus.bonusOf')} {fmtMoney(p.bonusAmount, lang)}</p>}
                {p.status === 'void' && <Badge color="red">{t('purch.statusVoid')}</Badge>}
              </div>
            </summary>
            <div className="mt-3 space-y-3 rounded-xl bg-brand-50/50 p-3 text-sm">
              {p.items?.length > 0 && (
                <table className="w-full text-left">
                  <tbody className="divide-y divide-brand-100">
                    {p.items.map((it, i) => (
                      <tr key={i}><td className="py-1.5 pr-2 text-gray-800">{it.name}</td><td className="whitespace-nowrap py-1.5 pr-2 text-gray-500">{fmtMoney(it.price, lang)} × {it.qty}</td><td className="whitespace-nowrap py-1.5 text-right font-medium">{fmtMoney(it.price * it.qty, lang)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {p.note && <p className="text-gray-600">{p.note}</p>}
              {p.status === 'void' && p.voidReason && <p className="text-red-700">{t('purch.voidedBecause')}: {p.voidReason}</p>}
              <div className="flex flex-wrap items-center gap-2">
                {p.hasBill ? <BillLink purchaseId={p._id} scope={scope} /> : <span className="text-xs text-gray-400">{t('purch.noBill')}</span>}
                {actions?.(p)}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
