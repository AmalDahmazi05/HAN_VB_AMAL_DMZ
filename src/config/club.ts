/**
 * ════════════════════════════════════════════════════════════════════════════
 *  CONFIGURATION CENTRALISÉE DU CLUB HANVB
 *  C'est le SEUL fichier à modifier pour adapter les textes, contacts, catégories,
 *  lieux, statistiques, palmarès, réseaux sociaux et documents de la saison.
 *
 *  ▸ Toute valeur égale à TODO (« À MODIFIER ») est automatiquement MASQUÉE à
 *    l'écran : remplacez-la par la vraie valeur pour qu'elle apparaisse.
 *  ▸ Après modification : `npm run build` puis redéployer.
 * ════════════════════════════════════════════════════════════════════════════
 */

/** Marqueur des valeurs à compléter. Jamais affiché à l'écran. */
export const TODO = 'À MODIFIER' as const;

/** Vrai si la valeur est renseignée (non vide et différente de TODO). */
export function isSet<T>(value: T | typeof TODO | null | undefined | ''): value is T {
  return value !== undefined && value !== null && value !== '' && value !== TODO;
}

export type Locale = 'fr' | 'ar';
export type Bilingual = { fr: string; ar: string };
export type Sex = 'M' | 'F';

// ─────────────────────────────────────────────────────────────────────────────
// 1. IDENTITÉ
// ─────────────────────────────────────────────────────────────────────────────
export const club = {
  name: { fr: 'Hilal Athlétique Nador Volley-ball', ar: 'الهلال الرياضي الناظوري – كرة الطائرة' } as Bilingual,
  shortName: 'HANVB',
  foundedYear: 2022, // Création de la section volley-ball
  city: { fr: 'Nador', ar: 'الناظور' } as Bilingual,
  slogan: { fr: 'Le volley-ball, notre passion', ar: 'الكرة الطائرة، شغفنا' } as Bilingual,
  heroTitle: { fr: 'HANVB – Le volley-ball, notre passion', ar: 'نادي الهلال الناظوري للكرة الطائرة' } as Bilingual,
  /** Phrases qui défilent dans le bandeau (marquee). */
  marquee: {
    fr: ['Le volley-ball, notre passion', 'Nador', 'Depuis 2022', 'Esprit d\'équipe', 'Filles & garçons', 'Salle & beach-volley'],
    ar: ['الكرة الطائرة، شغفنا', 'الناظور', 'منذ 2022', 'روح الفريق', 'إناث وذكور', 'القاعة والشاطئ'],
  },
  logo: '/images/logo-hanvb.png',
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. CONTACT & RÉSEAUX
// ─────────────────────────────────────────────────────────────────────────────
export const contact = {
  email: TODO as string, // ex. 'contact@hanvb.ma'
  phone: TODO as string, // ex. '+212 6 00 00 00 00'
  whatsapp: TODO as string, // optionnel, même format que phone
  address: { fr: TODO as string, ar: TODO as string }, // adresse postale du club
};

/** Créatrice de la plateforme (signature du pied de page). */
export const credits = {
  name: { fr: 'Amal DAHMAZI', ar: 'أمل دحمازي' } as Bilingual,
  linkedin: 'https://www.linkedin.com/in/amal-dahmazi-7217562b1',
};

export const social = {
  instagram: 'https://www.instagram.com/hilalnador_volleyball/',
  instagramHandle: '@hilalnador_volleyball',
  facebook: 'https://www.facebook.com/p/Club-Hilal-Ath%C3%A9ltique-Nador-Volley-ball-61561469993020/',
  facebookName: 'Club Hilal Athlétique Nador Volley-ball',
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. PRÉSENTATION, PRÉSIDENT, PALMARÈS
// ─────────────────────────────────────────────────────────────────────────────
export const presentation = {
  text: {
    fr: "Née à Nador en 2022, la section volley-ball du Hilal Athlétique est un club jeune, dynamique et ambitieux. Des plus petits du mini-volley jusqu'aux seniors, filles et garçons s'entraînent ensemble avec une même exigence : progresser, se dépasser et porter haut les couleurs vert et blanc de notre ville, en salle comme sur le sable.",
    ar: 'تأسس فرع الكرة الطائرة للهلال الرياضي الناظوري سنة 2022، وهو نادٍ شاب وطموح ومفعم بالحيوية. من صغار الكرة الطائرة المصغرة إلى الكبار، يتدرب الفتيات والفتيان معاً بنفس الطموح: التقدم وتجاوز الذات ورفع ألوان مدينتنا الخضراء والبيضاء عالياً، في القاعة كما على الرمال.',
  } as Bilingual,
  values: [
    { fr: 'Passion', ar: 'الشغف' },
    { fr: 'Respect', ar: 'الاحترام' },
    { fr: 'Esprit d\'équipe', ar: 'روح الفريق' },
    { fr: 'Ambition', ar: 'الطموح' },
  ] as Bilingual[],
  president: {
    name: TODO as string, // ex. 'Prénom Nom'
    photo: TODO as string, // ex. '/images/president.webp' (déposer le fichier dans public/images)
    quote: { fr: TODO as string, ar: TODO as string },
  },
  /** Palmarès : ajoutez une ligne par titre. Laisser vide = section masquée. */
  honours: [
    { year: '2026', title: { fr: "Championnes de la Ligue de l'Oriental (Cadettes)", ar: 'بطلات عصبة الشرق (الفتيات)' } },
  ] as { year: string; title: Bilingual }[],
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. STATISTIQUES DE L'ACCUEIL (compteurs animés)
//    « members » : si TODO, le site affiche automatiquement le nombre de
//    membres validés en base. Les autres valeurs à TODO sont masquées.
// ─────────────────────────────────────────────────────────────────────────────
export const stats = {
  members: TODO as number | typeof TODO,
  teams: TODO as number | typeof TODO,
  // 5 catégories : Mini-volley, Minime, Cadet, Junior, Senior (Senior Homme et Senior Femme comptent pour une)
  categories: 5 as number | typeof TODO,
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. LIEUX D'ENTRAÎNEMENT (sans horaires : le planning est géré dans l'appli)
// ─────────────────────────────────────────────────────────────────────────────
export const locations = [
  {
    key: 'salle-omnisport',
    name: { fr: 'Salle omnisport de Nador', ar: 'القاعة المتعددة الرياضات بالناظور' },
    mapsQuery: 'Salle omnisport Nador Maroc',
    kind: 'indoor' as const,
  },
  {
    key: 'centre-protection-enfance',
    name: { fr: "Centre de Protection de l'Enfance de Nador", ar: 'مركز حماية الطفولة الناظور' },
    mapsQuery: "Centre de Protection de l'Enfance Nador Maroc",
    kind: 'center' as const,
  },
];
export type LocationKey = (typeof locations)[number]['key'];
/** Clé spéciale utilisée par le planning pour « Autre lieu ». */
export const OTHER_LOCATION = 'other';

// ─────────────────────────────────────────────────────────────────────────────
// 6. SAISON & DOCUMENTS À TÉLÉCHARGER
//    Chaque saison : remplacez le PDF dans public/documents/ et mettez à jour ici.
// ─────────────────────────────────────────────────────────────────────────────
export const season = {
  label: '2026/2027',
  /** Date de référence pour le calcul de la catégorie (âge atteint à cette date).
   *  Mettre null pour utiliser l'âge au jour de l'inscription. */
  ageReferenceDate: '2026-12-31' as string | null,
  registrationOpen: true,
};

export const documents = {
  authorizationAndMedical: {
    url: '/documents/autorisation-certificat-2026-2027.pdf',
    fileName: 'HANVB-autorisation-certificat-2026-2027.pdf',
    title: {
      fr: 'Autorisation paternelle pour les mineurs + Certificat médical d\'aptitude physique – saison 2026/2027',
      ar: 'الإذن الأبوي للقاصرين + الشهادة الطبية للأهلية البدنية – موسم 2026/2027',
    } as Bilingual,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. CATÉGORIES FONCTIONNELLES
//    Utilisées par : inscription (proposition automatique), planning, annonces,
//    espace admin, droits des entraîneurs. Les règles d'âge sont modifiables.
//    maxAge = âge maximum inclus ; minAge = âge minimum inclus.
//    sex = null → mixte ; sinon catégorie réservée à ce sexe.
// ─────────────────────────────────────────────────────────────────────────────
export type CategoryCode = 'mini' | 'minime' | 'cadet' | 'junior' | 'senior_m' | 'senior_f';

export interface Category {
  code: CategoryCode;
  label: Bilingual;
  /** Libellé genré facultatif (ex. Cadet / Cadette). */
  labelBySex?: Partial<Record<Sex, Bilingual>>;
  minAge?: number;
  maxAge?: number;
  sex: Sex | null;
}

export const categories: Category[] = [
  { code: 'mini', label: { fr: 'Mini-volley', ar: 'الكرة الطائرة المصغرة' }, maxAge: 11, sex: null },
  {
    code: 'minime',
    label: { fr: 'Minime', ar: 'الصغار' },
    labelBySex: { M: { fr: 'Minime Garçon', ar: 'الصغار ذكور' }, F: { fr: 'Minime Fille', ar: 'الصغيرات إناث' } },
    minAge: 12,
    maxAge: 14,
    sex: null,
  },
  {
    code: 'cadet',
    label: { fr: 'Cadet(te)', ar: 'الفتيان / الفتيات' },
    labelBySex: { M: { fr: 'Cadet', ar: 'الفتيان' }, F: { fr: 'Cadette', ar: 'الفتيات' } },
    minAge: 15,
    maxAge: 16,
    sex: null,
  },
  {
    code: 'junior',
    label: { fr: 'Junior', ar: 'الشبان' },
    labelBySex: { M: { fr: 'Junior Garçon', ar: 'الشبان ذكور' }, F: { fr: 'Junior Fille', ar: 'الشابات إناث' } },
    minAge: 17,
    maxAge: 18,
    sex: null,
  },
  { code: 'senior_m', label: { fr: 'Senior Homme', ar: 'الكبار رجال' }, minAge: 19, sex: 'M' },
  { code: 'senior_f', label: { fr: 'Senior Femme', ar: 'الكبار سيدات' }, minAge: 19, sex: 'F' },
];

// ─────────────────────────────────────────────────────────────────────────────
// 8. CATÉGORIES AFFICHÉES SUR L'ACCUEIL (vitrine uniquement)
//    Liste INDÉPENDANTE des catégories fonctionnelles : la modifier n'a aucun
//    effet sur l'inscription, le planning ou l'admin.
// ─────────────────────────────────────────────────────────────────────────────
export const homeCats: { key: string; label: Bilingual; tagline: Bilingual; image: string; tone: 'white' | 'black' }[] = [
  { key: 'minime-fille', label: { fr: 'Minime Fille', ar: 'الصغيرات' }, tagline: { fr: 'Apprendre, jouer, grandir ensemble', ar: 'نتعلم ونلعب ونكبر معاً' }, image: 'galerie-3', tone: 'white' },
  { key: 'minime-garcon', label: { fr: 'Minime Garçon', ar: 'الصغار' }, tagline: { fr: 'Les bases du jeu et le goût de l\'effort', ar: 'أساسيات اللعب وحب المجهود' }, image: 'galerie-4', tone: 'black' },
  { key: 'cadette', label: { fr: 'Cadette', ar: 'الفتيات' }, tagline: { fr: 'Technique, caractère et compétition', ar: 'تقنية وشخصية ومنافسة' }, image: 'galerie-3', tone: 'white' },
  { key: 'cadet', label: { fr: 'Cadet', ar: 'الفتيان' }, tagline: { fr: 'Puissance, précision, esprit d\'équipe', ar: 'قوة ودقة وروح الفريق' }, image: 'galerie-4', tone: 'black' },
  { key: 'senior-homme', label: { fr: 'Senior Homme', ar: 'الكبار رجال' }, tagline: { fr: 'L\'équipe fanion du club', ar: 'الفريق الأول للنادي' }, image: 'galerie-1', tone: 'black' },
];

// ─────────────────────────────────────────────────────────────────────────────
// 9. GALERIE PAR DÉFAUT (affichée tant qu'aucune photo n'est ajoutée via l'admin)
// ─────────────────────────────────────────────────────────────────────────────
export const defaultGallery: { image: string; alt: Bilingual }[] = [
  { image: 'galerie-1', alt: { fr: 'Équipe masculine senior en salle', ar: 'فريق الرجال داخل القاعة' } },
  { image: 'galerie-2', alt: { fr: 'Séance de volley sur sable', ar: 'حصة الكرة الطائرة الشاطئية' } },
  { image: 'galerie-3', alt: { fr: 'Équipe féminine du club', ar: 'فريق الإناث بالنادي' } },
  { image: 'galerie-4', alt: { fr: 'Équipes de garçons', ar: 'فرق الذكور' } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 10. TENUES
// ─────────────────────────────────────────────────────────────────────────────
export const kits = [
  { key: 'women', label: { fr: 'Tenue Femmes', ar: 'لباس السيدات' }, desc: { fr: 'Blanche et verte', ar: 'أبيض وأخضر' }, image: 'kit-tenue-blanche-femmes', tone: 'white' as const },
  { key: 'men', label: { fr: 'Tenue Hommes', ar: 'لباس الرجال' }, desc: { fr: 'Noire et verte', ar: 'أسود وأخضر' }, image: 'kit-tenue-noire-hommes', tone: 'black' as const },
];

/** Commande des tenues (espace membre) : tailles proposées — à adapter selon le fournisseur. */
export const kitOrdering = {
  enabled: true,
  sizes: ['6 ans', '8 ans', '10 ans', '12 ans', '14 ans', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
  maxQuantity: 5,
};

// ─────────────────────────────────────────────────────────────────────────────
// 11. ANNONCES PAR DÉFAUT — À MODIFIER
//     Affichées sur l'accueil uniquement tant qu'aucune annonce publique n'existe
//     en base. Dès la première annonce publiée depuis l'admin, elles disparaissent.
// ─────────────────────────────────────────────────────────────────────────────
export const fallbackAnnouncements = [
  {
    id: 'cfg-1', // À MODIFIER
    title: { fr: 'Inscriptions ouvertes – saison 2026/2027', ar: 'التسجيلات مفتوحة – موسم 2026/2027' },
    body: {
      fr: "Les inscriptions sont ouvertes pour toutes les catégories. Téléchargez l'autorisation parentale et le certificat médical, puis complétez votre dossier en ligne.",
      ar: 'التسجيلات مفتوحة لجميع الفئات. حمّلوا الإذن الأبوي والشهادة الطبية، ثم أكملوا ملفكم عبر الإنترنت.',
    },
    date: '2026-09-01',
    important: true,
  },
  {
    id: 'cfg-2', // À MODIFIER
    title: { fr: 'Reprise des entraînements', ar: 'استئناف التداريب' },
    body: {
      fr: "Les séances reprennent à la Salle omnisport de Nador. Les horaires de chaque catégorie sont communiqués par les entraîneurs.",
      ar: 'تستأنف الحصص بالقاعة المتعددة الرياضات بالناظور. يُبلّغ المدربون مواعيد كل فئة.',
    },
    date: '2026-09-08',
    important: false,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 12. POSTES DE JEU (inscription, champ optionnel)
// ─────────────────────────────────────────────────────────────────────────────
export const positions: { code: string; label: Bilingual }[] = [
  { code: 'setter', label: { fr: 'Passeur / Passeuse', ar: 'ممرر' } },
  { code: 'outside', label: { fr: 'Réceptionneur-attaquant', ar: 'مستقبل مهاجم' } },
  { code: 'opposite', label: { fr: 'Pointu / Opposé', ar: 'مهاجم مقابل' } },
  { code: 'middle', label: { fr: 'Central', ar: 'لاعب وسط' } },
  { code: 'libero', label: { fr: 'Libéro', ar: 'ليبرو' } },
  { code: 'unknown', label: { fr: 'Je ne sais pas encore', ar: 'لا أعرف بعد' } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 13. RÈGLES DES DOCUMENTS D'INSCRIPTION
// ─────────────────────────────────────────────────────────────────────────────
export const uploadRules = {
  maxBytes: 5 * 1024 * 1024, // 5 Mo
  accept: ['image/jpeg', 'image/png', 'application/pdf'],
  acceptExt: '.jpg,.jpeg,.png,.pdf',
  /** Les images sont recompressées côté navigateur jusqu'à cette taille. */
  compressTargetMB: 1.2,
  compressMaxDimension: 2200,
  adultAge: 18,
};
