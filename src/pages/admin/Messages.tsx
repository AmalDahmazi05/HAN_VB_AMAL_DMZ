import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Mail, Phone, RotateCcw } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { ContactMessage } from '@/types/db';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

/** Messages reçus via le formulaire de contact (conservés en base). */
export default function Messages() {
  const { t, fmtDate } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [onlyOpen, setOnlyOpen] = useState(true);
  const { data, isLoading } = useQuery({
    queryKey: ['admin-messages', onlyOpen],
    queryFn: async () => {
      let q = supabase.from('contact_messages').select('*').is('deleted_at', null).order('created_at', { ascending: false }).limit(500);
      if (onlyOpen) q = q.is('handled_at', null);
      const { data, error } = await q;
      if (error) throw error;
      return data as ContactMessage[];
    },
  });

  async function toggle(m: ContactMessage) {
    const handled = !m.handled_at;
    const { error } = await supabase.from('contact_messages').update({ handled_at: handled ? new Date().toISOString() : null, handled_by: handled ? user?.id : null }).eq('id', m.id);
    if (error) return void toast.error(t(errorKey(error)));
    qc.invalidateQueries({ queryKey: ['admin-messages'] });
    qc.invalidateQueries({ queryKey: ['admin-unread-messages'] });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-4xl border bg-card p-4">
        <Switch id="open" checked={onlyOpen} onCheckedChange={setOnlyOpen} />
        <Label htmlFor="open">{t('admin.messages.unhandledOnly')}</Label>
      </div>
      {isLoading ? (
        <Skeleton className="h-40 rounded-4xl" />
      ) : !data?.length ? (
        <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('admin.messages.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {data.map((m) => (
            <li key={m.id} className={cn('rounded-4xl border bg-card p-5', !m.handled_at && 'border-s-4 border-s-hn-vivid')}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{m.name} {m.subject && <span className="font-normal text-muted-foreground">— {m.subject}</span>}</p>
                  <p className="text-xs text-muted-foreground">{fmtDate(m.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                {m.handled_at && <Badge variant="validated">{t('admin.messages.handled')}</Badge>}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm" dir="auto">{m.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent('HANVB – ' + (m.subject ?? ''))}`}><Mail /> {t('admin.messages.reply')} <span dir="ltr" className="text-muted-foreground">{m.email}</span></a>
                </Button>
                {m.phone && <Button asChild size="sm" variant="ghost"><a href={`tel:${m.phone}`} dir="ltr"><Phone /> {m.phone}</a></Button>}
                <Button size="sm" variant={m.handled_at ? 'ghost' : 'default'} className="ms-auto" onClick={() => toggle(m)}>
                  {m.handled_at ? <><RotateCcw /> {t('admin.messages.reopen')}</> : <><Check /> {t('admin.messages.markHandled')}</>}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
