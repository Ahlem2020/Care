import { Link, useSearchParams } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import { BLOG_POSTS, CATEGORIES } from '../data/posts';

const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ');

export function PostMeta({ post }) {
  return <div className="journal-meta">
    <strong>{post.category}</strong>
    <time dateTime={post.date}>{new Date(post.date).toLocaleDateString('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' })}</time>
    <span>{post.readTime}</span>
  </div>;
}

export function PostLink({ post, search = '', feature = false }) {
  return <Link className={feature ? 'journal-post journal-feature' : 'journal-post'} to={'/blog/' + post.slug + search}>
    <div className="journal-picture"><img src={post.image} loading={feature ? 'eager' : 'lazy'} alt="" /></div>
    <div>
      {feature && <div className="ml-label"><i /> À la une</div>}
      <PostMeta post={post} />
      <h2>{post.title}</h2>
      {feature && <p>{post.excerpt}</p>}
      <span className="ml-more">Lire l’aperçu <Icon name="arrow-right" size={17} /></span>
    </div>
  </Link>;
}

export default function Blog() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const category = CATEGORIES.includes(params.get('categorie')) ? params.get('categorie') : 'Tous';
  const term = normalize(query.trim());
  const filtered = BLOG_POSTS.filter(post =>
    (category === 'Tous' || category === post.category) &&
    normalize([post.title, post.author, post.excerpt, post.category].join(' ')).includes(term)
  );
  const feature = !term && category === 'Tous' && filtered.find(post => post.featured);
  const search = params.size ? '?' + params.toString() : '';
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return <div className="public-home edition">
    <PublicHeader />
    <main id="main-content">
      <div className="ml-wrap journal">
        <div className="journal-head">
          <div><div className="ml-label"><i /> Le journal de Med’in Africa</div><h1>Blog santé<span>.</span></h1></div>
          <label className="journal-search"><Icon name="search" size={20} />
            <input type="search" aria-label="Rechercher un article" placeholder="Rechercher un article…" value={query} onChange={e => update('q', e.target.value)} />
          </label>
        </div>
        <div className="journal-filters" role="group" aria-label="Catégories">
          {CATEGORIES.map(name => <button key={name} aria-pressed={category === name} onClick={() => update('categorie', name === 'Tous' ? '' : name)}>{name}</button>)}
        </div>
        <div role="status" className="journal-count">{filtered.length} article{filtered.length > 1 ? 's' : ''} · Aperçus de démonstration</div>
        {feature && <PostLink post={feature} feature />}
        <div className="journal-grid">
          {filtered.filter(post => post !== feature).map(post => <PostLink key={post.slug} post={post} search={search} />)}
        </div>
        {!filtered.length && <div className="journal-empty">
          <h2>Aucun article trouvé</h2>
          <p>Essayez un autre mot ou changez de catégorie.</p>
          <button className="ml-button" onClick={() => setParams({}, { replace: true })}>Afficher tous les articles</button>
        </div>}
      </div>
      <section className="edition-banner"><div className="ml-wrap">
        <h2>Une idée pour le journal ?</h2>
        <a className="ml-button" href="mailto:blog@medinafrica.org">Proposer un article <Icon name="arrow-right" size={17} /></a>
      </div></section>
    </main>
    <PublicFooter />
  </div>;
}
