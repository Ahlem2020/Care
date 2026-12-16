import mobile from '../assets/mobile.webp';
import tablette from '../assets/tablette.webp';
import verification from '../assets/verification.webp';
import appel from '../assets/appel.webp';
import ethique from '../assets/ethique.webp';
import confidentialite from '../assets/confidentialite.webp';
import famille from '../assets/famille.webp';
import medecin from '../assets/medecin.webp';

// Shared public blog fixtures (no full body content supplied yet).
export const BLOG_POSTS = [
  {
    slug: 'lancement-pilote-senegal-cote-ivoire',
    title: 'Lancement du pilote Med\'in Africa au Sénégal et en Côte d\'Ivoire',
    excerpt: 'Après 18 mois de développement, la plateforme de téléconsultation gratuite ouvre ses portes aux premiers patients et médecins bénévoles dans deux pays pilotes.',
    author: 'Dr. Aminata Sow',
    role: 'Directrice médicale',
    date: '2026-12-01',
    category: 'Lancement',
    readTime: '5 min',
    image: mobile,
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
    image: tablette,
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
    image: verification,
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
    image: appel,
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
    image: ethique,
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
    image: confidentialite,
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
    image: famille,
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
    image: medecin,
    featured: false,
  },
];

export const CATEGORIES = [
  'Tous',
  'Lancement',
  'IA & Santé',
  'Sécurité',
  'Éthique',
  'Guide pratique',
  'Témoignages',
];
