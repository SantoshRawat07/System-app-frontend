import { motion } from 'framer-motion';

export default function AuthShell({ icon: Icon, title, subtitle, children, footer, wide }) {
  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-start justify-center overflow-hidden bg-gradient-to-b from-brand-50 to-white px-4 py-10 sm:items-center sm:py-14">
      <div aria-hidden className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-brand-200/40 blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className={`card relative w-full ${wide ? 'max-w-2xl' : 'max-w-md'} p-6 sm:p-9`}>
        <div className="mb-7 text-center">
          {Icon && <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-brand-200"><Icon className="h-7 w-7" /></span>}
          <h1 className="text-2xl font-bold text-brand-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-gray-500">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="mt-6 text-center text-sm text-gray-600">{footer}</div>}
      </motion.div>
    </div>
  );
}
