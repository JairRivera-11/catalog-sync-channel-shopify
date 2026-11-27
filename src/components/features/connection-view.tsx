import type { FormEvent } from 'react';
import { ArrowRight, Check, KeyRound, LoaderCircle, ScanLine, ShieldCheck, Store, Workflow } from 'lucide-react';
import { BlurFade } from '@/components/magicui/blur-fade';
import { AppHeader } from '@/components/layout/app-header';
import { Notice } from '@/components/shared/notice';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ConnectionViewProps {
  domain: string; token: string; password: string; passwordRequired: boolean; pending: boolean; error: string;
  onDomainChange: (value: string) => void; onTokenChange: (value: string) => void; onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}

const steps = [
  { icon: Workflow, title: 'Elige tus canales', description: 'Define los destinos que quieres revisar.' },
  { icon: ScanLine, title: 'Audita tu catálogo', description: 'Identifica productos y publicaciones pendientes.' },
  { icon: Check, title: 'Corrige con control', description: 'Revisa los resultados antes de publicar.' },
];

export function ConnectionView(props: ConnectionViewProps) {
  return (
    <div className="min-h-dvh">
      <a href="#contenido" className="sr-only z-50 rounded-lg bg-primary p-3 text-primary-foreground focus:not-sr-only focus:absolute">Saltar al contenido</a>
      <AppHeader />
      <main id="contenido" className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:min-h-[calc(100dvh-82px)] lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <BlurFade duration={0.3} blur="2px" offset={4}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />Tu catálogo, en los canales correctos</div>
          <h1 className="max-w-lg text-4xl font-semibold leading-[1.15] tracking-tight sm:text-5xl">Cada producto.<br /><span className="text-primary">En su lugar.</span></h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">Audita y corrige las publicaciones de tus productos en Shopify. Tú eliges los canales y decides cuándo publicar.</p>
          <ol className="mt-8 space-y-5">
            {steps.map(({ icon: Icon, title, description }, index) => <li key={title} className="flex items-center gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl border bg-card text-primary"><Icon className="size-4" aria-hidden="true" /></span><div><p className="text-sm font-medium"><span className="mr-2 text-muted-foreground">0{index + 1}</span>{title}</p><p className="mt-1 text-sm text-muted-foreground">{description}</p></div></li>)}
          </ol>
        </BlurFade>
        <Card className="shadow-xl shadow-black/5 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]">
          <CardHeader>
            <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><Store className="size-6" aria-hidden="true" /></span>
            <h2 className="text-2xl font-semibold tracking-tight">Conecta tu tienda</h2>
            <CardDescription className="mt-1 leading-relaxed">Inicia una sesión para revisar tus publicaciones.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={props.onSubmit} autoComplete="off" className="space-y-5" aria-busy={props.pending}>
              {props.error && <Notice>{props.error}</Notice>}
              <div className="space-y-2"><label htmlFor="shop-domain" className="text-sm font-medium">Dominio de Shopify</label><Input id="shop-domain" className="h-11" value={props.domain} onChange={e => props.onDomainChange(e.target.value)} placeholder="mi-tienda.myshopify.com" required disabled={props.pending} autoCapitalize="none" spellCheck={false} aria-describedby="domain-help" /><p id="domain-help" className="text-xs text-muted-foreground">Usa el dominio original de tu tienda en Shopify.</p></div>
              <div className="space-y-2"><label htmlFor="shop-token" className="flex items-center gap-2 text-sm font-medium"><KeyRound className="size-3.5 text-muted-foreground" aria-hidden="true" />Token de Admin API</label><Input id="shop-token" className="h-11" type="password" value={props.token} onChange={e => props.onTokenChange(e.target.value)} placeholder="Token de acceso de Shopify" required disabled={props.pending} autoComplete="off" aria-describedby="token-help" /><p id="token-help" className="text-xs leading-relaxed text-muted-foreground">Permisos necesarios: <code>read_products</code>, <code>read_publications</code> y <code>write_publications</code>.</p></div>
              {props.passwordRequired && <div className="space-y-2"><label htmlFor="app-password" className="text-sm font-medium">Contraseña de la aplicación</label><Input id="app-password" className="h-11" type="password" value={props.password} onChange={e => props.onPasswordChange(e.target.value)} required disabled={props.pending} autoComplete="off" /></div>}
              <Button type="submit" disabled={props.pending} className="w-full">{props.pending ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : null}{props.pending ? 'Validando conexión…' : 'Conectar por esta sesión'}{!props.pending && <ArrowRight aria-hidden="true" />}</Button>
              <div className="flex items-start gap-3 border-t pt-5 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="size-5 shrink-0 text-success" aria-hidden="true" /><p>El token se usa solo en esta sesión. Se elimina al salir o caducar. Al cerrar o recargar la pestaña tendrás que volver a conectarte.</p></div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
