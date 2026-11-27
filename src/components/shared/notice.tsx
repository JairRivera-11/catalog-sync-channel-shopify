import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export function Notice({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div role="alert" initial={reducedMotion ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.16 }} className="flex min-w-0 items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
      <AlertCircle className="size-5 shrink-0" aria-hidden="true" /><div className="min-w-0 break-words">{children}</div>
    </motion.div>
  );
}
