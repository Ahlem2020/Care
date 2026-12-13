import { Link, useParams } from 'react-router-dom';
import { Icon, Card, CardBody, Avatar } from '../components/ui';
import { BLOG_POSTS } from '../data/posts';

export default function BlogArticle() {
  const { slug } = useParams();
  const post = BLOG_POSTS.find(p => p.slug === slug);

  return (
    <div className="blog blog-article">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/blog" className="back-link">
            <Icon name="chevron-left" size={20} />
            Blog
          </Link>
          <h1>{post ? post.title : 'Article introuvable'}</h1>
        </div>
      </header>

      <main id="main-content" className="container">
        {post ? (
          <article className="card" style={{ maxWidth: '720px', margin: '0 auto' }}>
            <CardBody>
              <div className="post-meta">
                <span className="post-category">{post.category}</span>
                <span className="post-date">{new Date(post.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                <span className="post-read-time"><Icon name="clock" size={14} /> {post.readTime}</span>
              </div>
              <p className="post-excerpt" style={{ fontSize: '1.15rem', lineHeight: 1.7, marginBottom: 'var(--spacing-6)' }}>
                {post.excerpt}
              </p>
              <div className="post-author">
                <Avatar name={post.author} size={44} />
                <div>
                  <strong>{post.author}</strong>
                  <span>{post.role}</span>
                </div>
              </div>
              <p className="article-note" style={{ marginTop: 'var(--spacing-6)', padding: 'var(--spacing-4)', background: 'var(--color-accent-soft)', borderRadius: 'var(--radius-sm)', color: 'var(--color-ink-soft)', fontSize: 14 }}>
                <Icon name="info" size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
                L'article complet est en cours de validation par le comité médical et sera publié ici.
              </p>
              <Link to="/blog" className="btn btn-ghost" style={{ marginTop: 'var(--spacing-4)' }}>
                <Icon name="chevron-left" size={16} />
                Retour au blog
              </Link>
            </CardBody>
          </article>
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: 'var(--spacing-12) var(--spacing-6)' }}>
            <Icon name="file-text" size={48} style={{ color: 'var(--color-ink-muted)', marginBottom: 'var(--spacing-4)' }} />
            <h3>Cet article n'existe pas</h3>
            <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-4)' }}>
              Le lien est peut-être périmé, ou l'article a été retiré.
            </p>
            <Link to="/blog" className="btn btn-primary">Voir tous les articles</Link>
          </div>
        )}
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p><Link to="/">Accueil</Link> · <Link to="/blog">Blog</Link> · <Link to="/impact">Impact</Link></p>
        </div>
      </footer>
    </div>
  );
}
