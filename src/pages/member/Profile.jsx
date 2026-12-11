import { useState } from 'react';
import { KeyRound, Landmark, Mail, Phone, UserRound } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { Avatar, ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import PasswordModal from '../../components/PasswordModal';
import { fmtDate } from '../../utils/format';
import { Stat } from './Overview';

export default function Profile() {
  const { t, lang } = useLang();
  const me = useFetch('/member/me');
  const team = useFetch('/member/team');
  const [pw, setPw] = useState(false);
  if (me.error) return <ErrorState onRetry={me.reload} />;
  if (!me.data) return <PageLoader />;
  const m = me.data.member, sh = me.data.shareholding;
  const fmt = (n) => Number(n).toLocaleString(lang === 'ne' ? 'ne-NP' : 'en-US');
  const Row = ({ icon: Icon, label, children }) => (<div className="flex items-start gap-3 py-3"><Icon className="mt-0.5 h-4 w-4 text-brand-600" /><div className="min-w-0"><p className="text-xs text-gray-500">{label}</p><p className="break-words text-sm font-medium text-gray-900">{children || '—'}</p></div></div>);
  return (
    <div className="space-y-5">
      <section className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={m.photo} name={m.fullName} size="h-16 w-16" text="text-xl" />
          <div className="min-w-0 flex-1"><h2 className="text-xl font-bold text-brand-900">{m.fullName}</h2><p className="text-sm text-gray-600">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation}</p><div className="mt-1 flex items-center gap-2"><StatusBadge status={m.status} /><span className="font-mono text-xs font-semibold text-brand-700">{m.memberCode}</span></div></div>
          <button className="btn btn-outline btn-sm" onClick={() => setPw(true)}><KeyRound className="h-4 w-4" />{t('dash.changePassword')}</button>
        </div>
        <div className="mt-3 divide-y divide-gray-100">
          <Row icon={Mail} label={t('common.email')}>{m.email}</Row>
          <Row icon={Phone} label={t('common.phone')}>{m.phone}</Row>
          <Row icon={UserRound} label={t('mem.joined')}>{fmtDate(m.joiningDate, lang)}</Row>
          <Row icon={Landmark} label={t('mem.yourBridge')}>{team.data?.bridge ? `${team.data.bridge.fullName} (${team.data.bridge.memberCode})` : t('mem.noBridge')}</Row>
        </div>
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Landmark className="h-5 w-5 text-brand-600" />{t('mem.myShares')}</h2>
        <dl className="mt-3 grid grid-cols-3 gap-2"><Stat label={t('mem.shares')} value={fmt(sh.shareKitta)} /><Stat label={t('mem.ofCompany')} value={`${fmt(sh.percent)}%`} /><Stat label={t('mem.totalShares')} value={fmt(sh.totalShares)} /></dl>
      </section>
      <PasswordModal open={pw} onClose={() => setPw(false)} endpoint="/member/me/password" />
    </div>
  );
}
