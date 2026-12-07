# HANVB – Hilal Athlétique Nador Volley-ball

Plateforme web officielle du club **HANVB** (الهلال الرياضي الناظوري – كرة الطائرة), section volley-ball créée en **2022** à Nador.

Site vitrine bilingue (français / arabe, RTL), inscriptions en ligne avec pièces justificatives, espace membre, planning et présences, annonces, et espace d'administration avec exports et sauvegardes.

| Couche | Technologies |
| --- | --- |
| Interface | React 18, TypeScript, Vite, Tailwind CSS, composants shadcn/ui (Radix), Framer Motion, Lenis |
| Données | Supabase : Auth, Postgres (RLS), Storage, Edge Functions (Deno), pg_cron |
| E-mails | Resend (via les Edge Functions) |
| Qualité | Vitest (tests unitaires), tests SQL des règles RLS, PWA installable |

---

## 1. Démarrage rapide (développement)

Prérequis : Node.js 20 ou plus, un projet Supabase (gratuit pour tester).

```bash
npm install
```

```bash
cp .env.example .env
```

Renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans `.env`, puis :

```bash
npm run dev
```

Le site s'ouvre sur http://localhost:5173.

### Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Vérification TypeScript + build de production dans `dist/` |
| `npm run preview` | Sert le build localement |
| `npm test` | Tests unitaires (âges, catégories, validations, i18n, export CSV) |
| `npm run test:rls` | Tests des règles de sécurité SQL sur un Postgres local (nécessite `postgresql` installé) |
| `npm run images` | Régénère les images optimisées (AVIF/WebP/JPG, icônes PWA) depuis `assets-src/` |
| `npm run pdf` | Régénère le PDF « autorisation parentale + certificat médical » (nécessite Playwright) |
| `npm run seed:admin` | Crée le premier administrateur (voir §3.4) |

---

## 2. Ce que vous devez modifier : `src/config/club.ts`

**Tout le contenu du club est centralisé dans un seul fichier : `src/config/club.ts`.**

Toute valeur égale à `'À MODIFIER'` est **automatiquement masquée** à l'écran : rien d'incomplet n'apparaît aux visiteurs. Remplacez-la par la vraie valeur pour qu'elle s'affiche.

| À compléter | Où dans `club.ts` |
| --- | --- |
| E-mail, téléphone, adresse du club | `contact` |
| Nom et photo du président | `presentation.president` (photo : déposer le fichier dans `public/images/`) |
| Texte de présentation, valeurs | `presentation` |
| Palmarès | `presentation.honours` (liste vide = message « notre histoire s'écrit depuis 2022 ») |
| Chiffres du hero (membres, équipes…) | `stats` |
| Annonces de secours (affichées tant qu'aucune annonce n'est publiée) | `fallbackAnnouncements` (2 entrées marquées `// À MODIFIER`) |
| Saison en cours, date de référence pour l'âge, inscriptions ouvertes | `season` |
| Règles d'âge des catégories d'inscription | `categories` (Minimes U15 ≤ 14, Cadets / Cadettes U18 15–17, Juniors U21 18–20, Seniors Hommes / Dames 21+) |
| Catégories présentées sur l'accueil (vitrine, indépendante des règles) | `homeCats` |
| Lieux d'entraînement | `locations` |
| Tailles proposées à la commande de tenues (et activation) | `kitOrdering` |
| Réseaux sociaux | `social` |

Après modification : `npm run build` puis redéployez (ou poussez sur Git si le déploiement est automatique).

### Remplacer le PDF de la saison

Le bouton « Télécharger l'autorisation parentale et le certificat médical (PDF) » (accueil + étape 2 de l'inscription) pointe vers `documents` dans `club.ts`.
Pour une nouvelle saison : déposez votre PDF dans `public/documents/` (ou lancez `npm run pdf -- 2027-2028`), puis mettez à jour le chemin dans `club.ts`.

### Images

Les photos sources sont dans `assets-src/` (logo, tenues, galerie). Après remplacement, lancez `npm run images` : les versions optimisées sont générées dans `public/images/`.
Les photos de la galerie peuvent aussi être gérées **sans code** depuis Administration → Galerie.

---

## 3. Mise en place de Supabase (production)

### 3.1 Créer le projet

1. Créez un projet sur https://supabase.com (région la plus proche : Europe, par exemple Francfort ou Paris).
2. **Recommandé : plan payant (Pro)**. Il apporte les sauvegardes quotidiennes automatiques de la base et l'absence de mise en pause. En plan gratuit, le projet est mis en pause après 7 jours sans activité : le workflow `.github/workflows/keep-alive.yml` et la tâche `hanvb-keep-alive` l'évitent, mais **il n'y a pas de sauvegarde quotidienne automatique** en gratuit (seul l'export hebdomadaire du §5 protège alors les données).

### 3.2 Appliquer les migrations

Avec la CLI Supabase (https://supabase.com/docs/guides/cli) :

```bash
npx supabase login
```

```bash
npx supabase link --project-ref VOTRE_REF_PROJET
```

```bash
npx supabase db push
```

Les migrations de `supabase/migrations/` créent, dans l'ordre : le schéma, les fonctions et déclencheurs, les règles RLS, les espaces de stockage (buckets) et les tâches planifiées.
Sans la CLI, vous pouvez coller chaque fichier, dans l'ordre, dans **SQL Editor**.

### 3.3 Authentification

Dans **Authentication → URL Configuration** :
- *Site URL* : l'URL publique du site (ex. `https://www.votre-domaine.ma`) ;
- *Redirect URLs* : ajoutez `https://www.votre-domaine.ma/**` (et `http://localhost:5173/**` pour le développement).

Dans **Authentication → Providers → Email** : laissez « Confirm email » activé.
Dans **Authentication → Email Templates** : collez les modèles bilingues de `supabase/templates/` (confirmation, réinitialisation, changement d'e-mail).
Pour des e-mails fiables, configurez un SMTP personnalisé (**Authentication → SMTP Settings**, par exemple avec Resend).

### 3.4 Premier administrateur

Les rôles (`member`, `coach`, `admin`) sont stockés dans la table `user_roles`, jamais dans le code. Pour créer le premier administrateur, renseignez dans `.env` (fichier local, jamais commité) :

```
SUPABASE_URL=…
SUPABASE_SERVICE_ROLE_KEY=…   (Settings → API → service_role : à garder secrète)
ADMIN_EMAIL=…
ADMIN_PASSWORD=…              (12 caractères minimum, lettres et chiffres)
ADMIN_FULL_NAME=…
```

```bash
npm run seed:admin
```

Le script est idempotent : relancé sur un compte existant, il ajoute seulement le rôle. Les autres rôles (entraîneurs, administrateurs) se gèrent ensuite depuis Administration → Rôles.
Supprimez ensuite `ADMIN_PASSWORD` du fichier `.env`.

### 3.5 Edge Functions et e-mails

```bash
npx supabase functions deploy notify
```

```bash
npx supabase functions deploy weekly-export --no-verify-jwt
```

```bash
npx supabase secrets set RESEND_API_KEY=… MAIL_FROM="HANVB <contact@votre-domaine.ma>" ADMIN_NOTIFY_EMAIL=… SITE_URL=https://www.votre-domaine.ma CRON_SECRET=…
```

- `notify` : alerte « nouvelle inscription à valider » envoyée à `ADMIN_NOTIFY_EMAIL`. **Aucun e-mail n'est envoyé aux membres** (choix du club) : ils suivent leur dossier, les décisions et les annonces dans leur espace.
- `weekly-export` : export complet (Excel + ZIP des pièces) chaque lundi, lien envoyé à `ADMIN_NOTIFY_EMAIL`.
- Sans `RESEND_API_KEY`, le site fonctionne normalement : seules les notifications ne partent pas.
- `CRON_SECRET` : une longue chaîne aléatoire (par exemple `openssl rand -hex 32`).

### 3.6 Tâches planifiées (pg_cron)

Dans **Database → Extensions**, activez `pg_cron` et `pg_net`, puis relancez la migration `20260901000400_schedules.sql` si elle avait été appliquée avant. Enfin, enregistrez deux secrets dans le coffre (SQL Editor) :

```sql
select vault.create_secret('https://VOTRE-REF.supabase.co', 'project_url');
select vault.create_secret('LA_MEME_VALEUR_QUE_CRON_SECRET', 'cron_secret');
```

Vérification : `select * from cron.job;` doit lister `hanvb-weekly-export` et `hanvb-keep-alive`.

---

## 4. Déploiement du site

### Vercel

1. Importez le dépôt Git sur https://vercel.com (framework détecté : Vite ; `vercel.json` est fourni).
2. Variables d'environnement : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`.
3. Déployez.

### Netlify

1. Importez le dépôt sur https://app.netlify.com (`netlify.toml` est fourni : build, redirections, en-têtes de sécurité).
2. Mêmes variables d'environnement que ci-dessus.
3. Déployez.

### Nom de domaine

1. Ajoutez votre domaine dans Vercel (*Settings → Domains*) ou Netlify (*Domain management*).
2. Chez votre registrar, créez les enregistrements DNS indiqués (CNAME `www` → fournisseur, A ou ALIAS pour la racine).
3. Le certificat HTTPS est automatique.
4. Mettez à jour `VITE_SITE_URL` (Vercel/Netlify), `SITE_URL` (secrets Supabase) et la *Site URL* de l'authentification Supabase, puis redéployez : le sitemap, les balises Open Graph et les liens des e-mails utilisent cette URL.

### Variables d'environnement : récapitulatif

| Variable | Où | Rôle |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Vercel / Netlify, `.env` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Vercel / Netlify, `.env` | Clé publique (protégée par RLS) |
| `VITE_SITE_URL` | Vercel / Netlify, `.env` | URL publique du site |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `.env` local uniquement | Script du premier administrateur |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME` | `.env` local uniquement | Premier administrateur |
| `RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL`, `SITE_URL`, `CRON_SECRET` | Secrets Supabase | Edge Functions |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Secrets GitHub (facultatif) | Workflow keep-alive |

**La clé `service_role` ne doit jamais être placée dans une variable `VITE_…`** : elle serait visible par tous les visiteurs.

---

## 5. Données, sécurité et sauvegardes

- **Source de vérité unique : Supabase.** Le navigateur ne conserve que la langue et le thème choisis.
- **Aucune expiration, aucun nettoyage automatique.** Les dossiers ne sont jamais supprimés par le système.
- **Suppression douce** : archiver un dossier renseigne `deleted_at` (restaurable). Seul un administrateur peut supprimer définitivement, après avoir tapé `SUPPRIMER` ; l'action est inscrite au journal d'audit.
- **Identifiants membres stables** `HANVB-AAAA-0001`, attribués par la base et jamais réutilisés.
- **Pièces justificatives** dans un bucket **privé** (`member-documents`), accessibles uniquement par liens signés valables 2 minutes.
- **RLS strictes** : un membre ne voit que ses dossiers (et ceux de ses enfants) ; un entraîneur, les joueurs de ses catégories (sans leurs pièces, hors photo) ; un administrateur, tout. Les rôles sont vérifiés côté serveur (`has_role()`), pas seulement dans l'interface.
- **Journal d'audit** : création, envoi, décision, archivage, suppression, changements de rôles. Il ne contient que des noms de colonnes, jamais de données personnelles.
- **Sauvegardes** :
  1. quotidiennes automatiques par Supabase (plan Pro, *Database → Backups*) ;
  2. export hebdomadaire (Excel + ZIP des pièces) dans le bucket privé `exports`, consultable dans Administration → Exports, avec lien envoyé par e-mail ;
  3. à tout moment : Administration → Membres → « Exporter tout le dossier de la saison (ZIP) ».
- Conformité **loi 09-08** : consentement explicite à l'inscription, page « Données personnelles », accès limité aux seuls administrateurs.

Limite connue : l'export hebdomadaire s'exécute dans une Edge Function, dont la durée est limitée (environ 150 s en gratuit, 400 s en Pro). Pour plusieurs milliers de pièces, privilégiez l'export ZIP depuis l'administration, ou un plan Pro.

---

## 6. Structure du projet

```
src/
  config/club.ts        ← contenu du club (à modifier)
  i18n/                 ← traductions fr.ts / ar.ts
  sections/home/        ← sections de l'accueil
  pages/                ← pages (auth, membre, admin)
  components/           ← composants (ui/, brand/, layout/)
  lib/                  ← logique (âges, validation, exports, Supabase)
supabase/
  migrations/           ← schéma, fonctions, RLS, stockage, tâches planifiées
  functions/            ← Edge Functions notify et weekly-export
  templates/            ← e-mails d'authentification bilingues
  tests/                ← tests SQL des règles RLS
scripts/                ← images, PDF, premier administrateur, tests RLS
public/documents/       ← PDF de la saison
```

---

## 7. Utilisation au quotidien (administrateurs)

- **Accès** : lien discret « · » en bas de page, ou directement `/admin` (réservé aux administrateurs).
- **Tableau de bord** : nombre de membres, dossiers en attente (mis en avant), répartition par catégorie et par sexe.
- **Membres** : recherche, filtres (catégorie, sexe, statut, âge), tri, vue tableau ou cartes, exports Excel / CSV (filtres appliqués) et ZIP de saison.
- **Fiche membre** : visionneuse de toutes les pièces (zoom, téléchargement, ZIP), boutons **Valider**, **Demander un complément**, **Refuser** (motif envoyé par e-mail et visible dans l'espace du membre).
- **Tenues** : commandes ouvertes à tous, même sans compte (page « Commander une tenue », boutons sous chaque tenue de l'accueil), changement de statut, récapitulatif par taille pour le fournisseur, export Excel / CSV.
- **Annonces**, **Séances** (planning), **Galerie**, **Messages** du formulaire de contact, **Rôles**, **Journal**, **Exports**.
