import { useTranslation } from 'react-i18next';

interface BarListProps {
  title: string;
  description: string;
  items: { label: string; value: number; note?: string }[];
}

/** Horizontal bars on one scale, each with its exact number. */
export function BarList({ title, description, items }: BarListProps) {
  const { t, i18n } = useTranslation();
  const max = Math.max(...items.map((i) => i.value));

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-foreground-secondary">{description}</p>
      </div>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{t(i.label)}</span>
              <span className="font-semibold tabular-nums">{i.value.toLocaleString(i18n.language)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${(i.value / max) * 100}%` }} />
            </div>
            {i.note && <p className="text-xs text-foreground-secondary">{t(i.note)}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
