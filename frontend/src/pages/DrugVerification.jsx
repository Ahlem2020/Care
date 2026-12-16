import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import cover from '../assets/verification.webp';
import { api } from '../api';
import { PublicFooter, PublicHeader, PublicIntro } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import './DrugVerification.css';

const VERDICT = {
  authenticated: { icon: 'shield-check', tone: 'ok' },
  not_verifiable: { icon: 'info', tone: 'warn' },
  suspect: { icon: 'alert-triangle', tone: 'danger' },
};

const CHECK_ICON = {
  pass: 'check-circle',
  warn: 'alert-triangle',
  fail: 'x-circle',
  unavailable: 'info',
  unknown: 'info',
};

const QUICK_SEARCHES = ['Paracétamol', 'Amoxicilline', 'Metformine', 'Oméprazole'];
const CHANNELS = [
  ['pharmacie', 'Pharmacie'],
  ['marche', 'Marché'],
  ['ambulant', 'Vendeur ambulant'],
  ['autre', 'Autre lieu'],
];
const CITIES = [
  'Alger', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Batna', 'Djelfa', 'Sétif',
  'Sidi Bel Abbès', 'Biskra', 'Tébessa', 'Tiaret', 'Béjaïa', 'Tlemcen', 'Bordj Bou Arréridj',
  'Béchar', 'Skikda', 'Chlef', 'Tizi Ouzou', 'Ghardaïa', 'Adrar', 'Tamanrasset',
];

function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function monthFromGS1(value) {
  if (!value || !/^\d{6}$/.test(value)) return '';
  const year2 = Number(value.slice(0, 2));
  const month = value.slice(2, 4);
  const year = year2 < 50 ? 2000 + year2 : 1900 + year2;
  if (Number(month) < 1 || Number(month) > 12) return '';
  return `${year}-${month}`;
}

// Minimal GS1 parser for the fields we can prefill. The backend re-parses the raw value.
function parseGS1(raw) {
  let value = String(raw || '').replace(/^\](d2|Q3|d1)/, '').replace(/\u001e/g, '\u001d');
  if (!value.startsWith('01') || value.length < 16) return null;
  const gtin = value.slice(2, 16);
  if (!/^\d{14}$/.test(gtin)) return null;
  const rest = value.slice(16).replace(/^\u001d+/, '');
  let lot = null;
  let expiry = null;
  if (rest.includes('\u001d')) {
    for (const segment of rest.split('\u001d')) {
      if (segment.startsWith('10') && segment.length > 2) lot = segment.slice(2).trim() || null;
      if (segment.startsWith('17') && segment.length >= 8) expiry = segment.slice(2, 8);
    }
  } else {
    const expiryMatch = rest.match(/17(\d{6})/);
    if (expiryMatch) expiry = expiryMatch[1];
    const lotAt = rest.indexOf('10');
    if (lotAt !== -1) {
      const tail = rest.slice(lotAt + 2);
      const expiryAt = tail.indexOf('17');
      lot = (expiryAt > 0 ? tail.slice(0, expiryAt) : tail).trim() || null;
    }
  }
  return { gtin, lot, expiry: monthFromGS1(expiry) };
}

function formatCount(value) {
  return Number(value || 0).toLocaleString('fr-FR');
}

function ScannerDialog({ open, onClose, onDetect }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const detectRef = useRef(onDetect);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');

  detectRef.current = onDetect;

  useEffect(() => {
    if (!open) return undefined;
    setManual('');
    setMessage('');
    setStatus('starting');
    returnFocusRef.current = document.activeElement;
    let cancelled = false;

    function stop() {
      clearInterval(timerRef.current);
      timerRef.current = null;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unsupported');
        setMessage('La caméra n’est pas accessible dans ce navigateur. Saisissez le code ci-dessous.');
        return;
      }
      if (!('BarcodeDetector' in window)) {
        setStatus('unsupported');
        setMessage('La lecture automatique n’est pas disponible dans ce navigateur. Saisissez le code imprimé sur la boîte.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const wanted = ['data_matrix', 'qr_code', 'ean_13', 'code_128', 'code_39', 'upc_a'];
        let formats = wanted;
        if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
          const supported = (await window.BarcodeDetector.getSupportedFormats()).map(
            item => String(item).toLowerCase(),
          );
          formats = wanted.filter(item => supported.includes(item));
        }
        if (!formats.length) {
          stream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
          setStatus('unsupported');
          setMessage('Aucun format de code-barres n’est pris en charge. Saisissez le code imprimé sur la boîte.');
          return;
        }
        const detector = new window.BarcodeDetector({ formats });
        setStatus('scanning');
        timerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes?.[0]?.rawValue;
            if (value && !cancelled) {
              stop();
              detectRef.current(value);
            }
          } catch (_error) {
            // A frame that cannot be decoded is normal; keep scanning.
          }
        }, 350);
      } catch (error) {
        setStatus('denied');
        setMessage(error?.name === 'NotAllowedError'
          ? 'Accès à la caméra refusé. Autorisez la caméra ou saisissez le code manuellement.'
          : 'La caméra n’a pas pu démarrer. Saisissez le code manuellement.');
      }
    }

    start();
    const onKey = event => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), video, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      cancelled = true;
      stop();
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      const target = returnFocusRef.current;
      if (target && typeof target.focus === 'function' && document.contains(target)) {
        target.focus({ preventScroll: true });
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const submitManual = event => {
    event.preventDefault();
    const value = manual.trim();
    if (value.length >= 2) onDetect(value);
  };

  return (
    <div className="dv-scanner-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div ref={dialogRef} className="dv-scanner" role="dialog" aria-modal="true" aria-labelledby="dv-scan-title">
        <div className="dv-scanner-head">
          <div>
            <p className="dv-eyebrow">Lecture du code</p>
            <h2 id="dv-scan-title">Cadrez le code-barres</h2>
          </div>
          <button ref={closeRef} type="button" className="dv-iconbtn" onClick={onClose} aria-label="Fermer la lecture">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="dv-camera" data-status={status}>
          <video ref={videoRef} playsInline muted autoPlay aria-label="Flux de la caméra" />
          <div className="dv-camera-frame" aria-hidden="true" />
          {status !== 'scanning' && (
            <div className="dv-camera-message">
              <Icon name={status === 'denied' ? 'camera' : 'qr-code'} size={34} />
              <p>{message || 'Préparation de la caméra…'}</p>
            </div>
          )}
        </div>
        <p className="dv-scanner-note">
          Le code DataMatrix contient le GTIN, le lot et la date. Aucune photo n’est conservée.
        </p>
        <form className="dv-manual-scan" onSubmit={submitManual}>
          <label>
            Saisir le code manuellement
            <input
              value={manual}
              onChange={event => setManual(event.target.value)}
              placeholder="01… / AMM / code à gratter"
              autoComplete="off"
              inputMode="text"
            />
          </label>
          <button type="submit" className="dv-primary" disabled={manual.trim().length < 2}>
            Utiliser ce code
          </button>
        </form>
      </div>
    </div>
  );
}

export default function DrugVerification() {
  const initialQuery = useMemo(
    () => new URLSearchParams(window.location.search).get('q') || '',
    [],
  );
  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState('');
  const [country, setCountry] = useState('dz');
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchState, setSearchState] = useState('idle');
  const [searchError, setSearchError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState(null);
  const [lot, setLot] = useState('');
  const [expires, setExpires] = useState('');
  const [scannedCode, setScannedCode] = useState('');
  const [rawCode, setRawCode] = useState('');
  const [rawOpen, setRawOpen] = useState(false);
  const [verifyState, setVerifyState] = useState('idle');
  const [verifyError, setVerifyError] = useState('');
  const [result, setResult] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [reportMode, setReportMode] = useState(false);
  const [reportDone, setReportDone] = useState(null);
  const [reportError, setReportError] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportForm, setReportForm] = useState({
    city: '', channel: 'pharmacie', purchase_date: '', notes: '', photo: null,
  });
  const [photoPreview, setPhotoPreview] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const searchSeq = useRef(0);
  const verifySeq = useRef(0);
  const sideRef = useRef(null);
  const resultRef = useRef(null);

  const countryInfo = meta?.countries?.find(item => item.code === country)
    || meta?.countries?.[0]
    || null;
  const catalogue = countryInfo?.registry || null;
  const authentication = countryInfo?.authentication || { available: false, provider: null };
  const reporting = countryInfo?.reporting || {
    available: true, transmission: 'queue', authority: 'ANPP',
  };
  const authNote = authentication.available
    ? `Partenaire ${authentication.provider || 'fabricant'} connecté`
    : 'Authentification fabricant non connectée';

  useEffect(() => {
    let alive = true;
    api.drugMeta()
      .then(data => {
        if (!alive) return;
        setMeta(data);
        const preferred = data.countries?.find(item => item.registry) || data.countries?.[0];
        if (preferred?.code) setCountry(preferred.code);
      })
      .catch(() => {
        if (alive) setMetaError('Le registre n’a pas pu être chargé. Recherchez tout de même par nom ou AMM.');
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setResults([]);
      setTotal(0);
      setSearchState('idle');
      setSearchError('');
      return undefined;
    }
    setSearchState('loading');
    setSearchError('');
    setLoadingMore(false);
    const seq = ++searchSeq.current;
    const timer = setTimeout(() => {
      api.drugSearch({ q: clean, country })
        .then(data => {
          if (seq !== searchSeq.current) return;
          setResults(data.results || []);
          setTotal(data.total || 0);
          setSearchState('done');
          setAnnouncement(`${data.total || 0} présentation(s) trouvée(s) dans le registre.`);
        })
        .catch(error => {
          if (seq !== searchSeq.current) return;
          setSearchState('error');
          setSearchError(error.message || 'Recherche indisponible.');
          setAnnouncement('La recherche n’a pas abouti.');
        });
    }, 260);
    return () => clearTimeout(timer);
  }, [query, country]);

  // Any edit invalidates the previous verdict: an old answer must never sit next to new input.
  useEffect(() => {
    setResult(null);
    setVerifyState('idle');
    setVerifyError('');
    setReportMode(false);
    setReportDone(null);
    setReportError('');
  }, [selected?.id, lot, expires, scannedCode, rawCode]);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const closeScanner = useCallback(() => setScannerOpen(false), []);

  const resetAll = useCallback(() => {
    setSelected(null);
    setLot('');
    setExpires('');
    setScannedCode('');
    setRawCode('');
    setResult(null);
    setVerifyState('idle');
    setVerifyError('');
    setReportMode(false);
    setReportDone(null);
    setReportError('');
    setQuery('');
    setResults([]);
    setTotal(0);
    setSearchState('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadMore = async () => {
    const clean = query.trim();
    if (loadingMore || clean.length < 2) return;
    const seq = searchSeq.current;
    setLoadingMore(true);
    setSearchError('');
    try {
      const data = await api.drugSearch({
        q: clean,
        country,
        limit: 12,
        offset: results.length,
      });
      if (seq !== searchSeq.current) return;
      setResults(prev => {
        const known = new Set(prev.map(item => item.id));
        return [...prev, ...(data.results || []).filter(item => !known.has(item.id))];
      });
      setTotal(data.total || 0);
      setAnnouncement(`${formatCount(data.total || 0)} présentations au total.`);
    } catch (error) {
      if (seq !== searchSeq.current) return;
      setSearchError(error.message || 'Impossible de charger la suite des résultats.');
    } finally {
      if (seq === searchSeq.current) setLoadingMore(false);
    }
  };

  const pickProduct = product => {
    setSelected(product);
    setLot('');
    setExpires('');
    setScannedCode('');
    setRawCode('');
    setResult(null);
    setVerifyState('idle');
    setReportMode(false);
    setReportDone(null);
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 980px)').matches) {
        sideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const runVerification = async payload => {
    const seq = ++verifySeq.current;
    setVerifyState('loading');
    setVerifyError('');
    setResult(null);
    setReportMode(false);
    setReportDone(null);
    setAnnouncement('Vérification en cours.');
    try {
      const data = await api.drugVerify({ country, ...payload });
      if (seq !== verifySeq.current) return;
      setResult(data);
      setVerifyState('done');
      setAnnouncement(`${data.verdict_label}. ${data.summary}`);
    } catch (error) {
      if (seq !== verifySeq.current) return;
      setVerifyState('error');
      setVerifyError(error.message || 'La vérification n’a pas abouti. Aucun résultat n’a été produit.');
      setAnnouncement('La vérification n’a pas abouti.');
    }
  };

  const verifySelected = event => {
    event.preventDefault();
    if (!selected || verifyState === 'loading') return;
    runVerification({
      code: scannedCode || selected.registration_number,
      product_id: selected.id,
      lot: lot.trim() || null,
      expires: expires || null,
    });
  };

  const runRawVerification = code => {
    const clean = String(code || '').trim();
    if (clean.length < 2) return;
    setSelected(null);
    setRawCode(clean);
    setRawOpen(true);
    runVerification({ code: clean });
  };

  const handleScan = rawValue => {
    setScannerOpen(false);
    const parsed = parseGS1(rawValue);
    if (selected) {
      setScannedCode(rawValue);
      if (parsed?.lot) setLot(parsed.lot);
      if (parsed?.expiry) setExpires(parsed.expiry);
      setAnnouncement('Code lu. Vérifiez les champs puis lancez la vérification.');
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      return;
    }
    setRawOpen(true);
    runRawVerification(rawValue);
  };

  const openReport = () => {
    setReportMode(true);
    setReportDone(null);
    setReportError('');
    requestAnimationFrame(() => sideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const updateReport = (field, value) => setReportForm(prev => ({ ...prev, [field]: value }));

  const onPhoto = event => {
    const file = event.target.files?.[0] || null;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(file ? URL.createObjectURL(file) : '');
    updateReport('photo', file);
  };

  const submitReport = async event => {
    event.preventDefault();
    if (reportSending) return;
    if (reportForm.city.trim().length < 2) {
      setReportError('Indiquez au moins votre ville.');
      return;
    }
    setReportSending(true);
    setReportError('');
    const form = new FormData();
    form.append('country', country);
    form.append('city', reportForm.city.trim());
    form.append('channel', reportForm.channel);
    form.append('anonymous', 'true');
    if (reportForm.purchase_date) form.append('purchase_date', reportForm.purchase_date);
    if (reportForm.notes.trim()) form.append('notes', reportForm.notes.trim());
    if (reportForm.photo) form.append('photo', reportForm.photo);
    if (result?.check_id) form.append('check_id', result.check_id);
    if (selected) {
      form.append('code', scannedCode || selected.registration_number);
      form.append('brand_name', selected.brand_name);
      form.append('dci', selected.dci);
    } else if (rawCode) {
      form.append('code', rawCode);
    }
    if (lot.trim()) form.append('lot', lot.trim());
    if (expires) form.append('expires', expires);
    try {
      const data = await api.drugReport(form);
      setReportDone(data);
      setReportMode(false);
      setAnnouncement(`${data.status_label}. Référence ${data.reference}.`);
    } catch (error) {
      setReportError(error.message || 'Le signalement n’a pas pu être envoyé. Aucune transmission n’a eu lieu.');
    } finally {
      setReportSending(false);
    }
  };

  const showResult = result && verifyState === 'done';
  const reportSuggested = result?.report_suggested;
  const activeProduct = showResult ? result.product : selected;

  return (
    <div className="public-home edition dv-page">
      <PublicHeader />
      <PublicIntro label="Registre & signalement" title="Un médicament douteux ?" cover={cover}>
        Cherchez la boîte dans le registre national, comparez le lot et la date, puis signalez
        un doute. La plateforme ne fabrique jamais un feu vert : sans partenaire fabricant,
        le résultat reste honnêtement « non vérifiable ».
      </PublicIntro>

      <main id="main-content" className="dv-main">
        <div className="dv-wrap">
          <div className="dv-trust" aria-label="État du service">
            <span>
              <Icon name="file-text" size={18} />
              <b>{catalogue ? formatCount(catalogue.product_count) : '—'}</b> présentations au registre
            </span>
            <span data-state={authentication.available ? 'ok' : 'warn'}>
              <Icon name={authentication.available ? 'shield-check' : 'info'} size={18} />
              {authNote}
            </span>
            <span>
              <Icon name="map-pin" size={18} />
              Signalement anonyme · ville uniquement
            </span>
          </div>

          {metaError && <p className="dv-alert" role="alert"><Icon name="alert-circle" size={18} />{metaError}</p>}

          <div className="dv-shell">
            <section className="dv-panel" aria-labelledby="dv-search-title" aria-busy={searchState === 'loading'}>
              <div className="dv-panel-head">
                <div>
                  <p className="dv-eyebrow">Étape 1 · Identifier</p>
                  <h2 id="dv-search-title">Chercher dans le registre</h2>
                </div>
                <label className="dv-country">
                  <span>Pays</span>
                  <select value={country} onChange={event => {
                    setCountry(event.target.value);
                    setSelected(null);
                    setResult(null);
                  }}>
                    {(meta?.countries?.length ? meta.countries : [{ code: 'dz', name: 'Algérie' }])
                      .map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
                  </select>
                </label>
              </div>

              <div className="dv-search">
                <Icon name="search" size={21} />
                <input
                  type="search"
                  value={query}
                  onChange={event => {
                    setQuery(event.target.value);
                    setSelected(null);
                    setResult(null);
                  }}
                  placeholder="Nom commercial, DCI ou numéro d’AMM"
                  aria-label="Rechercher un médicament dans le registre"
                  autoComplete="off"
                />
                {query && (
                  <button type="button" className="dv-clear" onClick={() => {
                    setQuery('');
                    setSelected(null);
                    setResult(null);
                  }} aria-label="Effacer la recherche">
                    <Icon name="x" size={17} />
                  </button>
                )}
                <button type="button" className="dv-scanbtn" onClick={() => setScannerOpen(true)}>
                  <Icon name="camera" size={18} />
                  <span>Scanner</span>
                </button>
              </div>

              <div className="dv-suggestions" aria-label="Recherches suggérées">
                <span>Essayez :</span>
                {QUICK_SEARCHES.map(term => (
                  <button key={term} type="button" onClick={() => {
                    setQuery(term);
                    setSelected(null);
                    setResult(null);
                  }}>{term}</button>
                ))}
              </div>

              <div className="dv-search-status">
                {searchState === 'loading' && <span className="dv-loading"><i />Recherche…</span>}
                {searchState === 'done' && (
                  <span>
                    {formatCount(total)} résultat{total > 1 ? 's' : ''}
                    {results.length < total ? ` · ${results.length} affichés` : ''}
                  </span>
                )}
                {searchState === 'error' && <span className="dv-error">{searchError}</span>}
              </div>

              <div className="dv-results">
                {searchState === 'done' && results.length === 0 && (
                  <div className="dv-empty-search">
                    <Icon name="search" size={26} />
                    <p>Aucune présentation ne correspond à « {query} ».</p>
                    <span>Vérifiez l’orthographe ou essayez la DCI (ex. paracétamol).</span>
                  </div>
                )}
                {results.map(product => (
                  <button
                    type="button"
                    key={product.id}
                    className="dv-result"
                    data-selected={selected?.id === product.id}
                    aria-pressed={selected?.id === product.id}
                    onClick={() => pickProduct(product)}
                  >
                    <span className="dv-result-icon"><Icon name="pill" size={20} /></span>
                    <span className="dv-result-main">
                      <span className="dv-result-brand">{product.brand_name}</span>
                      <span className="dv-result-sub">{product.dosage || 'Dosage non précisé'} · {product.form || 'Forme non précisée'}</span>
                      <span className="dv-result-dci">{product.dci}</span>
                    </span>
                    <span className="dv-result-meta">
                      <span className="dv-amm">AMM {product.registration_number}</span>
                      <span>{product.lab || 'Laboratoire non précisé'}</span>
                    </span>
                    <Icon name="chevron-right" size={18} />
                  </button>
                ))}
              </div>
              {searchState === 'done' && results.length > 0 && results.length < total && (
                <button type="button" className="dv-loadmore" onClick={loadMore} disabled={loadingMore}>
                  <Icon name={loadingMore ? 'refresh' : 'chevron-down'} size={17} className={loadingMore ? 'animate-spin' : ''} />
                  {loadingMore
                    ? 'Chargement…'
                    : `Afficher plus de résultats (${formatCount(total - results.length)} restants)`}
                </button>
              )}

              <details className="dv-raw" open={rawOpen} onToggle={event => setRawOpen(event.currentTarget.open)}>
                <summary>J’ai un code à gratter ou un code-barres</summary>
                <form onSubmit={event => {
                  event.preventDefault();
                  runRawVerification(rawCode);
                }}>
                  <label>
                    Code lu sur la boîte
                    <input
                      value={rawCode}
                      onChange={event => setRawCode(event.target.value)}
                      placeholder="GTIN, code à gratter ou AMM"
                      autoComplete="off"
                      inputMode="text"
                    />
                  </label>
                  <button type="submit" className="dv-secondary" disabled={rawCode.trim().length < 2 || verifyState === 'loading'}>
                    Vérifier ce code
                  </button>
                </form>
                <p>Un code absent du registre donne « non vérifiable », jamais « authentique ».</p>
              </details>
            </section>

            <aside className="dv-side" ref={sideRef} aria-label="Résultat et signalement">
              <p className="dv-sr-only" role="status" aria-live="polite">{announcement}</p>

              {reportDone ? (
                <section className="dv-report-done" data-status={reportDone.status}>
                  <span className="dv-status-icon">
                    <Icon name={reportDone.status === 'transmitted' ? 'shield-check' : 'check-circle'} size={30} />
                  </span>
                  <p className="dv-eyebrow">Référence {reportDone.reference}</p>
                  <h2>{reportDone.status_label}</h2>
                  <p>{reportDone.message}</p>
                  <p className="dv-fine">
                    Conservez cette référence. Le signalement contient seulement votre ville,
                    le lieu d’achat et les informations du produit.
                  </p>
                  {reportDone.status !== 'transmitted' && (
                    <p className="dv-note">
                      La plateforme ne prétend pas que l’autorité a reçu ce signalement
                      tant qu’aucun accusé de réception n’est enregistré.
                    </p>
                  )}
                  <button type="button" className="dv-primary" onClick={resetAll}>Nouvelle vérification</button>
                </section>
              ) : reportMode ? (
                <section className="dv-report" aria-labelledby="dv-report-title">
                  <button type="button" className="dv-back" onClick={() => setReportMode(false)}>
                    <Icon name="arrow-left" size={17} />Retour au résultat
                  </button>
                  <p className="dv-eyebrow">Étape 3 · Signaler</p>
                  <h2 id="dv-report-title">Signaler un médicament</h2>
                  <p className="dv-report-lead">
                    Votre signalement est anonyme. Seule la ville est enregistrée, jamais
                    une adresse précise, pour protéger les personnes qui signalent.
                  </p>
                  <form onSubmit={submitReport}>
                    <label className="dv-field">
                      Ville
                      <input
                        list="dv-cities"
                        value={reportForm.city}
                        onChange={event => updateReport('city', event.target.value)}
                        placeholder="Ex. Alger"
                        required
                        minLength={2}
                        maxLength={80}
                      />
                      <datalist id="dv-cities">{CITIES.map(city => <option key={city} value={city} />)}</datalist>
                    </label>
                    <label className="dv-field">
                      Lieu d’achat
                      <select value={reportForm.channel} onChange={event => updateReport('channel', event.target.value)}>
                        {CHANNELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <label className="dv-field">
                      Date d’achat
                      <input type="date" max={todayISO()} value={reportForm.purchase_date}
                        onChange={event => updateReport('purchase_date', event.target.value)} />
                    </label>
                    <label className="dv-field">
                      Numéro de lot
                      <input value={lot} maxLength={80} onChange={event => setLot(event.target.value)} placeholder="Sur la boîte" />
                    </label>
                    <label className="dv-field">
                      Péremption
                      <input type="month" value={expires} onChange={event => setExpires(event.target.value)} />
                    </label>
                    <label className="dv-field dv-wide">
                      Ce qui vous inquiète
                      <textarea maxLength={1000} rows={3} value={reportForm.notes}
                        onChange={event => updateReport('notes', event.target.value)}
                        placeholder="Emballage abîmé, impression floue, code incohérent…" />
                    </label>
                    <label className="dv-photo dv-wide">
                      <Icon name="camera" size={18} />
                      <span>Photo de l’emballage (facultatif)</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" capture="environment" onChange={onPhoto} />
                    </label>
                    {photoPreview && <img className="dv-photo-preview" src={photoPreview} alt="Aperçu de la photo du signalement" />}
                    {reportError && <p className="dv-error dv-wide" role="alert">{reportError}</p>}
                    <div className="dv-actions dv-wide">
                      <button type="submit" className="dv-primary" disabled={reportSending || reportForm.city.trim().length < 2}>
                        {reportSending ? 'Envoi…' : 'Envoyer le signalement'}
                      </button>
                      <button type="button" className="dv-secondary" onClick={() => setReportMode(false)}>Annuler</button>
                    </div>
                  </form>
                  <p className="dv-fine">
                    Aucune adresse précise n’est demandée. Le signalement est transmis à
                    l’autorité nationale lorsqu’une convention d’échange est configurée.
                  </p>
                </section>
              ) : showResult ? (
                <section className="dv-resultcard" data-verdict={result.verdict} ref={resultRef}>
                  <div className="dv-verdict-head">
                    <span className="dv-status-icon">
                      <Icon name={VERDICT[result.verdict]?.icon || 'info'} size={30} />
                    </span>
                    <div>
                      <p className="dv-eyebrow">Étape 2 · Résultat</p>
                      <h2>{result.verdict_label}</h2>
                    </div>
                  </div>
                  <p className="dv-summary">{result.summary}</p>

                  {activeProduct && (
                    <div className="dv-product">
                      <div>
                        <strong>{activeProduct.brand_name}</strong>
                        <span>{activeProduct.dosage || 'Dosage non précisé'} · {activeProduct.form || 'Forme non précisée'}</span>
                        <span>{activeProduct.dci}</span>
                      </div>
                      <div>
                        <span className="dv-amm">AMM {activeProduct.registration_number}</span>
                        <span>{activeProduct.lab}</span>
                      </div>
                    </div>
                  )}

                  <ul className="dv-checks">
                    {result.checks.map(check => (
                      <li key={check.id} data-state={check.state}>
                        <Icon name={CHECK_ICON[check.state] || 'info'} size={19} />
                        <div>
                          <b>{check.label}</b>
                          <span>{check.detail}</span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {result.alert && (
                    <div className="dv-alertbox">
                      <Icon name="alert-triangle" size={19} />
                      <div>
                        <b>Alerte {result.alert.source} · {result.alert.reference}</b>
                        <span>{result.alert.title}</span>
                      </div>
                    </div>
                  )}

                  <div className="dv-caution">
                    <Icon name="alert-circle" size={19} />
                    <p>
                      <strong>{result.verdict === 'suspect' ? 'Ne prenez pas ce médicament.' : 'En cas de doute, ne le prenez pas.'}</strong>{' '}
                      Consultez un pharmacien ou un médecin. {result.disclaimer}
                    </p>
                  </div>

                  <div className="dv-actions">
                    <button type="button" className="dv-primary" onClick={openReport}>
                      <Icon name="alert-triangle" size={18} />
                      {reportSuggested ? 'Signaler ce médicament' : 'Signaler un doute'}
                    </button>
                    <button type="button" className="dv-secondary" onClick={resetAll}>Nouvelle recherche</button>
                  </div>
                  <p className="dv-fine">
                    Vérification enregistrée sous la référence {result.check_id}. Aucun signalement
                    n’a été envoyé tant que vous ne remplissez pas le formulaire.
                  </p>
                </section>
              ) : verifyState === 'loading' ? (
                <section className="dv-loading-card" aria-busy="true">
                  <span className="dv-spinner" aria-hidden="true" />
                  <h2>Vérification en cours…</h2>
                  <p>Registre national, alertes et partenaire fabricant sont interrogés séparément.</p>
                </section>
              ) : verifyState === 'error' ? (
                <section className="dv-resultcard" data-verdict="not_verifiable">
                  <div className="dv-verdict-head">
                    <span className="dv-status-icon"><Icon name="alert-circle" size={30} /></span>
                    <div>
                      <p className="dv-eyebrow">Aucun résultat</p>
                      <h2>Vérification impossible</h2>
                    </div>
                  </div>
                  <p className="dv-summary">{verifyError}</p>
                  <p className="dv-fine">Aucun feu vert n’est affiché en cas d’erreur réseau.</p>
                  <div className="dv-actions">
                    <button type="button" className="dv-secondary" onClick={() => setVerifyState('idle')}>Réessayer</button>
                  </div>
                </section>
              ) : selected ? (
                <section className="dv-verify" aria-labelledby="dv-verify-title">
                  <p className="dv-eyebrow">Étape 2 · Vérifier</p>
                  <h2 id="dv-verify-title">Contrôler la boîte</h2>
                  <div className="dv-selected">
                    <span className="dv-result-icon"><Icon name="pill" size={20} /></span>
                    <div>
                      <strong>{selected.brand_name}</strong>
                      <span>{selected.dosage} · {selected.form}</span>
                      <span className="dv-amm">AMM {selected.registration_number}</span>
                    </div>
                    <button type="button" className="dv-clear-selection" onClick={() => setSelected(null)}>Changer</button>
                  </div>
                  <form onSubmit={verifySelected}>
                    <div className="dv-fields">
                      <label className="dv-field">
                        Numéro de lot
                        <input value={lot} maxLength={80} onChange={event => setLot(event.target.value)}
                          placeholder="Ex. L2310A" autoComplete="off" />
                      </label>
                      <label className="dv-field">
                        Date de péremption
                        <input type="month" value={expires} onChange={event => setExpires(event.target.value)} />
                      </label>
                    </div>
                    <p className="dv-hint">
                      Le lot et la date figurent sur la boîte. Ils permettent de comparer
                      votre produit aux alertes actives.
                    </p>
                    <div className="dv-actions">
                      <button type="submit" className="dv-primary" disabled={verifyState === 'loading'}>
                        <Icon name="shield-check" size={18} />Vérifier
                      </button>
                      <button type="button" className="dv-secondary" onClick={() => setScannerOpen(true)}>
                        <Icon name="camera" size={18} />Scanner la boîte
                      </button>
                    </div>
                  </form>
                  {scannedCode && (
                    <p className="dv-scanned">
                      <Icon name="qr-code" size={17} />Code lu : {scannedCode.length > 42 ? `${scannedCode.slice(0, 42)}…` : scannedCode}
                      <button type="button" onClick={() => setScannedCode('')}>Retirer</button>
                    </p>
                  )}
                </section>
              ) : (
                <section className="dv-placeholder">
                  <span className="dv-placeholder-icon"><Icon name="shield-check" size={38} /></span>
                  <p className="dv-eyebrow">Comment ça marche</p>
                  <h2>Trois contrôles, une réponse honnête.</h2>
                  <ol>
                    <li><b>Registre national</b><span>La présentation et son AMM existent-elles ?</span></li>
                    <li><b>Alertes & lot</b><span>Le lot et la date correspondent-ils à une alerte ?</span></li>
                    <li><b>Fabricant</b><span>Un partenaire signé confirme-t-il le code ?</span></li>
                  </ol>
                  <p className="dv-placeholder-note">
                    Sans partenariat fabricant, le résultat est « non vérifiable ».
                    Aucun feu vert n’est inventé.
                  </p>
                  <button type="button" className="dv-secondary" onClick={() => {
                    setRawOpen(true);
                    document.querySelector('.dv-raw')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}>
                    J’ai un code, sans chercher la boîte
                  </button>
                </section>
              )}
            </aside>
          </div>

          <section className="dv-how" aria-label="Ce que la vérification peut et ne peut pas faire">
            <article>
              <span><Icon name="file-text" size={22} /></span>
              <h3>Un registre public, pas un oracle</h3>
              <p>
                {catalogue
                  ? `${formatCount(catalogue.product_count)} présentations de la ${catalogue.source} sont importées. Licence ${catalogue.license}.`
                  : 'Le registre national est en cours de chargement.'}
              </p>
            </article>
            <article>
              <span><Icon name="shield-check" size={22} /></span>
              <h3>Authenticité seulement si le fabricant répond</h3>
              <p>
                {authentication.available
                  ? `Le partenaire ${authentication.provider} est connecté pour ce pays.`
                  : 'Aucun partenaire mPedigree, Sproxil ou PharmaSecure n’est connecté. Le module ne peut donc pas authentifier un produit.'}
              </p>
            </article>
            <article>
              <span><Icon name="map-pin" size={22} /></span>
              <h3>Signaler sans s’exposer</h3>
              <p>
                Le signalement est anonyme et enregistré à l’échelle de la ville.
                {reporting.transmission === 'webhook'
                  ? ` Transmission API vers ${reporting.authority}.`
                  : ` File d’attente vers ${reporting.authority}, sans revendication d’envoi.`}
              </p>
            </article>
          </section>

          <p className="dv-legal">
            <Icon name="info" size={17} />
            Seule l’autorité nationale du médicament peut confirmer qu’un produit est
            authentique ou falsifié. Cette page ne remplace ni un pharmacien, ni un médecin,
            ni une décision réglementaire.
          </p>
        </div>
      </main>

      <ScannerDialog open={scannerOpen} onClose={closeScanner} onDetect={handleScan} />
      <PublicFooter />
    </div>
  );
}
