#!/usr/bin/env node
/**
 * Crée (ou promeut) le PREMIER administrateur.
 * Aucune donnée en dur : tout vient des variables d'environnement (fichier .env local, jamais commité).
 *
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… ADMIN_EMAIL=… ADMIN_PASSWORD=… ADMIN_FULL_NAME=… npm run seed:admin
 *
 * Idempotent : si le compte existe déjà, il reçoit simplement le rôle « admin ».
 */
import { readFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

// Chargement minimal de .env (sans dépendance)
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME } = process.env;
const missing = Object.entries({ SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD }).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Variables manquantes : ${missing.join(', ')}`);
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12 || !/[A-Za-z]/.test(ADMIN_PASSWORD) || !/\d/.test(ADMIN_PASSWORD)) {
  console.error('ADMIN_PASSWORD doit contenir au moins 12 caractères, dont des lettres et des chiffres.');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u || data.users.length < 200) return u ?? null;
  }
  return null;
}

let user = await findUser(ADMIN_EMAIL);
if (!user) {
  const { data, error } = await sb.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: ADMIN_FULL_NAME || 'Administrateur HANVB', locale: 'fr' },
  });
  if (error) {
    console.error('Création du compte impossible :', error.message);
    process.exit(1);
  }
  user = data.user;
  console.log('✔ Compte administrateur créé.');
} else {
  console.log('• Le compte existe déjà : attribution du rôle.');
}

const { error } = await sb.from('user_roles').upsert({ user_id: user.id, role: 'admin' }, { onConflict: 'user_id,role', ignoreDuplicates: true });
if (error) {
  console.error("Attribution du rôle impossible :", error.message);
  process.exit(1);
}
console.log('✔ Rôle « admin » attribué. Connectez-vous ; le mot de passe peut être changé depuis « Mon espace » → « Changer de mot de passe ».');
