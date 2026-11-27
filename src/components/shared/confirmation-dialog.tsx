import { useRef, type ReactNode } from 'react';
import { LoaderCircle, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/shared/notice';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export type Confirmation = 'fix' | 'reset' | 'scan' | 'targets';

export function ConfirmationDialog({ open, title, children, pending, error, destructive, onCancel, onConfirm }: {
  open: boolean; title: string; children: ReactNode; pending: boolean; error?: string; destructive?: boolean;
  onCancel: () => void; onConfirm: () => void;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <AlertDialog open={open} onOpenChange={value => { if (!value && !pending) onCancel(); }}>
      <AlertDialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg" onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }} onCloseAutoFocus={event => { event.preventDefault(); const target = returnFocus.current; if (target?.isConnected && !target.matches(':disabled')) target.focus(); else document.getElementById('audit-title')?.focus(); }} onEscapeKeyDown={event => { if (pending) event.preventDefault(); }}>
        <AlertDialogHeader>
          <span className={`mb-2 grid size-11 place-items-center rounded-xl ${destructive ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
            {destructive ? <TriangleAlert className="size-5" aria-hidden="true" /> : <ShieldCheck className="size-5" aria-hidden="true" />}
          </span>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="mt-2 break-words leading-relaxed">{children}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <Notice>{error}</Notice>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button variant={destructive ? 'destructive' : 'default'} disabled={pending} onClick={onConfirm} aria-busy={pending}>
            {pending && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}{pending ? 'Procesando…' : 'Confirmar'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
