-- Galerie : photos du club servies par le site (chemins commençant par « / »)
-- et premiers événements. Gérables ensuite depuis Administration → Galerie.
insert into public.gallery_photos (storage_path, caption_fr, caption_ar, sort_order) values
  ('/images/evenements/2026-04-05-championnes-ligue-oriental.webp', '5 avril 2026 – Nos cadettes championnes de la Ligue de l''Oriental 🏆 après leur victoire sur l''Union sportive d''Oujda en demi-finale puis sur Taourirt en finale.', '5 أبريل 2026 – فتياتنا بطلات عصبة الشرق 🏆 بعد الفوز على الاتحاد الرياضي الوجدي في نصف النهائي ثم على فريق تاوريرت في النهائي.', 0),
  ('/images/evenements/2025-05-16-entrainement-feminin.webp', '16 mai 2025 – Entraînement de l''équipe féminine avec M. Mustapha Ahchouch (directeur technique), l''Italien Izzo (sélectionneur de beach-volley) et l''international Mohamed Abicha.', '16 ماي 2025 – حصة تدريبية لفريق الإناث بحضور المدير التقني السيد مصطفى أحشوش، والمدرب الإيطالي للمنتخب الوطني للكرة الطائرة الشاطئية إيزو، واللاعب الدولي محمد عبيشة.', 1),
  ('/images/galerie-1-1600.webp', 'Équipe masculine senior en salle', 'فريق الرجال داخل القاعة', 2),
  ('/images/galerie-2-1600.webp', 'Séance de volley sur sable', 'حصة الكرة الطائرة الشاطئية', 3),
  ('/images/galerie-3-1600.webp', 'Équipe féminine du club', 'فريق الإناث بالنادي', 4),
  ('/images/galerie-4-1600.webp', 'Équipes de garçons', 'فرق الذكور', 5)
on conflict (storage_path) do nothing;
