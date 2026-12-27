'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { Anchor, ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserRound, Waves } from 'lucide-react';

function AccountForm() {
  const router = useRouter();
  const params = useSearchParams();
  const requestedPath = params.get('next');
  const nextPath = requestedPath && requestedPath.startsWith('/') && !requestedPath.startsWith('//') && !requestedPath.includes('\\') ? requestedPath : '/foro';
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => { if (data.user) router.replace(nextPath); });
  }, [router, nextPath]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setNotice('');
    if (!supabase) { setError('El acceso todavía no está conectado. Configura Supabase en el archivo .env.local.'); return; }
    if (mode === 'register' && !/^[\p{L}0-9_]{3,24}$/u.test(username.trim())) { setError('El usuario debe tener entre 3 y 24 caracteres: letras, números o guion bajo.'); return; }
    setBusy(true);
    if (mode === 'login') {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) setError('No se pudo iniciar sesión. Revisa tu correo y contraseña.');
      else router.replace(nextPath);
    } else {
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: { data: { username: username.trim() }, emailRedirectTo: `${window.location.origin}/cuenta` },
      });
      if (authError) setError(authError.message);
      else if (data.session) router.replace(nextPath);
      else setNotice('Cuenta creada. Revisa tu correo para confirmar el registro y después inicia sesión.');
    }
    setBusy(false);
  }

  return <><Navbar /><main className="account-page">
    <div className="account-orbit orbit-a" /><div className="account-orbit orbit-b" />
    <section className="account-card">
      <div className="account-brand"><span><Anchor size={25} /></span><small>ATLANTIS NETWORK</small></div>
      <span className="kicker">TU HISTORIA COMIENZA AQUÍ</span>
      <h1>{mode === 'login' ? <>Vuelve a <em>Atlantis.</em></> : <>Únete a <em>Atlantis.</em></>}</h1>
      <p className="account-intro">{mode === 'login' ? 'Accede a tu cuenta para participar en el foro y formar parte de la comunidad.' : 'Crea tu cuenta y empieza a compartir aventuras con la comunidad.'}</p>
      <div className="account-switch"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Iniciar sesión</button><button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); setNotice(''); }}>Crear cuenta</button></div>
      <form className="account-form" onSubmit={submit}>
        {mode === 'register' && <label><span>Nombre de usuario</span><div className="account-input"><UserRound size={17}/><input value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={24} required placeholder="Tu nombre en Atlantis" autoComplete="nickname" /></div></label>}
        <label><span>Correo electrónico</span><div className="account-input"><Mail size={17}/><input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="nombre@correo.com" autoComplete="email" /></div></label>
        <label><span>Contraseña</span><div className="account-input"><KeyRound size={17}/><input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} minLength={8} required placeholder="Mínimo 8 caracteres" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
        {error && <p className="account-message error">{error}</p>}{notice && <p className="account-message success">{notice}</p>}
        <button className="btn btn-primary account-submit" disabled={busy}>{busy ? 'Procesando…' : mode === 'login' ? 'Entrar a mi cuenta' : 'Crear mi cuenta'} <Waves size={17}/></button>
      </form>
      <div className="account-security"><ShieldCheck size={16}/><span>Tu contraseña se gestiona de forma segura mediante Supabase Auth. Nunca elijas tu propio rango: el equipo lo asigna.</span></div>
      <Link href="/" className="account-back"><ArrowLeft size={15}/> Volver al inicio</Link>
    </section>
  </main></>;
}

export default function CuentaPage() {
  return <Suspense fallback={<main className="account-page"><div className="account-card">Cargando acceso…</div></main>}><AccountForm /></Suspense>;
}
