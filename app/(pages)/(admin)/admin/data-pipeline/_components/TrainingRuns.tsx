import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useActivateTrainingRun } from '@/apis/training-run/activateTrainingRun';
import { useCreateTrainingRun } from '@/apis/training-run/createTrainingRun';
import { useGetTrainingRuns } from '@/apis/training-run/getTrainingRuns';
import type { ITrainingRun } from '@/apis/training-run/models/trainingRun';
import { useAdminLayout } from '@/app/(pages)/(admin)/_context/AdminLayoutContext';
import { Button } from '@/components/ui/button';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { Pill, type PillTone } from '@/components/ui/Pill';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MODEL_NAMES } from '../_constants/pipeline';

const RUN_STATUS: Record<ITrainingRun['status'], { label: string; tone: PillTone; message: string }> = {
  queued: { label: 'Queued', tone: 'neutral', message: 'A run is waiting to start.' },
  running: { label: 'Training', tone: 'blue', message: 'A run is in progress. This list updates by itself.' },
  succeeded: { label: 'Done', tone: 'green', message: 'The latest run is done.' },
  failed: { label: 'Failed', tone: 'red', message: 'The latest run failed.' },
};

/**
 * Locked: the dataset's background points are matched on road distance, so its models rank the map
 * cells almost opposite to the live map (4% overlap in the top 10%), with nothing to show which is right.
 * Unlock once the dataset includes verified reports.
 */
const CAN_REPLACE_MAP = false;

interface TrainingRunsProps {
  /** Best fair-test AUC shown on the page, which each run is compared with; undefined when the dataset has no scores. */
  baselineAuc: number | undefined;
  formatAuc: (n: number) => string;
}

/** Starts a training run, lists the latest ones and puts a finished one into use. */
export function TrainingRuns({ baselineAuc, formatAuc }: TrainingRunsProps) {
  const { t, i18n } = useTranslation();
  const { theme } = useAdminLayout();
  const { data: response, isPending, isFetching } = useGetTrainingRuns();
  const { mutate: train, isPending: isStarting } = useCreateTrainingRun();
  const { mutateAsync: activate, isPending: isActivating } = useActivateTrainingRun();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const data = response?.data;
  const runs = data?.items ?? [];
  const latest = runs[0]?.status;
  const isBusy = latest === 'queued' || latest === 'running';

  const getMessage = () => {
    if (isPending) return 'Loading...';
    if (!data) return 'Could not load the training runs.';
    if (isBusy) return RUN_STATUS[latest].message;
    if (!data.configured) return 'Training is not set up on the server yet.';
    return latest ? RUN_STATUS[latest].message : 'No training runs yet.';
  };

  const formatDifference = (n: number) =>
    n.toLocaleString(i18n.language, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
      signDisplay: 'exceptZero',
    });

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">{t('Train the model')}</h2>
          <p className="text-sm text-foreground-secondary">
            {t('Training uses the data in the database, runs on GitHub Actions and takes about 5 minutes.')}
          </p>
          <p id="training-status" role="status" className="mt-2 text-sm font-medium">
            {t(getMessage())}
          </p>
        </div>
        <Button
          type="button"
          aria-describedby="training-status"
          disabled={!data?.configured || isBusy || isStarting || isFetching}
          onClick={() => train()}
        >
          {t('Train')}
        </Button>
      </div>

      {runs.length > 0 && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Started at')}</TableHead>
                <TableHead>{t('Status')}</TableHead>
                <TableHead>{t('Best model')}</TableHead>
                <TableHead className="text-right">{t('Test AUC')}</TableHead>
                <TableHead className="text-right">{t('Difference')}</TableHead>
                <TableHead>
                  <span className="sr-only">{t('Actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((run) => {
                const status = RUN_STATUS[run.status];
                const bestAuc = run.metrics?.find((m) => m.model === run.best_model)?.auc_test;
                const isExpanded = run.id === expandedId;
                return (
                  <Fragment key={run.id}>
                    <TableRow>
                      <TableCell>
                        {new Date(run.started_at ?? run.created_at).toLocaleString(i18n.language, {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </TableCell>
                      <TableCell>
                        <Pill tone={status.tone} isDark={theme === 'dark'}>
                          {t(status.label)}
                        </Pill>
                      </TableCell>
                      <TableCell className="font-medium">
                        {run.best_model ? (MODEL_NAMES[run.best_model] ?? run.best_model) : '-'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {bestAuc === undefined ? '-' : formatAuc(bestAuc)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {bestAuc === undefined || baselineAuc === undefined ? '-' : formatDifference(bestAuc - baselineAuc)}
                      </TableCell>
                      <TableCell>
                        {run.status === 'succeeded' && (
                          <div className="flex items-center justify-end gap-2">
                            {run.metrics && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-expanded={isExpanded}
                                onClick={() => setExpandedId(isExpanded ? null : run.id)}
                              >
                                {isExpanded ? t('Hide models') : t('Show all models')}
                              </Button>
                            )}
                            {run.is_active ? (
                              <Pill tone="green" isDark={theme === 'dark'}>
                                {t('In use')}
                              </Pill>
                            ) : run.model_version ? (
                              <ConfirmPopover
                                theme={theme}
                                title={t('Use this version?')}
                                description={t('The trash risk map will change for every user.')}
                                confirmLabel={t('Use this version')}
                                cancelLabel={t('Cancel')}
                                confirmPending={isActivating}
                                onConfirm={async () => {
                                  await activate(run.id);
                                }}
                                trigger={
                                  <Button type="button" variant="outline" size="sm" disabled={!CAN_REPLACE_MAP || isActivating}>
                                    {t('Use this version')}
                                  </Button>
                                }
                              />
                            ) : (
                              <span className="text-foreground-secondary">{t('The map was not rescored')}</span>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                    {run.status === 'failed' && run.error && (
                      <TableRow>
                        <TableCell colSpan={6} className="break-words whitespace-normal text-destructive">
                          {run.error}
                        </TableCell>
                      </TableRow>
                    )}
                    {isExpanded && run.metrics && (
                      <TableRow>
                        <TableCell colSpan={6}>
                          <ul className="max-w-sm space-y-1.5 py-1" aria-label={t('Test AUC')}>
                            {[...run.metrics]
                              .sort((a, b) => b.auc_test - a.auc_test)
                              .map((m) => (
                                <li key={m.model} className="flex justify-between gap-3">
                                  <span>{MODEL_NAMES[m.model] ?? m.model}</span>
                                  <span className="tabular-nums">{formatAuc(m.auc_test)}</span>
                                </li>
                              ))}
                          </ul>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
          {!CAN_REPLACE_MAP && (
            <p className="text-sm text-foreground-secondary">
              {t('"Use this version" is locked: there is not enough verified data yet to replace the risk map.')}
            </p>
          )}
          {baselineAuc !== undefined && (
            <p className="text-sm text-foreground-secondary">
              {t('The difference is against {{auc}}, the best fair-test AUC in the results of the 7 models below.', {
                auc: formatAuc(baselineAuc),
              })}
            </p>
          )}
        </>
      )}
    </section>
  );
}
