import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/ui';
import './Legal.css';

const LEGAL_PAGES = {
  mentions: {
    title: 'Mentions légales',
    lastUpdated: '2026-12-01',
    content: `
      <h3>Éditeur</h3>
      <p><strong>Association Med'in Africa</strong><br>
      Association loi 1901 à but non lucratif<br>
      Siège social : 15 rue de la Santé, 75013 Paris, France<br>
      SIRET : XXXXXXXXXXXX<br>
      RNA : WXXXXXXXX<br>
      Directrice de la publication : Dr. Aminata Sow</p>

      <h3>Hébergement</h3>
      <p><strong>Infrastructure cloud :</strong> Fournisseur certifié HDS (Hébergeur Données de Santé) pour les données françaises<br>
      <strong>Pays pilotes :</strong> Hébergement local dans chaque pays (Sénégal, Côte d'Ivoire) conforme aux lois nationales<br>
      <strong>Sauvegardes :</strong> Quotidiennes, chiffrées, répliquées en seconde région</p>

      <h3>Développement</h3>
      <p>Code source : <a href="https://github.com/medinafrica" target="_blank" rel="noopener">github.com/medinafrica</a><br>
      Licence : AGPL-3.0 (code application) / Licences permissives (dépendances)<br>
      Stack : React 18, Vite 5, Tailwind CSS 4, FastAPI, PostgreSQL 16, pgvector</p>

      <h3>Contact</h3>
      <p>Email : <a href="mailto:contact@medinafrica.org">contact@medinafrica.org</a><br>
      Délégué à la protection des données (DPO) : <a href="mailto:dpo@medinafrica.org">dpo@medinafrica.org</a></p>

      <h3>Propriété intellectuelle</h3>
      <p>Le code source est sous licence AGPL-3.0. Les contenus éditoriaux (articles, guides) sont sous licence CC BY-NC-SA 4.0.
      Les marques "Med'in Africa" et le logo sont déposés. Toute utilisation commerciale nécessite une autorisation écrite.</p>
    `,
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    lastUpdated: '2026-12-01',
    content: `
      <h3>1. Responsable de traitement</h3>
      <p>Association Med'in Africa (voir Mentions légales). DPO : dpo@medinafrica.org</p>

      <h3>2. Données collectées</h3>
      <h4>Patients :</h4>
      <ul>
        <li>Identité : téléphone (obligatoire), email (facultatif), nom, date de naissance, sexe, pays, langue</li>
        <li>Santé : antécédents, allergies, traitements, constantes, comptes rendus, ordonnances, documents (chiffrés champ par champ)</li>
        <li>Consentements : traitement données (RGPD + lois locales), usage IA (séparé, révocable)</li>
        <li>Technique : logs d'audit (acteur, action, ressource, motif, IP, horodatage), préférences hors ligne</li>
      </ul>
      <h4>Médecins :</h4>
      <ul>
        <li>Identité professionnelle : diplômes, numéro Ordre, spécialités, langues, pays d'exercice</li>
        <li>Justificatifs : pièce d'identité, diplôme, attestation Ordre (chiffrés, accès vérificateurs seulement)</li>
        <li>Activité : agenda, consultations, notes, prescriptions, usage IA</li>
      </ul>

      <h3>3. Finalités & Bases légales</h3>
      <table style="width:100%; border-collapse:collapse; margin:1rem 0;">
        <thead><tr style="background:var(--color-ground-alt);"><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Finalité</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Base légale</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Durée</th></tr></thead>
        <tbody>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">Téléconsultation & dossier médical</td><td style="padding:8px; border:1px solid var(--color-line);">Consentement explicite (Art. 9 RGPD)</td><td style="padding:8px; border:1px solid var(--color-line);">10 ans après dernière activité</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">Assistant IA (MedGemma 2)</td><td style="padding:8px; border:1px solid var(--color-line);">Consentement séparé, révocable</td><td style="padding:8px; border:1px solid var(--color-line);">Durée du consentement</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">Vérification médicaments</td><td style="padding:8px; border:1px solid var(--color-line);">Intérêt légitime (sécurité publique)</td><td style="padding:8px; border:1px solid var(--color-line);">Anonyme, ville seule conservée 2 ans</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">Audit & sécurité</td><td style="padding:8px; border:1px solid var(--color-line);">Obligation légale (RGPD Art. 32)</td><td style="padding:8px; border:1px solid var(--color-line);">6 ans</td></tr>
        </tbody>
      </table>

      <h3>4. Partage des données</h3>
      <ul>
        <li><strong>Médecins traitants :</strong> Accès au dossier pendant la prise en charge seulement (lien de soin tracé)</li>
        <li><strong>Vérificateurs pays :</strong> Accès aux justificatifs médecins (chiffrés, déchiffrés à la volée)</li>
        <li><strong>Autorités nationales médicaments :</strong> Signalements anonymisés (ville seule)</li>
        <li><strong>Sous-traitants techniques :</strong> Cloud HDS, APIs SMS/WhatsApp, IA (vLLM/Ollama) — contrats DPA signés</li>
        <li><strong>Jamais :</strong> Vente de données, publicité, profilage, transfert hors pays sans accord</li>
      </ul>

      <h3>5. Sécurité</h3>
      <ul>
        <li>Chiffrement au repos AES-256, champ par champ pour données santé</li>
        <li>Clés en KMS (rotation annuelle), TLS 1.3 partout, HSTS, CSP stricte</li>
        <li>Audit trail append-only (trigger PostgreSQL interdisant MAJ/SUP)</li>
        <li>Test d'intrusion externe annuel, SAST à chaque déploiement</li>
      </ul>

      <h3>6. Vos droits</h3>
      <ul>
        <li>Accès, rectification, effacement, portabilité, limitation, opposition</li>
        <li>Retrait du consentement (données + IA) à tout moment</li>
        <li>Export complet du dossier (PDF + JSON FHIR) / Suppression sur demande</li>
        <li>Exercice : <a href="mailto:dpo@medinafrica.org">dpo@medinafrica.org</a> — Réponse sous 30 jours</li>
        <li>Réclamation CNIL (France) ou autorité locale</li>
      </ul>

      <h3>7. Transferts internationaux</h3>
      <p>Données santé hébergées dans le pays du patient. Seuls les logs techniques anonymisés peuvent transiter par l'UE (cloud HDS). Aucun transfert vers pays non adéquats sans garanties appropriées (SCC).</p>
    `,
  },
  cgu: {
    title: 'Conditions générales d\'utilisation',
    lastUpdated: '2026-12-01',
    content: `
      <h3>1. Objet</h3>
      <p>Med'in Africa est une plateforme de téléconsultation gratuite mettant en relation patients et médecins bénévoles vérifiés en Afrique francophone. L'accès est gratuit, sans publicité, sans vente de données.</p>

      <h3>2. Acceptation</h3>
      <p>En créant un compte ou en utilisant la plateforme, vous acceptez ces CGU, la Politique de confidentialité et la Charte IA. Les CGU sont versionnées ; la version en vigueur est celle publiée sur le site.</p>

      <h3>3. Compte patient</h3>
      <ul>
        <li>Inscription par téléphone + OTP (email facultatif)</li>
        <li>Un compte par personne (identifié par téléphone)</li>
        <li>Consentements séparés : données (obligatoire) / IA (facultatif, révocable)</li>
        <li>Profil aidant : lien de parenté déclaré et validé</li>
      </ul>

      <h3>4. Compte médecin</h3>
      <ul>
        <li>Inscription soumise à vérification (diplôme, Ordre, pièce d'identité, visio entretien)</li>
        <li>Statuts : en attente → entretien → validé / refusé (motif communiqué)</li>
        <li>Engagement : charte éthique (gratuité, confidentialité, responsabilité, formation)</li>
        <li>2FA obligatoire (TOTP ou SMS)</li>
        <li>Activité bénévole uniquement sur la plateforme (pas de facturation patient)</li>
      </ul>

      <h3>5. Téléconsultation</h3>
      <ul>
        <li>Vidéo/audio/messagerie selon connexion — Chiffrement DTLS-SRTP</li>
        <li>Médecin responsable cliniquement — IA assistant seulement</li>
        <li>Notes structurées, ordonnance signée (QR code), documents partagés</li>
        <li>Accès d'urgence ("bris de glace") : motif obligatoire, journalisé, revu par comité</li>
        <li>Enregistrement audio/vidéo : désactivé par défaut, consentement explicite requis</li>
      </ul>

      <h3>6. Ordonnances & Médicaments</h3>
      <ul>
        <li>E-prescription depuis base pays (alertes interactions, dosages)</li>
        <li>PDF signé avec QR code vérifiable par pharmacien</li>
        <li>Module vérification médicaments : 3 états (authentifié / non vérifiable / suspect+signalement)</li>
        <li>Jamais verdict "faux" — seule l'autorité nationale confirme</li>
      </ul>

      <h3>7. IA MedGemma 2</h3>
      <ul>
        <li>8 cas d'usage : triage, résumé, aide décision, scores, images, dictée, traduction, emballage</li>
        <li>Règles d'urgence déterministes prioritaires sur le modèle</li>
        <li>Sorties = brouillons IA, relues et signées par le médecin</li>
        <li>Traçabilité : version modèle, prompt, sources, décision médecin</li>
        <li>Évaluation 300 cas cliniques africains avant activation</li>
      </ul>

      <h3>8. Responsabilités</h3>
      <ul>
        <li>Plateforme : mise à disposition technique, vérification médecins, sécurité données</li>
        <li>Médecin : responsabilité clinique pleine et entière (Code déontologie + loi locale)</li>
        <li>Patient : information loyale, respect rendez-vous, signalement effets indésirables</li>
        <li>Exclusion : usage commercial, détournement, fraude, atteinte sécurité</li>
      </ul>

      <h3>9. Modification / Résiliation</h3>
      <p>CGU modifiables avec préavis 30 jours (notification email/SMS). Résiliation compte à tout moment (suppression données sous 30 jours). Version archivée accessible.</p>

      <h3>10. Droit applicable / Litiges</h3>
      <p>Droit français (siège association). Médiation préalable obligatoire. Tribunaux compétents : Paris. Pour patients/docteurs hors France : loi locale du pays pilote s'applique en sus.</p>
    `,
  },
  'charte-ia': {
    title: 'Charte IA — MedGemma 2',
    lastUpdated: '2026-12-01',
    content: `
      <h3>Principes fondateurs</h3>
      <ol>
        <li><strong>Médecin dans la boucle :</strong> L'IA propose, le médecin dispose. Aucune décision clinique autonome.</li>
        <li><strong>Règles de sécurité prioritaires :</strong> Règles d'urgence déterministes (codées en dur) toujours exécutées avant le modèle et prioritaires sur lui.</li>
        <li><strong>Transparence :</strong> Toute sortie IA étiquetée "brouillon IA", sources citées, version modèle tracée.</li>
        <li><strong>Consentement patient :</strong> Usage IA = consentement séparé, révocable, granulaire (par cas d'usage).</li>
        <li><strong>Évaluation continue :</strong> 300 cas cliniques africains notés par 3 médecins avant activation. Réévaluation à chaque version.</li>
      </ol>

      <h3>Cas d'usage autorisés (v1 pilote)</h3>
      <table style="width:100%; border-collapse:collapse; margin:1rem 0;">
        <thead><tr style="background:var(--color-ground-alt);"><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">ID</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Cas d'usage</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Entrée</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Sortie</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Garde-fou</th></tr></thead>
        <tbody>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-01</td><td style="padding:8px; border:1px solid var(--color-line);">Pré-triage patient</td><td style="padding:8px; border:1px solid var(--color-line);">Questionnaire, âge, sexe, antécédents</td><td style="padding:8px; border:1px solid var(--color-line);">Niveau urgence 1-4, résumé médecin</td><td style="padding:8px; border:1px solid var(--color-line);">Règles alerte codées en dur, prioritaires</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-02</td><td style="padding:8px; border:1px solid var(--color-line);">Résumé clinique</td><td style="padding:8px; border:1px solid var(--color-line);">Dossier FHIR patient</td><td style="padding:8px; border:1px solid var(--color-line);">Synthèse 10 lignes + liens pièces</td><td style="padding:8px; border:1px solid var(--color-line);">Affiché "brouillon IA"</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-03</td><td style="padding:8px; border:1px solid var(--color-line);">Aide à la décision</td><td style="padding:8px; border:1px solid var(--color-line);">Question médecin + contexte patient</td><td style="padding:8px; border:1px solid var(--color-line);">Réponse citant recommandations OMS/ministères</td><td style="padding:8px; border:1px solid var(--color-line);">Pas de réponse sans source ; sources cliquables</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-04</td><td style="padding:8px; border:1px solid var(--color-line);">Scores & dosages</td><td style="padding:8px; border:1px solid var(--color-line);">Poids, âge, constantes</td><td style="padding:8px; border:1px solid var(--color-line);">Score calculé par outil déterministe, expliqué</td><td style="padding:8px; border:1px solid var(--color-line);">Calcul jamais fait par le modèle</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-05</td><td style="padding:8px; border:1px solid var(--color-line);">Pré-lecture images</td><td style="padding:8px; border:1px solid var(--color-line);">Photo peau, radio, fond d'œil</td><td style="padding:8px; border:1px solid var(--color-line);">Observations + hypothèses classées</td><td style="padding:8px; border:1px solid var(--color-line);">Mention "second avis", décision médecin</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-06</td><td style="padding:8px; border:1px solid var(--color-line);">Dictée & compte rendu</td><td style="padding:8px; border:1px solid var(--color-line);">Audio médecin</td><td style="padding:8px; border:1px solid var(--color-line);">Compte rendu structuré</td><td style="padding:8px; border:1px solid var(--color-line);">Relu et signé par médecin</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-07</td><td style="padding:8px; border:1px solid var(--color-line);">Traduction patient-médecin</td><td style="padding:8px; border:1px solid var(--color-line);">Messages écrits</td><td style="padding:8px; border:1px solid var(--color-line);">Texte traduit</td><td style="padding:8px; border:1px solid var(--color-line);">Texte original conservé et affiché</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">IA-08</td><td style="padding:8px; border:1px solid var(--color-line);">Analyse emballage médicament</td><td style="padding:8px; border:1px solid var(--color-line);">Photo boîte</td><td style="padding:8px; border:1px solid var(--color-line);">Anomalies détectées</td><td style="padding:8px; border:1px solid var(--color-line);">Alerte seulement, jamais verdict</td></tr>
        </tbody>
      </table>

      <h3>Modèle & Déploiement</h3>
      <ul>
        <li><strong>Modèle :</strong> MedGemma 2 (Google, déc. 2026) — 26B MoE (~58 Go VRAM) et E4B (~18 Go, offline)</li>
        <li><strong>Inférence cloud :</strong> vLLM sur GPU (crédits cloud ONG) — cible < 8s pour IA-02/03</li>
        <li><strong>Inférence locale :</strong> Ollama / llama.cpp (E4B) dans centres partenaires mal connectés</li>
        <li><strong>RAG :</strong> pgvector + guides OMS/ministères versionnés — sources citées dans réponses</li>
        <li><strong>Pas de réentraînement :</strong> Aucune donnée patient utilisée sans protocole comité éthique validé</li>
      </ul>

      <h3>Gouvernance IA</h3>
      <ul>
        <li>Comité médical (3 médecins minimum) valide chaque version avant production</li>
        <li>Métriques suivies : taux acceptation, modifications, rejets par cas d'usage</li>
        <li>Rapport qualité IA mensuel (tableau de bord back-office ADM-07)</li>
        <li>Conditions Google MedGemma validées par juriste santé</li>
      </ul>

      <h3>Interdits</h3>
      <ul>
        <li>Diagnostic autonome (interdit par principe)</li>
        <li>Prescription autonome</li>
        <li>Communication directe patient-IA sans médecin</li>
        <li>Utilisation données patient pour fine-tuning sans protocole éthique</li>
        <li>Contournement règles déterministes d'urgence</li>
      </ul>
    `,
  },
  cookies: {
    title: 'Politique des cookies',
    lastUpdated: '2026-12-01',
    content: `
      <h3>1. Qu'est-ce qu'un cookie ?</h3>
      <p>Petit fichier texte déposé sur votre terminal lors de la visite d'un site. Il permet de reconnaître votre navigateur, de mémoriser des préférences, ou de mesurer l'audience.</p>

      <h3>2. Cookies utilisés sur Med'in Africa</h3>
      <table style="width:100%; border-collapse:collapse; margin:1rem 0;">
        <thead><tr style="background:var(--color-ground-alt);"><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Nom</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Type</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Finalité</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Durée</th><th style="padding:8px; border:1px solid var(--color-line); text-align:left;">Consentement</th></tr></thead>
        <tbody>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">session_id</td><td style="padding:8px; border:1px solid var(--color-line);">Strictement nécessaire</td><td style="padding:8px; border:1px solid var(--color-line);">Authentification, session utilisateur</td><td style="padding:8px; border:1px solid var(--color-line);">Session (30 min médecin, 14j patient)</td><td style="padding:8px; border:1px solid var(--color-line);">Non (exempt)</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">csrf_token</td><td style="padding:8px; border:1px solid var(--color-line);">Strictement nécessaire</td><td style="padding:8px; border:1px solid var(--color-line);">Protection CSRF</td><td style="padding:8px; border:1px solid var(--color-line);">Session</td><td style="padding:8px; border:1px solid var(--color-line);">Non (exempt)</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">offline_cache</td><td style="padding:8px; border:1px solid var(--color-line);">Fonctionnel</td><td style="padding:8px; border:1px solid var(--color-line);">PWA hors ligne (dossier, RV, ordonnances)</td><td style="padding:8px; border:1px solid var(--color-line);">Jusqu'à suppression manuelle</td><td style="padding:8px; border:1px solid var(--color-line);">Oui (bandeau)</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">preferences</td><td style="padding:8px; border:1px solid var(--color-line);">Fonctionnel</td><td style="padding:8px; border:1px solid var(--color-line);">Langue, thème, pays, accessibilité</td><td style="padding:8px; border:1px solid var(--color-line);">1 an</td><td style="padding:8px; border:1px solid var(--color-line);">Oui (bandeau)</td></tr>
          <tr><td style="padding:8px; border:1px solid var(--color-line);">analytics_*</td><td style="padding:8px; border:1px solid var(--color-line);">Analytique (auto-hébergé)</td><td style="padding:8px; border:1px solid var(--color-line);">Mesure audience anonyme (Matomo/Piwik)</td><td style="padding:8px; border:1px solid var(--color-line);">13 mois</td><td style="padding:8px; border:1px solid var(--color-line);">Oui (bandeau)</td></tr>
        </tbody>
      </table>

      <h3>3. Pas de cookies tiers publicitaires</h3>
      <p>Med'in Africa n'utilise <strong>aucun</strong> cookie tiers à des fins publicitaires, de profilage, de suivi cross-site, ou de reciblage. Aucun pixel Facebook/Google/LinkedIn. Aucune donnée n'est partagée avec des régies publicitaires.</p>

      <h3>4. Gestion de votre consentement</h3>
      <ul>
        <li>Bandeau cookie à la première visite (choix granulaire par catégorie)</li>
        <li>Modifiable à tout moment via "Gérer les cookies" en bas de page</li>
        <li>Refus possible pour toutes les catégories non strictement nécessaires</li>
        <li>Retrait du consentement = suppression immédiate des cookies concernés</li>
      </ul>

      <h3>5. Cookies techniques (exemptés)</h3>
      <p>Les cookies strictement nécessaires au fonctionnement du service (session, sécurité CSRF, équilibrage de charge) sont exemptés de consentement (Art. 82 CNIL / ePrivacy). Ils ne peuvent être désactivés sans casser le service.</p>

      <h3>6. Analytics auto-hébergé</h3>
      <p>Nous utilisons Matomo (auto-hébergé, données en France/UE) pour la mesure d'audience. IP anonymisées (2 derniers octets masqués). Pas de suivi cross-site. Données conservées 13 mois max.</p>

      <h3>7. Contact</h3>
      <p>Questions : <a href="mailto:dpo@medinafrica.org">dpo@medinafrica.org</a></p>
    `,
  },
};

function getLegalSections(content) {
  return [...content.matchAll(/<h3>(.*?)<\/h3>/g)].map(([, title], index) => ({
    id: `legal-section-${index + 1}`,
    title,
  }));
}

function addLegalMarkup(content) {
  let sectionIndex = 0;
  return content
    .replace(/<h3>(.*?)<\/h3>/g, (_, title) => `<h3 id="legal-section-${++sectionIndex}">${title}</h3>`)
    .replace(/<table\b/g, '<div class="legal-table-wrap"><table')
    .replace(/<\/table>/g, '</table></div>');
}

export default function Legal() {
  const { page } = useParams();
  const navigate = useNavigate();
  const legalPage = LEGAL_PAGES[page];

  if (!legalPage) {
    return (
      <div className="legal public-home edition info-page legal-page">
        <PublicHeader />
        <main id="main-content" className="legal-not-found">
          <Icon name="alert-circle" size={40} aria-hidden="true" />
          <h1>Page juridique non trouvée</h1>
          <p>La page demandée n'existe pas.</p>
          <Link to="/legal/mentions" className="ml-button">
            <Icon name="chevron-left" size={16} />
            Mentions légales
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const sections = getLegalSections(legalPage.content);

  return (
    <div className="legal public-home edition info-page legal-page">
      <PublicHeader />
      <header className="legal-masthead">
        <div className="ml-wrap">
          <div className="legal-heading">
            <h1>{legalPage.title}</h1>
            <p className="legal-updated">
              <span>Dernière mise à jour</span>
              <time dateTime={legalPage.lastUpdated}>
                {new Date(legalPage.lastUpdated).toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </time>
            </p>
          </div>
          <span className="legal-masthead-mark" aria-hidden="true">
            <Icon name="file-text" size={56} />
          </span>
        </div>
      </header>
      <main id="main-content" className="container legal-main">
        <div className="legal-layout">
          <aside className="legal-rail">
            <nav aria-label="Documents juridiques">
              <h2>Documents</h2>
              <ul className="legal-doc-list">
              {Object.entries(LEGAL_PAGES).map(([key, value]) => (
                <li key={key}>
                  <Link
                    to={`/legal/${key}`}
                    className={key === page ? 'active' : ''}
                    aria-current={key === page ? 'page' : undefined}
                  >
                    {value.title}
                  </Link>
                </li>
              ))}
              </ul>
              <label className="legal-doc-select">
                <span>Choisir un document juridique</span>
                <select
                  aria-label="Choisir un document juridique"
                  value={page}
                  onChange={event => navigate(`/legal/${event.target.value}`)}
                >
                  {Object.entries(LEGAL_PAGES).map(([key, value]) => (
                    <option key={key} value={key}>{value.title}</option>
                  ))}
                </select>
              </label>
            </nav>
            {sections.length > 0 && (
              <details className="legal-toc">
                <summary>Dans cette page</summary>
                <ol>
                  {sections.map(section => (
                    <li key={section.id}>
                      <a href={`#${section.id}`}>{section.title}</a>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </aside>
          <article className="legal-content" aria-label={legalPage.title}>
            <div dangerouslySetInnerHTML={{ __html: addLegalMarkup(legalPage.content) }} />
          </article>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}