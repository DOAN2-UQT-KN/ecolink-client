import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { useDeleteAiProviderKey } from '@/apis/ai-settings/deleteAiProviderKey';
import type { AiProviderId, IAiProvider, IAiProviderTest } from '@/apis/ai-settings/models/aiSettings';
import { useSaveAiProviderKey } from '@/apis/ai-settings/saveAiProviderKey';
import { useSetActiveAiProvider } from '@/apis/ai-settings/setActiveAiProvider';
import { useTestAiProvider } from '@/apis/ai-settings/testAiProvider';
import { useAdminLayout } from '@/app/(pages)/(admin)/_context/AdminLayoutContext';
import { Button } from '@/components/ui/button';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pill } from '@/components/ui/Pill';

const PROVIDER_NAMES: Record<AiProviderId, string> = { minimax: 'MiniMax', claude: 'Claude Haiku' };

const TEST_MESSAGES: Record<IAiProviderTest['code'], string> = {
  ok: 'The key works.',
  not_configured: 'This provider has no key yet.',
  invalid_key: 'The key is wrong or no longer valid.',
  no_credit: 'The account is out of credit.',
  rate_limited: 'Too many requests right now. Try again in a moment.',
  unavailable: 'The provider is not responding. Try again later.',
  error: 'The check failed for an unknown reason.',
};

interface AiProviderCardProps {
  provider: IAiProvider;
  isActive: boolean;
  /** False when the server cannot store keys. */
  canSaveKey: boolean;
}

export function AiProviderCard({ provider, isActive, canSaveKey }: AiProviderCardProps) {
  const { t } = useTranslation();
  const { theme } = useAdminLayout();
  const [apiKey, setApiKey] = useState('');
  const { mutateAsync: saveKey, isPending: isSaving, reset: resetSave } = useSaveAiProviderKey();
  const { mutateAsync: deleteKey, isPending: isDeleting } = useDeleteAiProviderKey();
  const { mutateAsync: activate, isPending: isActivating } = useSetActiveAiProvider();
  const { mutate: test, data: testResponse, isPending: isTesting, reset: resetTest } = useTestAiProvider();

  const { id, configured, key_source, key_last4 } = provider;
  const name = PROVIDER_NAMES[id];
  const inputId = `ai-key-${id}`;
  const isBusy = isSaving || isDeleting || isActivating || isTesting;
  const testResult = testResponse?.data;

  const getKeyStatus = () => {
    if (key_source === 'admin') return t('Saved, ends with ••••{{last4}}', { last4: key_last4 });
    if (key_source === 'server') return t('Using the key on the server');
    return t('No key yet');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await saveKey({ id, api_key: apiKey.trim() });
      setApiKey('');
      resetTest();
    } catch {
      // The mutation shows the error; the key stays in the input for another try.
    } finally {
      resetSave(); // Drops the key held in the mutation's variables.
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{name}</h3>
          <p className="text-sm text-muted-foreground">{provider.model}</p>
        </div>
        {isActive ? (
          <Pill tone="green" isDark={theme === 'dark'}>
            {t('In use')}
          </Pill>
        ) : (
          <ConfirmPopover
            theme={theme}
            title={t('Use {{name}}?', { name })}
            description={t('The AI features will switch to {{name}} for every user at once.', { name })}
            confirmLabel={t('Use')}
            cancelLabel={t('Cancel')}
            confirmPending={isActivating}
            onConfirm={async () => {
              await activate(id);
            }}
            trigger={
              <Button type="button" size="sm" disabled={!configured || isBusy}>
                {t('Use')}
              </Button>
            }
          />
        )}
      </div>

      {id === 'claude' && (
        <p className="text-sm text-muted-foreground">
          {t('The key comes from Claude Console and is billed by use, separate from a Claude subscription.')}
        </p>
      )}

      <p className="text-sm font-medium">{getKeyStatus()}</p>

      <form className="space-y-2" onSubmit={handleSave}>
        <Label htmlFor={inputId}>{configured ? t('Replace the API key') : t('API key')}</Label>
        <div className="flex gap-2">
          <Input
            id={inputId}
            type="password"
            autoComplete="off"
            className="h-9"
            value={apiKey}
            disabled={!canSaveKey || isSaving}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <Button type="submit" disabled={!canSaveKey || !apiKey.trim() || isBusy}>
            {t('Save')}
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={!configured || isBusy} onClick={() => test(id)}>
          {isTesting ? t('Checking') : t('Check key')}
        </Button>
        {key_source === 'admin' && (
          <ConfirmPopover
            theme={theme}
            title={t('Remove the {{name}} key?', { name })}
            description={t('The saved key will be deleted from the server.')}
            confirmLabel={t('Remove key')}
            cancelLabel={t('Cancel')}
            confirmPending={isDeleting}
            onConfirm={async () => {
              await deleteKey(id);
              resetTest();
            }}
            trigger={
              <Button type="button" variant="destructive" size="sm" disabled={isBusy}>
                {t('Remove key')}
              </Button>
            }
          />
        )}
        <p role="status" className={testResult && !testResult.ok ? 'text-sm text-destructive' : 'text-sm'}>
          {testResult && t(TEST_MESSAGES[testResult.code] ?? TEST_MESSAGES.error)}
        </p>
      </div>
    </section>
  );
}
