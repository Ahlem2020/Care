import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Icon, Button, Input, Card, CardHeader, CardBody, CardFooter, StatusChip, SectionHeader } from '../components/ui';

const RESULT_STATES = {
  authenticated: {
    label: 'Authentifié par le fabricant',
    description: 'Ce médicament a été vérifié dans la base de données officielle du fabricant. Le code correspond à un lot authentique.',
    icon: 'check-circle',
    chip: 'verified',
    color: 'ok',
  },
  not_verifiable: {
    label: 'Non vérifiable',
    description: 'Le code saisi ne correspond à aucun enregistrement dans les bases de données partenaires. Cela ne signifie pas que le médicament est faux, mais qu\'il ne peut pas être authentifié.',
    icon: 'alert-triangle',
    chip: 'unverified',
    color: 'warn',
  },
  suspect: {
    label: 'Suspect — Signalement transmis',
    description: 'Des anomalies ont été détectées (lot inconnu, code invalide, alerte OMS/autorité nationale). Ne prenez pas ce médicament. Consultez un pharmacien ou un médecin de la plateforme.',
    icon: 'alert-circle',
    chip: 'review',
    color: 'error',
  },
};

const VERIFICATION_HISTORY = [
  { id: '1', code: 'MPD-2024-001234', drug: 'Coartem 20/120mg', lot: 'LOT-2024-045', result: 'authenticated', date: '2024-12-08', city: 'Dakar' },
  { id: '2', code: 'SPR-2024-005678', drug: 'Amoxicilline 500mg', lot: 'LOT-2024-012', result: 'not_verifiable', date: '2024-12-05', city: 'Abidjan' },
  { id: '3', code: 'MPD-2024-009999', drug: 'Paracétamol 500mg', lot: 'LOT-2023-999', result: 'suspect', date: '2024-11-28', city: 'Bamako' },
];

export default function DrugVerification() {
  const [inputMethod, setInputMethod] = useState('manual'); // 'manual' | 'camera'
  const [code, setCode] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [drugName, setDrugName] = useState('');
  const [result, setResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [history, setHistory] = useState(VERIFICATION_HISTORY);
  const [showHistory, setShowHistory] = useState(false);

  const verifyCode = useCallback(async () => {
    if (!code.trim()) return;

    setVerifying(true);
    setResult(null);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock result based on code pattern
    let resultState;
    if (code.includes('SUSPECT') || code.includes('999')) {
      resultState = 'suspect';
    } else if (code.includes('INVALID') || code.length < 8) {
      resultState = 'not_verifiable';
    } else {
      resultState = 'authenticated';
    }

    setResult(resultState);
    setVerifying(false);

    // Add to history
    const newEntry = {
      id: Date.now().toString(),
      code: code.toUpperCase(),
      drug: drugName || 'Médicament non spécifié',
      lot: lotNumber || 'Non spécifié',
      result: resultState,
      date: new Date().toISOString().split('T')[0],
      city: 'Votre ville',
    };
    setHistory(prev => [newEntry, ...prev.slice(0, 9)]);
  }, [code, lotNumber, drugName]);

  const handleCameraScan = useCallback(() => {
    // In production: use navigator.mediaDevices.getUserMedia + barcode detection
    // For demo: simulate a scan
    setInputMethod('camera');
    setCode('MPD-2024-' + Math.floor(Math.random() * 1000000).toString().padStart(6, '0'));
    setTimeout(verifyCode, 500);
  }, [verifyCode]);

  const resetForm = useCallback(() => {
    setCode('');
    setLotNumber('');
    setDrugName('');
    setResult(null);
    setInputMethod('manual');
  }, []);

  const currentResult = result ? RESULT_STATES[result] : null;

  return (
    <div className="drug-verification">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <h1>Vérification de médicament</h1>
          <p className="page-subtitle">
            Scannez le code à gratter, le DataMatrix ou saisissez le numéro de lot.
            Résultat en 3 états clairs. Anonyme et gratuit.
          </p>
        </div>
      </header>

      <main id="main-content" className="container">
        {/* Verification Form */}
        <section className="card verification-form" aria-labelledby="verify-title">
          <CardHeader>
            <SectionHeader id="verify-title" title="Vérifier un médicament" />
          </CardHeader>
          <CardBody>
            {/* Input Method Tabs */}
            <div className="input-method-tabs" role="tablist" aria-label="Méthode de saisie">
              <button
                role="tab"
                aria-selected={inputMethod === 'manual'}
                aria-controls="manual-panel"
                id="manual-tab"
                className={`input-tab ${inputMethod === 'manual' ? 'active' : ''}`}
                onClick={() => setInputMethod('manual')}
              >
                <Icon name="type" size={20} />
                <span>Saisie manuelle</span>
              </button>
              <button
                role="tab"
                aria-selected={inputMethod === 'camera'}
                aria-controls="camera-panel"
                id="camera-tab"
                className={`input-tab ${inputMethod === 'camera' ? 'active' : ''}`}
                onClick={handleCameraScan}
              >
                <Icon name="camera" size={20} />
                <span>Scanner (caméra)</span>
              </button>
            </div>

            {/* Manual Input Panel */}
            <div role="tabpanel" id="manual-panel" aria-labelledby="manual-tab" hidden={inputMethod !== 'manual'}>
              <form onSubmit={(e) => { e.preventDefault(); verifyCode(); }} className="verification-form-fields">
                <div className="form-grid">
                  <Input
                    label="Code de vérification *"
                    placeholder="Ex: MPD-2024-001234 ou code à gratter"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    required
                    autoComplete="off"
                    autoFocus
                  />
                  <Input
                    label="Numéro de lot (optionnel)"
                    placeholder="Ex: LOT-2024-045"
                    value={lotNumber}
                    onChange={(e) => setLotNumber(e.target.value.toUpperCase())}
                    autoComplete="off"
                  />
                  <Input
                    label="Nom du médicament (optionnel)"
                    placeholder="Ex: Coartem 20/120mg"
                    value={drugName}
                    onChange={(e) => setDrugName(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="form-actions">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    disabled={verifying || !code.trim()}
                    loading={verifying}
                  >
                    {verifying ? 'Vérification en cours…' : 'Vérifier'}
                    <Icon name="search" size={18} />
                  </Button>
                  <Button type="button" variant="ghost" onClick={resetForm} disabled={verifying}>
                    <Icon name="rotate-ccw" size={16} />
                    Effacer
                  </Button>
                </div>

                <p className="form-hint">
                  <Icon name="info" size={14} />
                  Codes acceptés : code à gratter (mPedigree/Sproxil/PharmaSecure), GS1 DataMatrix, numéro de lot fabricant.
                  <br />
                  <Icon name="shield" size={14} /> Votre recherche est anonyme — seule la ville est enregistrée pour la carte des signalements.
                </p>
              </form>
            </div>

            {/* Camera Panel */}
            <div role="tabpanel" id="camera-panel" aria-labelledby="camera-tab" hidden={inputMethod !== 'camera'}>
              <div className="camera-placeholder">
                <div className="camera-frame">
                  <div className="camera-overlay">
                    <div className="scan-line" />
                    <div className="scan-corners">
                      <div className="corner tl" /><div className="corner tr" />
                      <div className="corner bl" /><div className="corner br" />
                    </div>
                  </div>
                  <div className="camera-message">
                    <Icon name="camera" size={48} />
                    <p>Pointez la caméra vers le code</p>
                    <span>Le scan est automatique</span>
                  </div>
                </div>
                <p className="camera-hint">
                  <Icon name="info" size={14} />
                  Autorisez l'accès à la caméra quand le navigateur le demande.
                  Fonctionne hors ligne — le code est vérifié dès le retour de connexion.
                </p>
                <Button variant="secondary" onClick={() => setInputMethod('manual')}>
                  <Icon name="type" size={16} />
                  Saisir manuellement à la place
                </Button>
              </div>
            </div>
          </CardBody>
        </section>

        {/* Result Display */}
        {currentResult && (
          <section className="card verification-result" aria-labelledby="result-title" role="status" aria-live="polite">
            <CardHeader>
              <SectionHeader id="result-title" title="Résultat de la vérification" />
            </CardHeader>
            <CardBody>
              <div className="result-card" style={{ borderLeftColor: `var(--color-${currentResult.color})` }}>
                <div className="result-header">
                  <div className="result-icon" style={{ backgroundColor: `var(--color-${currentResult.color}-bg)`, color: `var(--color-${currentResult.color})` }}>
                    <Icon name={currentResult.icon} size={28} />
                  </div>
                  <div>
                    <h2 className="result-label">{currentResult.label}</h2>
                    <StatusChip value={currentResult.chip} />
                  </div>
                </div>
                <p className="result-description">{currentResult.description}</p>

                {result === 'suspect' && (
                  <div className="result-actions suspect-actions">
                    <Button variant="primary" size="lg">
                      <Icon name="phone" size={18} />
                      Appeler un pharmacien
                    </Button>
                    <Button variant="secondary" size="lg">
                      <Icon name="map-pin" size={18} />
                      Trouver une pharmacie proche
                    </Button>
                    <Button variant="ghost" size="lg" onClick={() => { /* navigate to doctor directory */ }}>
                      <Icon name="stethoscope" size={18} />
                      Consulter un médecin
                    </Button>
                  </div>
                )}

                {result === 'not_verifiable' && (
                  <div className="result-actions">
                    <p style={{ color: 'var(--color-ink-soft)', fontSize: 'var(--text-sm)' }}>
                      <Icon name="info" size={14} /> Ce médicament peut être authentique mais n'est pas dans nos bases partenaires.
                      Vérifiez l'emballage, la date de péremption et achetez uniquement en pharmacie agréée.
                    </p>
                  </div>
                )}

                {result === 'authenticated' && (
                  <div className="result-actions">
                    <p style={{ color: 'var(--color-ok)', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Icon name="check-circle" size={16} fill="currentColor" stroke="none" />
                      Ce médicament est authentique. Suivez la posologie prescrite par votre médecin.
                    </p>
                  </div>
                )}

                <div className="result-meta">
                  <div className="meta-item">
                    <span className="meta-label">Code vérifié</span>
                    <span className="meta-value">{code.toUpperCase()}</span>
                  </div>
                  {lotNumber && (
                    <div className="meta-item">
                      <span className="meta-label">Numéro de lot</span>
                      <span className="meta-value">{lotNumber.toUpperCase()}</span>
                    </div>
                  )}
                  {drugName && (
                    <div className="meta-item">
                      <span className="meta-label">Médicament</span>
                      <span className="meta-value">{drugName}</span>
                    </div>
                  )}
                  <div className="meta-item">
                    <span className="meta-label">Date de vérification</span>
                    <span className="meta-value">{new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <div className="result-footer-actions">
                  <Button variant="ghost" onClick={resetForm}>
                    <Icon name="rotate-ccw" size={16} />
                    Nouvelle vérification
                  </Button>
                  <Button variant="ghost">
                    <Icon name="share" size={16} />
                    Partager le résultat
                  </Button>
                </div>
              </div>
            </CardBody>
          </section>
        )}

        {/* How it works */}
        <section className="card how-verification-works" aria-labelledby="how-verify-title">
          <CardHeader>
            <SectionHeader id="how-verify-title" title="Comment ça marche" />
          </CardHeader>
          <CardBody>
            <div className="steps-grid">
              <div className="step-item">
                <div className="step-number">1</div>
                <h4>Saisissez ou scannez</h4>
                <p>Code à gratter, DataMatrix GS1, ou numéro de lot fabricant</p>
              </div>
              <div className="step-item">
                <div className="step-number">2</div>
                <h4>Interrogation des bases</h4>
                <p>API mPedigree / Sproxil / PharmaSecure + registre national + alertes OMS</p>
              </div>
              <div className="step-item">
                <div className="step-number">3</div>
                <h4>Résultat en 3 états</h4>
                <p>Authentifié / Non vérifiable / Suspect (jamais « faux »)</p>
              </div>
              <div className="step-item">
                <div className="step-number">4</div>
                <h4>Action guidée</h4>
                <p>Conseil clair : prendre / ne pas prendre / consulter pharmacien/médecin</p>
              </div>
            </div>
          </CardBody>
        </section>

        {/* Verification History */}
        <section className="card verification-history" aria-labelledby="history-title">
          <CardHeader>
            <SectionHeader
              id="history-title"
              title="Historique récent"
              action={
                <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)}>
                  {showHistory ? (
                    <><Icon name="chevron-up" size={16} /> Masquer</>
                  ) : (
                    <><Icon name="chevron-down" size={16} /> Afficher</>
                  )}
                </Button>
              }
            />
          </CardHeader>
          <CardBody>
            {showHistory && history.length > 0 ? (
              <div className="history-list">
                {history.map((item) => {
                  const itemResult = RESULT_STATES[item.result];
                  return (
                    <div key={item.id} className="history-item">
                      <div className="history-result">
                        <StatusChip value={itemResult.chip} size="sm" />
                      </div>
                      <div className="history-info">
                        <div className="history-main">
                          <span className="history-drug">{item.drug}</span>
                          <span className="history-code">{item.code}</span>
                        </div>
                        <div className="history-meta">
                          <span>Lot: {item.lot}</span>
                          <span>{item.city}</span>
                          <span>{new Date(item.date).toLocaleDateString('fr-FR')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="history-empty">
                <Icon name="history" size={24} />
                Aucun historique — vos vérifications apparaîtront ici.
              </p>
            )}
          </CardBody>
        </section>

        {/* Important Notice */}
        <section className="card important-notice" aria-labelledby="notice-title">
          <CardHeader>
            <SectionHeader id="notice-title" title="Important" />
          </CardHeader>
          <CardBody>
            <ul className="notice-list">
              <li>
                <Icon name="alert-triangle" size={18} />
                <strong>Seule l'autorité nationale du médicament confirme un produit falsifié.</strong>
                Ce module affiche 3 états : authentifié, non vérifiable, ou suspect avec signalement.
              </li>
              <li>
                <Icon name="shield" size={18} />
                <strong>Votre signalement est anonyme.</strong> Seule la ville est enregistrée pour la carte des signalements.
              </li>
              <li>
                <Icon name="pill" size={18} />
                <strong>En cas de doute : ne prenez pas le médicament.</strong> Consultez un pharmacien ou un médecin de la plateforme.
              </li>
              <li>
                <Icon name="globe" size={18} />
                <strong>Disponible par SMS.</strong> Envoyez le code au numéro court indiqué pour votre pays.
              </li>
            </ul>
          </CardBody>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p>Module actif uniquement dans les pays avec protocole d'accord autorité nationale · <Link to="/legal/charte-ia">Charte IA</Link> · <Link to="/legal/confidentialite">Confidentialité</Link></p>
        </div>
      </footer>
    </div>
  );
}