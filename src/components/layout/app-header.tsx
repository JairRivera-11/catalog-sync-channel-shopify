import { useState } from 'react';
import { ArrowLeftRight, LogOut, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AppHeader({ domain, pending, onLogout }: {
  domain?: string; pending?: boolean; onLogout?: () => void;
}) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !dark);
    setDark(!dark);
    try { localStorage.setItem('channel-sync-theme', dark ? 'light' : 'dark'); } catch { /* Storage is optional. */ }
  }
  return (
    <header className="border-b bg-card/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><ArrowLeftRight className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0"><p className="text-sm font-semibold tracking-tight sm:text-base">Shopify Channel Sync</p><p className="truncate text-xs text-muted-foreground">{domain || 'Control de publicaciones'}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'} title={dark ? 'Activar modo claro' : 'Activar modo oscuro'}>
            {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </Button>
          {onLogout && <Button variant="outline" disabled={pending} onClick={onLogout} aria-label="Cerrar sesión y borrar token"><LogOut aria-hidden="true" /><span>Cerrar sesión</span></Button>}
        </div>
      </div>
    </header>
  );
}
