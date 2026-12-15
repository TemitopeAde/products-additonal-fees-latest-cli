import { Languages } from 'lucide-react';

import { SUPPORTED_LANGUAGES, useI18n, type LanguageCode } from './i18n/index.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.tsx';

export function LanguageSwitcher() {
  const { language, languageMeta, setLanguage, t } = useI18n();

  return (
    <Select value={language} onValueChange={(value) => setLanguage(value as LanguageCode)}>
      <SelectTrigger
        size="sm"
        className="w-fit min-w-36"
        aria-label={t.languageLabel}
      >
        <Languages className="size-4 shrink-0 text-muted-foreground" />
        <SelectValue>{languageMeta.nativeName}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end" className="max-h-80 min-w-52">
        {SUPPORTED_LANGUAGES.map((lang) => (
          <SelectItem key={lang.code} value={lang.code}>
            <span className="flex items-center justify-between gap-3">
              <span>{lang.nativeName}</span>
              {lang.nativeName !== lang.englishName && (
                <span className="text-xs text-muted-foreground">{lang.englishName}</span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
