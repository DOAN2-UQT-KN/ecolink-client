import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TbChevronRight, TbExternalLink } from 'react-icons/tb';

import type { ITrainingData } from '@/apis/training-data/models/trainingData';
import { cn } from '@/libs/utils';
import { PIPELINE_STEPS } from '../_constants/pipeline';

/** The seven steps in a row; the selected one is explained below with a real example. */
export function PipelineSteps({ data }: { data: ITrainingData }) {
  const { t, i18n } = useTranslation();
  const [selectedId, setSelectedId] = useState(PIPELINE_STEPS[0].id);
  const index = PIPELINE_STEPS.findIndex((s) => s.id === selectedId);
  const step = PIPELINE_STEPS[index];
  const format = (n: number) => n.toLocaleString(i18n.language);

  return (
    <section className="space-y-4" aria-label={t('Data pipeline')}>
      <div className="overflow-x-auto pb-1">
        <ol className="flex min-w-[1080px] items-stretch">
          {PIPELINE_STEPS.map((s, i) => (
            <li key={s.id} className="flex flex-1 items-center">
              <button
                type="button"
                aria-pressed={s.id === selectedId}
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  'flex h-full w-full flex-col justify-between gap-3 rounded-lg border bg-card p-3 text-left transition-colors',
                  s.id === selectedId ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/50',
                )}
              >
                <span className="text-sm font-medium">
                  {i + 1}. {t(s.title)}
                </span>
                <span>
                  <span className="block text-xl font-semibold tabular-nums">{format(s.output(data))}</span>
                  <span className="block text-xs text-foreground-secondary">{t(s.outputLabel)}</span>
                </span>
              </button>
              {i < PIPELINE_STEPS.length - 1 && (
                <TbChevronRight className="mx-0.5 size-4 shrink-0 text-foreground-secondary" aria-hidden />
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-6 rounded-lg border border-border bg-card p-5 lg:grid-cols-[3fr_2fr]" aria-live="polite">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">
            {index + 1}. {t(step.title)}
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {step.how.map((line) => (
              <li key={line}>{t(line)}</li>
            ))}
          </ul>
          <p className="text-sm text-foreground-secondary">
            {t('Tools')}: {step.tools.join(', ')}
          </p>
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">{t('Real example')}</h3>
          <dl className="space-y-2 text-sm">
            {step.example.map((e) => (
              <div key={e.label}>
                <dt className="text-xs text-foreground-secondary">{t(e.label)}</dt>
                <dd className="font-medium">
                  {e.href ? (
                    <a
                      href={e.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      {e.value}
                      <TbExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : (
                    e.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
