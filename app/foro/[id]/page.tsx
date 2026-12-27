'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, MessageCircle, Send, ShieldCheck, Waves } from 'lucide-react';

type Post = { id: string; title: string; body: string; category: string; created_at: string; user_id: string; profiles?: { username: string; role: string } | null };
type Comment = { id: string; body: string; created_at: string; profiles?: { username: string; role: string } | null };

export default function ForumTopicPage() {
  const params = useParams<{ id: string }>(); const router = useRouter();
  const [post, setPost] = useState<Post | null>(null); const [comments, setComments] = useState<Comment[]>([]);
  const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true); const [notice, setNotice] = useState('');

  async function load() {
    if (!supabase) { setNotice('Conecta Supabase para consultar esta conversación.'); setLoading(false); return; }
    const [{ data: topic }, { data: replies }] = await Promise.all([
      supabase.from('forum_posts').select('id,title,body,category,created_at,user_id,profiles(username,role)').eq('id', params.id).maybeSingle(),
      supabase.from('forum_comments').select('id,body,created_at,profiles(username,role)').eq('post_id', params.id).eq('is_hidden', false).order('created_at', { ascending: true }),
    ]);
    setPost(topic as unknown as Post | null); setComments((replies || []) as unknown as Comment[]); setLoading(false);
  }
  useEffect(() => { void load(); }, [params.id]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setNotice('');
    if (!supabase) { setNotice('El foro necesita estar conectado a Supabase.'); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push(`/cuenta?next=${encodeURIComponent(`/foro/${params.id}`)}`); return; }
    setBusy(true);
    const { error } = await supabase.from('forum_comments').insert({ post_id: params.id, user_id: user.id, body: comment.trim() });
    if (error) setNotice('No se pudo publicar la respuesta. Comprueba tu conexión e inténtalo de nuevo.');
    else { setComment(''); await load(); }
    setBusy(false);
  }

  return <><Navbar/><main className="topic-page"><Link href="/foro" className="back-link"><ArrowLeft size={16}/> Volver al foro</Link>{loading ? <div className="empty">Cargando conversación…</div> : !post ? <div className="empty"><Waves size={36}/><h2>Conversación no encontrada</h2></div> : <>
    <article className="topic-card"><span className="post-category">{post.category}</span><h1>{post.title}</h1><div className="topic-meta"><span className="topic-avatar">{post.profiles?.username?.slice(0,1).toUpperCase() || 'A'}</span><span><b>{post.profiles?.username || 'Miembro'}</b><small>{new Date(post.created_at).toLocaleString('es')}</small></span>{post.profiles?.role && <span className="topic-role">{post.profiles.role}</span>}</div><div className="topic-body">{post.body}</div></article>
    <section className="topic-replies"><div className="topic-section-heading"><div><span className="kicker">CONVERSACIÓN</span><h2>Respuestas <em>({comments.length})</em></h2></div><MessageCircle size={27}/></div>
      {comments.length ? comments.map(reply => <article className="reply-card" key={reply.id}><span className="topic-avatar">{reply.profiles?.username?.slice(0,1).toUpperCase() || 'A'}</span><div><div className="reply-meta"><b>{reply.profiles?.username || 'Miembro'}</b><small>{new Date(reply.created_at).toLocaleString('es')}</small></div><p>{reply.body}</p></div></article>) : <div className="empty compact-empty">Todavía no hay respuestas. ¡Sé el primero en participar!</div>}
      <form className="reply-form" onSubmit={submit}><label htmlFor="reply">Añadir una respuesta</label><textarea id="reply" value={comment} onChange={e => setComment(e.target.value)} minLength={1} maxLength={3000} required placeholder="Escribe una respuesta respetuosa y constructiva…"/><div className="reply-form-bottom"><small>{comment.length}/3000 caracteres</small><button className="btn btn-primary" disabled={busy}>{busy ? 'Enviando…' : 'Responder'} <Send size={16}/></button></div></form>
    </section></>}{notice && <p className="account-message error">{notice}</p>}<div className="topic-guideline"><ShieldCheck size={17}/> Mantén el respeto y no compartas información personal.</div></main></>;
}
