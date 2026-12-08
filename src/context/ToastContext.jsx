import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const Ctx = createContext(null);
let id = 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const remove = (i) => setItems((s) => s.filter((x) => x.id !== i));
  const push = useCallback((message, type = 'success') => {
    const i = ++id; setItems((s) => [...s, { id: i, message, type }]);
    setTimeout(() => remove(i), 4500);
  }, []);
  const api = { success: (m) => push(m, 'success'), error: (m) => push(m, 'error') };
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: -12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lift ${t.type === 'success' ? 'border-brand-200 bg-white text-brand-900' : 'border-red-200 bg-white text-red-700'}`}>
              {t.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
              <span className="flex-1">{t.message}</span>
              <button onClick={() => remove(t.id)} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X className="h-4 w-4" /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
