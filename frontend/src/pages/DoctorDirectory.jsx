import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, Button, SearchBar, Card, CardBody, Avatar, StatusChip, SectionHeader } from '../components/ui';

// Mock doctor data - in production this comes from API
import { DEMO_DOCTORS } from '../data/doctors';
import './Directory.css';

const SPECIALTIES = [
  'Médecine générale', 'Cardiologie', 'Pédiatrie', 'Gynécologie-Obstétrique',
  'Dermatologie', 'Neurologie', 'Psychiatrie', 'Ophtalmologie',
  'ORL', 'Pneumologie', 'Gastro-entérologie', 'Néphrologie',
  'Endocrinologie', 'Rhumatologie', 'Maladies infectieuses', 'Médecine tropicale',
];

const COUNTRIES = [
  'Sénégal', 'Côte d\'Ivoire', 'Mali', 'Burkina Faso', 'Niger',
  'Togo', 'Bénin', 'Guinée', 'Cameroun', 'RDC', 'Congo',
  'Gabon', 'Tchad', 'Centrafrique', 'Maroc', 'Tunisie', 'Algérie',
];

const LANGUAGES = [
  'Français', 'Anglais', 'Arabe', 'Wolof', 'Bambara', 'Dioula',
  'Peul', 'Haoussa', 'Lingala', 'Swahili', 'Espagnol', 'Portugais',
];

export default function DoctorDirectory() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const setSearch = value => setFilter('q', value);
  const specialtyFilter = params.get('specialty') || '';
  const countryFilter = params.get('country') || '';
  const languageFilter = params.get('language') || '';
  const availableOnly = params.get('available') === '1';
  const setSpecialtyFilter = value => setFilter('specialty', value);
  const setCountryFilter = value => setFilter('country', value);
  const setLanguageFilter = value => setFilter('language', value);
  const setAvailableOnly = value => setFilter('available', value ? '1' : '');
  const [showFilters, setShowFilters] = useState(false);

  const filteredDoctors = useMemo(() => {
    return DEMO_DOCTORS.filter((doctor) => {
      const matchesSearch = !search ||
        doctor.name.toLowerCase().includes(search.toLowerCase()) ||
        doctor.specialties.some(s => s.toLowerCase().includes(search.toLowerCase())) ||
        doctor.city.toLowerCase().includes(search.toLowerCase());

      const matchesSpecialty = !specialtyFilter || doctor.specialties.includes(specialtyFilter);
      const matchesCountry = !countryFilter || doctor.country === countryFilter;
      const matchesLanguage = !languageFilter || doctor.languages.includes(languageFilter);
      const matchesAvailable = !availableOnly || doctor.availableNow;

      return matchesSearch && matchesSpecialty && matchesCountry && matchesLanguage && matchesAvailable;
    });
  }, [search, specialtyFilter, countryFilter, languageFilter, availableOnly]);

  const clearFilters = () => setParams({});

  const hasActiveFilters = specialtyFilter || countryFilter || languageFilter || availableOnly;

  return (
    <div className="doctor-directory public-home">
      <PublicHeader />

      <header className="page-header no-print">
        <div className="container">
          <div className="page-header-content">
            <div>
              <Link to="/" className="directory-home">← Accueil</Link>
              <h1>Trouver un médecin</h1>
              <p className="page-subtitle">
                Annuaire de démonstration · Recherche par spécialité, langue et pays
              </p>
            </div>
            <Button variant="secondary" onClick={() => setShowFilters(!showFilters)} className="filter-toggle" aria-expanded={showFilters} aria-controls="directory-filters">
              <Icon name="filter" size={18} />
              Filtres {hasActiveFilters && <span className="filter-badge">{[specialtyFilter, countryFilter, languageFilter, availableOnly].filter(Boolean).length}</span>}
            </Button>
          </div>

          {/* Search Bar */}
          <div className="search-section">
            <SearchBar
              placeholder="Rechercher par nom, spécialité, ville…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div id="directory-filters" className="filters-panel" role="region" aria-label="Filtres de recherche">
              <div className="filters-grid">
                <div className="filter-group">
                  <label htmlFor="specialty-filter" className="field-label">Spécialité</label>
                  <select
                    id="specialty-filter"
                    className="field-input"
                    value={specialtyFilter}
                    onChange={(e) => setSpecialtyFilter(e.target.value)}
                  >
                    <option value="">Toutes les spécialités</option>
                    {SPECIALTIES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="country-filter" className="field-label">Pays</label>
                  <select
                    id="country-filter"
                    className="field-input"
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                  >
                    <option value="">Tous les pays</option>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="language-filter" className="field-label">Langue</label>
                  <select
                    id="language-filter"
                    className="field-input"
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                  >
                    <option value="">Toutes les langues</option>
                    {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                <div className="filter-group">
                  <label className="field-label">Disponibilité</label>
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      id="available-filter"
                      className="checkbox-input"
                      checked={availableOnly}
                      onChange={(e) => setAvailableOnly(e.target.checked)}
                    />
                    <label htmlFor="available-filter" className="checkbox-label">
                      Disponible maintenant seulement
                    </label>
                  </div>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="filters-actions">
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <Icon name="rotate-ccw" size={14} />
                    Effacer les filtres
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <main id="main-content" className="container">
        {/* Results Count */}
        <div className="results-header">
          <p className="results-count">
            {filteredDoctors.length} résultat{filteredDoctors.length > 1 ? 's' : ''}
            {search && <span> pour « {search} »</span>}
          </p>
        </div>

        {/* Doctors Grid */}
        {filteredDoctors.length > 0 ? (
          <div className="doctors-grid" role="list" aria-label="Liste des médecins">
            {filteredDoctors.map((doctor) => (
              <article key={doctor.id} className="doctor-card card" role="listitem">
                <Link to={`/medecin/${doctor.slug}`} state={{ directorySearch: params.toString() }} className="doctor-card-link">
                  <div className="doctor-card-header">
                    <div className="doctor-avatar-wrapper">
                      <Avatar name={doctor.name} size={56} className="doctor-avatar" />
                      {doctor.verified && (
                        <span className="verified-badge" title="Médecin vérifié par l'Ordre national">
                          <Icon name="shield-check" size={16} />
                        </span>
                      )}
                    </div>
                    <div className="doctor-info">
                      <h2 className="doctor-name">{doctor.name}</h2>
                      <div className="doctor-meta">
                        <span className="doctor-specialties">
                          {doctor.specialties.slice(0, 2).join(' · ')}
                          {doctor.specialties.length > 2 && <span> +{doctor.specialties.length - 2}</span>}
                        </span>
                        <span className="doctor-location">
                          <Icon name="map-pin" size={14} />
                          {doctor.city}, {doctor.country}
                        </span>
                        <span className="doctor-languages">
                          <Icon name="languages" size={14} />
                          {doctor.languages.slice(0, 2).join(', ')}
                          {doctor.languages.length > 2 && <span> +{doctor.languages.length - 2}</span>}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="doctor-card-body">
                    <p className="doctor-bio">{doctor.bio}</p>

                    <div className="doctor-stats">
                      <div className="stat">
                        <Icon name="star" size={16} className="stat-icon" />
                        <span>{doctor.rating}</span>
                      </div>
                      <div className="stat">
                        <Icon name="users" size={16} className="stat-icon" />
                        <span>{doctor.consultationsCount} consultations</span>
                      </div>
                    </div>

                    <div className="doctor-footer">
                      <StatusChip
                        value={doctor.availableNow ? 'available' : 'busy'}
                        label={doctor.availableNow ? 'Disponible maintenant' : 'Sur rendez-vous'}
                      />
                      <span className="doctor-cta">
                        Voir le profil
                        <Icon name="chevron-right" size={16} />
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="no-results card">
            <div className="card-body" style={{ textAlign: 'center', padding: 'var(--spacing-12) var(--spacing-6)' }}>
              <Icon name="search" size={48} style={{ color: 'var(--color-ink-muted)', marginBottom: 'var(--spacing-4)' }} />
              <h3>Aucun médecin trouvé</h3>
              <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-4)' }}>
                Essayez de modifier vos filtres ou votre recherche.
              </p>
              <Button variant="secondary" onClick={clearFilters}>
                <Icon name="rotate-ccw" size={16} />
                Réinitialiser les filtres
              </Button>
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}