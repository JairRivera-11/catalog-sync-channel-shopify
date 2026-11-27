import { Pause, Play, RotateCcw, Wrench } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { AppStatus } from '@/lib/types';
import type { Confirmation } from '@/components/shared/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

const stateLabels = { idle: 'En pausa', running: 'En curso', completed: 'Terminado', error: 'Requiere revisión' };

export function OperationsPanel({ status, pending, unavailable, selectionChanged, targetCount, onAction, onConfirmation }: {
  status: AppStatus | null; pending: boolean; unavailable: boolean; selectionChanged: boolean; targetCount: number;
  onAction: (endpoint: string) => void; onConfirmation: (kind: Confirmation) => void;
}) {
  const job = status?.job;
  const reducedMotion = useReducedMotion();
  const progress = job?.total_products ? Math.min(100, job.scanned_products / job.total_products * 100) : 0;
  return (
    <section aria-labelledby="operations-title">
      <Card>
        <CardHeader><h2 id="operations-title" className="font-semibold">Operaciones</h2><p className="text-xs text-muted-foreground">Escanea, revisa y después corrige.</p></CardHeader>
        <CardContent className="space-y-4">
          <div><div className="mb-2 flex justify-between gap-2 text-xs"><span className="text-muted-foreground">Escaneo</span><span role="status">{job ? stateLabels[job.scan_status] : 'Cargando…'}</span></div>
            <div role="progressbar" aria-label="Progreso del escaneo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-valuetext={`${job?.scanned_products ?? 0} de ${job?.total_products ?? 0} productos auditados`} className="h-2 overflow-hidden rounded-full bg-muted"><motion.div initial={false} animate={{ width: `${progress}%` }} transition={{ duration: reducedMotion ? 0 : 0.3 }} className="h-full rounded-full bg-primary" /></div>
            <p className="mt-2 text-right text-xs tabular-nums text-muted-foreground">{Math.round(progress)} % del catálogo</p>
          </div>
          {status?.busy === 'scan' ? <Button variant="outline" className="w-full" disabled={pending} onClick={() => onAction('scan/stop')}><Pause aria-hidden="true" />Detener escaneo</Button> : <Button className="w-full" disabled={unavailable || !targetCount || selectionChanged} onClick={() => job?.scan_status === 'completed' ? onConfirmation('scan') : onAction('scan/start')}><Play aria-hidden="true" />{job?.initialized && job.scan_status !== 'completed' ? 'Reanudar escaneo' : 'Iniciar escaneo'}</Button>}
          <div className="border-t pt-4"><p className="mb-3 flex justify-between gap-2 text-xs"><span className="text-muted-foreground">Corrección</span><span role="status">{job ? stateLabels[job.fix_status] : 'Cargando…'}</span></p>
            {status?.busy === 'fix' ? <Button variant="outline" className="w-full" disabled={pending} onClick={() => onAction('fix/stop')}><Pause aria-hidden="true" />Detener corrección</Button> : <Button variant="outline" className="w-full border-success/30 text-success hover:bg-success/10 hover:text-success" disabled={unavailable || job?.scan_status !== 'completed' || !status?.analytics.incomplete || selectionChanged} onClick={() => onConfirmation('fix')}><Wrench aria-hidden="true" />Corregir / reintentar</Button>}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{selectionChanged ? 'Guarda la selección de canales para continuar.' : !targetCount ? 'Selecciona y guarda al menos un canal de destino.' : job?.scan_status !== 'completed' ? 'Completa el escaneo para habilitar la corrección.' : !status?.analytics.incomplete ? 'No hay productos pendientes de corrección.' : 'Revisarás los destinos antes de publicar.'}</p>
          </div>
          <Button variant="ghost" className="w-full text-muted-foreground" disabled={pending || !status} onClick={() => onConfirmation('reset')}><RotateCcw aria-hidden="true" />Reiniciar progreso</Button>
        </CardContent>
      </Card>
    </section>
  );
}
