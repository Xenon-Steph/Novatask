import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage, setWorkspaceId } from './api';
import Logo from './Logo';
import Landing from './Landing';
import {
  LayoutDashboard, ListTodo, CalendarDays, ChartNoAxesCombined, Plus, Search, ChevronDown, LogOut, Check, Clock3, Trash2,
  Flame, Play, Pause, RotateCcw, X, Pencil, Sun, Moon, Menu, CalendarClock, LockKeyhole, Mail, UserRound, Users, WandSparkles,
  UserPlus, CreditCard, ExternalLink,
} from 'lucide-react';

const colors = ['#7C5CFC', '#0EA5B7', '#E8A317', '#E5487D', '#22A06B'];
const phases = ['todo', 'progress', 'done'];
const labels = { todo: 'À faire', progress: 'En cours', done: 'Terminées' };
const priorities = { low: 'Basse', medium: 'Normale', high: 'Haute', urgent: 'Urgente' };
const roles = { owner: 'Propriétaire', admin: 'Administrateur', member: 'Membre', viewer: 'Lecteur' };
const titles = { dashboard: 'Vue d’ensemble', tasks: 'Mes tâches', today: 'Aujourd’hui', analytics: 'Statistiques', billing: 'Abonnement' };
const asDate = (v) => (v ? new Date(v) : null);
const displayDate = (v) => (v ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(asDate(v)) : 'Sans échéance');
const dateInput = (v) => (v ? v.slice(0, 16).replace(' ', 'T') : '');
const isLate = (t) => t.status !== 'done' && t.due_at && new Date(t.due_at) < new Date();
const euros = (cents, cur = 'eur') => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: cur.toUpperCase() }).format(cents / 100);
const isUpgrade = (e) => e?.response?.status === 402;
const initial = { title: '', description: '', priority: 'medium', status: 'todo', project_id: '', due_at: '', estimate_minutes: '' };

/* ---------- Thème ---------- */
const THEME_KEY = 'novatask-theme';
function startTheme() {
  try { const s = localStorage.getItem(THEME_KEY); if (s === 'light' || s === 'dark') return s; } catch { /* ignoré */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function useTheme() {
  const [theme, setTheme] = useState(startTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0F1013' : '#F7F8FA');
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignoré */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}
function ThemeButton({ theme, toggle }) {
  const dark = theme === 'dark';
  return <button className="icon-btn bordered" onClick={toggle} aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'} title={dark ? 'Mode clair' : 'Mode sombre'}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>;
}

/* ---------- Anneau (élément marquant de NovaTask) ---------- */
function Ring({ value, size = 168, stroke = 10, children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-rest" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-value" strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - v)} />
      </svg>
      <div className="ring-inside">{children}</div>
    </div>
  );
}

/* ---------- Connexion / inscription / mot de passe oublié ---------- */
const emptyForm = { name: '', email: '', password: '', password_confirmation: '' };

function AuthShell({ theme, toggle, children }) {
  return (
    <div className="login-scene">
      <div className="theme-corner"><ThemeButton theme={theme} toggle={toggle} /></div>
      <section className="login-story">
        <a className="brand-login" href="/" aria-label="NovaTask, accueil"><Logo size={28} />NovaTask</a>
        <div className="story-content">
          <h1>Une tâche à la fois, jusqu’au bout.</h1>
          <p>Organisez vos tâches en tableau, lancez une session de concentration de 25 minutes et suivez le temps réellement passé sur chaque tâche.</p>
          <div className="auth-ring" aria-hidden="true"><Ring value={0.62} size={148}><strong>15:24</strong><small>Session focus</small></Ring></div>
        </div>
        <div className="login-foot">Plan gratuit pour vos tâches personnelles. Plan Pro pour l’assistant IA et les équipes.</div>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          <a className="mobile-brand" href="/" aria-label="NovaTask, accueil"><Logo size={28} />NovaTask</a>
          {children}
        </div>
      </section>
    </div>
  );
}

// Adresses du site vitrine : /connexion et /inscription (/login et /register sont les routes POST du backend).
const authPath = { login: '/connexion', register: '/inscription' };

function Auth({ onAuth, theme, toggle, notice, initialTab = 'login' }) {
  const [tab, setTab] = useState(initialTab), [busy, setBusy] = useState(false), [error, setError] = useState(''), [info, setInfo] = useState(notice || '');
  const [form, setForm] = useState(emptyForm);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  // Changer d'onglet repart d'un formulaire vide : aucun mot de passe ni message ne reste affiché.
  const switchTo = (t) => { setTab(t); setForm(emptyForm); setError(''); setInfo(''); if (authPath[t]) window.history.replaceState(null, '', authPath[t]); };
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(''); setInfo('');
    try {
      await api.get('/sanctum/csrf-cookie');
      if (tab === 'forgot') {
        const { data } = await api.post('/api/forgot-password', { email: form.email });
        setInfo(data.message);
      } else {
        const body = tab === 'login' ? { email: form.email, password: form.password } : form;
        const { data } = await api.post('/' + tab, body);
        setForm(emptyForm);
        onAuth(data.user);
      }
    } catch (err) { setError(errorMessage(err)); setForm((f) => ({ ...f, password: '', password_confirmation: '' })); }
    finally { setBusy(false); }
  }
  const login = tab === 'login', forgot = tab === 'forgot';
  return (
    <AuthShell theme={theme} toggle={toggle}>
      {!forgot && <div className="segmented" role="tablist">
        <button role="tab" aria-selected={login} className={login ? 'active' : ''} onClick={() => switchTo('login')}>Connexion</button>
        <button role="tab" aria-selected={tab === 'register'} className={tab === 'register' ? 'active' : ''} onClick={() => switchTo('register')}>Inscription</button>
      </div>}
      <h2>{forgot ? 'Mot de passe oublié' : login ? 'Se connecter' : 'Créer un compte'}</h2>
      <p>{forgot ? 'Indiquez votre adresse : nous vous envoyons un lien pour choisir un nouveau mot de passe.' : login ? 'Retrouvez vos tâches là où vous les avez laissées.' : 'Gratuit, sans carte bancaire. Un e-mail de confirmation vous sera envoyé.'}</p>
      {error && <div className="login-error" role="alert">{error}</div>}
      {info && <div className="notice success" role="status"><span>{info}</span></div>}
      <form onSubmit={submit} key={tab}>
        {tab === 'register' && <label className="field"><span>Nom complet</span><div className="input-icon"><UserRound size={16} /><input required maxLength={100} value={form.name} onChange={set('name')} autoComplete="name" /></div></label>}
        <label className="field"><span>Adresse e-mail</span><div className="input-icon"><Mail size={16} /><input type="email" required autoComplete="email" placeholder="vous@exemple.com" value={form.email} onChange={set('email')} /></div></label>
        {!forgot && <label className="field"><span>Mot de passe{tab === 'register' && ' (10 caractères, une majuscule, un chiffre)'}</span><div className="input-icon"><LockKeyhole size={16} /><input type="password" required minLength={login ? 1 : 10} autoComplete={login ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} /></div></label>}
        {tab === 'register' && <label className="field"><span>Confirmer le mot de passe</span><div className="input-icon"><LockKeyhole size={16} /><input type="password" required minLength={10} autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} /></div></label>}
        <button className="btn btn-primary login-submit" disabled={busy} type="submit">{busy ? 'Un instant…' : forgot ? 'Envoyer le lien' : login ? 'Se connecter' : 'Créer mon compte'}</button>
      </form>
      <div className="login-help">
        {login && <button type="button" className="link-btn" onClick={() => switchTo('forgot')}>Mot de passe oublié ?</button>}
        {forgot && <button type="button" className="link-btn" onClick={() => switchTo('login')}>Retour à la connexion</button>}
      </div>
    </AuthShell>
  );
}

/* Page ouverte depuis le lien reçu par e-mail : /reset-password?token=…&email=… */
function ResetPassword({ theme, toggle, onDone }) {
  const params = new URLSearchParams(window.location.search);
  const [form, setForm] = useState({ password: '', password_confirmation: '' }), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const token = params.get('token') || '', email = params.get('email') || '';
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api.get('/sanctum/csrf-cookie');
      const { data } = await api.post('/api/reset-password', { token, email, ...form });
      window.history.replaceState(null, '', '/');
      onDone(data.message);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return (
    <AuthShell theme={theme} toggle={toggle}>
      <h2>Nouveau mot de passe</h2>
      <p>Pour le compte <b>{email || 'inconnu'}</b>. Le lien reçu par e-mail est valable 60 minutes et ne sert qu’une fois.</p>
      {(!token || !email) && <div className="login-error" role="alert">Lien incomplet. Redemandez un e-mail depuis « Mot de passe oublié ».</div>}
      {error && <div className="login-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <label className="field"><span>Nouveau mot de passe (10 caractères, une majuscule, un chiffre)</span><div className="input-icon"><LockKeyhole size={16} /><input type="password" required minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div></label>
        <label className="field"><span>Confirmer le mot de passe</span><div className="input-icon"><LockKeyhole size={16} /><input type="password" required minLength={10} autoComplete="new-password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} /></div></label>
        <button className="btn btn-primary login-submit" disabled={busy || !token || !email} type="submit">{busy ? 'Un instant…' : 'Enregistrer le mot de passe'}</button>
      </form>
      <div className="login-help"><a className="link-btn" href="/">Retour à la connexion</a></div>
    </AuthShell>
  );
}

/* Compte créé mais adresse pas encore confirmée : seul cet écran est accessible. */
function VerifyNotice({ user, theme, toggle, onRefresh, onLogout }) {
  const [busy, setBusy] = useState(false), [info, setInfo] = useState(''), [error, setError] = useState('');
  const resend = async () => { setBusy(true); setError(''); try { const { data } = await api.post('/api/email/verification-notification'); setInfo(data.message); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const check = async () => { setBusy(true); setError(''); const ok = await onRefresh(); if (!ok) setError('Adresse pas encore confirmée. Cliquez sur le lien reçu par e-mail.'); setBusy(false); };
  return (
    <AuthShell theme={theme} toggle={toggle}>
      <h2>Confirmez votre adresse e-mail</h2>
      <p>Nous avons envoyé un lien à <b>{user.email}</b>. Cliquez dessus pour activer votre compte : il est valable 60 minutes. Pensez à regarder dans les indésirables.</p>
      {info && <div className="notice success" role="status"><span>{info}</span></div>}
      {error && <div className="login-error" role="alert">{error}</div>}
      <div className="stack-actions">
        <button className="btn btn-primary login-submit" disabled={busy} onClick={check}>J’ai confirmé mon adresse</button>
        <button className="btn login-submit" disabled={busy} onClick={resend}>Renvoyer l’e-mail</button>
      </div>
      <div className="login-help"><button type="button" className="link-btn" onClick={onLogout}>Se déconnecter</button></div>
    </AuthShell>
  );
}

/* ---------- Fenêtres ---------- */
function Modal({ title, children, onClose, wide }) {
  useEffect(() => { const fn = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn); }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'modal' + (wide ? ' modal-wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}
function ProError({ error, onUpgrade }) {
  if (!error) return null;
  return <div className="notice error"><span>{error.text}</span>{error.upgrade && <button className="btn btn-small btn-primary" onClick={onUpgrade}>Voir le plan Pro</button>}</div>;
}
const toError = (e) => ({ text: errorMessage(e), upgrade: isUpgrade(e) });

function TaskEditor({ task, projects, onClose, onSave }) {
  const [form, setForm] = useState(task?.id ? { ...task, project_id: task.project_id ?? '', due_at: dateInput(task.due_at), estimate_minutes: task.estimate_minutes ?? '' } : { ...initial, ...(task || {}) });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try { await onSave({ ...form, project_id: form.project_id || null, due_at: form.due_at || null, estimate_minutes: form.estimate_minutes || null }); onClose(); }
    catch { /* le message est affiché par onSave */ }
    finally { setBusy(false); }
  }
  return (
    <Modal title={task?.id ? 'Modifier la tâche' : 'Nouvelle tâche'} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field"><span>Titre</span><input required maxLength={200} autoFocus placeholder="Ex. Finaliser la présentation client" value={form.title} onChange={set('title')} /></label>
        <label className="field"><span>Description</span><textarea rows="3" maxLength="5000" value={form.description || ''} onChange={set('description')} /></label>
        <div className="form-grid">
          <label className="field"><span>Projet</span><select value={form.project_id} onChange={set('project_id')}><option value="">Sans projet</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="field"><span>Priorité</span><select value={form.priority} onChange={set('priority')}>{Object.entries(priorities).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field"><span>Statut</span><select value={form.status} onChange={set('status')}>{phases.map((s) => <option value={s} key={s}>{labels[s]}</option>)}</select></label>
          <label className="field"><span>Échéance</span><input type="datetime-local" value={form.due_at} onChange={set('due_at')} /></label>
        </div>
        <label className="field"><span>Durée estimée (minutes)</span><input type="number" min="1" max="100000" placeholder="45" value={form.estimate_minutes} onChange={set('estimate_minutes')} /></label>
        <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>Annuler</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : task?.id ? 'Enregistrer' : 'Créer la tâche'}</button></div>
      </form>
    </Modal>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatus, onSubtask, onFocus }) {
  const [expanded, setExpanded] = useState(false), [subTitle, setSubTitle] = useState('');
  const total = task.subtasks?.length || 0, completed = task.subtasks?.filter((s) => s.is_done).length || 0;
  return (
    <article className={'task-card ' + (task.status === 'done' ? 'task-done' : '')} draggable onDragStart={(e) => { e.dataTransfer.setData('text/task-id', String(task.id)); e.dataTransfer.effectAllowed = 'move'; }}>
      <div className="task-card-top">
        <span className={'priority priority-' + task.priority}>{priorities[task.priority]}</span>
        <div className="task-actions">
          <button title="Lancer une session focus" aria-label="Lancer une session focus" onClick={() => onFocus(task)}><Play size={13} /></button>
          <button title="Modifier" aria-label="Modifier" onClick={() => onEdit(task)}><Pencil size={13} /></button>
          <button title="Supprimer" aria-label="Supprimer" onClick={() => onDelete(task)}><Trash2 size={13} /></button>
        </div>
      </div>
      <h3><button onClick={() => setExpanded((v) => !v)}>{task.title}</button></h3>
      {task.description && <p className="task-desc">{task.description}</p>}
      <div className="task-chips">
        {task.project && <span className="project-chip"><i style={{ background: task.project.color }} />{task.project.name}</span>}
        {task.estimate_minutes && <span><Clock3 size={12} />{task.estimate_minutes} min</span>}
        {task.focus_minutes > 0 && <span><Flame size={12} />{task.focus_minutes} min de focus</span>}
      </div>
      {total > 0 && <div className="sub-progress"><div className="meter"><i style={{ width: `${(completed / total) * 100}%` }} /></div><small>{completed}/{total} étapes</small></div>}
      <div className="task-card-bottom">
        <span className={'due ' + (isLate(task) ? 'late' : '')}><CalendarClock size={13} />{displayDate(task.due_at)}</span>
        <button className="tiny-btn" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>{expanded ? 'Masquer' : 'Détails'} <ChevronDown className={expanded ? 'turn' : ''} size={13} /></button>
      </div>
      {expanded && <div className="subtasks-area">
        {task.subtasks?.map((sub) => <label className="sub-item" key={sub.id}><input type="checkbox" checked={sub.is_done} onChange={() => onSubtask('toggle', task, sub)} /><span className={sub.is_done ? 'strike' : ''}>{sub.title}</span><button onClick={() => onSubtask('delete', task, sub)} aria-label="Supprimer l’étape"><X size={12} /></button></label>)}
        <form className="sub-add" onSubmit={(e) => { e.preventDefault(); if (subTitle.trim()) { onSubtask('add', task, { title: subTitle.trim() }); setSubTitle(''); } }}>
          <input maxLength={200} placeholder="Ajouter une étape" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} /><button className="icon-btn bordered" aria-label="Ajouter l’étape"><Plus size={15} /></button>
        </form>
        <div className="segmented small">{phases.map((s) => <button key={s} className={task.status === s ? 'active' : ''} onClick={() => onStatus(task, s)}>{labels[s]}</button>)}</div>
      </div>}
    </article>
  );
}

function Focus({ task, onClose, onComplete }) {
  const [mins, setMins] = useState(25), [left, setLeft] = useState(25 * 60), [running, setRunning] = useState(false), [busy, setBusy] = useState(false), [session, setSession] = useState(null), [error, setError] = useState('');
  const deadline = useRef(null);
  useEffect(() => { if (!running) return; const tick = () => setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))); tick(); const t = setInterval(tick, 500); return () => clearInterval(t); }, [running]);
  useEffect(() => {
    if (left !== 0 || !running || !session) return;
    setRunning(false); setBusy(true);
    api.post(`/api/tasks/${task.id}/focus/${session}/finish`).then((r) => onComplete(task, r.data.credited_minutes)).catch((e) => setError(errorMessage(e))).finally(() => setBusy(false));
  }, [left, running, session, task, onComplete]);
  const start = async () => {
    if (session) { deadline.current = Date.now() + left * 1000; setRunning(true); return; }
    setBusy(true); setError('');
    try { const r = await api.post(`/api/tasks/${task.id}/focus/start`); setSession(r.data.id); deadline.current = Date.now() + left * 1000; setRunning(true); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const time = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  return (
    <Modal title="Session focus" onClose={onClose}>
      <div className="focus-center">
        <Ring value={1 - left / (mins * 60)} size={220} stroke={12}><strong>{time}</strong><small>{task.title}</small></Ring>
        <div className="segmented">{[15, 25, 45].map((v) => <button className={v === mins ? 'active' : ''} key={v} disabled={!!session} onClick={() => { setMins(v); setLeft(v * 60); }}>{v} min</button>)}</div>
        <div className="focus-controls">
          <button className="btn" disabled={!!session} onClick={() => setLeft(mins * 60)}><RotateCcw size={15} /> Réinitialiser</button>
          <button className="btn btn-primary" disabled={busy} onClick={() => { if (running) { setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))); setRunning(false); } else start(); }}>{running ? <Pause size={15} /> : <Play size={15} />} {running ? 'Pause' : 'Démarrer'}</button>
        </div>
        {error && <div className="notice error"><span>{error}</span></div>}
        <p className="fineprint">Le serveur mesure le temps depuis le démarrage : une pause à l’écran ne suspend pas la session. Crédit plafonné à 180 minutes.</p>
      </div>
    </Modal>
  );
}

function TeamModal({ workspace, onClose, onUpdated, onUpgrade }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [role, setRole] = useState('member'), [members, setMembers] = useState([]), [error, setError] = useState(null), [busy, setBusy] = useState(false);
  const refresh = () => workspace && api.get(`/api/workspaces/${workspace.id}/members`).then((r) => setMembers(r.data)).catch((e) => setError(toError(e)));
  useEffect(() => { refresh(); }, [workspace?.id]);
  const create = async (e) => { e.preventDefault(); setBusy(true); setError(null); try { await api.post('/api/workspaces', { name }); onUpdated(); onClose(); } catch (err) { setError(toError(err)); } finally { setBusy(false); } };
  const invite = async (e) => { e.preventDefault(); setBusy(true); setError(null); try { await api.post(`/api/workspaces/${workspace.id}/members`, { email, role }); setEmail(''); refresh(); } catch (err) { setError(toError(err)); } finally { setBusy(false); } };
  const canManage = ['owner', 'admin'].includes(workspace?.role);
  return (
    <Modal title={workspace ? `Équipe ${workspace.name}` : 'Créer un espace d’équipe'} onClose={onClose}>
      <ProError error={error} onUpgrade={() => { onClose(); onUpgrade(); }} />
      {!workspace ? <form onSubmit={create}>
        <p className="muted">Partagez des tâches et des projets avec d’autres membres. Fonction du plan Pro.</p>
        <label className="field"><span>Nom de l’équipe</span><input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Studio créatif" /></label>
        <div className="modal-actions"><button className="btn btn-primary" disabled={busy}>Créer l’équipe</button></div>
      </form> : <>
        <div className="member-list">{members.map((m) => <div className="member-row" key={m.id}>
          <span className="avatar">{m.name[0]}</span><div className="grow"><b>{m.name}</b><small>{m.email}</small></div>
          <span className="status">{roles[m.role] || m.role}</span>
          {canManage && m.role !== 'owner' && <button className="icon-btn" title="Retirer ce membre" aria-label={`Retirer ${m.name}`} onClick={async () => { try { await api.delete(`/api/workspaces/${workspace.id}/members/${m.id}`); refresh(); } catch (err) { setError(toError(err)); } }}><X size={14} /></button>}
        </div>)}</div>
        {canManage && <form onSubmit={invite}>
          <div className="form-grid">
            <label className="field"><span>E-mail d’un utilisateur inscrit</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="collegue@exemple.fr" /></label>
            <label className="field"><span>Permission</span><select value={role} onChange={(e) => setRole(e.target.value)}><option value="member">Membre : modifie les tâches</option><option value="viewer">Lecteur : consulte seulement</option><option value="admin">Administrateur : gère les membres</option></select></label>
          </div>
          <div className="modal-actions"><button className="btn btn-primary" disabled={busy}><UserPlus size={15} /> Ajouter le membre</button></div>
        </form>}
      </>}
    </Modal>
  );
}

function AiModal({ onClose, onAdd, readonly, onUpgrade }) {
  const [goal, setGoal] = useState(''), [context, setContext] = useState(''), [suggestions, setSuggestions] = useState([]), [busy, setBusy] = useState(false), [adding, setAdding] = useState(false), [error, setError] = useState(null);
  const plan = async (e) => { e.preventDefault(); setBusy(true); setError(null); setSuggestions([]); try { const r = await api.post('/api/ai/plan', { goal, context, count: 5 }); setSuggestions(r.data.tasks); } catch (err) { setError(toError(err)); } finally { setBusy(false); } };
  const add = async () => { setAdding(true); setError(null); try { for (const t of suggestions) await onAdd(t); onClose(); } catch (err) { setError(toError(err)); } finally { setAdding(false); } };
  return (
    <Modal title="Planifier avec l’assistant IA" onClose={onClose}>
      <p className="muted">Décrivez un objectif : l’assistant propose des tâches que vous relisez avant de les ajouter. N’y mettez pas de données confidentielles.</p>
      <ProError error={error} onUpgrade={() => { onClose(); onUpgrade(); }} />
      <form onSubmit={plan}>
        <label className="field"><span>Objectif</span><textarea required minLength={8} maxLength={1200} rows={3} placeholder="Ex. Préparer la soutenance de mon projet avant vendredi" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
        <label className="field"><span>Contexte (facultatif)</span><textarea maxLength={1000} rows={2} placeholder="Temps disponible, contraintes" value={context} onChange={(e) => setContext(e.target.value)} /></label>
        <div className="modal-actions"><button disabled={busy} className="btn btn-primary"><WandSparkles size={15} /> {busy ? 'Génération…' : 'Proposer des tâches'}</button></div>
      </form>
      {suggestions.length > 0 && <>
        <ol className="suggestion-list">{suggestions.map((t, i) => <li key={i}><b>{t.title}</b><small>{t.description}</small><span>{priorities[t.priority]}, {t.estimate_minutes} min</span></li>)}</ol>
        {!readonly ? <button className="btn btn-primary" disabled={adding} onClick={add}>{adding ? 'Ajout…' : `Ajouter les ${suggestions.length} tâches`}</button> : <p className="fineprint">Votre rôle de lecteur ne permet pas d’ajouter des tâches.</p>}
      </>}
    </Modal>
  );
}

/* ---------- Abonnement ---------- */
function Billing({ notify }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const load = () => api.get('/api/billing').then((r) => setData(r.data)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
    // Au retour de Stripe, l'adresse ne prouve rien : on relit l'état côté serveur (mis à jour par le webhook signé).
    const back = new URLSearchParams(window.location.search).get('checkout');
    if (back) window.history.replaceState(null, '', '/billing');
    if (back === 'cancel') setError('Paiement annulé. Rien n’a été facturé.');
    if (back !== 'success') return;
    notify('Paiement reçu par Stripe. Activation en cours…');
    let tries = 0;
    const t = setInterval(async () => {
      tries++;
      const r = await api.get('/api/billing').catch(() => null);
      if (r) setData(r.data);
      if (r?.data.plan === 'pro' || tries >= 10) { clearInterval(t); if (r?.data.plan === 'pro') notify('Plan Pro actif.'); }
    }, 3000);
    return () => clearInterval(t);
  }, []);
  async function go(path) {
    setBusy(true); setError('');
    try { const { data: d } = await api.post(path); window.location.assign(d.url); }
    catch (e) { setError(errorMessage(e)); setBusy(false); }
  }
  const pro = data?.plan === 'pro';
  return <>
    <div className="page-header"><div><h1>Abonnement</h1><p>Le plan gratuit couvre vos tâches personnelles. Le plan Pro ajoute l’assistant IA et les espaces d’équipe.</p></div></div>
    {error && <div className="notice error"><span>{error}</span></div>}
    {data && <div className="plan">
      <div>
        <h2><CreditCard size={18} /> {pro ? 'Plan Pro' : 'Plan gratuit'} {pro && <span className="status active">{data.on_grace_period ? 'Résilié' : 'Actif'}</span>}</h2>
        <p>{pro ? (data.ends_at ? `Accès Pro jusqu’au ${new Date(data.ends_at).toLocaleDateString('fr-FR')}.` : 'Renouvelé automatiquement chaque mois.') : 'Tâches, projets, tableau et sessions focus illimités.'}</p>
        <div className="plan-actions">
          {!pro && <button className="btn btn-primary" disabled={busy || !data.payments_enabled} onClick={() => go('/api/billing/checkout')}>Passer au plan Pro</button>}
          {data.can_manage && <button className="btn" disabled={busy || !data.payments_enabled} onClick={() => go('/api/billing/portal')}><ExternalLink size={15} /> Gérer la facturation</button>}
        </div>
        {!data.payments_enabled && <p className="fineprint">Les paiements ne sont pas encore configurés sur ce serveur.</p>}
      </div>
      <div>
        <h2>Plan Pro</h2>
        <div className="price">{euros(data.price.amount, data.price.currency)} <small>par mois</small></div>
        <ul className="checks">
          <li><Check size={15} />Assistant IA qui transforme un objectif en tâches</li>
          <li><Check size={15} />Espaces d’équipe avec rôles membre, lecteur et administrateur</li>
          <li><Check size={15} />Paiement sécurisé par Stripe, résiliable à tout moment</li>
        </ul>
        <p className="fineprint">Mode test : carte 4242 4242 4242 4242, une date future et n’importe quel code.</p>
      </div>
    </div>}
  </>;
}

/* ---------- Application ---------- */
function App() {
  const [theme, toggleTheme] = useTheme();
  const [workspaces, setWorkspaces] = useState([]), [workspaceId, setSpace] = useState(null), [teamModal, setTeamModal] = useState(false), [aiModal, setAiModal] = useState(false);
  const [user, setUser] = useState(undefined), [tasks, setTasks] = useState([]), [projects, setProjects] = useState([]), [stats, setStats] = useState(null), [loading, setLoading] = useState(true);
  const [tab, setTabState] = useState(() => (window.location.pathname.startsWith('/billing') ? 'billing' : 'dashboard'));
  const [filter, setFilter] = useState('all'), [search, setSearch] = useState(''), [editor, setEditor] = useState(null), [focus, setFocus] = useState(null);
  const [newProject, setNewProject] = useState(false), [projectName, setProjectName] = useState(''), [projectColor, setProjectColor] = useState(colors[0]);
  const [toast, setToast] = useState(null), [sidebarOpen, setSidebarOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [resetting, setResetting] = useState(() => window.location.pathname.startsWith('/reset-password'));
  const verified = !!user?.email_verified;

  const setTab = (t) => { setTabState(t); setSidebarOpen(false); if (window.location.pathname !== '/' && t !== 'billing') window.history.replaceState(null, '', '/'); };
  const notify = (text, type = 'success') => { setToast({ text, type }); window.setTimeout(() => setToast(null), 3800); };
  const fail = (e) => { notify(errorMessage(e), 'error'); if (isUpgrade(e)) setTab('billing'); };
  const load = async () => { try { const [a, b, c] = await Promise.all([api.get('/api/tasks?limit=100'), api.get('/api/projects'), api.get('/api/stats')]); setTasks(a.data.data); setProjects(b.data); setStats(c.data); } catch (e) { fail(e); } finally { setLoading(false); } };

  useEffect(() => {
    api.get('/api/me').then((r) => setUser(r.data.user)).catch(() => setUser(null));
    // Retour du lien de vérification reçu par e-mail.
    const v = new URLSearchParams(window.location.search).get('verified');
    if (v) {
      window.history.replaceState(null, '', '/');
      const msg = v === '1' ? 'Adresse e-mail confirmée. Bienvenue sur NovaTask !' : 'Ce lien de confirmation est invalide ou a expiré. Connectez-vous pour en recevoir un nouveau.';
      setAuthNotice(msg); notify(msg, v === '1' ? 'success' : 'error');
    }
  }, []);
  const refreshUser = async () => { try { const r = await api.get('/api/me'); setUser(r.data.user); return !!r.data.user.email_verified; } catch { setUser(null); return false; } };
  useEffect(() => { if (verified) api.get('/api/workspaces').then((r) => setWorkspaces(r.data)).catch(fail); }, [verified]);
  useEffect(() => { setWorkspaceId(workspaceId); setFilter('all'); setTasks([]); setProjects([]); setStats(null); if (verified) load(); }, [verified, workspaceId]);

  const chosen = workspaces.find((w) => w.id === Number(workspaceId));
  const readonly = chosen?.role === 'viewer';
  const reloadWorkspaces = () => api.get('/api/workspaces').then((r) => setWorkspaces(r.data)).catch(fail);
  const visible = useMemo(() => tasks.filter((t) => {
    if (filter === 'today' && (!t.due_at || new Date(t.due_at).toDateString() !== new Date().toDateString())) return false;
    if (filter === 'upcoming' && (!t.due_at || new Date(t.due_at) < new Date())) return false;
    if (filter.startsWith('project:') && String(t.project_id) !== filter.split(':')[1]) return false;
    return `${t.title} ${t.description || ''}`.toLowerCase().includes(search.toLowerCase());
  }), [tasks, search, filter]);

  const complete = async (task, status) => { try { await api.patch('/api/tasks/' + task.id, { status }); await load(); notify(status === 'done' ? 'Tâche terminée.' : 'Statut mis à jour.'); } catch (e) { fail(e); } };
  const save = async (data) => { try { if (editor?.id) await api.patch('/api/tasks/' + editor.id, data); else await api.post('/api/tasks', data); await load(); notify(editor?.id ? 'Tâche enregistrée.' : 'Tâche créée.'); } catch (e) { fail(e); throw e; } };
  const remove = async (task) => { if (!window.confirm(`Supprimer « ${task.title} » ?`)) return; try { await api.delete('/api/tasks/' + task.id); await load(); notify('Tâche supprimée.'); } catch (e) { fail(e); } };
  const subtask = async (action, task, sub) => { try { if (action === 'add') await api.post(`/api/tasks/${task.id}/subtasks`, sub); else if (action === 'toggle') await api.patch(`/api/tasks/${task.id}/subtasks/${sub.id}`, { is_done: !sub.is_done }); else await api.delete(`/api/tasks/${task.id}/subtasks/${sub.id}`); await load(); } catch (e) { fail(e); } };
  const addProject = async (e) => { e.preventDefault(); try { await api.post('/api/projects', { name: projectName, color: projectColor }); setProjectName(''); setNewProject(false); await load(); notify('Projet créé.'); } catch (err) { fail(err); } };
  const logout = async () => { try { await api.post('/logout'); window.history.replaceState(null, '', '/connexion'); setWorkspaceId(null); setSpace(null); setUser(null); setTasks([]); } catch (e) { fail(e); } };
  const drop = (e, status) => { e.preventDefault(); const id = e.dataTransfer.getData('text/task-id'); const t = tasks.find((x) => String(x.id) === id); if (t && t.status !== status) complete(t, status); };
  const onFocusDone = useCallback(async () => { await load(); notify('Session terminée, temps ajouté à la tâche.'); }, [workspaceId]);
  const guard = (fn) => (readonly ? () => notify('Cet espace est en lecture seule.', 'error') : fn);

  if (user === undefined) return <div className="loading-screen">Chargement…</div>;
  if (resetting && !user) return <ResetPassword theme={theme} toggle={toggleTheme} onDone={(msg) => { setAuthNotice(msg); setResetting(false); }} />;
  if (!user) {
    const path = window.location.pathname;
    // Visiteur sur « / » : le site vitrine. « Essayer gratuitement » mène à /inscription.
    if (path !== '/connexion' && path !== '/inscription' && !authNotice) return <Landing theme={theme} toggle={toggleTheme} />;
    return <Auth theme={theme} toggle={toggleTheme} notice={authNotice} initialTab={path === '/inscription' ? 'register' : 'login'} onAuth={(u) => { window.history.replaceState(null, '', '/'); setUser(u); setLoading(true); }} />;
  }
  if (!verified) return <VerifyNotice user={user} theme={theme} toggle={toggleTheme} onRefresh={refreshUser} onLogout={logout} />;

  const percentage = stats?.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const next = tasks.filter((t) => t.status !== 'done').sort((a, b) => (a.status === 'progress' ? -1 : 0) - (b.status === 'progress' ? -1 : 0) || (asDate(a.due_at) || Infinity) - (asDate(b.due_at) || Infinity))[0];
  const focusH = Math.floor((stats?.focus_minutes || 0) / 60), focusM = (stats?.focus_minutes || 0) % 60;
  const nav = [[LayoutDashboard, 'dashboard'], [ListTodo, 'tasks'], [CalendarDays, 'today'], [ChartNoAxesCombined, 'analytics']];

  const board = (
    <div className="board">{phases.map((s) => <section className="board-column" key={s} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, s)} aria-label={labels[s]}>
      <div className="board-head"><span className={'stage-dot stage-' + s} /><h3>{labels[s]}</h3><span className="board-count">{visible.filter((t) => t.status === s).length}</span>
        <button className="icon-btn" disabled={readonly} aria-label={'Ajouter une tâche ' + labels[s]} onClick={() => setEditor({ status: s })}><Plus size={15} /></button></div>
      <div className="board-tasks">
        {visible.filter((t) => t.status === s).map((t) => <TaskCard key={t.id} task={t} onEdit={guard(setEditor)} onDelete={guard(remove)} onStatus={guard(complete)} onSubtask={guard(subtask)} onFocus={guard(setFocus)} />)}
        {!visible.some((t) => t.status === s) && <button className="column-empty" disabled={readonly} onClick={() => setEditor({ status: s })}><Plus size={15} /> Ajouter une tâche</button>}
      </div>
    </section>)}</div>
  );

  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (sidebarOpen ? 'sidebar-open' : '')} aria-label="Navigation principale">
        <div className="brand"><a className="brand-home" href="/" aria-label="NovaTask, retour à l’accueil"><Logo size={28} /><div>NovaTask<small>{chosen ? 'Espace d’équipe' : 'Espace personnel'}</small></div></a>
          <button className="icon-btn mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Fermer le menu"><X size={18} /></button></div>
        <div className="workspace-switch">
          <select aria-label="Changer d’espace" value={workspaceId || ''} onChange={(e) => setSpace(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Personnel</option>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name} ({roles[w.role] || w.role})</option>)}
          </select>
          <button className="icon-btn bordered" title="Gérer l’équipe" aria-label="Gérer l’équipe" onClick={() => setTeamModal(true)}><Users size={15} /></button>
        </div>
        <nav>{nav.map(([Icon, key]) => <button key={key} className={'nav-link ' + (tab === key ? 'active' : '')} onClick={() => { setTab(key); setFilter(key === 'today' ? 'today' : 'all'); }}><Icon size={16} /><span>{titles[key]}</span>{key === 'tasks' && <span className="nav-count">{stats?.total || 0}</span>}</button>)}</nav>
        <div className="nav-caption">Plan Pro</div>
        <nav>
          <button className="nav-link" onClick={() => { setAiModal(true); setSidebarOpen(false); }}><WandSparkles size={16} /><span>Assistant IA</span></button>
          <button className="nav-link" onClick={() => { setTeamModal(true); setSidebarOpen(false); }}><Users size={16} /><span>Espaces d’équipe</span></button>
          <button className={'nav-link ' + (tab === 'billing' ? 'active' : '')} onClick={() => setTab('billing')}><CreditCard size={16} /><span>Abonnement</span></button>
        </nav>
        <div className="nav-caption between">Projets <button className="icon-btn" aria-label="Créer un projet" disabled={readonly} onClick={() => setNewProject(true)}><Plus size={14} /></button></div>
        <nav>
          {projects.map((p) => <button key={p.id} className={'nav-link ' + (filter === 'project:' + p.id ? 'active' : '')} onClick={() => { setFilter('project:' + p.id); setTab('tasks'); }}><i className="project-dot" style={{ background: p.color }} /><span>{p.name}</span><span className="nav-count">{tasks.filter((t) => t.project_id === p.id).length}</span></button>)}
          {projects.length === 0 && <span className="empty-project">Aucun projet. Créez-en un avec le bouton +.</span>}
        </nav>
        <div className="sidebar-bottom">
          <div className="mini-profile"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div></div>
          <button className="nav-link" onClick={logout}><LogOut size={16} /> Se déconnecter</button>
        </div>
      </aside>
      {sidebarOpen && <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="main">
        <header className="topbar">
          <button className="icon-btn bordered menu-trigger" onClick={() => setSidebarOpen(true)} aria-label="Ouvrir le menu"><Menu size={18} /></button>
          <span className="breadcrumbs">{titles[tab]}</span>
          <div className="top-right">
            {tab !== 'billing' && <label className="searchbox top-search"><Search size={15} /><input aria-label="Rechercher une tâche" placeholder="Rechercher une tâche" value={search} onChange={(e) => setSearch(e.target.value)} /></label>}
            <ThemeButton theme={theme} toggle={toggleTheme} />
          </div>
        </header>

        <div className="content">
          {tab === 'billing' ? <Billing notify={notify} /> : loading ? <div className="loading-screen inline">Chargement des tâches…</div> : <>
            <div className="page-header">
              <div><h1>{tab === 'dashboard' ? `Bonjour, ${user.name.split(' ')[0]}` : titles[tab]}</h1>
                <p>{tab === 'today' ? 'Les tâches dont l’échéance tombe aujourd’hui.' : tab === 'analytics' ? 'Votre avancement et votre temps de concentration.' : new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p></div>
              <div><button className="btn btn-primary" disabled={readonly} onClick={() => setEditor(true)}><Plus size={15} /> Nouvelle tâche</button></div>
            </div>

            {(tab === 'dashboard' || tab === 'analytics') && <div className="focus-band">
              <Ring value={percentage / 100}><strong>{percentage} %</strong><small>{stats?.done || 0} sur {stats?.total || 0} terminées</small></Ring>
              <div className="focus-copy">
                <h2>{next ? 'Prochaine tâche' : 'Tout est terminé'}</h2>
                {next ? <><p className="next-title">{next.title}</p><p className="muted">{labels[next.status]} · {displayDate(next.due_at)}{next.estimate_minutes ? ` · ${next.estimate_minutes} min estimées` : ''}</p>
                  <button className="btn btn-primary" disabled={readonly} onClick={() => setFocus(next)}><Play size={15} /> Lancer 25 minutes de focus</button></>
                  : <p className="muted">Ajoutez une tâche pour lancer votre prochaine session de concentration.</p>}
              </div>
              <dl className="focus-stats">
                <div><dt>En cours</dt><dd>{stats?.progress || 0}</dd></div>
                <div><dt>En retard</dt><dd className={stats?.overdue ? 'late' : ''}>{stats?.overdue || 0}</dd></div>
                <div><dt>Terminées en 7 jours</dt><dd>{stats?.completed_week || 0}</dd></div>
                <div><dt>Temps de focus</dt><dd>{focusH} h {String(focusM).padStart(2, '0')}</dd></div>
              </dl>
            </div>}

            {tab !== 'analytics' && <>
              <div className="section-title">
                <div><h2>{tab === 'today' ? 'Tâches du jour' : filter.startsWith('project:') ? `Projet ${projects.find((p) => 'project:' + p.id === filter)?.name || ''}` : 'Tableau'}</h2><p>Glissez une tâche d’une colonne à l’autre pour changer son statut.</p></div>
                <select className="compact" aria-label="Filtrer les tâches" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Toutes les tâches</option><option value="today">Aujourd’hui</option><option value="upcoming">À venir</option>{projects.map((p) => <option value={'project:' + p.id} key={p.id}>{p.name}</option>)}</select>
              </div>
              {board}
            </>}
          </>}
        </div>
      </main>

      {teamModal && <TeamModal workspace={chosen} onClose={() => setTeamModal(false)} onUpdated={reloadWorkspaces} onUpgrade={() => setTab('billing')} />}
      {aiModal && <AiModal readonly={readonly} onUpgrade={() => setTab('billing')} onClose={() => setAiModal(false)} onAdd={async (t) => { await api.post('/api/tasks', t); await load(); notify('Plan ajouté.'); }} />}
      {editor && <TaskEditor task={editor === true ? null : editor} projects={projects} onClose={() => setEditor(null)} onSave={save} />}
      {focus && <Focus task={focus} onClose={() => setFocus(null)} onComplete={onFocusDone} />}
      {newProject && <Modal title="Nouveau projet" onClose={() => setNewProject(false)}>
        <form onSubmit={addProject}>
          <label className="field"><span>Nom du projet</span><input required maxLength={100} autoFocus placeholder="Ex. Mémoire de fin d’études" value={projectName} onChange={(e) => setProjectName(e.target.value)} /></label>
          <div className="field"><span>Couleur</span><div className="color-options">{colors.map((c) => <button type="button" key={c} aria-label={'Couleur ' + c} aria-pressed={projectColor === c} className={projectColor === c ? 'selected' : ''} style={{ background: c }} onClick={() => setProjectColor(c)}>{projectColor === c && <Check size={15} />}</button>)}</div></div>
          <div className="modal-actions"><button className="btn" type="button" onClick={() => setNewProject(false)}>Annuler</button><button type="submit" className="btn btn-primary">Créer le projet</button></div>
        </form>
      </Modal>}
      {toast && <div className={'toast ' + toast.type} role="status">{toast.text}</div>}
    </div>
  );
}
export default App;
