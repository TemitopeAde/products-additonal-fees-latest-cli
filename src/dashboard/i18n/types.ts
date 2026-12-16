export type LanguageCode =
  | 'en'
  | 'zh'
  | 'es'
  | 'hi'
  | 'ar'
  | 'pt'
  | 'bn'
  | 'ru'
  | 'ja'
  | 'fr'
  | 'de'
  | 'ko'
  | 'tr'
  | 'it'
  | 'vi'
  | 'id'
  | 'pl'
  | 'nl'
  | 'th'
  | 'ur';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: readonly LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', dir: 'ltr' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', dir: 'ltr' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', dir: 'ltr' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', dir: 'ltr' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', dir: 'ltr' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', dir: 'ltr' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl' },
] as const;

export interface Translations {
  // Header
  title: string;
  subtitle: string;
  freePlan: string;
  premiumPlan: string;
  startFreeTrial: string;
  basicPlan: string;
  upgrade: string;
  usageTitle: string;
  usageHint: string;
  usageUnlimited: string;
  checklistTitle: string;
  checklistShow: string;
  checklistProgress: string;
  checklistAllDone: string;
  checklistMinimize: string;
  checklistHide: string;
  checklistMarkDone: string;
  stepFeeTitle: string;
  stepFeeDesc: string;
  stepTargetTitle: string;
  stepTargetDesc: string;
  stepTargetAction: string;
  stepTestTitle: string;
  stepTestDesc: string;
  stepUpgradeTitle: string;
  stepUpgradeDesc: string;
  limitReachedTitle: string;
  limitReachedDesc: string;
  languageLabel: string;

  // Stat cards
  statGlobalFees: string;
  statActive: string;
  statOff: string;
  statAppliedEveryOrder: string; // {count}
  statNotConfigured: string;
  statCategoryRules: string;
  statOfCategories: string; // {count}
  statProductRules: string;
  statOfProducts: string; // {count}
  statActiveFees: string;
  statAcrossAllConfigs: string;

  // Tabs & Targets
  tabGlobal: string;
  tabCategories: string;
  tabProducts: string;
  tabOverview: string;
  targetGlobal: string;
  targetCategory: string;
  targetProduct: string;
  entireStore: string;
  unknown: string;

  // Alerts
  globalActiveTitle: string;
  globalActiveDescCategory: string;
  globalActiveDescProduct: string;
  reviewGlobalFees: string;
  appliesEveryOrderTitle: string;
  appliesEveryOrderDesc: string;

  // Target Picker
  chooseCategoryTitle: string;
  chooseProductTitle: string;
  chooseCategoryDesc: string;
  chooseProductDesc: string;
  selectCategoryPlaceholder: string;
  selectProductPlaceholder: string;
  searchCategoriesPlaceholder: string;
  searchProductsPlaceholder: string;
  noCategoriesFound: string;
  noProductsFound: string;
  configuredBadge: string;

  // Fee Options Card
  feeOptionsTitle: string;
  feeOptionsDescGlobal: string;
  feeOptionsDescTarget: string; // {name}
  badgeSaved: string;
  badgeNotSaved: string;
  badgeEnabledCount: string; // {count}
  toggleAllAria: string; // {label}
  feeTypeAria: string; // {label}
  feeAmountAria: string; // {label}

  // Fee Types & Formatting
  feeTypeFixed: string;
  feeTypePercentage: string;
  feeTypePerItem: string;
  feePerItemSuffix: string; // {value}

  // Custom Fees
  customFeesTitle: string;
  customFeesEmpty: string;
  enableCustomFeeAria: string;
  customFeeNamePlaceholder: string;
  customFeeNameAria: string;
  customFeeTypeAria: string;
  customFeeAmountAria: string;
  removeCustomFeeAria: string;
  addCustomFee: string;

  // Footer
  noFeesSelected: string;
  feesWillBeAppliedSingular: string; // {count}
  feesWillBeAppliedPlural: string; // {count}
  deleteButton: string;
  savingButton: string;
  saveGlobalFees: string;
  saveCategoryFees: string;
  saveProductFees: string;

  // Overview
  savedConfigsTitle: string;
  savedConfigsDesc: string;
  noConfigsYet: string;
  noConfigsHint: string;
  configureGlobalFees: string;
  tableTarget: string;
  tableScope: string;
  tableFees: string;
  tableActions: string;
  editAria: string; // {name}
  deleteAria: string; // {name}

  // Delete Dialog
  deleteDialogTitle: string;
  deleteDialogDesc: string; // {name}
  cancelButton: string;
  deletingButton: string;

  // Toasts
  toastTrialError: string;
  toastLoadInitialError: string;
  toastLoadFeesError: string;
  toastSelectCategoryFirst: string;
  toastSelectProductFirst: string;
  toastFeeValuePositive: string;
  toastSaveSuccess: string;
  toastSaveError: string;
  toastDeleteSuccess: string;
  toastDeleteError: string;

  // Fee Categories
  categories: Record<string, string>;
  // Fee Options
  options: Record<string, string>;
}
