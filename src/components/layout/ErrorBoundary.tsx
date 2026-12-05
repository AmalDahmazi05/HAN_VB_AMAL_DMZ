import { Component, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/components/ui/button';

function Fallback() {
  const { t } = useI18n();
  return (
    <div role="alert" className="container grid min-h-[50vh] place-items-center pt-24 text-center">
      <div>
        <p className="font-display text-4xl">{t('common.errorGeneric')}</p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          {t('common.retry')}
        </Button>
      </div>
    </div>
  );
}

/** Capture les erreurs de rendu : message bilingue, aucune donnée sensible affichée ni journalisée. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error('[HANVB] erreur d’affichage :', error.name);
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
