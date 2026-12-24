import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { Breadcrumbs, type BreadcrumbItemProps } from '@/components/client/shared/Breadcrumbs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { BarList } from './_components/BarList';
import { PipelineSteps } from './_components/PipelineSteps';
import { FUNNEL, LIMITS, MODELS, ROUNDS, SNAPSHOT_DATE } from './_constants/pipeline';

/** How the training data of the trash risk model was collected, for reporting. */
export default function AdminDataPipelinePage() {
  const { t, i18n } = useTranslation();
  const auc = (n: number) => n.toLocaleString(i18n.language, { minimumFractionDigits: 3 });

  const breadcrumbs: BreadcrumbItemProps[] = useMemo(
    () => [
      { label: t('Dashboard'), path: '/admin', type: 'link' },
      { label: t('Data pipeline'), path: '/admin/data-pipeline', type: 'page' },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs breadcrumbs={breadcrumbs} isAdmin={true} />
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          {t('How the data for the trash risk forecast was collected')}
        </h2>
        <p className="text-sm text-foreground-secondary">
          {t('From news articles in 48 provinces to a training dataset. Figures as of {{date}}.', {
            date: new Date(SNAPSHOT_DATE).toLocaleDateString(i18n.language, { dateStyle: 'long' }),
          })}
        </p>
      </div>

      <PipelineSteps />

      <div className="grid gap-6 lg:grid-cols-2">
        <BarList
          title={t('What is left after each filter')}
          description={t('From extracted rows to the dump points used for training')}
          items={FUNNEL}
        />
        <BarList
          title={t('Points found after each search round')}
          description={t('Running total, merged within 250 m. The last round adds far fewer points: the news is almost used up.')}
          items={ROUNDS}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-lg border border-border bg-card p-5">
          <div>
            <h2 className="font-semibold">{t('Results of the 7 models')}</h2>
            <p className="text-sm text-foreground-secondary">
              {t('AUC on the test part, mean of 10 splits: 0.5 is guessing, 1 is perfect')}
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Model')}</TableHead>
                <TableHead className="text-right whitespace-normal">{t('Random background')}</TableHead>
                <TableHead className="text-right whitespace-normal">{t('Background equally close to a road')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MODELS.map((m) => (
                <TableRow key={m.name}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{auc(m.random)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{auc(m.matched)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-sm text-foreground-secondary">
            {t('The second column is the fair test: dump coordinates lie on roads, so random background points are too easy to tell apart.')}
          </p>
        </section>
        <section className="space-y-4 rounded-lg border border-border bg-card p-5">
          <h2 className="font-semibold">{t('Limits of the data')}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            {LIMITS.map((l) => (
              <li key={l}>{t(l)}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
