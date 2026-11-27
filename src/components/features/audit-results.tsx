import { Check, ChevronLeft, ChevronRight, CircleAlert, CircleDashed, Clock3, Inbox, LoaderCircle, ScanLine, SkipForward } from 'lucide-react';
import type { AppStatus, ProductState } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export type ProductFilter = 'incomplete' | 'all' | 'skipped';
const states = {
  pending: { label: 'Pendiente', icon: CircleDashed, tone: 'bg-warning/10 text-warning' },
  fixing: { label: 'Corrigiendo', icon: LoaderCircle, tone: 'bg-info/10 text-info' },
  fixed: { label: 'Corregido', icon: Check, tone: 'bg-success/10 text-success' },
  complete: { label: 'Completo', icon: Check, tone: 'bg-success/10 text-success' },
  error: { label: 'Error', icon: CircleAlert, tone: 'bg-destructive/10 text-destructive' },
  skipped: { label: 'Omitido', icon: SkipForward, tone: 'bg-muted text-muted-foreground' },
} satisfies Record<ProductState, { label: string; icon: typeof Check; tone: string }>;

export function AuditResults({ status, filter, page, onFilterChange, onPageChange }: {
  status: AppStatus | null; filter: ProductFilter; page: number;
  onFilterChange: (value: ProductFilter) => void; onPageChange: (value: number) => void;
}) {
  const empty = !status?.products.length;
  return (
    <section aria-labelledby="results-title" className="min-w-0">
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b py-5">
          <div><h2 id="results-title" className="font-semibold">Resultados de auditoría</h2><p className="mt-1 text-xs text-muted-foreground">Publicaciones y canales faltantes de cada producto.</p>{!!status?.products.length && <p className="mt-2 text-xs text-muted-foreground lg:hidden">Desliza la tabla para ver todas las columnas.</p>}</div>
          <NativeSelect aria-label="Filtrar productos" value={filter} onChange={e => onFilterChange(e.target.value as ProductFilter)} className="[&_select]:h-11">
            <NativeSelectOption value="incomplete">Pendientes y errores</NativeSelectOption><NativeSelectOption value="all">Todos los productos</NativeSelectOption><NativeSelectOption value="skipped">Omitidos</NativeSelectOption>
          </NativeSelect>
        </CardHeader>
        <CardContent className="px-0">
          {!status ? <div role="status" className="space-y-5 p-6"><span className="sr-only">Cargando resultados…</span>{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div> : empty ?
            <div className="flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center">
              <span className="mb-4 grid size-14 place-items-center rounded-2xl border bg-muted/50 text-muted-foreground">{!status.job.initialized ? <ScanLine className="size-6" aria-hidden="true" /> : <Inbox className="size-6" aria-hidden="true" />}</span>
              <p className="font-medium">{!status.job.initialized ? 'Tu próxima auditoría comienza aquí' : 'No hay productos para este filtro'}</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{!status.job.initialized ? 'Selecciona y guarda los canales de destino. Después, inicia el escaneo de tu catálogo.' : status.busy === 'scan' ? 'El escaneo sigue en curso. Los resultados aparecerán automáticamente.' : 'Puedes consultar otra vista o iniciar un nuevo escaneo para actualizar los resultados.'}</p>
            </div> :
            <div role="region" aria-label="Productos de la auditoría; desplaza para ver todas las columnas" tabIndex={0} className="max-h-[600px] overflow-auto [&_[data-slot=table-container]]:overflow-visible">
              <Table className="min-w-[660px] table-fixed">
                <caption className="sr-only">Productos auditados, publicaciones activas, canales faltantes y estado.</caption>
                <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow className="hover:bg-transparent"><TableHead scope="col" className="w-[34%] pl-5 text-xs">Producto / SKU</TableHead><TableHead scope="col" className="w-[18%] text-xs">Publicaciones</TableHead><TableHead scope="col" className="w-[24%] text-xs">Canales faltantes</TableHead><TableHead scope="col" className="w-[24%] pr-5 text-xs">Estado</TableHead></TableRow></TableHeader>
                <TableBody>
                  {status.products.map(product => {
                    const { label, icon: Icon, tone } = states[product.status];
                    return <TableRow key={product.id} className="align-top">
                      <TableCell className="py-5 pl-5 align-top whitespace-normal"><p className="break-words font-medium">{product.title}</p><p className="mt-1 text-xs text-muted-foreground">ID {product.id.split('/').pop()}</p><p className="mt-2 break-words font-mono text-xs text-primary">{product.variants_skus.join(', ') || 'Sin SKU'}</p></TableCell>
                      <TableCell className="py-5 align-top whitespace-normal"><span className="text-xs">{product.active_channels_count} activas</span>{product.scheduled_channels_count > 0 && <p className="mt-2 flex items-center gap-1 text-xs text-info"><Clock3 className="size-3 shrink-0" aria-hidden="true" />{product.scheduled_channels_count} programadas</p>}</TableCell>
                      <TableCell className="space-y-1.5 py-5 align-top whitespace-normal">{product.missing_channels.length ? product.missing_channels.map(channel => <p key={channel.id} className="break-words text-xs text-muted-foreground">{channel.name}</p>) : <span className="text-xs text-muted-foreground">Ninguno</span>}</TableCell>
                      <TableCell className="py-5 pr-5 align-top whitespace-normal"><Badge variant="secondary" className={`gap-1.5 ${tone}`}><Icon className={`size-3 ${product.status === 'fixing' ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />{label}</Badge>{(product.error_message || product.skip_reason) && <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{product.error_message || product.skip_reason}</p>}</TableCell>
                    </TableRow>;
                  })}
                </TableBody>
              </Table>
            </div>}
        </CardContent>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-xs text-muted-foreground">
          <span>{status?.pagination.total ?? 0} resultados · Página {status?.pagination.page ?? 1} de {status?.pagination.pages ?? 1}</span>
          <nav aria-label="Paginación de productos" className="flex gap-2"><Button variant="outline" disabled={!status || page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft aria-hidden="true" />Anterior</Button><Button variant="outline" disabled={!status || page >= status.pagination.pages} onClick={() => onPageChange(page + 1)}>Siguiente<ChevronRight aria-hidden="true" /></Button></nav>
        </div>
      </Card>
    </section>
  );
}
