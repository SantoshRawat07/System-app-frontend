import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronDown, Eye, EyeOff, ImagePlus, Inbox, Loader2, Search, X } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { assetUrl } from '../services/api';
import { initials } from '../utils/format';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} aria-hidden />;

export function PageLoader({ label }) {
  const { t } = useLang();
  return (
    <div className="flex min-h-48 items-center justify-center gap-2 py-12 text-sm text-gray-500" role="status">
      <Spinner className="h-5 w-5 text-brand-600" /> {label || t('common.loading')}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <div className="rounded-2xl bg-brand-50 p-3 text-brand-600"><Icon className="h-6 w-6" /></div>
      <p className="font-medium text-gray-700">{title || t('common.noData')}</p>
      {children && <div className="text-sm text-gray-500">{children}</div>}
    </div>
  );
}

export function ErrorState({ onRetry, message }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <div className="rounded-2xl bg-red-50 p-3 text-red-500"><AlertTriangle className="h-6 w-6" /></div>
      <p className="text-sm text-gray-600">{message || t('common.errorGeneric')}</p>
      {onRetry && <button className="btn btn-outline btn-sm" onClick={onRetry}>{t('common.retry')}</button>}
    </div>
  );
}

export function Field({ label, error, hint, optional, children, htmlFor, className = '' }) {
  const { t } = useLang();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label} {optional && <span className="font-normal text-gray-400">({t('common.optional')})</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Avatar({ src, name, size = 'h-10 w-10', text = 'text-sm' }) {
  return src ? (
    <img src={assetUrl(src)} alt={name || ''} className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white`} loading="lazy" />
  ) : (
    <div className={`${size} ${text} flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800`} aria-hidden>{initials(name) || '?'}</div>
  );
}

const BADGE = { green: 'bg-brand-100 text-brand-800', gray: 'bg-gray-100 text-gray-600', amber: 'bg-amber-100 text-amber-800', blue: 'bg-sky-100 text-sky-800', red: 'bg-red-100 text-red-700' };
export const Badge = ({ color = 'gray', children }) => <span className={`badge ${BADGE[color]}`}>{children}</span>;
export function StatusBadge({ status }) {
  const { t } = useLang();
  return status === 'active' ? <Badge color="green">{t('common.active')}</Badge> : <Badge color="gray">{t('common.inactive')}</Badge>;
}

export function Modal({ open, onClose, title, children, wide, footer }) {
  const { t } = useLang();
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-brand-950/50 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.22 }}
            className={`relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-lift sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
          >
            <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4">
              <h2 className="text-lg font-semibold text-brand-900">{title}</h2>
              <button onClick={onClose} aria-label={t('common.close')} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-5 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, busy, confirmLabel }) {
  const { t } = useLang();
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title || t('common.confirmTitle')}
      footer={<>
        <button className="btn btn-outline" onClick={onClose} disabled={busy}>{t('common.cancel')}</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{confirmLabel || t('common.yesDelete')}</button>
      </>}>
      <div className="flex gap-3">
        <div className="h-fit rounded-full bg-red-50 p-2.5 text-red-600"><AlertTriangle className="h-5 w-5" /></div>
        <div className="text-sm text-gray-600">{message}<p className="mt-1 font-medium text-gray-800">{t('common.cannotUndo')}</p></div>
      </div>
    </Modal>
  );
}

// Image picker with preview + client-side validation. onChange(file | null)
export function ImageUpload({ value, onChange, label, rounded = 'rounded-2xl', shape = 'h-28 w-28' }) {
  const { t } = useLang();
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState('');
  const input = useRef(null);
  const id = useId();
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const pick = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { setErr(t('validation.imageType')); return; }
    if (f.size > 3 * 1024 * 1024) { setErr(t('validation.imageSize')); return; }
    setErr(''); setPreview(URL.createObjectURL(f)); onChange(f);
  };
  const src = preview || assetUrl(value);
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex items-center gap-4">
        <div className={`${shape} ${rounded} flex shrink-0 items-center justify-center overflow-hidden border border-dashed border-brand-300 bg-brand-50 text-brand-600`}>
          {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
        </div>
        <div className="flex flex-col items-start gap-2">
          <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()}><ImagePlus className="h-4 w-4" />{src ? t('common.changePhoto') : t('common.upload')}</button>
          {src && <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => { setPreview(null); onChange(null); if (input.current) input.current.value = ''; }}>{t('common.removePhoto')}</button>}
        </div>
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}

// Searchable dropdown. options: [{ value, label, sub?, photo? }]
export function SearchSelect({ options, value, onChange, placeholder, searchPlaceholder, emptyText, allowClear, clearLabel, invalid }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(s)) : options;
  }, [q, options]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`input flex items-center justify-between gap-2 text-left ${invalid ? 'input-error' : ''}`}>
        <span className={`flex min-w-0 items-center gap-2 ${selected ? '' : 'text-gray-400'}`}>
          {selected ? (<><Avatar src={selected.photo} name={selected.label} size="h-6 w-6" text="text-[10px]" /><span className="truncate">{selected.label}</span></>) : (placeholder || t('auth.selectMember'))}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
            className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-brand-100 bg-white shadow-lift">
            <div className="relative border-b border-gray-100 p-2">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder || t('auth.searchMember')} className="input !min-h-9 !pl-9" />
            </div>
            <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
              {allowClear && (
                <li><button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-600 hover:bg-brand-50" onClick={() => { onChange(''); setOpen(false); setQ(''); }}>{clearLabel}</button></li>
              )}
              {filtered.length === 0 && <li className="px-3 py-4 text-center text-sm text-gray-500">{emptyText || t('auth.noMemberFound')}</li>}
              {filtered.map((o) => (
                <li key={o.value} role="option" aria-selected={o.value === value}>
                  <button type="button" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50 ${o.value === value ? 'bg-brand-50' : ''}`}>
                    <Avatar src={o.photo} name={o.label} size="h-8 w-8" text="text-xs" />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-gray-800">{o.label}</span>{o.sub && <span className="block truncate text-xs text-gray-500">{o.sub}</span>}</span>
                    {o.value === value && <Check className="h-4 w-4 text-brand-600" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  const { t } = useLang();
  if (!pages || pages <= 1) return total != null ? <p className="px-4 py-3 text-xs text-gray-500">{t('common.total')}: {total}</p> : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-gray-600">
      <span>{t('common.total')}: {total} · {t('common.page')} {page} {t('common.of')} {pages}</span>
      <div className="flex gap-2">
        <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t('common.prev')}</button>
        <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>{t('common.next')}</button>
      </div>
    </div>
  );
}

export function Reveal({ children, delay = 0, className = '', y = 24 }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}

export function SectionHeading({ title, subtitle, light, center = true }) {
  return (
    <Reveal className={`mb-7 md:mb-14 ${center ? 'text-center' : ''}`}>
      <h2 className={`text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl ${light ? 'text-white' : 'text-brand-900'}`}>{title}</h2>
      <div className={`mt-4 h-1 w-14 rounded-full bg-brand-400 ${center ? 'mx-auto' : ''}`} />
      {subtitle && <p className={`mt-4 max-w-2xl text-base ${center ? 'mx-auto' : ''} ${light ? 'text-brand-100' : 'text-gray-600'}`}>{subtitle}</p>}
    </Reveal>
  );
}

export function PasswordInput({ id, className = '', invalid, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className={`input pr-11 ${invalid ? 'input-error' : ''} ${className}`} {...rest} />
      <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)} aria-label="Toggle password visibility"
        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  );
}
