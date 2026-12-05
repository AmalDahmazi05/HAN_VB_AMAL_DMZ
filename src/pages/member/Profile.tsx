import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail, Plus, Shirt, UserPlus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { useMyMembers } from '@/hooks/useMembers';
import { categoryLabel } from '@/lib/age';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { MemberAvatar } from '@/components/MemberAvatar';
import { RevealLi } from '@/components/brand/Reveal';

/** « Mon espace » : tous les dossiers du compte (soi-même + enfants). */
export default function Profile() {
  const { t, locale } = useI18n();
  const { user, profile } = useAuth();
  const { data: members, isLoading } = useMyMembers();
  const name = profile?.full_name || user?.email || '';

  return (
    <PageShell
      eyebrow={t('profile.title')}
      title={t('profile.hello', { name: name.split(' ')[0] })}
      subtitle={t('profile.myMembersHint')}
      actions={
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="vivid">
            <Link to="/inscription"><UserPlus /> {t('profile.addMember')}</Link>
          </Button>
          <Button asChild variant="outline-white">
            <Link to="/commander-une-tenue"><Shirt /> {t('kitOrders.title')}</Link>
          </Button>
        </div>
      }
    >
      <h2 className="sr-only">{t('profile.myMembers')}</h2>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-5xl" />)}</div>
      ) : !members?.length ? (
        <div className="rounded-5xl border bg-card p-10 text-center shadow-xl">
          <p className="text-lg font-semibold">{t('profile.noMembers')}</p>
          <Button asChild size="lg" className="mt-6"><Link to="/inscription"><Plus /> {t('profile.startRegistration')}</Link></Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {members.map((m, i) => (
            <RevealLi key={m.id} delay={i * 0.06}>
              <Link to={m.status === 'draft' ? `/inscription/${m.id}` : `/espace/dossier/${m.id}`} className="group flex items-center gap-4 rounded-5xl border bg-card p-5 shadow-xl transition hover:-translate-y-1 hover:shadow-glow">
                <MemberAvatar memberId={m.id} className="h-16 w-16 ring-2 ring-accent/40" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">{[m.first_name, m.last_name].filter(Boolean).join(' ') || m.member_code}</p>
                  <p className="text-sm text-muted-foreground">{categoryLabel(m.category, locale, m.sex)} · <span dir="ltr">{m.member_code}</span></p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={m.status} />
                    {m.status === 'draft' && <span className="text-xs font-semibold text-primary dark:text-accent">{t('profile.continueDraft')}</span>}
                  </div>
                  {(m.status === 'incomplete' || m.status === 'refused') && m.status_reason && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{t('profile.statusReason')} : {m.status_reason}</p>}
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1 flip-rtl" />
              </Link>
            </RevealLi>
          ))}
        </ul>
      )}

      <section className="mt-10 rounded-5xl border bg-card p-6 md:p-8">
        <h2 className="text-lg font-bold">{t('profile.account')}</h2>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-accent" /> {t('profile.accountEmail')} : <strong dir="ltr">{user?.email}</strong></p>
          <Button asChild variant="outline" size="sm"><Link to="/reinitialiser"><KeyRound /> {t('profile.changePassword')}</Link></Button>
        </div>
      </section>
    </PageShell>
  );
}
