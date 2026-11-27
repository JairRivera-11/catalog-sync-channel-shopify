import { useEffect, useState, type FormEvent } from 'react';
import { Check, LoaderCircle, ShieldCheck } from 'lucide-react';
import { BlurFade } from '@/components/magicui/blur-fade';
import { AppHeader } from '@/components/layout/app-header';
import { ConnectionView } from '@/components/features/connection-view';
import { AuditSummary } from '@/components/features/audit-summary';
import { AuditResults, type ProductFilter } from '@/components/features/audit-results';
import { OperationsPanel } from '@/components/features/operations-panel';
import { ChannelsPanel } from '@/components/features/channels-panel';
import { ConfirmationDialog, type Confirmation } from '@/components/shared/confirmation-dialog';
import { Notice } from '@/components/shared/notice';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { AppStatus } from './lib/types';

class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
async function api<T>(endpoint: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/api/${endpoint}`, {
    method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', signal,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'El servidor devolvió una respuesta inválida.' }));
  if (!res.ok) throw new ApiError(data.error || 'No se pudo completar la operación.', res.status);
  return data as T;
}
export default function App() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [domain, setDomain] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [error, setError] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<ProductFilter>('incomplete');
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  function clearSession() {
    setAuthenticated(false); setStatus(null); setToken(''); setPassword('');
    setSelection(null); setConfirmation(null); setPage(1); setPending(false); setFeedback('');
  }
  useEffect(() => {
    const abort = new AbortController();
    api<{ authenticated: boolean; passwordRequired: boolean }>('session', undefined, abort.signal)
      .then(data => { setAuthenticated(data.authenticated); setPasswordRequired(data.passwordRequired); })
      .catch(e => { if (!abort.signal.aborted) { setError(e.message); setAuthenticated(false); } });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (!authenticated) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const data = await api<AppStatus>(`status?page=${page}&filter=${filter}`, undefined, abort.signal);
        if (abort.signal.aborted) return;
        setStatus(data); setConnectionError('');
        if (data.pagination.page !== page) setPage(data.pagination.page);
      } catch (e) {
        if (abort.signal.aborted) return;
        if (e instanceof ApiError && e.status === 401) { clearSession(); setError(e.message); return; }
        setConnectionError(e instanceof Error ? e.message : 'Sin conexión con el servidor.');
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, 2000);
    }
    void poll();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [authenticated, page, filter, revision]);
  useEffect(() => {
    if (!authenticated) return;
    const end = () => {
      // pagehide covers tab close, navigation and reload. The server lease is the fallback.
      navigator.sendBeacon('/api/session/end', new Blob(['{}'], { type: 'application/json' }));
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { clearSession(); setError('Vuelve a conectar Shopify para iniciar otra sesión.'); }
    };
    window.addEventListener('pagehide', end);
    window.addEventListener('pageshow', restore);
    return () => { window.removeEventListener('pagehide', end); window.removeEventListener('pageshow', restore); };
  }, [authenticated]);

  async function connect(e: FormEvent) {
    e.preventDefault(); setPending(true); setError('');
    const credentials = { shop_domain: domain, access_token: token, password };
    setToken(''); setPassword('');
    try {
      await api('session', credentials);
      setAuthenticated(true); setStatus(null); setConnectionError(''); setSelection(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo conectar.'); }
    finally { credentials.access_token = ''; credentials.password = ''; setPending(false); }
  }
  async function action(endpoint: string, body: unknown = {}) {
    setPending(true); setError(''); setFeedback('');
    try {
      await api(endpoint, body);
      if (endpoint === 'session/end') clearSession();
      if (endpoint === 'publications/select') setSelection(null);
      if (endpoint === 'reset' || endpoint === 'scan/start') setPage(1);
      setConfirmation(null); setRevision(n => n + 1);
      const messages: Record<string, string> = {
        'publications/select': 'Selección de canales guardada.', 'publications/refresh': 'Canales actualizados.',
        'scan/start': 'Escaneo iniciado.', 'scan/stop': 'Escaneo detenido. Puedes reanudarlo cuando quieras.',
        'fix/start': 'Corrección iniciada.', 'fix/stop': 'Corrección detenida.', 'reset': 'Progreso de auditoría reiniciado.',
      };
      setFeedback(messages[endpoint] || '');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) clearSession();
      setError(e instanceof Error ? e.message : 'La operación falló.');
    } finally { setPending(false); }
  }

  if (authenticated === null) return (
    <div className="min-h-dvh"><AppHeader /><main className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center gap-5 px-6" role="status" aria-busy="true"><p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />Comprobando sesión…</p><Skeleton className="h-10 w-2/3" /><Skeleton className="h-64 w-full rounded-2xl" /></main></div>
  );
  if (!authenticated) return <ConnectionView domain={domain} token={token} password={password} passwordRequired={passwordRequired} pending={pending} error={error} onDomainChange={setDomain} onTokenChange={setToken} onPasswordChange={setPassword} onSubmit={connect} />;

  const selected = selection ?? status?.publications.filter(p => p.selected).map(p => p.id) ?? [];
  const savedTargets = status?.publications.filter(p => p.selected) ?? [];
  const busy = pending || !!status?.busy;
  const unavailable = busy || !!connectionError || !status;
  const job = status?.job;
  const confirmationTitles: Record<Confirmation, string> = {
    fix: 'Publicar en los canales seleccionados', reset: 'Reiniciar progreso',
    targets: 'Cambiar los canales de destino', scan: 'Comenzar una nueva auditoría',
  };
  function confirm() {
    if (confirmation === 'targets') void action('publications/select', { ids: selected });
    else if (confirmation === 'fix') void action('fix/start');
    else if (confirmation === 'scan') void action('scan/start');
    else if (confirmation === 'reset') void action('reset');
  }
  return (
    <div className="min-h-dvh">
      <a href="#contenido" className="sr-only z-50 rounded-lg bg-primary p-3 text-primary-foreground focus:not-sr-only focus:absolute">Saltar al contenido</a>
      <AppHeader domain={status?.shopDomain || 'Cargando tienda…'} pending={pending} onLogout={() => void action('session/end')} />
      <main id="contenido" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        <BlurFade duration={0.25} blur="2px" offset={4}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">Centro de publicaciones</p><h1 id="audit-title" tabIndex={-1} className="text-2xl font-semibold tracking-tight sm:text-3xl">Auditoría de canales</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Una vista clara de tus productos y sus destinos en Shopify.</p></div>
            <Badge variant="outline" className="gap-2 border-border px-3 py-2 text-xs font-normal"><span className={`size-1.5 rounded-full ${connectionError ? 'bg-destructive' : !status ? 'bg-muted-foreground' : 'bg-success'}`} aria-hidden="true" />{connectionError ? 'Conexión interrumpida' : !status ? 'Cargando estado…' : 'Sesión conectada'}</Badge>
          </div>
        </BlurFade>
        {error && <Notice>{error}</Notice>}
        {connectionError && <Notice>{connectionError} Los datos mostrados pueden estar desactualizados.</Notice>}
        {job?.error_message && <Notice>{job.error_message}</Notice>}
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{feedback}</div>
        <AuditSummary status={status} />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="order-2 min-w-0 lg:order-1"><AuditResults status={status} filter={filter} page={page} onFilterChange={value => { setFilter(value); setPage(1); }} onPageChange={setPage} /></div>
          <aside aria-label="Controles de auditoría" className="order-1 grid min-w-0 gap-5 md:grid-cols-2 lg:order-2 lg:grid-cols-1">
            <OperationsPanel status={status} pending={pending} unavailable={unavailable} selectionChanged={selection !== null} targetCount={savedTargets.length} onAction={endpoint => void action(endpoint)} onConfirmation={setConfirmation} />
            <ChannelsPanel status={status} selected={selected} unavailable={unavailable} changed={selection !== null} onSelectionChange={setSelection} onRefresh={() => { setSelection(null); void action('publications/refresh'); }} onSave={() => job?.initialized ? setConfirmation('targets') : void action('publications/select', { ids: selected })} />
            <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground md:col-span-2 lg:col-span-1"><ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />Token temporal. Cerrar sesión detiene las tareas y elimina las credenciales de esta sesión.</p>
          </aside>
        </div>
        {feedback && <p aria-hidden="true" className="flex items-center gap-2 text-xs text-success"><Check className="size-4 shrink-0" />{feedback}</p>}
        <footer className="border-t pt-5 text-xs leading-relaxed text-muted-foreground">Solo se corrigen productos activos. Se omiten borradores, archivados y productos exclusivos por suscripción, y se respetan las publicaciones programadas.</footer>
      </main>
      <ConfirmationDialog open={confirmation !== null} title={confirmation ? confirmationTitles[confirmation] : ''} pending={pending} error={error} destructive={confirmation === 'reset' || confirmation === 'targets' || confirmation === 'scan'} onCancel={() => setConfirmation(null)} onConfirm={confirm}>
        {confirmation === 'fix' ? `Se revisarán ${status?.analytics.incomplete || 0} productos pendientes y se publicarán únicamente los canales faltantes: ${savedTargets.map(p => p.name).join(', ')}. Los borradores, archivados y productos exclusivos por suscripción se omiten; las publicaciones programadas se respetan.` : confirmation === 'reset' ? 'Se detendrán las tareas activas y se borrará el progreso de la auditoría. Las publicaciones ya realizadas en Shopify permanecen.' : 'Esto reemplazará los resultados de la auditoría anterior. Después podrás iniciar un nuevo escaneo.'}
      </ConfirmationDialog>
    </div>
  );
}
