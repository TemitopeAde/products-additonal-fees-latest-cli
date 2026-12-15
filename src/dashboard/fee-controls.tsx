import { useEffect, useState, type ReactNode } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';

import { cn } from '../lib/utils.ts';
import type { FeeType } from './fees-data.ts';
import { useI18n } from './i18n/index.tsx';
import { Button } from '../components/ui/button.tsx';
import { Badge } from '../components/ui/badge.tsx';
import { Input } from '../components/ui/input.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover.tsx';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../components/ui/command.tsx';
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
  const { t } = useI18n();
  const selected = options.find((o) => o.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal sm:w-96"
        >
          <span className={cn('flex items-center gap-2 truncate', !selected && 'text-muted-foreground')}>
            {icon}
            {selected ? selected.name : placeholder}
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={`${option.name} ${option.id}`}
                  onSelect={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                >
                  <Check className={cn(value === option.id ? 'opacity-100' : 'opacity-0')} />
                  <span className="truncate">{option.name}</span>
                  {option.configured && (
                    <Badge variant="secondary" className="ms-auto">
                      {t.configuredBadge}
                    </Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
