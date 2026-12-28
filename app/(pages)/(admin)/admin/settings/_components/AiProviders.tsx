import { useTranslation } from 'react-i18next';

import { useGetAiSettings } from '@/apis/ai-settings/getAiSettings';
import { Button } from '@/components/ui/button';
import { AiProviderCard } from './AiProviderCard';

/** Picks the AI provider the whole platform uses and stores each one's API key. */
export function AiProviders() {
  const { t } = useTranslation();
  const { data: response, isPending, refetch } = useGetAiSettings();
  const settings = response?.data;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-semibold">{t('AI provider')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('The provider in use runs the AI features for every user.')}
        </p>
      </div>

      {isPending && <p className="text-sm text-muted-foreground">{t('Loading...')}</p>}

      {!isPending && !settings && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <p>{t('Could not load the AI settings.')}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            {t('Try again')}
          </Button>
        </div>
      )}

      {settings && (
        <>
          {!settings.encryption_ready && (
            <p role="status" className="text-sm font-medium">
              {t('The server is not set up to store keys yet.')}
            </p>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            {settings.providers.map((provider) => (
              <AiProviderCard
                key={provider.id}
                provider={provider}
                isActive={provider.id === settings.active_provider}
                canSaveKey={settings.encryption_ready}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
