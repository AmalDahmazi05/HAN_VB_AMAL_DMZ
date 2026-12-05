-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — 5/5 : TÂCHES PLANIFIÉES (pg_cron + pg_net)
--   • export hebdomadaire : appelle l'Edge Function `weekly-export` chaque lundi 03:15
--     (heure UTC) → Excel + ZIP des pièces dans le bucket privé `exports` + lien e-mail.
--   • keep-alive          : petite requête quotidienne (activité régulière du projet).
--
-- Les deux secrets sont lus dans Supabase Vault AU MOMENT de l'exécution :
--   select vault.create_secret('https://VOTRE-PROJET.supabase.co', 'project_url');
--   select vault.create_secret('<même valeur que CRON_SECRET>', 'cron_secret');
-- (voir README, section « Sauvegardes et exports »)
-- Si pg_cron / pg_net ne sont pas disponibles (ex. Postgres local), on ignore.
-- ════════════════════════════════════════════════════════════════════════════

do $outer$
begin
  begin
    create extension if not exists pg_cron;
    create extension if not exists pg_net with schema extensions;
  exception when others then
    raise notice 'pg_cron / pg_net indisponibles : planification ignorée (%).', sqlerrm;
    return;
  end;

  -- Export hebdomadaire
  perform cron.schedule(
    'hanvb-weekly-export',
    '15 3 * * 1',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/weekly-export',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
        ),
        body := '{"kind":"weekly"}'::jsonb,
        timeout_milliseconds := 300000
      );
    $job$
  );

  -- Keep-alive quotidien (complète le workflow GitHub .github/workflows/keep-alive.yml)
  perform cron.schedule('hanvb-keep-alive', '7 6 * * *', $job$ select count(*) from public.members; $job$);
end
$outer$;
