'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X, Waves, ShoppingBag, MessageCircle, UserRound, LogOut, LayoutDashboard } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type SessionUser = { id: string; email?: string } | null;

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [logo, setLogo] = useState<string | null>(null);
  const [forumLogo, setForumLogo] = useState<string | null>(null);
  const [siteName, setSiteName] = useState('ATLANTIS NETWORK');
  const [discord, setDiscord] = useState('https://discord.com');
  const [store, setStore] = useState('#tienda');
  const [user, setUser] = useState<SessionUser>(null);
  const [role, setRole] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) return;
      const [{ data: settings }, { data: auth }] = await Promise.all([
        supabase.from('site_settings').select('logo_url,forum_logo_url,site_name,discord_url,store_url').eq('id', true).maybeSingle(),
        supabase.auth.getUser(),
      ]);
      if (!active) return;
      if (settings) {
        setLogo(settings.logo_url);
        setForumLogo(settings.forum_logo_url);
        setSiteName(settings.site_name || 'ATLANTIS NETWORK');
        setDiscord(settings.discord_url || 'https://discord.com');
        setStore(settings.store_url || '#tienda');
      }
      setUser(auth.user ? { id: auth.user.id, email: auth.user.email } : null);
      if (auth.user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
        if (active) setRole(profile?.role || '');
      }
    }
    void load();
    const { data: listener } = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const next = session?.user;
      setUser(next ? { id: next.id, email: next.email } : null);
      if (!next) setRole('');
      else void supabase?.from('profiles').select('role').eq('id', next.id).maybeSingle().then(({ data }) => { if (active) setRole(data?.role || ''); });
    }) || { data: { subscription: null } };
    return () => { active = false; listener?.subscription?.unsubscribe(); };
  }, []);

  const links = [['Inicio', '/'], ['Modalidades', '/#modalidades'], ['Cómo entrar', '/#como-entrar'], ['Guías', '/guias'], ['Foro', '/foro']];
  const displayName = siteName.toUpperCase().includes('NETWORK') ? siteName : `${siteName} NETWORK`;
  const displayLogo = pathname.startsWith('/foro') ? (forumLogo || logo) : logo;

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setOpen(false);
    window.location.href = '/';
  }

  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="Atlantis Network - Inicio">
        {displayLogo ? <img className="brand-image" src={displayLogo} alt="" /> : <span className="brand-mark"><Waves size={25} /></span>}
        <span>{displayName}</span>
      </Link>
      <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open}>
        {open ? <X /> : <Menu />}
      </button>
      <nav className={open ? 'nav-links show' : 'nav-links'} aria-label="Navegación principal">
        {links.map(([label, href]) => <Link key={label} href={href} onClick={() => setOpen(false)}>{label}</Link>)}
      </nav>
      <div className="nav-actions">
        <a className="btn btn-discord" href={discord} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Discord</a>
        <a className="btn btn-gold" href={store} target={store.startsWith('http') ? '_blank' : undefined} rel="noreferrer"><ShoppingBag size={17} /> Tienda</a>
        {user ? <>
          {['Dueño', 'Admin', 'Mod'].includes(role) && <Link className="nav-account" href="/admin" title="Panel administrativo" aria-label="Abrir panel administrativo"><LayoutDashboard size={17} /><span>Panel</span></Link>}
          <button className="nav-account" onClick={signOut} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={17} /><span>Salir</span></button>
        </> : <Link className="nav-account" href="/cuenta" aria-label="Iniciar sesión o crear cuenta"><UserRound size={17} /><span>Entrar</span></Link>}
      </div>
    </header>
  );
}
