import { CheckCircle2, Clock, FileEdit, AlertTriangle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useI18n } from '@/i18n';
import type { MemberStatus } from '@/types/db';

const ICON = { draft: FileEdit, pending: Clock, validated: CheckCircle2, incomplete: AlertTriangle, refused: XCircle };

/** Badge de statut de dossier (couleur + icône + texte : jamais la couleur seule). */
export function StatusBadge({ status, className }: { status: MemberStatus; className?: string }) {
  const { t } = useI18n();
  const Icon = ICON[status];
  return (
    <Badge variant={status} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {t(`status.${status}`)}
    </Badge>
  );
}
