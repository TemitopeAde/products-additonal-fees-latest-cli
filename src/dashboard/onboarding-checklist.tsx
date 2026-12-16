import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, Circle, ListChecks, X } from 'lucide-react';

import { cn } from '../lib/utils.ts';
import { useI18n } from './i18n/index.tsx';
import { Button } from '../components/ui/button.tsx';

export type ChecklistStep = {
  id: string;
  title: string;
  description: string;
  /** Detected from the app's data; manual steps can also be ticked by the merchant. */
  done: boolean;
  manual?: boolean;
  action?: { label: string; onClick: () => void };
};

type Stored = { hidden?: boolean; collapsed?: boolean; manualDone?: string[] };

const storageKey = (scope: string) => `products-additional-fees:checklist:${scope}`;

function readStored(scope: string): Stored {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(scope)) || '{}') as Stored;
  } catch {
    return {};
  }
}

/** Floating "Getting started" checklist for new merchants. State is kept per site in localStorage. */
export function OnboardingChecklist({ steps, scope }: { steps: ChecklistStep[]; scope: string }) {
  const { t, tf } = useI18n();
  const [stored, setStored] = useState<Stored>(() => readStored(scope));

  useEffect(() => setStored(readStored(scope)), [scope]);

  const update = (patch: Stored) => {
    setStored((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(storageKey(scope), JSON.stringify(next));
      } catch {
        // Storage can be unavailable in some browsers; the checklist still works for this visit.
      }
      return next;
    });
  };

  const manualDone = new Set(stored.manualDone ?? []);
  const resolved = steps.map((step) => ({ ...step, done: step.done || manualDone.has(step.id) }));
  const doneCount = resolved.filter((s) => s.done).length;
  const allDone = doneCount === resolved.length;

  if (stored.hidden) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="fixed end-4 bottom-4 z-40 rounded-full shadow-md"
        onClick={() => update({ hidden: false, collapsed: false })}
      >
        <ListChecks />
        {t.checklistShow}
      </Button>
    );
  }

  if (stored.collapsed) {
    return (
      <Button
        className="fixed end-4 bottom-4 z-40 rounded-full shadow-lg"
        onClick={() => update({ collapsed: false })}
      >
        <ListChecks />
        {t.checklistTitle}
        <span className="rounded-full bg-primary-foreground/20 px-2 text-xs tabular-nums">
          {doneCount}/{resolved.length}
        </span>
      </Button>
    );
  }

  return (
    <div
      role="region"
      aria-label={t.checklistTitle}
      className="fixed end-4 bottom-4 z-40 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border bg-card text-card-foreground shadow-xl"
    >
      <div className="flex items-start gap-2 border-b p-4">
        <ListChecks className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="flex-1">
          <p className="font-semibold leading-tight">{t.checklistTitle}</p>
          <p className="text-xs text-muted-foreground">
            {allDone ? t.checklistAllDone : tf('checklistProgress', { done: doneCount, total: resolved.length })}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(doneCount / resolved.length) * 100}%` }}
            />
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t.checklistMinimize}
          onClick={() => update({ collapsed: true })}
        >
          <ChevronDown />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t.checklistHide} onClick={() => update({ hidden: true })}>
          <X />
        </Button>
      </div>

      <ol className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto p-2">
        {resolved.map((step) => (
          <li key={step.id} className={cn('flex gap-3 rounded-lg p-2', !step.done && 'bg-muted/40')}>
            {step.done ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
            ) : (
              <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            )}
            <div className="flex flex-1 flex-col gap-1">
              <p className={cn('text-sm font-medium', step.done && 'text-muted-foreground line-through')}>
                {step.title}
              </p>
              {!step.done && <p className="text-xs text-muted-foreground">{step.description}</p>}
              {!step.done && (step.action || step.manual) && (
                <div className="mt-1 flex flex-wrap gap-2">
                  {step.action && (
                    <Button size="sm" variant="outline" onClick={step.action.onClick}>
                      {step.action.label}
                    </Button>
                  )}
                  {step.manual && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => update({ manualDone: [...manualDone, step.id] })}
                    >
                      {t.checklistMarkDone}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
