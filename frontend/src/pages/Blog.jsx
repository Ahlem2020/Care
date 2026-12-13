import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, Card, CardBody, CardHeader, SectionHeader, Button, Avatar } from '../components/ui';

const BLOG_POSTS = [
  {
    slug: 'lancement-pilote-senegal-cote-ivoire',
    title: 'Lancement du pilote Med\'in Africa au Sénégal et en Côte d\'Ivoire',
    excerpt: 'Après 18 mois de développement, la plateforme de téléconsultation gratuite ouvre ses portes aux premiers patients et médecins bénévoles dans deux pays pilotes.',
    author: 'Dr. Aminata Sow',
    role: 'Directrice médicale',
    date: '2026-12-01',
    category: 'Lancement',
    readTime: '5 min',
    image: null,
    featured: true,
  },
  {
    slug: 'comment-fonctionne-ia-medgemma',
    title: 'Comment fonctionne l\'IA MedGemma 2 dans votre consultation',
    excerpt: 'Découvrez les 8 cas d\'usage de l\'IA médicale qui assiste (mais ne remplace jamais) votre médecin : triage, résumé, aide à la décision, et plus.',
    author: 'Dr. Karim Diallo',
    role: 'Responsable IA',
    date: '2026-11-28',
    category: 'IA & Santé',
    readTime: '7 min',
    image: null,
    featured: false,
  },
  {
    slug: 'verification-medicaments-mode-emploi',
    title: 'Vérifier un médicament : mode d\'emploi complet',
    excerpt: 'Scan du code à gratter, saisie du DataMatrix ou numéro de lot : tout comprendre sur les 3 résultats possibles et comment signaler un médicament suspect.',
    author: 'Dr. Fatoumata Keita',
    role: 'Pharmacienne, vérificatrice pays',
    date: '2026-11-20',
    category: 'Sécurité',
    readTime: '6 min',
    image: null,
    featured: false,
  },
  {
    slug: 'teleconsultation-3g-mode-emploi',
    title: 'Téléconsultation en 3G : nos astuces pour une connexion stable',
    excerpt: 'Audio seul à 64 kbit/s, bascule automatique, mode hors ligne : comment Med\'in Africa s\'adapte aux réalités de la connexion mobile en Afrique.',
    author: 'Équipe technique',
    role: 'Ingénierie',
    date: '2026-11-15',
    category: 'Guide pratique',
    readTime: '4 min',
    image: null,
    featured: false,
  },
  {
    slug: 'charte-ethique-medecin-benevole',
    title: 'La charte éthique du médecin bénévole Med\'in Africa',
    excerpt: 'Gratuité, confidentialité, responsabilité clinique, formation continue : les 10 engagements que chaque médecin signe avant de rejoindre la plateforme.',
    author: 'Comité éthique',
    role: 'Gouvernance',
    date: '2026-11-10',
    category: 'Éthique',
    readTime: '8 min',
    image: null,
    featured: false,
  },
  {
    slug: 'donnees-sante-souveraines-afrique',
    title: 'Données de santé souveraines : pourquoi l\'hébergement local change tout',
    excerpt: 'Base santé hébergée dans le pays, chiffrement champ par champ, audit immuable : comment Med\'in Africa protège la souveraineté des données africaines.',
    author: 'Équipe sécurité',
    role: 'Sécurité & Conformité',
    date: '2026-11-05',
    category: 'Sécurité',
    readTime: '6 min',
    image: null,
    featured: false,
  },
  {
    slug: 'premiers-retours-patients-pilote',
    title: 'Premiers retours patients : « J\'ai consulté un spécialiste sans quitter mon village »',
    excerpt: 'Témoignages de patients du pilote : accès aux spécialistes, gain de temps, coût zéro, qualité de l\'écoute. L\'impact humain derrière les chiffres.',
    author: 'Équipe impact',
    role: 'Suivi & Évaluation',
    date: '2026-10-28',
    category: 'Témoignages',
    readTime: '5 min',
    image: null,
    featured: false,
  },
  {
    slug: 'rejoindre-reseau-medecins-benevoles',
    title: 'Comment rejoindre le réseau de médecins bénévoles Med\'in Africa',
    excerpt: 'Inscription en 4 étapes, visio d\'entretien, badge vérifié, agenda flexible : le guide complet pour les médecins qui veulent donner de leur temps.',
    author: 'Dr. Salma Ben Ali',
    role: 'Médecin vérifiée, Tunis',
    date: '2026-10-20',
    category: 'Guide pratique',
    readTime: '7 min',
    image: null,
    featured: false,
  },
];

const CATEGORIES = [
  'Tous',
  'Lancement',
  'IA & Santé',
  'Sécurité',
  'Éthique',
  'Guide pratique',
  'Témoignages',
];

export default function Blog() {
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [search, setSearch] = useState('');

  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesCategory = selectedCategory === 'Tous' || post.category === selectedCategory;
    const matchesSearch = !search ||
      post.title.toLowerCase().includes(search.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(search.toLowerCase()) ||
      post.author.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredPost = filteredPosts.find(p => p.featured);
  const regularPosts = filteredPosts.filter(p => !p.featured);

  return (
    <div className="blog">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/" className="back-link">
            <Icon name="chevron-left" size={20} />
            Accueil
          </Link>
          <h1>Blog santé</h1>
          <p className="page-subtitle">
            Prévention, alertes, actualités, guides pratiques — Articles validés par le comité médical.
            Auteur médecin affiché sur chaque article.
          </p>
        </div>
      </header>

      <main id="main-content" className="container">
        {/* Search & Filter */}
        <section className="blog-filters card" style={{ marginBottom: 'var(--spacing-8)' }}>
          <CardBody>
            <div className="filters-row">
              <div className="search-wrapper" style={{ flex: 1, maxWidth: '400px' }}>
                <label htmlFor="blog-search" className="field-label">Rechercher</label>
                <div className="search-bar">
                  <Icon name="search" size={20} className="search-icon" />
                  <input
                    id="blog-search"
                    type="search"
                    placeholder="Rechercher un article…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="category-filter">
                <label htmlFor="blog-category" className="field-label">Catégorie</label>
                <select
                  id="blog-category"
                  className="field-input"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  style={{ minWidth: '200px' }}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </CardBody>
        </section>

        {/* Featured Post */}
        {featuredPost && (
          <article className="card blog-post featured" style={{ marginBottom: 'var(--spacing-8)' }}>
            <CardBody>
              <div className="featured-grid">
                <div className="featured-content">
                  <div className="post-meta">
                    <span className="post-category">{featuredPost.category}</span>
                    <span className="post-date">{new Date(featuredPost.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                    <span className="post-read-time"><Icon name="clock" size={14} /> {featuredPost.readTime}</span>
                  </div>
                  <h2>{featuredPost.title}</h2>
                  <p className="post-excerpt">{featuredPost.excerpt}</p>
                  <div className="post-author">
                    <Avatar name={featuredPost.author} size={40} />
                    <div>
                      <strong>{featuredPost.author}</strong>
                      <span>{featuredPost.role}</span>
                    </div>
                  </div>
                  <Link to={`/blog/${featuredPost.slug}`} className="btn btn-primary" style={{ marginTop: 'var(--spacing-4)' }}>
                    Lire l'article
                    <Icon name="chevron-right" size={16} />
                  </Link>
                </div>
              </div>
            </CardBody>
          </article>
        )}

        {/* Regular Posts */}
        <section aria-labelledby="posts-title">
          <SectionHeader id="posts-title" title={selectedCategory === 'Tous' ? 'Tous les articles' : `Catégorie : ${selectedCategory}`} subtitle={`${filteredPosts.length} article${filteredPosts.length > 1 ? 's' : ''} trouvé${filteredPosts.length > 1 ? 's' : ''}`} />
          {regularPosts.length > 0 ? (
            <div className="blog-grid">
              {regularPosts.map((post) => (
                <article key={post.slug} className="card blog-post">
                  <CardBody>
                    <div className="post-meta">
                      <span className="post-category">{post.category}</span>
                      <span className="post-date">{new Date(post.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                      <span className="post-read-time"><Icon name="clock" size={14} /> {post.readTime}</span>
                    </div>
                    <h3>
                      <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p className="post-excerpt">{post.excerpt}</p>
                    <div className="post-author">
                      <Avatar name={post.author} size={36} />
                      <div>
                        <strong>{post.author}</strong>
                        <span>{post.role}</span>
                      </div>
                    </div>
                    <Link to={`/blog/${post.slug}`} className="btn btn-ghost" style={{ marginTop: 'var(--spacing-3)', width: '100%' }}>
                      Lire la suite
                      <Icon name="chevron-right" size={16} />
                    </Link>
                  </CardBody>
                </article>
              ))}
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: 'var(--spacing-12) var(--spacing-6)' }}>
              <Icon name="search" size={48} style={{ color: 'var(--color-ink-muted)', marginBottom: 'var(--spacing-4)' }} />
              <h3>Aucun article trouvé</h3>
              <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-4)' }}>
                Essayez de modifier votre recherche ou vos filtres.
              </p>
              <Button variant="secondary" onClick={() => { setSearch(''); setSelectedCategory('Tous'); }}>
                <Icon name="rotate-ccw" size={16} />
                Réinitialiser
              </Button>
            </div>
          )}
        </section>

        {/* Newsletter Signup */}
        <section className="card newsletter-signup" style={{ marginTop: 'var(--spacing-12)', textAlign: 'center' }}>
          <CardBody>
            <h3>Recevez nos articles par email</h3>
            <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-4)' }}>
              Newsletter trimestrielle : nouveaux articles, alertes santé, impact de la plateforme. Pas de spam, désinscription 1 clic.
            </p>
            <form className="newsletter-form" style={{ display: 'flex', gap: 'var(--spacing-2)', maxWidth: '400px', margin: '0 auto' }}>
              <input
                type="email"
                placeholder="votre@email.com"
                className="field-input"
                style={{ flex: 1 }}
                required
              />
              <Button variant="primary" type="submit">
                S'inscrire
                <Icon name="chevron-right" size={16} />
              </Button>
            </form>
          </CardBody>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p><Link to="/">Accueil</Link> · <Link to="/impact">Impact</Link> · <Link to="/don">Soutenir</Link> · <a href="mailto:blog@medinafrica.org">Proposer un article</a></p>
        </div>
      </footer>
    </div>
  );
}