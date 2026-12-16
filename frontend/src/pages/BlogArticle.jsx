import { Link, useLocation, useParams } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import { BLOG_POSTS } from '../data/posts';
import { PostLink, PostMeta } from './Blog';

export default function BlogArticle() {
  const { slug } = useParams();
  const { search } = useLocation();
  const post = BLOG_POSTS.find(item => item.slug === slug);
  const related = BLOG_POSTS.filter(item => item !== post)
    .sort((a, b) => Number(b.category === post?.category) - Number(a.category === post?.category))
    .slice(0, 3);
  return <div className="public-home edition">
    <PublicHeader />
    <main id="main-content" className="ml-wrap journal">
      <Link className="journal-back" to={'/blog' + search}><Icon name="chevron-left" size={18} /> Retour au blog</Link>
      {post ? <>
        <article className="journal-article edition-split">
          <div>
            <PostMeta post={post} />
            <h1>{post.title}</h1>
            <p>{post.excerpt}</p>
            <strong>{post.author}</strong> · {post.role}
            <small>Aperçu de démonstration. Le texte intégral est en attente de validation éditoriale.</small>
          </div>
          <img src={post.image} alt="" />
        </article>
        <h2>À lire aussi</h2>
        <div className="journal-grid">
          {related.map(item => <PostLink post={item} search={search} key={item.slug} />)}
        </div>
      </> : <div className="journal-empty"><h1>Article introuvable</h1><Link className="ml-more" to="/blog">Voir tous les articles</Link></div>}
    </main>
    <PublicFooter />
  </div>;
}
