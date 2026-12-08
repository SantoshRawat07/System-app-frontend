import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { Field, Reveal, SectionHeading, Spinner } from '../components/ui';
import { SocialLinks } from '../components/brand';
import { applyServerErrors, EMAIL_RE, PHONE_RE } from '../utils/format';

// Accept either a plain URL or a pasted <iframe src="..."> snippet; only Google Maps https URLs are embedded.
export function safeMapUrl(v) {
  if (!v) return '';
  const m = v.match(/src=["']([^"']+)["']/);
  const url = (m ? m[1] : v).trim();
  return /^https:\/\/(www\.)?google\.[a-z.]+\/maps\//i.test(url) ? url : '';
}

export default function Contact() {
  const { pick, t } = useLang();
  const { content } = useContent();
  const toast = useToast();
  const c = content.contact;
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { fullName: '', email: '', phone: '', subject: '', message: '' } });
  const map = safeMapUrl(c.mapEmbedUrl);

  const onSubmit = async (v) => {
    try { await api.post('/contact', v); reset(); setSent(true); toast.success(t('contact.success')); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const Info = ({ icon: Icon, label, children }) => (
    <div className="flex gap-3.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p><div className="mt-0.5 break-words text-gray-800">{children}</div></div>
    </div>
  );
  const none = <span className="text-gray-400">{t('contact.notSet')}</span>;

  return (
    <section id="contact" className="section bg-white">
      <div className="container-x">
        <SectionHeading title={pick(c.title)} subtitle={pick(c.subtitle)} />
        <div className="grid gap-8 lg:grid-cols-5">
          <Reveal className="space-y-6 lg:col-span-2">
            <div className="card space-y-5 p-6">
              <Info icon={MapPin} label={t('contact.address')}>{pick(c.address) || none}</Info>
              <Info icon={Phone} label={t('contact.phone')}>{c.phone ? <a className="hover:text-brand-700" href={`tel:${c.phone}`}>{c.phone}</a> : none}</Info>
              <Info icon={Mail} label={t('contact.email')}>{c.email ? <a className="hover:text-brand-700" href={`mailto:${c.email}`}>{c.email}</a> : none}</Info>
              {pick(c.hours) && <Info icon={Clock} label={t('contact.hours')}>{pick(c.hours)}</Info>}
              {Object.values(content.social || {}).some(Boolean) && (
                <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('contact.follow')}</p><SocialLinks social={content.social} /></div>
              )}
            </div>
            <div className="card overflow-hidden">
              {map ? <iframe title={t('contact.map')} src={map} className="h-60 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                : <div className="flex h-60 flex-col items-center justify-center gap-2 bg-brand-50 px-6 text-center text-sm text-gray-500"><MapPin className="h-8 w-8 text-brand-400" />{t('contact.map')}<span className="text-xs">{t('contact.mapPlaceholder')}</span></div>}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-3">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-5 p-6 sm:p-8">
              <h3 className="text-xl font-semibold text-brand-900">{t('contact.formTitle')}</h3>
              {sent && <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800" role="status"><CheckCircle2 className="h-5 w-5 text-brand-600" />{t('contact.success')}</div>}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={t('common.fullName')} htmlFor="cf-name" error={errors.fullName?.message}>
                  <input id="cf-name" autoComplete="name" className={`input ${errors.fullName ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required'), maxLength: 100 })} />
                </Field>
                <Field label={t('common.email')} htmlFor="cf-email" error={errors.email?.message}>
                  <input id="cf-email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} {...register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} />
                </Field>
                <Field label={t('common.phone')} htmlFor="cf-phone" optional error={errors.phone?.message}>
                  <input id="cf-phone" type="tel" autoComplete="tel" inputMode="tel" className={`input ${errors.phone ? 'input-error' : ''}`} {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} />
                </Field>
                <Field label={t('contact.subject')} htmlFor="cf-subject" error={errors.subject?.message}>
                  <input id="cf-subject" className={`input ${errors.subject ? 'input-error' : ''}`} {...register('subject', { required: t('validation.required'), maxLength: 150 })} />
                </Field>
              </div>
              <Field label={t('contact.message')} htmlFor="cf-message" error={errors.message?.message}>
                <textarea id="cf-message" rows={5} className={`input resize-y ${errors.message ? 'input-error' : ''}`} {...register('message', { required: t('validation.required'), minLength: { value: 10, message: t('validation.msgMin') }, maxLength: 3000 })} />
              </Field>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full sm:w-auto">{isSubmitting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}{isSubmitting ? t('common.sending') : t('common.send')}</button>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
