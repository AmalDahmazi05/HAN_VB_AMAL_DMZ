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
  name: { fr: 'Hilal Athlétique Nador Volley-ball', ar: 'الهلال الرياضي الناظوري للكرة الطائرة' } as Bilingual,
  shortName: 'HANVB',
  foundedYear: 2022, // Création de la section volley-ball
  city: { fr: 'Nador', ar: 'الناظور' } as Bilingual,
  slogan: { fr: 'Le volley-ball, notre passion', ar: 'الكرة الطائرة، شغفنا' } as Bilingual,
  heroTitle: { fr: 'HANVB – Le volley-ball, notre passion', ar: 'الهلال الرياضي الناظوري للكرة الطائرة' } as Bilingual,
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
  email: 'hilalnador.volleyball@gmail.com' as string,
  phone: '06 58 80 82 51' as string,
  whatsapp: '06 58 80 82 51' as string, // même format que phone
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
    fr: "Le HANVB, c'est bien plus qu'un club : c'est une famille née à Nador en 2022, unie par une même passion du volley-ball. Sur nos terrains, des minimes jusqu'aux seniors, filles et garçons apprennent à se battre pour chaque ballon, à se relever après chaque point perdu et à célébrer ensemble chaque victoire. Aujourd'hui, le club compte cinq équipes engagées dans les compétitions de la Fédération Royale Marocaine de Volley-Ball. Encadrés par des entraîneurs qualifiés, nos joueurs défendent les couleurs vert et blanc dans les championnats régionaux et nationaux, et nos cadettes ont déjà soulevé le trophée de la Ligue de l'Oriental 2026. Jeune, ambitieux et plein d'énergie, le Hilal Athlétique Nador n'en est qu'au début de son histoire. Et cette histoire, nous l'écrivons avec vous !",
    ar: 'بدأت الحكاية بالناظور سنة 2022 بحلم بسيط: أن نمنح الكرة الطائرة المكانة التي تستحقها في مدينتنا. وبعد مواسم قليلة، أصبح الهلال الرياضي الناظوري للكرة الطائرة يضم خمسة فرق مشاركة في منافسات الجامعة الملكية المغربية، وعشرات الفتيات والفتيان يتدربون كل أسبوع بنفس العزيمة على التطور، وأول لقب في الرصيد: فتياتنا بطلات عصبة الشرق 2026! من فئة الصغار إلى الكبار، وبإشراف مدربين مؤهلين، نتعلم القتال على كل كرة، والنهوض بعد كل نقطة، وتقاسم فرحة كل فوز. نادٍ شاب وطموح، وما زالت قصته في بدايتها… قصة نكتبها معكم!',
  } as Bilingual,
  values: [
    { fr: 'Discipline', ar: 'الانضباط' },
    { fr: 'Passion', ar: 'الشغف' },
    { fr: 'Exigence', ar: 'الجدية' },
  ] as Bilingual[],
  president: {
    name: TODO as string, // ex. 'Prénom Nom'
    photo: TODO as string, // ex. '/images/president.webp' (déposer le fichier dans public/images)
    quote: { fr: TODO as string, ar: TODO as string },
  },
  /** Palmarès : ajoutez une ligne par titre. Laisser vide = section masquée. */
  honours: [
    { year: '2026', title: { fr: "Championnes de la Ligue de l'Oriental (Cadettes)", ar: 'بطلات عصبة الشرق (الفتيات)' } },
    { year: '2026', title: { fr: "Championnes de la Ligue de l'Oriental (Minimes Filles)", ar: 'بطلات عصبة الشرق (الصغيرات)' } },
    { year: '2026', title: { fr: "Vice-champions de la Ligue de l'Oriental (Cadets)", ar: 'وصيف بطل عصبة الشرق (الفتيان)' } },
    { year: '2026', title: { fr: "Vice-champions de la Ligue de l'Oriental (Minimes Garçons)", ar: 'وصيف بطل عصبة الشرق (الصغار)' } },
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
  // 5 équipes engagées dans les compétitions officielles de la FRMVB (vitrine de l'accueil)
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
      fr: 'Autorisation parentale pour les mineurs + Certificat médical d\'aptitude physique – saison 2026/2027',
      ar: 'ترخيص ولي الأمر للقاصرين + الشهادة الطبية للأهلية البدنية – موسم 2026/2027',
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
export type CategoryCode = 'minime' | 'cadet' | 'junior' | 'senior_m' | 'senior_f';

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
  // Âges selon les catégories de la FRMVB (âge atteint à la date de référence de la saison)
  {
    code: 'minime',
    label: { fr: 'Minimes', ar: 'الصغار / الصغيرات' },
    labelBySex: { M: { fr: 'Minime Garçon', ar: 'الصغار' }, F: { fr: 'Minime Fille', ar: 'الصغيرات' } },
    maxAge: 14, // moins de 15 ans (U15)
    sex: null,
  },
  {
    code: 'cadet',
    label: { fr: 'Cadets / Cadettes', ar: 'الفتيان / الفتيات' },
    labelBySex: { M: { fr: 'Cadet', ar: 'الفتيان' }, F: { fr: 'Cadette', ar: 'الفتيات' } },
    minAge: 15,
    maxAge: 17, // moins de 18 ans (U18)
    sex: null,
  },
  {
    code: 'junior',
    label: { fr: 'Juniors', ar: 'الشبان / الشابات' },
    labelBySex: { M: { fr: 'Junior Homme', ar: 'الشبان' }, F: { fr: 'Junior Dame', ar: 'الشابات' } },
    minAge: 18,
    maxAge: 20, // moins de 21 ans (U21)
    sex: null,
  },
  { code: 'senior_m', label: { fr: 'Senior Homme', ar: 'الكبار' }, minAge: 21, sex: 'M' },
  { code: 'senior_f', label: { fr: 'Senior Dame', ar: 'الكبيرات' }, minAge: 21, sex: 'F' },
];

/** Tranche d'âge lisible d'une catégorie, calculée depuis ses règles (ex. « 15 – 17 ans »). */
export function ageRangeLabel(code: CategoryCode, locale: 'fr' | 'ar'): string {
  const c = categories.find((x) => x.code === code);
  if (!c) return '';
  const { minAge: lo, maxAge: hi } = c;
  if (lo != null && hi != null) return locale === 'fr' ? `${lo} – ${hi} ans` : `من ${lo} إلى ${hi} سنة`;
  if (hi != null) return locale === 'fr' ? `Moins de ${hi + 1} ans` : `أقل من ${hi + 1} سنة`;
  if (lo != null) return locale === 'fr' ? `${lo} ans et plus` : `${lo} سنة فما فوق`;
  return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CATÉGORIES AFFICHÉES SUR L'ACCUEIL (vitrine uniquement)
//    Liste INDÉPENDANTE des catégories fonctionnelles : la modifier n'a aucun
//    effet sur l'inscription, le planning ou l'admin.
// ─────────────────────────────────────────────────────────────────────────────
export const homeCats: { key: string; category: CategoryCode; label: Bilingual; tagline: Bilingual; image: string; tone: 'white' | 'black' }[] = [
  { key: 'minime-fille', category: 'minime', label: { fr: 'Minime Fille', ar: 'الصغيرات' }, tagline: { fr: 'Apprendre, jouer, grandir ensemble', ar: 'نتعلم ونلعب ونكبر معاً' }, image: 'galerie-3', tone: 'white' },
  { key: 'minime-garcon', category: 'minime', label: { fr: 'Minime Garçon', ar: 'الصغار' }, tagline: { fr: 'Les bases du jeu et le goût de l\'effort', ar: 'أساسيات اللعب وحب المجهود' }, image: 'galerie-4', tone: 'black' },
  { key: 'cadette', category: 'cadet', label: { fr: 'Cadette', ar: 'الفتيات' }, tagline: { fr: 'Technique, caractère et compétition', ar: 'تقنية وشخصية ومنافسة' }, image: 'galerie-3', tone: 'white' },
  { key: 'cadet', category: 'cadet', label: { fr: 'Cadet', ar: 'الفتيان' }, tagline: { fr: 'Puissance, précision, esprit d\'équipe', ar: 'قوة ودقة وروح الفريق' }, image: 'galerie-4', tone: 'black' },
  { key: 'senior-homme', category: 'senior_m', label: { fr: 'Senior Homme', ar: 'الكبار' }, tagline: { fr: 'L\'équipe fanion du club', ar: 'الفريق الأول للنادي' }, image: 'galerie-1', tone: 'black' },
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
  { key: 'women', label: { fr: 'Tenue Femmes', ar: 'قميص السيدات' }, desc: { fr: 'Blanche et verte', ar: 'أبيض وأخضر' }, image: 'kit-tenue-blanche-femmes', tone: 'white' as const },
  { key: 'men', label: { fr: 'Tenue Hommes', ar: 'قميص الرجال' }, desc: { fr: 'Noire et verte', ar: 'أسود وأخضر' }, image: 'kit-tenue-noire-hommes', tone: 'black' as const },
];

/** Commande des tenues (espace membre) : tailles proposées — à adapter selon le fournisseur. */
export const kitOrdering = {
  enabled: true,
  sizes: ['6 ans', '8 ans', '10 ans', '12 ans', '14 ans', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
  maxQuantity: 5,
};

/** Libellé d'une taille dans la langue affichée (la valeur enregistrée reste « 10 ans », « M »…). */
export function sizeLabel(size: string, locale: 'fr' | 'ar'): string {
  const m = /^(\d+) ans$/.exec(size);
  if (!m || locale === 'fr') return size;
  const n = Number(m[1]);
  return `${n} ${n <= 10 ? 'سنوات' : 'سنة'}`;
}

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
      ar: 'التسجيلات مفتوحة لجميع الفئات. حمّلوا ترخيص ولي الأمر والشهادة الطبية، ثم أكملوا ملفكم عبر الإنترنت.',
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
