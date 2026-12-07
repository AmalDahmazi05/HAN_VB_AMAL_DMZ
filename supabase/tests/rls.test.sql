-- ════════════════════════════════════════════════════════════════════════════
-- Tests des règles RLS et des garde-fous HANVB.
-- Chaque vérification lève une exception en cas d'échec (ON_ERROR_STOP).
-- Exécution : npm run test:rls   (Postgres local jetable)
-- ════════════════════════════════════════════════════════════════════════════
\set QUIET on
set client_min_messages = notice;
\pset tuples_only on
\o /dev/null

-- Petites aides d'assertion
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'ÉCHEC : %', msg; end if; raise notice 'ok - %', msg; end $$;
create or replace function pg_temp.fails(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'ok - % (refusé : %)', msg, sqlerrm; return; end;
  raise exception 'ÉCHEC : % (aurait dû être refusé)', msg;
end $$;

-- ─── Jeu de comptes ─────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@club.test', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'parent@club.test', '{"full_name":"Parent","locale":"ar"}'),
  ('00000000-0000-0000-0000-00000000000c', 'coach@club.test', '{"full_name":"Coach"}'),
  ('00000000-0000-0000-0000-00000000000d', 'autre@club.test', '{"full_name":"Autre"}');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin'),
  ('00000000-0000-0000-0000-00000000000c', 'coach');
insert into public.coach_categories values ('00000000-0000-0000-0000-00000000000c', 'minime');

select pg_temp.ok((select count(*) from public.profiles) = 4, 'un profil est créé à chaque inscription');
select pg_temp.ok((select locale from public.profiles where email = 'parent@club.test') = 'ar', 'la langue choisie est mémorisée');
select pg_temp.ok((select count(*) from public.user_roles where role = 'member') = 4, 'rôle membre attribué par défaut');


-- ═══ PARENT ══════════════════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;

insert into public.members (first_name, last_name, sex, birth_date, category, status, account_id, height_cm, email, phone, address, city, has_cin)
values ('Yasmine', 'Test', 'F', current_date - interval '13 years', 'minime', 'validated', '00000000-0000-0000-0000-00000000000d', 150,
        'p@club.test', '+212612345678', '1 rue', 'Nador', false);

select pg_temp.ok((select status from public.members limit 1) = 'draft', 'un dossier créé par un membre est toujours un brouillon');
select pg_temp.ok((select account_id from public.members limit 1) = '00000000-0000-0000-0000-00000000000b', 'le dossier est rattaché au compte créateur (pas usurpable)');
select pg_temp.ok((select member_code from public.members limit 1) ~ '^HANVB-\d{4}-0001$', 'identifiant HANVB-AAAA-0001 attribué');

select pg_temp.fails($$update public.members set status = 'validated'$$, 'un membre ne peut pas valider son propre dossier');
select pg_temp.fails($$update public.members set member_code = 'HANVB-2000-9999'$$, 'identifiant membre immuable');
select pg_temp.fails($$update public.members set consent_rules = true, consent_data = true, status = 'pending'$$, 'envoi refusé sans tuteur ni pièces');
select pg_temp.fails($$delete from public.members$$, 'aucune suppression directe possible par un membre');
select pg_temp.fails($$select public.admin_hard_delete_member((select id from public.members limit 1))$$, 'suppression définitive interdite au membre');

update public.members set guardian_name = 'Parent Test', guardian_relation = 'mother', guardian_phone = '+212612345678', guardian_cin = 'S123456';

-- Dépôt des pièces (chemin {compte}/{dossier}/…)
insert into public.member_documents (member_id, doc_type, storage_path, mime_type, size_bytes)
select id, t::public.doc_type, '00000000-0000-0000-0000-00000000000b/' || id || '/' || t || '-1.jpg', 'image/jpeg', 1000
from public.members, unnest(array['photo', 'birth_certificate', 'parental_authorization', 'medical_certificate']) t;

select pg_temp.fails($$insert into public.member_documents (member_id, doc_type, storage_path) select id, 'photo', 'autre-compte/' || id || '/x.jpg' from public.members$$,
  'dépôt refusé hors de son dossier de stockage');
select pg_temp.fails($$update public.members set status = 'pending'$$, 'envoi refusé sans consentements (loi 09-08)');

update public.members set consent_rules = true, consent_data = true, status = 'pending';
select pg_temp.ok((select status from public.members) = 'pending' and (select submitted_at is not null from public.members), 'dossier complet envoyé : en attente');

-- Stockage : dépôt dans son dossier uniquement
insert into storage.objects (bucket_id, name) select 'member-documents', '00000000-0000-0000-0000-00000000000b/' || id || '/photo-2.jpg' from public.members;
select pg_temp.fails($$insert into storage.objects (bucket_id, name) values ('member-documents', '00000000-0000-0000-0000-00000000000d/x/photo.jpg')$$,
  'dépôt de fichier refusé dans le dossier d''un autre compte');
select pg_temp.fails($$insert into storage.objects (bucket_id, name) values ('gallery', 'x.jpg')$$, 'un membre ne peut pas ajouter de photo à la galerie');
select pg_temp.fails($$insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'admin')$$, 'un membre ne peut pas s''attribuer un rôle');
select pg_temp.ok((select count(*) from public.audit_log) = 0, 'le journal d''audit est invisible pour un membre');
select pg_temp.fails($$insert into public.audit_log (action, entity) values ('x', 'y')$$, 'le journal d''audit n''est pas falsifiable');
reset role;

-- ═══ AUTRE MEMBRE ═══════════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.members) = 0, 'un membre ne voit pas les dossiers des autres');
select pg_temp.ok((select count(*) from public.member_documents) = 0, 'un membre ne voit pas les pièces des autres');
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'member-documents') = 0, 'un membre ne voit pas les fichiers des autres');
update public.members set city = 'Pirate';
reset role;
select pg_temp.ok((select city from public.members) = 'Nador', 'un membre ne peut pas modifier le dossier d''un autre');

-- ═══ ENTRAÎNEUR (catégorie minime) ══════════════════════════════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.members) = 1, 'l''entraîneur voit les joueurs de sa catégorie');
select pg_temp.ok((select count(*) from public.member_documents) = 1 and (select doc_type from public.member_documents) = 'photo',
  'l''entraîneur ne voit que la photo (pas les pièces d''identité)');
update public.members set city = 'Coach';
insert into public.training_sessions (title, category, starts_at, location_key) values ('Entraînement', 'minime', now() + interval '1 day', 'salle-omnisport');
select pg_temp.fails($$insert into public.training_sessions (title, category, starts_at, location_key) values ('X', 'cadet', now(), 'salle')$$,
  'l''entraîneur ne crée pas de séance hors de ses catégories');
insert into public.attendance (session_id, member_id, status) select s.id, m.id, 'present' from public.training_sessions s, public.members m;
select pg_temp.ok((select count(*) from public.attendance) = 1, 'l''entraîneur fait l''appel de sa catégorie');
reset role;
select pg_temp.ok((select city from public.members) = 'Nador', 'l''entraîneur ne peut pas modifier un dossier');

-- Planning vu par le parent (catégorie de l'enfant)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.training_sessions) = 1, 'le parent voit les séances de la catégorie de son enfant');
insert into public.session_rsvps (session_id, member_id, response) select s.id, m.id, 'present' from public.training_sessions s, public.members m;
select pg_temp.ok((select rate from public.attendance_stats()) = 100.0, 'statistiques de présence calculées');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.training_sessions) = 0, 'un membre sans dossier minime ne voit pas ces séances');
reset role;

-- ═══ ANONYME ═══════════════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', '', false);
insert into public.announcements (title_fr, visibility, category) values ('Publique', 'public', null), ('Réservée cadets', 'members', 'cadet');
set role anon;
select pg_temp.fails($$select * from public.members$$, 'un visiteur ne peut pas lire les dossiers');
select pg_temp.ok((select count(*) from public.announcements) = 1, 'un visiteur ne voit que les annonces publiques');
insert into public.contact_messages (name, email, message) values ('Visiteur', 'v@site.test', 'Bonjour le club');
select pg_temp.fails($$select * from public.contact_messages$$, 'un visiteur ne peut pas lire les messages');
select pg_temp.fails($$insert into public.contact_messages (name, email, message, handled_at) values ('V', 'v@site.test', 'Bonjour', now())$$, 'un visiteur ne peut pas pré-traiter un message');
select pg_temp.ok((public.public_stats() ->> 'members')::int = 0, 'statistiques publiques = agrégats seulement');
reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.announcements) = 1, 'le parent ne voit pas les annonces des autres catégories');
reset role;

-- ═══ ADMIN ══════════════════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.members) = 1 and (select count(*) from public.contact_messages) = 1, 'l''admin voit tout');
select pg_temp.fails($$update public.members set status = 'incomplete'$$, 'un motif est obligatoire pour « incomplet »');
update public.members set status = 'incomplete', status_reason = 'Certificat illisible';
select pg_temp.ok((select status_changed_by from public.members) = '00000000-0000-0000-0000-00000000000a', 'la décision admin est tracée');
delete from public.user_roles where user_id = '00000000-0000-0000-0000-00000000000a' and role = 'admin';
select pg_temp.ok(public.is_admin(), 'un admin ne peut pas se retirer son propre rôle');
reset role;

-- Le parent remplace la pièce → le dossier repasse « en attente »
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
insert into public.member_documents (member_id, doc_type, storage_path, mime_type, size_bytes)
select id, 'medical_certificate', '00000000-0000-0000-0000-00000000000b/' || id || '/medical_certificate-2.jpg', 'image/jpeg', 1000 from public.members;
select pg_temp.ok((select status from public.members) = 'pending', 'un dossier « incomplet » repasse « en attente » après remplacement');
select pg_temp.ok((select count(*) from public.member_documents where doc_type = 'medical_certificate') = 2
              and (select count(*) from public.member_documents where doc_type = 'medical_certificate' and replaced_at is null) = 1,
  'l''ancienne pièce est conservée en historique (jamais effacée)');
reset role;

-- Archivage (suppression logique), puis suppression définitive admin
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
update public.members set deleted_at = now(), deleted_by = auth.uid();
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.members) = 0, 'un dossier archivé disparaît de l''espace membre');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.members) = 1, 'l''admin voit les dossiers archivés');
select pg_temp.ok(array_length(public.admin_hard_delete_member((select id from public.members)), 1) = 5, 'suppression définitive : chemins des fichiers renvoyés');
select pg_temp.ok((select count(*) from public.audit_log where action = 'hard_delete') = 1, 'suppression définitive journalisée');
select pg_temp.ok((select count(*) from public.audit_log where entity = 'members') >= 4, 'création / envoi / décision / archivage journalisés');
reset role;

-- Identifiants jamais réutilisés
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
insert into public.members (first_name) values ('Nouveau');
select pg_temp.ok((select member_code from public.members) ~ '-0002$', 'un identifiant supprimé n''est jamais réattribué');
reset role;

-- Le journal ne contient aucune donnée personnelle (noms, e-mails des dossiers)
select pg_temp.ok(not exists (select 1 from public.audit_log where details::text ilike '%Yasmine%' or details::text ilike '%p@club.test%'),
  'aucune donnée personnelle dans le journal d''audit');

-- ═══ COMMANDES DE TENUES ════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
insert into public.members (first_name, last_name, account_id, status) values ('Kit', 'Test', '00000000-0000-0000-0000-00000000000b', 'pending');
reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
insert into public.kit_orders (member_id, kit, size, status) select id, 'men', 'M', 'delivered' from public.members where first_name = 'Kit';
select pg_temp.ok((select status from public.kit_orders) = 'pending', 'tenue : un membre inscrit peut commander (statut forcé « en attente »)');
insert into public.kit_orders (kit, size, buyer_name, buyer_phone, buyer_external) values ('women', 'S', 'Sans dossier', '0612345678', false);
select pg_temp.ok((select count(*) from public.kit_orders) = 2, 'tenue : un compte sans dossier peut commander avec nom + téléphone');
select pg_temp.fails($$update public.kit_orders set status = 'confirmed'$$, 'tenue : le membre ne peut pas confirmer lui-même');
select pg_temp.fails($$update public.kit_orders set size = 'XL'$$, 'tenue : le membre ne peut pas modifier la commande');
reset role;

select set_config('test.kit_member', (select id::text from public.members where first_name = 'Kit'), false);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
select pg_temp.ok((select count(*) from public.kit_orders) = 0, 'tenue : un autre compte ne voit pas les commandes');
select pg_temp.fails(format('insert into public.kit_orders (member_id, kit, size) values (%L, %L, %L)', current_setting('test.kit_member'), 'men', 'M'),
  'tenue : impossible de commander pour le dossier d''un autre');
reset role;

-- Visiteur sans compte
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.fails($$insert into public.kit_orders (kit, size, buyer_name, buyer_phone) values ('men', 'L', 'Sans précision', '0661000000')$$, 'tenue : sans dossier, l''acheteur doit préciser s''il est externe au club');
insert into public.kit_orders (kit, size, buyer_name, buyer_phone, buyer_external, status) values ('men', 'L', 'Visiteur', '0661000000', true, 'delivered');
select pg_temp.fails($$select 1/(count(*))::int from public.kit_orders$$, 'tenue : un visiteur ne peut relire aucune commande');
select pg_temp.fails($$insert into public.kit_orders (kit, size) values ('men', 'L')$$, 'tenue : nom et téléphone obligatoires sans dossier');
select pg_temp.fails(format('insert into public.kit_orders (member_id, kit, size) values (%L, %L, %L)', current_setting('test.kit_member'), 'men', 'M'),
  'tenue : un visiteur ne peut pas commander au nom d''un dossier');
reset role;
select pg_temp.ok((select status from public.kit_orders where buyer_name = 'Visiteur') = 'pending', 'tenue : visiteur — statut forcé « en attente »');
select pg_temp.ok((select buyer_external from public.kit_orders where buyer_name = 'Visiteur'), 'tenue : acheteur externe enregistré');
select pg_temp.ok((select bool_and(buyer_external = false) from public.kit_orders where member_id is not null), 'tenue : commande rattachée à un joueur = membre du club');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
update public.kit_orders set status = 'confirmed' where member_id is not null;
select pg_temp.ok((select status_changed_at is not null from public.kit_orders where status = 'confirmed'), 'tenue : l''administrateur fait évoluer le statut');
reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.fails($$update public.kit_orders set status = 'cancelled' where member_id is not null$$, 'tenue : une commande confirmée ne peut plus être annulée par le membre');
update public.kit_orders set status = 'cancelled' where buyer_name = 'Sans dossier';
select pg_temp.ok((select status from public.kit_orders where buyer_name = 'Sans dossier') = 'cancelled', 'tenue : le titulaire annule sa commande en attente');
reset role;

-- ═══ RÉINSCRIPTION (ancien joueur : certificat médical seul) ═════════════════
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
insert into public.members (first_name, last_name, sex, birth_date, category, height_cm, email, phone, address, city, registration_type, guardian_name, guardian_relation, guardian_phone, guardian_cin)
values ('Ancien', 'Joueur', 'M', current_date - interval '15 years', 'cadet', 175, 'a@club.test', '+212612345678', '2 rue', 'Nador', 'renewal',
        'Parent Ancien', 'father', '+212612345678', 'S654321'),
       ('Nouveau', 'Joueur', 'M', current_date - interval '25 years', 'senior_m', 180, 'n@club.test', '+212612345678', '3 rue', 'Nador', 'new',
        null, null, null, null);
select set_config('test.renew', (select id::text from public.members where first_name = 'Ancien'), false);
select set_config('test.new', (select id::text from public.members where first_name = 'Nouveau'), false);
select pg_temp.fails(format($$update public.members set consent_rules = true, consent_data = true, status = 'pending' where id = %L$$, current_setting('test.renew')),
  'réinscription : envoi refusé sans certificat médical');
insert into public.member_documents (member_id, doc_type, storage_path, mime_type, size_bytes)
select id, 'medical_certificate', '00000000-0000-0000-0000-00000000000d/' || id || '/medical_certificate-1.jpg', 'image/jpeg', 1000
from public.members where first_name in ('Ancien', 'Nouveau');
select pg_temp.ok(public.member_missing_requirements(current_setting('test.renew')::uuid) = '{}', 'réinscription : seul le certificat médical est exigé');
select pg_temp.ok('doc:photo' = any (public.member_missing_requirements(current_setting('test.new')::uuid)), 'nouvelle inscription : toutes les pièces restent exigées');
select pg_temp.fails(format($$update public.members set consent_rules = true, consent_data = true, status = 'pending' where id = %L$$, current_setting('test.new')),
  'nouvelle inscription : envoi refusé avec le seul certificat médical');
update public.members set consent_rules = true, consent_data = true, status = 'pending' where id = current_setting('test.renew')::uuid;
select pg_temp.ok((select status from public.members where id = current_setting('test.renew')::uuid) = 'pending', 'réinscription : dossier envoyé avec le certificat médical');
reset role;
