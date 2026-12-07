import React from 'react';
import { ListTodo, Timer, ChartNoAxesCombined, FolderKanban, Users, WandSparkles, ShieldCheck, MailCheck, CreditCard, Moon, Sun, Check, UserRound, Rocket } from 'lucide-react';
import Logo from './Logo';
import './landing.css';

// Site vitrine de NovaTask, affiché sur « / » aux visiteurs non connectés.
// « Essayer gratuitement » ouvre l'inscription (/inscription), « Se connecter » la connexion (/connexion).
const SIGNUP = '/inscription';
const LOGIN = '/connexion';

function Orbits() {
  return (
    <svg className="lp-orbits" viewBox="0 0 760 760" aria-hidden="true">
      {[120, 210, 300, 375].map((r) => <circle key={r} cx="380" cy="380" r={r} />)}
    </svg>
  );
}

function FocusMock() {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="lp-mock" role="img" aria-label="Aperçu de NovaTask : une session focus en cours et la liste des tâches du jour">
      <div className="lp-mock-head"><b>Aujourd’hui</b><span className="lp-pill"><i />Focus en cours</span></div>
      <div className="lp-focus">
        <svg className="lp-ring" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
          <circle className="track" cx="42" cy="42" r={r} />
          <circle className="val" cx="42" cy="42" r={r} strokeDasharray={`${c * 0.62} ${c}`} transform="rotate(-90 42 42)" />
        </svg>
        <div><strong>15:24</strong><small>Rédiger le rapport de stage</small></div>
      </div>
      <ul className="lp-tasks">
        <li className="done"><span className="lp-check on"><Check size={12} /></span><span>Relire les notes du cours</span></li>
        <li><span className="lp-check" /><span>Rédiger le rapport de stage</span><em className="lp-tag hot">Urgent</em></li>
        <li><span className="lp-check" /><span>Préparer la soutenance</span><em className="lp-tag">Projet</em></li>
      </ul>
    </div>
  );
}

const features = [
  { icon: ListTodo, title: 'Tâches et sous-tâches', text: 'Priorité, échéance, estimation et statut. Découpez une grosse tâche en étapes que vous cochez une à une.' },
  { icon: Timer, title: 'Sessions focus', text: 'Lancez un minuteur sur une tâche. Le temps passé est mesuré par le serveur, pas déclaré à la main.' },
  { icon: FolderKanban, title: 'Projets en couleur', text: 'Rangez vos tâches par projet et retrouvez-les en un clic grâce aux filtres et à la recherche.' },
  { icon: ChartNoAxesCombined, title: 'Progression de la semaine', text: 'Tâches terminées, retards et minutes de concentration : vous voyez où passe votre temps.' },
  { icon: Users, title: 'Espaces d’équipe', text: 'Invitez vos collègues avec un rôle (admin, membre, lecteur) et travaillez sur les mêmes tâches. Plan Pro.', wide: true },
  { icon: WandSparkles, title: 'Assistant IA', text: 'Décrivez un objectif, l’assistant propose une liste de tâches prête à ajouter. Plan Pro.' },
];

export default function Landing({ theme, toggle }) {
  const dark = theme === 'dark';
  return (
    <div className="lp lp-nova">
      <header className="lp-nav">
        <div className="lp-wrap">
          <a className="lp-brand" href="/" aria-label="NovaTask, accueil"><Logo size={30} />NovaTask</a>
          <nav className="lp-links" aria-label="Sections">
            <a href="#fonctionnement">Fonctionnement</a>
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#tarifs">Tarifs</a>
          </nav>
          <div className="lp-nav-end">
            <button type="button" className="icon-btn" onClick={toggle} aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <a className="lp-btn lp-btn-ghost lp-login" href={LOGIN}>Se connecter</a>
            <a className="lp-btn lp-btn-brand" href={SIGNUP}>Essayer gratuitement</a>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-wrap">
            <div className="lp-hero-card">
              <Orbits />
              <div>
                <h1>Une tâche à la fois, jusqu’au bout.</h1>
                <p className="lp-lead">NovaTask réunit vos tâches, vos projets et un minuteur de concentration. Vous savez quoi faire maintenant, et combien de temps vous y avez vraiment passé.</p>
                <div className="lp-cta">
                  <a className="lp-btn lp-btn-vivid" href={SIGNUP}><Rocket size={18} />Essayer gratuitement</a>
                  <a className="lp-btn lp-btn-line" href={LOGIN}>J’ai déjà un compte</a>
                </div>
                <p className="lp-hero-note">Gratuit pour vos tâches personnelles. Aucune carte bancaire demandée.</p>
              </div>
              <div className="lp-hero-visual"><FocusMock /></div>
            </div>
          </div>
        </section>

        <section className="lp-section" id="fonctionnement">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <h2>Votre journée en quatre gestes</h2>
              <p>Pas de méthode compliquée à apprendre : NovaTask suit la façon dont vous travaillez déjà.</p>
            </div>
            <ol className="lp-steps">
              <li><h3>Notez</h3><p>Ajoutez vos tâches avec une priorité, une échéance et le temps que vous pensez y passer.</p></li>
              <li><h3>Choisissez</h3><p>Le tableau de bord met en avant l’urgent et ce qui est en retard.</p></li>
              <li><h3>Concentrez-vous</h3><p>Lancez une session focus sur une seule tâche, sans distraction.</p></li>
              <li><h3>Terminez</h3><p>Cochez, et regardez votre progression de la semaine avancer.</p></li>
            </ol>
          </div>
        </section>

        <section className="lp-section" id="fonctionnalites">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <h2>Tout ce qu’il faut, rien de plus</h2>
              <p>Un outil simple pour vous seul, qui grandit avec votre équipe quand vous en avez besoin.</p>
            </div>
            <div className="lp-features">
              {features.map(({ icon: Icon, title, text, wide }) => (
                <article key={title} className={'lp-feature' + (wide ? ' wide' : '')}>
                  <div className="lp-feature-icon"><Icon size={22} aria-hidden="true" /></div>
                  <h3>{title}</h3><p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section">
          <div className="lp-wrap">
            <div className="lp-section-head"><h2>Pour qui ?</h2></div>
            <div className="lp-bands">
              <div className="lp-band"><span className="lp-band-icon"><UserRound size={22} aria-hidden="true" /></span><b>Étudiants</b><p>Partiels, projets de groupe et rapports : chaque échéance a sa place.</p></div>
              <div className="lp-band accent"><span className="lp-band-icon"><Timer size={22} aria-hidden="true" /></span><b>Indépendants</b><p>Le temps de concentration par tâche vous aide à estimer vos prochains devis.</p></div>
              <div className="lp-band"><span className="lp-band-icon"><Users size={22} aria-hidden="true" /></span><b>Petites équipes</b><p>Un espace partagé, des rôles clairs et les tâches de chacun au même endroit.</p></div>
            </div>
          </div>
        </section>

        <section className="lp-section">
          <div className="lp-wrap">
            <div className="lp-trust">
              <div><h3><ShieldCheck size={20} aria-hidden="true" />Compte protégé</h3><p>Mot de passe chiffré, connexion limitée contre les essais en série.</p></div>
              <div><h3><MailCheck size={20} aria-hidden="true" />E-mail vérifié</h3><p>Confirmation de l’adresse et réinitialisation du mot de passe par e-mail.</p></div>
              <div><h3><CreditCard size={20} aria-hidden="true" />Paiement Stripe</h3><p>Vos coordonnées bancaires ne passent jamais par nos serveurs.</p></div>
              <div><h3><Moon size={20} aria-hidden="true" />Clair ou sombre</h3><p>Sur ordinateur comme sur téléphone, de jour comme de nuit.</p></div>
            </div>
          </div>
        </section>

        <section className="lp-section" id="tarifs">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <h2>Commencez gratuitement</h2>
              <p>Passez au plan Pro seulement quand vous travaillez en équipe ou voulez l’assistant IA.</p>
            </div>
            <div className="lp-pricing">
              <article className="lp-plan">
                <h3>Gratuit</h3>
                <div className="lp-price">0 €</div>
                <p>Pour organiser votre travail personnel.</p>
                <ul>
                  {['Tâches, sous-tâches et projets', 'Sessions focus et temps mesuré', 'Statistiques de la semaine', 'Mode clair et sombre'].map((t) => <li key={t}><Check size={18} aria-hidden="true" />{t}</li>)}
                </ul>
                <a className="lp-btn lp-btn-ghost" href={SIGNUP}>Créer mon compte</a>
              </article>
              <article className="lp-plan featured">
                <div className="lp-plan-head"><h3>Pro</h3><span className="lp-pill">Équipes</span></div>
                <div className="lp-price">9 € <small>par mois</small></div>
                <p>Pour travailler à plusieurs et planifier plus vite.</p>
                <ul>
                  {['Tout le plan Gratuit', 'Espaces d’équipe et invitations', 'Rôles admin, membre et lecteur', 'Assistant IA de planification', 'Résiliable à tout moment'].map((t) => <li key={t}><Check size={18} aria-hidden="true" />{t}</li>)}
                </ul>
                <a className="lp-btn lp-btn-vivid" href={SIGNUP}>Essayer gratuitement</a>
              </article>
            </div>
            <p className="lp-pricing-note">Le passage au plan Pro se fait depuis votre compte, par paiement sécurisé Stripe.</p>
          </div>
        </section>

        <div className="lp-wrap">
          <section className="lp-final">
            <div><h2>Prêt à finir ce que vous commencez ?</h2><p>Créez votre compte en une minute.</p></div>
            <a className="lp-btn lp-btn-light" href={SIGNUP}>Essayer gratuitement</a>
          </section>
        </div>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div><a className="lp-brand" href="/"><Logo size={28} />NovaTask</a><p>Tâches, projets et sessions de concentration, pour vous ou votre équipe.</p></div>
          <div><h4>Produit</h4><ul><li><a href="#fonctionnement">Fonctionnement</a></li><li><a href="#fonctionnalites">Fonctionnalités</a></li><li><a href="#tarifs">Tarifs</a></li></ul></div>
          <div><h4>Compte</h4><ul><li><a href={SIGNUP}>Créer un compte</a></li><li><a href={LOGIN}>Se connecter</a></li></ul></div>
          <div className="lp-copy">© {new Date().getFullYear()} NovaTask</div>
        </div>
      </footer>
    </div>
  );
}
