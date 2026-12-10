import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, type AppLanguage } from '../i18n';

interface LanguageSelectorProps {
  language: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  label?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  language,
  onChange,
  label = 'Language',
}) => {
  return (
    <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0">
      <Globe className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={language}
        onChange={(e) => onChange(e.target.value as AppLanguage)}
        className="cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
};
