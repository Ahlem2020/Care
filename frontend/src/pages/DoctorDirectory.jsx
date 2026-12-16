import { useSearchParams, Link } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import { useDirectory, Portrait, DoctorFacts } from './DirectoryParts';
import { DEMO_DOCTORS } from '../data/doctors';
import cover from '../assets/medecin.webp';

const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const fields = [
  ['specialty', 'Spécialité', 'specialties'],
  ['country', 'Pays', 'country'],
  ['language', 'Langue', 'languages'],
];

export default function DoctorDirectory() {
  const [params, setParams] = useSearchParams();
  const { rows, loading } = useDirectory();
  const query = params.get('q') || '';
  const examples = params.get('examples') === '1' || params.get('available') === '1';
  const available = params.get('available') === '1';
  const pool = examples ? DEMO_DOCTORS : rows || [];
  const filtered = pool.filter(d => {
    const text = normalize([d.name, d.city, d.country, ...d.specialties, ...d.languages].join(' '));
    return (!params.has('slots') || d.next) && (!available || d.availableNow) && normalize(query.trim()).split(/\s+/).every(term => text.includes(term))
      && fields.every(([key, , prop]) => !params.get(key) || [d[prop]].flat().includes(params.get(key)));
  });
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  const size = ['2','4','8','12'].includes(params.get('size')) ? Number(params.get('size')) : 4;
  const total = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(total, Math.max(1, Math.floor(Number(params.get('page'))) || 1));
  function turn(number) {
    update('page', String(number));
    document.getElementById('find-count')?.focus();
  }
  const clear = () => setParams(examples ? { examples: '1' } : {}, { replace: true });
  const active = params.has('slots') || available || query || fields.some(([key]) => params.get(key));
  return <div className="public-home find">
    <PublicHeader />
    <main id="main-content">
      <section className="find-hero">
        <div className="ml-wrap">
          <div>
            <h1>Trouver un médecin</h1>
            <p>Choisissez un profil pour écrire au médecin ou lui demander de vous suivre.</p>
            <label className="find-search"><Icon name="search" />
              <input type="search" aria-label="Rechercher un médecin" placeholder="Nom, spécialité, ville…" value={query} onChange={e => update('q', e.target.value)} />
            </label>
          </div>
          <img src={cover} alt="" />
        </div>
      </section>
      <section className="ml-wrap find-results" aria-label="Résultats de recherche">
        <div className="find-tools">
          {fields.map(([key, label, prop]) => {
            const options = [...new Set(pool.flatMap(d => d[prop]).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'fr'));
            const value = params.get(key) || '';
            return <label key={key}>{label}
              <select value={value} onChange={e => update(key, e.target.value)}>
                <option value="">{key === 'country' ? 'Tous les pays' : key === 'language' ? 'Toutes les langues' : 'Toutes les spécialités'}</option>
                {value && !options.includes(value) && <option>{value}</option>}
                {options.map(option => <option key={option}>{option}</option>)}
              </select>
            </label>;
          })}
          <button disabled={!active} onClick={clear}><Icon name="rotate-ccw" size={16} />Réinitialiser</button>
        </div>
        {!examples && <label className="find-available">
          <input type="checkbox" checked={params.has('slots')} onChange={e => update('slots', e.target.checked ? '1' : '')} />
          Avec des créneaux disponibles
        </label>}
        {examples && <label className="find-available">
          <input type="checkbox" checked={available} onChange={e => {
            const next = new URLSearchParams(params);
            next.set('examples', '1');
            next.delete('page');
            if (e.target.checked) next.set('available','1');
            else next.delete('available');
            setParams(next, { replace:true });
          }} /> Disponibles maintenant (simulation)
        </label>}
        <div className="find-head">
          <h2 role="status" id="find-count" tabIndex={-1}>{!rows && !examples ? 'Annuaire' : filtered.length + (filtered.length > 1 ? ' profils' : ' profil')}</h2>
          <Link to={examples ? '/medecins' : '/medecins?examples=1'}>{examples ? 'Revenir aux médecins joignables' : 'Voir les profils illustratifs'}</Link>
        </div>
        {examples && <p className="find-notice">Ces exemples de la carte ne reçoivent pas de messages.</p>}
        {!rows && !examples ? loading : filtered.length ? <div className="find-grid">
          {filtered.slice((page-1)*size, page*size).map(d => <article key={d.slug} className="find-card">
            <div className="find-id"><Portrait doctor={d} size={76} />
              <div><h3>{d.name}</h3><p>{d.specialties.join(' · ') || 'Médecin'}</p></div>
            </div>
            <DoctorFacts doctor={{...d, preview: examples}} />
            {d.demo && <small>Compte de démonstration</small>}
            <Link className="ml-button" state={{ directorySearch: params.toString() }} to={'/medecin/' + d.slug}>
              {examples ? 'Voir le profil' : 'Profil et contact'} <Icon name="arrow-right" size={18} />
            </Link>
          </article>)}
        </div> : <div className="find-state">
          <h3>Aucun médecin {active ? 'ne correspond à votre recherche' : 'disponible pour le moment'}.</h3>
          {active && <button onClick={clear}>Effacer les filtres</button>}
        </div>}
        {filtered.length > 0 && <nav className="find-pages" aria-label="Pagination de l’annuaire">
          <label>Par page <select value={size} onChange={e => update('size', e.target.value)}>
            {[2,4,8,12].map(n => <option key={n}>{n}</option>)}
          </select></label>
          <button aria-label="Page précédente" disabled={page === 1} onClick={() => turn(page-1)}><Icon name="chevron-left" /></button>
          <span aria-live="polite">Page {page} sur {total}</span>
          <button aria-label="Page suivante" disabled={page === total} onClick={() => turn(page+1)}><Icon name="chevron-right" /></button>
        </nav>}
      </section>
    </main>
    <PublicFooter />
  </div>;
}
