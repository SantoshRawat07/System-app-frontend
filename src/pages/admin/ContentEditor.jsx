import { createContext, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Save, Target, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useContent } from '../../context/ContentContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { ErrorState, Field, ImageUpload, PageLoader, Spinner } from '../../components/ui';
import { SOCIAL } from '../../components/brand';
import { getIcon, ICON_NAMES } from '../../utils/icons';
import { EMAIL_RE } from '../../utils/format';

const getIn = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setIn = (o, p, v) => {
  const [k, ...rest] = p.split('.');
  const copy = Array.isArray(o) ? [...o] : { ...o };
  copy[k] = rest.length ? setIn(o?.[k] ?? {}, rest.join('.'), v) : v;
  return copy;
};

const TABS = ['brand', 'poster', 'nav', 'hero', 'about', 'values', 'sections', 'contact', 'social', 'footer'];
const TAB_KEY = { brand: 'tabBrand', poster: 'tabPoster', nav: 'tabNav', hero: 'tabHero', about: 'tabAbout', values: 'tabValues', sections: 'tabSections', contact: 'tabContact', social: 'tabSocial', footer: 'tabFooter' };

const EditorCtx = createContext(null);

// Module-level components (stable identity) so inputs keep focus while typing.
function Bi({ label, path, area, rows = 3 }) {
  const { t, val, set } = useContext(EditorCtx);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {['ne', 'en'].map((l) => {
        const props = { value: val(`${path}.${l}`), onChange: (e) => set(`${path}.${l}`, e.target.value), lang: l, className: 'input' };
        return <Field key={l} label={`${label} — ${t(`admin.${l}`)}`}>{area ? <textarea rows={rows} {...props} /> : <input {...props} />}</Field>;
      })}
    </div>
  );
}
function Plain({ label, path, type = 'text', placeholder, error }) {
  const { val, set } = useContext(EditorCtx);
  return <Field label={label} error={error}><input type={type} placeholder={placeholder} className={`input ${error ? 'input-error' : ''}`} value={val(path)} onChange={(e) => set(path, e.target.value)} /></Field>;
}

export default function ContentEditor() {
  const { t } = useLang();
  const toast = useToast();
  const { setContent } = useContent();
  const [form, setForm] = useState(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState('brand');
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState({});

  const load = () => { setError(false); api.get('/admin/content').then((r) => setForm(r.data.content)).catch(() => setError(true)); };
  useEffect(load, []);
  if (error) return <ErrorState onRetry={load} />;
  if (!form) return <PageLoader />;

  const set = (p, v) => setForm((f) => setIn(f, p, v));
  const val = (p) => getIn(form, p) ?? '';

  const upload = (target, section, key) => async (file) => {
    if (!file) { set(`${section}.${key}`, ''); return; }
    const fd = new FormData(); fd.append('image', file);
    try { const { data } = await api.post(`/admin/content/image/${target}`, fd); set(`${section}.${key}`, data.url); setContent(data.content); toast.success(t('common.saved')); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };

  const validate = () => {
    const p = {};
    if (form.contact.email && !EMAIL_RE.test(form.contact.email)) p.email = t('validation.email');
    Object.keys(SOCIAL).forEach((k) => { const v = form.social[k]; if (v && !/^https?:\/\/\S+$/i.test(v)) p[k] = 'https://...'; });
    setProblems(p);
    return !Object.keys(p).length;
  };
  const save = async () => {
    if (!validate()) { toast.error(t('validation.required')); return; }
    setSaving(true);
    try {
      // Objectives are managed on their own page; leave them untouched here.
      const { objectives, ...aboutFields } = form.about;
      const { objectives: _label, ...labels } = aboutFields.labels;
      const { data } = await api.put('/admin/content', { ...form, about: { ...aboutFields, labels } });
      setForm(data.content); setContent(data.content); toast.success(t('common.saved'));
    } catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setSaving(false); }
  };

  return (
    <EditorCtx.Provider value={{ t, val, set }}>
    <div className="space-y-5 pb-20">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('admin.contentHint')}</p>
      <div className="sm:overflow-x-auto">
        <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-soft sm:inline-flex">
          {TABS.map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 rounded-xl px-2 py-2 text-xs sm:whitespace-nowrap sm:px-4 sm:text-sm font-medium transition-colors ${tab === k ? 'bg-brand-800 text-white' : 'text-gray-600 hover:bg-brand-50'}`}>{t(`admin.${TAB_KEY[k]}`)}</button>)}
        </div>
      </div>

      <div className="card space-y-5 p-5 sm:p-7">
        {tab === 'brand' && (<>
          <ImageUpload label={t('admin.logo')} value={form.brand.logo} onChange={upload('logo', 'brand', 'logo')} shape="h-24 w-24" />
          <Bi label={t('admin.siteNameLbl')} path="brand.siteName" />
          <div className="grid gap-3 sm:grid-cols-2"><Plain label={`${t('admin.companyName')} — ${t('admin.ne')}`} path="brand.nameNe" /><Plain label={`${t('admin.companyName')} — ${t('admin.en')}`} path="brand.nameEn" /></div>
        </>)}
        {tab === 'poster' && (<>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700"><input type="checkbox" className="h-4 w-4 accent-brand-700" checked={!!form.poster.enabled} onChange={(e) => set('poster.enabled', e.target.checked)} />{t('admin.posterShow')}</label>
          {form.poster.pages.map((page, n) => (
            <div key={n} className="space-y-4 border-t border-brand-100 pt-5">
              <h3 className="font-semibold text-brand-900">{t('common.page')} {n + 1}</h3>
              <Bi label={t('admin.sectionTitle')} path={`poster.pages.${n}.title`} />
              {page.items.map((_, i) => (
                <div key={i} className="space-y-2 rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-brand-900">#{i + 1}</span>
                    <button type="button" className="btn btn-ghost btn-sm text-red-600" aria-label={t('common.delete')} onClick={() => window.confirm(t('common.cannotUndo')) && set(`poster.pages.${n}.items`, page.items.filter((__, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <Bi label={t('admin.posterText')} path={`poster.pages.${n}.items.${i}`} area />
                </div>
              ))}
              <button type="button" className="btn btn-outline btn-sm" onClick={() => set(`poster.pages.${n}.items`, [...page.items, { ne: '', en: '' }])}><Plus className="h-4 w-4" />{t('common.add')}</button>
              <Bi label={t('admin.posterNote')} path={`poster.pages.${n}.note`} area rows={2} />
            </div>
          ))}
          <Bi label={`${t('admin.posterButton')} 1`} path="poster.next" />
          <Bi label={`${t('admin.posterButton')} 2`} path="poster.button" />
        </>)}
        {tab === 'nav' && ['home', 'about', 'services', 'values', 'members', 'contact'].map((k) => <Bi key={k} label={k} path={`nav.${k}`} />)}
        {tab === 'hero' && (<>
          <ImageUpload label={t('admin.heroImage')} value={form.hero.image} onChange={upload('hero', 'hero', 'image')} shape="h-24 w-40" />
          <Bi label={t('admin.heroTitle')} path="hero.title" area rows={2} />
          <Bi label={t('admin.heroSubtitle')} path="hero.subtitle" area rows={2} />
          <Bi label={t('admin.heroIntro')} path="hero.intro" area />
          <Bi label="CTA 1" path="hero.primaryCta" />
          <Bi label="CTA 2" path="hero.secondaryCta" />
        </>)}
        {tab === 'about' && (<>
          <ImageUpload label={t('admin.aboutImage')} value={form.about.image} onChange={upload('about', 'about', 'image')} shape="h-24 w-40" />
          <Bi label={t('admin.sectionTitle')} path="about.title" />
          <Bi label={t('admin.sectionTitle')} path="about.labels.background" />
          <Bi label={t('admin.background')} path="about.background" area rows={10} />
          <Bi label={t('admin.mission')} path="about.mission" area />
          <Bi label={t('admin.vision')} path="about.vision" area />
          <Link to="/admin/objectives" className="btn btn-soft"><Target className="h-4 w-4" />{t('admin.objectives')}</Link>
          <Bi label={t('admin.commitment')} path="about.commitment" area />
        </>)}
        {tab === 'values' && (<>
          <Bi label={t('admin.sectionTitle')} path="valuesSection.title" />
          <Bi label={t('admin.sectionSubtitle')} path="valuesSection.subtitle" />
          {form.values.map((v, i) => {
            const Icon = getIcon(v.icon);
            return (
              <div key={i} className="space-y-3 rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
                  <select className="input max-w-52" value={v.icon} onChange={(e) => set(`values.${i}.icon`, e.target.value)} aria-label={t('admin.icon')}>{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
                  <button className="btn btn-ghost btn-sm ml-auto text-red-600" aria-label={t('common.delete')} onClick={() => set('values', form.values.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
                </div>
                <Bi label={t('admin.valueTitle')} path={`values.${i}.title`} />
                <Bi label={t('admin.valueDesc')} path={`values.${i}.description`} area rows={2} />
              </div>
            );
          })}
          <button className="btn btn-outline btn-sm" onClick={() => set('values', [...form.values, { key: `v${Date.now()}`, icon: 'Star', title: { ne: '', en: '' }, description: { ne: '', en: '' } }])}><Plus className="h-4 w-4" />{t('common.add')}</button>
        </>)}
        {tab === 'sections' && (<>
          <h3 className="font-semibold text-brand-900">{t('admin.services')}</h3>
          <Bi label={t('admin.sectionTitle')} path="servicesSection.title" /><Bi label={t('admin.sectionSubtitle')} path="servicesSection.subtitle" /><Bi label="Learn more" path="servicesSection.learnMore" />
          <h3 className="pt-2 font-semibold text-brand-900">{t('admin.members')}</h3>
          <Bi label={t('admin.sectionTitle')} path="membersSection.title" /><Bi label={t('admin.sectionSubtitle')} path="membersSection.subtitle" />
        </>)}
        {tab === 'contact' && (<>
          <Bi label={t('admin.sectionTitle')} path="contact.title" /><Bi label={t('admin.sectionSubtitle')} path="contact.subtitle" />
          <Bi label={t('common.address')} path="contact.address" />
          <div className="grid gap-3 sm:grid-cols-2"><Plain label={t('common.phone')} path="contact.phone" type="tel" /><Plain label={t('common.email')} path="contact.email" type="email" error={problems.email} /></div>
          <Bi label={t('admin.hours')} path="contact.hours" />
          <Field label={t('admin.mapUrl')} hint="https://www.google.com/maps/embed?pb=..."><input className="input" value={val('contact.mapEmbedUrl')} onChange={(e) => set('contact.mapEmbedUrl', e.target.value)} placeholder="https://www.google.com/maps/embed?pb=..." /></Field>
        </>)}
        {tab === 'social' && (
          <div className="grid gap-4 sm:grid-cols-2">{Object.entries(SOCIAL).map(([k, s]) => <Plain key={k} label={s.label} path={`social.${k}`} placeholder="https://" error={problems[k]} />)}</div>
        )}
        {tab === 'footer' && (<>
          <Bi label={t('admin.footerDesc')} path="footer.description" area /><Bi label={t('admin.copyright')} path="footer.copyright" />
          <Bi label={t('admin.privacy')} path="footer.privacyContent" area rows={5} /><Bi label={t('admin.terms')} path="footer.termsContent" area rows={5} />
        </>)}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl justify-end sm:px-2"><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{saving ? t('common.saving') : t('common.save')}</button></div>
      </div>
    </div>
    </EditorCtx.Provider>
  );
}
