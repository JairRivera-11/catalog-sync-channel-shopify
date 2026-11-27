import { AlertTriangle, CheckCheck, CircleDashed, ListChecks, Package, SkipForward } from 'lucide-react';
import type { AppStatus } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AuditSummary({ status }: { status: AppStatus | null }) {
  const metrics = [
    { label: 'Catálogo', value: status?.job.total_products, icon: Package, tone: 'text-muted-foreground' },
    { label: 'Auditados', value: status?.job.scanned_products, icon: ListChecks, tone: 'text-primary' },
    { label: 'Pendientes', value: status?.analytics.incomplete, icon: CircleDashed, tone: 'text-warning' },
    { label: 'Corregidos', value: status?.analytics.fixed, icon: CheckCheck, tone: 'text-success' },
    { label: 'Errores', value: status?.analytics.errors, icon: AlertTriangle, tone: 'text-destructive' },
    { label: 'Omitidos', value: status?.analytics.skipped, icon: SkipForward, tone: 'text-muted-foreground' },
  ];
  return (
    <section aria-label="Resumen de la auditoría" aria-busy={!status} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {metrics.map(({ label, value, icon: Icon, tone }) => <Card key={label}><CardContent><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-muted-foreground">{label}</p><Icon className={`size-4 ${tone}`} aria-hidden="true" /></div>{status ? <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{(value ?? 0).toLocaleString('es-MX')}</p> : <Skeleton className="mt-4 h-9 w-20" />}</CardContent></Card>)}
    </section>
  );
}
