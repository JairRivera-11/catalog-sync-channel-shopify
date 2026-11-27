import { Check, RefreshCw, Workflow } from 'lucide-react';
import type { AppStatus } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';

export function ChannelsPanel({ status, selected, unavailable, changed, onSelectionChange, onRefresh, onSave }: {
  status: AppStatus | null; selected: string[]; unavailable: boolean; changed: boolean;
  onSelectionChange: (ids: string[]) => void; onRefresh: () => void; onSave: () => void;
}) {
  return (
    <section aria-labelledby="channels-title">
      <Card>
        <CardHeader className="flex items-start justify-between gap-2"><div><h2 id="channels-title" className="font-semibold">Canales de destino</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Elige dónde deben estar publicados tus productos activos.</p></div><Button variant="ghost" size="icon" className="-mr-2 -mt-2 shrink-0" aria-label="Actualizar canales" disabled={unavailable} onClick={onRefresh}><RefreshCw aria-hidden="true" /></Button></CardHeader>
        <CardContent className="space-y-4">
          {!status ? <div role="status" className="space-y-2"><span className="sr-only">Cargando canales…</span><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div> : <fieldset disabled={unavailable}><legend className="sr-only">Selecciona los canales de destino</legend><div className="max-h-64 space-y-2 overflow-y-auto p-1">
            {status.publications.map(publication => <label key={publication.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 text-sm transition-colors ${selected.includes(publication.id) ? 'border-primary/40 bg-primary/5' : 'hover:bg-muted/50'} ${unavailable ? 'cursor-not-allowed opacity-60' : ''}`}><Checkbox checked={selected.includes(publication.id)} disabled={unavailable} onCheckedChange={checked => onSelectionChange(checked === true ? [...selected, publication.id] : selected.filter(id => id !== publication.id))} /><Workflow className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="min-w-0 break-words">{publication.name}</span></label>)}
          </div></fieldset>}
          {status && !status.publications.length && <p className="rounded-lg bg-warning/10 p-3 text-xs leading-relaxed text-warning">No hay canales disponibles para esta aplicación.</p>}
          <div className="flex items-center justify-between gap-2 text-xs"><span className="text-muted-foreground">{selected.length} seleccionados</span>{changed ? <Badge variant="secondary" className="bg-warning/10 text-warning">Sin guardar</Badge> : !!selected.length && <span className="flex items-center gap-1 text-success"><Check className="size-3" aria-hidden="true" />Guardados</span>}</div>
          <Button variant="outline" className="w-full" disabled={unavailable || !selected.length || !changed} onClick={onSave}>Guardar selección ({selected.length})</Button>
        </CardContent>
      </Card>
    </section>
  );
}
