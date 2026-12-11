import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, ReceiptText, UserSearch } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useApi';
import { LanguageSwitcher, Logo } from '../../components/brand';
import { EmptyState, ErrorState, PageLoader, Pagination } from '../../components/ui';
import CustomerPicker from '../../components/CustomerPicker';
import PurchaseForm from '../../components/PurchaseForm';
import PurchaseList from '../../components/PurchaseList';
import PasswordModal from '../../components/PasswordModal';

export default function StaffDashboard() {
  const { t } = useLang();
  const { staff, logoutStaff } = useAuth();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [pw, setPw] = useState(false);
  const [page, setPage] = useState(1);
  const mine = useFetch('/staff/purchases', { page, limit: 8 });
  const recent = useFetch(customer ? `/staff/customers/${customer._id}/purchases` : null);
  const saved = () => { mine.reload(); recent.reload(); if (page !== 1) setPage(1); };
  const logout = () => { logoutStaff(); navigate('/staff/login'); };

  return (
    <div className="min-h-dvh bg-brand-50/60">
      <header className="sticky top-0 z-30 border-b border-brand-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <Logo to="/staff" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button onClick={() => setPw(true)} aria-label={t('dash.changePassword')} title={t('dash.changePassword')} className="flex h-10 w-10 items-center justify-center rounded-xl text-brand-900 hover:bg-brand-100"><KeyRound className="h-5 w-5" /></button>
            <button onClick={logout} aria-label={t('common.logout')} title={t('common.logout')} className="flex h-10 w-10 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"><LogOut className="h-5 w-5" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 pb-16">
        <div>
          <p className="text-sm text-brand-600">{t('staff.welcome')}</p>
          <h1 className="text-2xl font-bold text-brand-900">{staff.fullName}</h1>
        </div>

        <section className="card space-y-4 p-4 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold text-brand-900"><UserSearch className="h-5 w-5 text-brand-600" />{t('staff.findCustomer')}</h2>
          <CustomerPicker scope="staff" value={customer} onChange={setCustomer} autoFocus />
          {!customer && <p className="text-sm text-gray-500">{t('staff.pickFirst')}</p>}
        </section>

        {customer && (<>
          <section className="card p-4 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold text-brand-900"><ReceiptText className="h-5 w-5 text-brand-600" />{t('purch.newPurchase')}</h2>
            <PurchaseForm key={customer._id} scope="staff" customer={customer} onSaved={saved} />
          </section>
          {recent.data?.items?.length > 0 && (
            <section className="card p-4 sm:p-6">
              <h2 className="mb-1 font-semibold text-brand-900">{t('staff.recentOfCustomer')}</h2>
              <PurchaseList items={recent.data.items} scope="staff" />
            </section>
          )}
        </>)}

        <section className="card p-4 sm:p-6">
          <h2 className="mb-1 font-semibold text-brand-900">{t('staff.myEntries')}</h2>
          {mine.loading && !mine.data ? <PageLoader /> : mine.error ? <ErrorState onRetry={mine.reload} /> : !mine.data.items.length ? <EmptyState title={t('purch.empty')} /> : (<>
            <PurchaseList items={mine.data.items} scope="staff" showCustomer />
            <Pagination page={mine.data.page} pages={mine.data.pages} total={mine.data.total} onPage={setPage} />
          </>)}
        </section>
      </main>
      <PasswordModal open={pw} onClose={() => setPw(false)} endpoint="/staff/me/password" />
    </div>
  );
}
