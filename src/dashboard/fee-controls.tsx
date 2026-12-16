import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronsUpDown, SearchIcon } from 'lucide-react';

import { cn } from '../lib/utils.ts';
import type { FeeType } from './fees-data.ts';
import { useI18n } from './i18n/index.tsx';
import { Button } from '../components/ui/button.tsx';
import { Badge } from '../components/ui/badge.tsx';
import { Input } from '../components/ui/input.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.tsx';

export const FEE_TYPE_LABELS: Record<FeeType, string> = {
  FIXED: 'Fixed amount',
  PERCENTAGE: 'Percentage',
  PER_ITEM: 'Per item',
};

export function formatFeeValue(type: FeeType, value: number) {
  if (type === 'PERCENTAGE') return `${value}%`;
  if (type === 'PER_ITEM') return `$${value} / item`;
  return `$${value}`;
}

export function FeeTypeSelect({
  value,
  onChange,
  ariaLabel,
}: {
  value: FeeType;
  onChange: (value: FeeType) => void;
  ariaLabel: string;
}) {
  const { t } = useI18n();
  const labels: Record<FeeType, string> = {
    FIXED: t.feeTypeFixed,
    PERCENTAGE: t.feeTypePercentage,
    PER_ITEM: t.feeTypePerItem,
  };

  return (
    <Select value={value} onValueChange={(v) => onChange(v as FeeType)}>
      <SelectTrigger size="sm" className="w-36" aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(labels) as FeeType[]).map((type) => (
          <SelectItem key={type} value={type}>
            {labels[type]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Numeric input that keeps a string draft so values like "0.5" can be typed,
 * while reporting a non-negative number to the parent.
 */
export function AmountInput({
  value,
  type,
  onChange,
  invalid,
  ariaLabel,
}: {
  value: number;
  type: FeeType;
  onChange: (value: number) => void;
  invalid?: boolean;
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState(value ? String(value) : '');

  useEffect(() => {
    const parsed = parseFloat(draft);
    if ((Number.isFinite(parsed) ? parsed : 0) !== value) {
      setDraft(value ? String(value) : '');
    }
    // Only resync when the parent value changes from outside this input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const isPercent = type === 'PERCENTAGE';

  return (
    <div className="relative w-32">
      <span
        className={cn(
          'pointer-events-none absolute inset-y-0 flex items-center text-sm text-muted-foreground',
          isPercent ? 'right-3' : 'left-3',
        )}
      >
        {isPercent ? '%' : '$'}
      </span>
      <Input
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        placeholder="0.00"
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn('h-8 tabular-nums', isPercent ? 'pr-7' : 'pl-7')}
        value={draft}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          const parsed = parseFloat(next);
          onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
        }}
      />
    </div>
  );
}

export type PickerOption = { id: string; name: string; configured?: boolean };

export function TargetPicker({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  icon,
}: {
  options: PickerOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const selected = options.find((o) => o.id === value);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return options;
    return options.filter((o) => (o.name || '').toLowerCase().includes(term));
  }, [options, search]);

  const setOpenLogged = (next: boolean, reason: string) => {
    console.log(`[additional-fees] Picker ${next ? 'opened' : 'closed'}`, { placeholder, reason, count: options.length });
    setOpen(next);
    if (next) setSearch('');
  };

  // The list renders in the page right under the button (no floating popover/portal),
  // so nothing in the Wix dashboard frame can hide or reposition it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpenLogged(false, 'click outside');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenLogged(false, 'escape');
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    console.log('[additional-fees] Picker options', { placeholder, count: options.length });
  }, [options.length, placeholder]);

  return (
    <div ref={wrapperRef} className="relative w-full sm:w-96">
      <Button
        type="button"
        variant="outline"
        role="combobox"
        aria-expanded={open}
        className="w-full justify-between font-normal"
        onClick={() => setOpenLogged(!open, 'button')}
      >
        <span className={cn('flex items-center gap-2 truncate', !selected && 'text-muted-foreground')}>
          {icon}
          {selected ? selected.name : placeholder}
        </span>
        <ChevronsUpDown className="opacity-50" />
      </Button>

      {open && (
        <div className="absolute start-0 top-full z-50 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-md">
          <div className="flex h-9 items-center gap-2 border-b px-3">
            <SearchIcon className="size-4 shrink-0 opacity-50" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="flex h-9 w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
            />
          </div>
          <div role="listbox" className="max-h-[300px] overflow-y-auto p-1">
            {visible.length === 0 ? (
              <div className="py-6 text-center text-sm">{emptyText}</div>
            ) : (
              visible.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={value === option.id}
                  onClick={() => {
                    console.log('[additional-fees] Picker selected', { id: option.id, name: option.name });
                    onChange(option.id);
                    setOpenLogged(false, 'selected');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-hidden"
                >
                  <Check className={cn('size-4 shrink-0', value === option.id ? 'opacity-100' : 'opacity-0')} />
                  <span className="truncate">{option.name}</span>
                  {option.configured && (
                    <Badge variant="secondary" className="ms-auto">
                      {t.configuredBadge}
                    </Badge>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
