import { useState } from 'react';
import { Paperclip } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { Spinner } from './ui';

// Bills are private: they are fetched with the user's login and shown from memory, never from a public link.
export default function BillLink({ purchaseId, scope, className = 'btn btn-soft btn-sm' }) {
  const { t } = useLang();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    const win = window.open('', '_blank'); // opened first so the browser does not block it
    setBusy(true);
    try {
      const { data } = await api.get(`/${scope}/purchases/${purchaseId}/bill`, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      if (win) win.location.href = url;
      else { const a = document.createElement('a'); a.href = url; a.download = 'bill'; a.click(); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { win?.close(); toast.error(t('purch.billOpenFail')); } finally { setBusy(false); }
  };
  return <button type="button" onClick={open} disabled={busy} className={className}>{busy ? <Spinner className="h-4 w-4" /> : <Paperclip className="h-4 w-4" />}{t('purch.viewBill')}</button>;
}
