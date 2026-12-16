import { type FC, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { dashboard } from '@wix/dashboard';
import {
  CreditCard,
  FileText,
  Gift,
  Globe,
  Info,
  LayoutList,
  Leaf,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Receipt,
  Save,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Tags,
  Trash2,
  TriangleAlert,
  Truck,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

import '../../../../styles/globals.css';
import { FEE_CATEGORIES, type FeeConfig } from '../../../../dashboard/fees-data.ts';
import {
  AmountInput,
  FeeTypeSelect,
  TargetPicker,
} from '../../../../dashboard/fee-controls.tsx';
import { I18nProvider, useI18n } from '../../../../dashboard/i18n/index.tsx';
import { LanguageSwitcher } from '../../../../dashboard/language-switcher.tsx';
import { OnboardingChecklist, type ChecklistStep } from '../../../../dashboard/onboarding-checklist.tsx';
import {
  getAllProducts,
  getAllStoreCategories,
  saveFeesConfig,
  getFeesConfig,
  deleteFeesConfig,
  isPremiumUser,
} from '../../../../lib/api-client.ts';
import { Button } from '../../../../components/ui/button.tsx';
import { Badge } from '../../../../components/ui/badge.tsx';
import { Input } from '../../../../components/ui/input.tsx';
import { Label } from '../../../../components/ui/label.tsx';
import { Checkbox } from '../../../../components/ui/checkbox.tsx';
import { Skeleton } from '../../../../components/ui/skeleton.tsx';
import { Alert, AlertDescription, AlertTitle } from '../../../../components/ui/alert.tsx';
import { PortalContainerContext } from '../../../../components/ui/portal-container.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../../components/ui/dialog.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/ui/tabs.tsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../../components/ui/card.tsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../../components/ui/accordion.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../../components/ui/table.tsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../../components/ui/alert-dialog.tsx';

const APP_ID = '56d969fd-3013-43ba-b5e0-a70d0051f235';
const CUSTOM_SECTION_ID = 'custom';

type TargetType = 'PRODUCT' | 'CATEGORY' | 'GLOBAL';
type TabId = TargetType | 'OVERVIEW';

interface SavedConfig {
  _id: string;
  targetType: TargetType;
  targetId?: string;
  fees: FeeConfig[];
  productCount?: number;
}

interface DeleteTarget {
  targetType: TargetType;
  targetId?: string;
  name: string;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  packaging_handling: Package,
  delivery_logistics: Truck,
  product_service_addons: Wrench,
  protection_insurance: ShieldCheck,
  gifting_experience: Gift,
  environmental_compliance: Leaf,
  payment_processing: CreditCard,
  administrative: FileText,
};

const isCustomFee = (fee: FeeConfig) => fee.optionId.startsWith('custom_');

const getFeeOptionLabel = (optionId: string): string => {
  for (const category of FEE_CATEGORIES) {
    const option = category.options.find((o) => o.id === optionId);
    if (option) return option.label;
  }
  return optionId;
};

const DashboardPage: FC = () => {
  const { language, dir, t, tf, feeCategoryTitle, feeOptionLabel, formatFeeValue } = useI18n();
  const targetLabels: Record<TargetType, string> = {
    GLOBAL: t.targetGlobal,
    CATEGORY: t.targetCategory,
    PRODUCT: t.targetProduct,
  };
  const saveTargetLabels: Record<TargetType, string> = {
    GLOBAL: t.saveGlobalFees,
    CATEGORY: t.saveCategoryFees,
    PRODUCT: t.saveProductFees,
  };

  // Popovers/selects/dialogs render here, inside the page, so they keep the app's styles.
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  // The fee form opens in a modal for the selected target (global, a category or a product).
  const [editorOpen, setEditorOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  // Products and categories load lazily, the first time their tab (or Overview) opens.
  const [productsStatus, setProductsStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [categoriesStatus, setCategoriesStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const productsRequest = useRef<Promise<void> | null>(null);
  const categoriesRequest = useRef<Promise<void> | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('OVERVIEW');
  const [selectedId, setSelectedId] = useState('');
  const [feesConfig, setFeesConfig] = useState<FeeConfig[]>([]);
  const [allConfigs, setAllConfigs] = useState<SavedConfig[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [feesLoading, setFeesLoading] = useState(false);
  const [configsLoading, setConfigsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [currentConfigId, setCurrentConfigId] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [billingStatus, setBillingStatus] = useState<{
    isFree: boolean;
    planName: string | null;
    freeTrialAvailable: boolean;
    instanceId: string | null;
    tier: 'PAID' | 'BASIC';
    ordersUsed: number;
    orderLimit: number;
  } | null>(null);

  const isBasicPlan = billingStatus?.tier === 'BASIC';
  const basicLimitReached =
    isBasicPlan && billingStatus.ordersUsed >= billingStatus.orderLimit;

  const hasGlobalConfig = allConfigs.some((c) => c.targetType === 'GLOBAL');

  // Wix reports an eligible, not-yet-started trial as isFree=true and
  // freeTrialAvailable=true. An active trial is reported separately in
  // billing.freeTrialInfo and isFree becomes false.
  const showFreeTrialButton =
    billingStatus?.isFree === true && billingStatus.freeTrialAvailable === true;

  useEffect(() => {
    loadInitialData();
    // Overview is the default tab and shows product/category names.
    ensureProducts();
    ensureCategories();
  }, []);

  const stats = useMemo(() => {
    const global = allConfigs.find((c) => c.targetType === 'GLOBAL');
    return {
      globalFees: global?.fees.length ?? 0,
      categoryCount: allConfigs.filter((c) => c.targetType === 'CATEGORY').length,
      productCount: allConfigs.filter((c) => c.targetType === 'PRODUCT').length,
      totalFees: allConfigs.reduce((sum, c) => sum + c.fees.length, 0),
    };
  }, [allConfigs]);

  const configuredIds = useMemo(
    () => new Set(allConfigs.filter((c) => c.targetId).map((c) => `${c.targetType}:${c.targetId}`)),
    [allConfigs],
  );

  const openFreeTrial = () => {
    const instanceId = billingStatus?.instanceId;
    if (!instanceId) {
      dashboard.showToast({ message: t.toastTrialError, type: 'error' });
      return;
    }
    const url = `https://www.wix.com/apps/upgrade/${APP_ID}?appInstanceId=${encodeURIComponent(instanceId)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const loadInitialData = async () => {
    setInitialLoading(true);
    // Load each piece independently so one failing call doesn't blank the whole page.
    console.log('[additional-fees] Loading plan and saved fees…');
    const [billingRes, configsRes] = await Promise.allSettled([isPremiumUser(), getFeesConfig()]);

    const failures: string[] = [];
    const reasonOf = (result: PromiseRejectedResult) =>
      result.reason instanceof Error ? result.reason.message : String(result.reason);

    if (billingRes.status === 'fulfilled') {
      const billing = billingRes.value;
      setBillingStatus({
        isFree: !!billing?.isFree,
        planName: billing?.planName || null,
        freeTrialAvailable: !!billing?.freeTrialAvailable,
        instanceId: billing?.instance?.instanceId || null,
        tier: billing?.tier === 'PAID' ? 'PAID' : 'BASIC',
        ordersUsed: Number(billing?.ordersUsed) || 0,
        orderLimit: Number(billing?.orderLimit) || 3,
      });
    } else {
      failures.push(`plan: ${reasonOf(billingRes)}`);
    }

    if (configsRes.status === 'fulfilled') {
      const saved: SavedConfig[] = configsRes.value || [];
      setAllConfigs(saved);
      const global = saved.find((c) => c.targetType === 'GLOBAL');
      setFeesConfig(global?.fees ?? []);
      setCurrentConfigId(global?._id ?? null);
    } else {
      failures.push(`fees: ${reasonOf(configsRes)}`);
    }

    console.log('[additional-fees] Initial load done', {
      plan: billingRes.status === 'fulfilled' ? billingRes.value : billingRes.reason,
      savedConfigs: configsRes.status === 'fulfilled' ? configsRes.value?.length ?? 0 : configsRes.reason,
    });
    if (failures.length > 0) {
      console.error('[additional-fees] Failed to load initial data', failures);
      dashboard.showToast({ message: `${t.toastLoadInitialError} (${failures.join('; ')})`, type: 'error' });
    }
    setInitialLoading(false);
  };

  const refreshConfigs = async () => {
    setConfigsLoading(true);
    try {
      const configs = await getFeesConfig();
      setAllConfigs(configs || []);
    } catch (error) {
      console.error('Failed to load all configurations', error);
    } finally {
      setConfigsLoading(false);
    }
  };

  const loadFees = async (type: TargetType, id?: string) => {
    setFeesLoading(true);
    setShowErrors(false);
    try {
      const configs = await getFeesConfig(type, id);
      if (configs && configs.length > 0) {
        setFeesConfig(configs[0].fees);
        setCurrentConfigId(configs[0]._id);
      } else {
        setFeesConfig([]);
        setCurrentConfigId(null);
      }
    } catch (error) {
      console.error('Failed to load fees configuration', error);
      dashboard.showToast({ message: t.toastLoadFeesError, type: 'error' });
    } finally {
      setFeesLoading(false);
    }
  };

  const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

  const ensureProducts = () => {
    if (productsRequest.current) return productsRequest.current;
    productsRequest.current = (async () => {
      setProductsStatus('loading');
      const started = performance.now();
      console.log('[additional-fees] Fetching products…');
      try {
        const res = await getAllProducts();
        const items = res?.items || [];
        console.log('[additional-fees] Products loaded', {
          count: items.length,
          catalogVersion: res?.version,
          ms: Math.round(performance.now() - started),
        });
        setProducts(items);
        setProductsStatus('loaded');
      } catch (error) {
        console.error('[additional-fees] Failed to load products', error);
        setProductsStatus('error');
        productsRequest.current = null; // allow a retry on the next tab switch
        dashboard.showToast({ message: `${t.toastLoadInitialError} (products: ${errorMessage(error)})`, type: 'error' });
      }
    })();
    return productsRequest.current;
  };

  const ensureCategories = () => {
    if (categoriesRequest.current) return categoriesRequest.current;
    categoriesRequest.current = (async () => {
      setCategoriesStatus('loading');
      const started = performance.now();
      console.log('[additional-fees] Fetching categories…');
      try {
        const res = await getAllStoreCategories();
        const items = res || [];
        console.log('[additional-fees] Categories loaded', {
          count: items.length,
          ms: Math.round(performance.now() - started),
        });
        setCategories(items);
        setCategoriesStatus('loaded');
      } catch (error) {
        console.error('[additional-fees] Failed to load categories', error);
        setCategoriesStatus('error');
        categoriesRequest.current = null;
        dashboard.showToast({ message: `${t.toastLoadInitialError} (categories: ${errorMessage(error)})`, type: 'error' });
      }
    })();
    return categoriesRequest.current;
  };

  /** Switch tab without opening the form. */
  const selectTab = (type: TargetType) => {
    if (type === 'PRODUCT') ensureProducts();
    if (type === 'CATEGORY') ensureCategories();
    setActiveTab(type);
    setSelectedId('');
  };

  /** Open the fee form modal for a target, loading its saved fees. */
  const openEditor = async (type: TargetType, id?: string) => {
    console.log('[additional-fees] Open editor', { type, id });
    if (type === 'PRODUCT') ensureProducts();
    if (type === 'CATEGORY') ensureCategories();
    setActiveTab(type);
    setSelectedId(id ?? '');
    if (type === 'GLOBAL' || id) {
      setEditorOpen(true);
      await loadFees(type, id);
    } else {
      setFeesConfig([]);
      setCurrentConfigId(null);
    }
  };


  const handleTabChange = (tab: string) => {
    console.log('[additional-fees] Tab switched', tab);
    if (tab === 'OVERVIEW') {
      setActiveTab('OVERVIEW');
      // Overview shows product and category names, so it needs both lists.
      ensureProducts();
      ensureCategories();
      refreshConfigs();
    } else {
      selectTab(tab as TargetType);
    }
  };

  const updateFeeConfig = (optionId: string, updates: Partial<FeeConfig>) => {
    setFeesConfig((prev) => {
      const existing = prev.find((f) => f.optionId === optionId);
      if (existing) {
        return prev.map((f) => (f.optionId === optionId ? { ...f, ...updates } : f));
      }
      return [...prev, { optionId, enabled: true, type: 'FIXED', value: 0, ...updates }];
    });
  };

  const setOptionsEnabled = (optionIds: string[], enabled: boolean) => {
    setFeesConfig((prev) => {
      const next = prev.map((f) => (optionIds.includes(f.optionId) ? { ...f, enabled } : f));
      for (const optionId of optionIds) {
        if (!next.some((f) => f.optionId === optionId)) {
          next.push({ optionId, enabled, type: 'FIXED', value: 0 });
        }
      }
      return next;
    });
  };

  const addCustomFee = () => {
    setFeesConfig((prev) => [
      ...prev,
      { optionId: `custom_${Date.now()}`, enabled: true, type: 'FIXED', value: 0, label: '' },
    ]);
  };

  const removeCustomFee = (optionId: string) => {
    setFeesConfig((prev) => prev.filter((f) => f.optionId !== optionId));
  };

  const getFeeState = (optionId: string): FeeConfig =>
    feesConfig.find((f) => f.optionId === optionId) ?? {
      optionId,
      enabled: false,
      type: 'FIXED',
      value: 0,
    };

  const getTargetName = (targetType: TargetType, targetId?: string) => {
    if (targetType === 'GLOBAL') return t.entireStore;
    const source = targetType === 'CATEGORY' ? categories : products;
    return source.find((item) => item._id === targetId)?.name || targetId || t.unknown;
  };

  const handleSave = async () => {
    if (activeTab === 'OVERVIEW') return;
    if (activeTab !== 'GLOBAL' && !selectedId) {
      dashboard.showToast({
        message: activeTab === 'CATEGORY' ? t.toastSelectCategoryFirst : t.toastSelectProductFirst,
        type: 'error',
      });
      return;
    }

    const enabledFees = feesConfig.filter((f) => f.enabled);
    if (enabledFees.some((f) => !f.value || f.value <= 0)) {
      setShowErrors(true);
      dashboard.showToast({ message: t.toastFeeValuePositive, type: 'error' });
      return;
    }

    const feesWithLabels = enabledFees.map((fee) => ({
      ...fee,
      label: fee.label?.trim() || getFeeOptionLabel(fee.optionId),
    }));

    setSaving(true);
    try {
      await saveFeesConfig({
        targetType: activeTab,
        targetId: selectedId || undefined,
        fees: feesWithLabels,
      });
      dashboard.showToast({ message: t.toastSaveSuccess, type: 'success' });
      setEditorOpen(false);
      setShowErrors(false);
      await refreshConfigs();
    } catch (error) {
      console.error('Failed to save configuration', error);
      dashboard.showToast({ message: t.toastSaveError, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { targetType, targetId } = deleteTarget;
    setDeleting(true);
    try {
      await deleteFeesConfig(targetType, targetId);
      dashboard.showToast({ message: t.toastDeleteSuccess, type: 'success' });
      const isOpenInEditor =
        activeTab === targetType && (targetType === 'GLOBAL' || selectedId === targetId);
      if (isOpenInEditor) {
        setFeesConfig([]);
        setCurrentConfigId(null);
        setEditorOpen(false);
      }
      await refreshConfigs();
      setDeleteTarget(null);
    } catch (error: any) {
      console.error('Failed to delete configuration', error);
      dashboard.showToast({ message: error?.message || t.toastDeleteError, type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const enabledCount = feesConfig.filter((f) => f.enabled).length;
  const customFees = feesConfig.filter(isCustomFee);

  // Getting-started checklist: steps tick off automatically from the app's data where possible.
  const checklistSteps: ChecklistStep[] = [
    {
      id: 'first-fee',
      title: t.stepFeeTitle,
      description: t.stepFeeDesc,
      done: allConfigs.length > 0,
      action: { label: t.configureGlobalFees, onClick: () => openEditor('GLOBAL') },
    },
    {
      id: 'target',
      title: t.stepTargetTitle,
      description: t.stepTargetDesc,
      done: allConfigs.some((c) => c.targetType === 'CATEGORY' || c.targetType === 'PRODUCT'),
      manual: true,
      action: { label: t.stepTargetAction, onClick: () => selectTab('PRODUCT') },
    },
    {
      id: 'test',
      title: t.stepTestTitle,
      description: t.stepTestDesc,
      done: (billingStatus?.ordersUsed ?? 0) > 0,
      manual: true,
    },
    {
      id: 'upgrade',
      title: t.stepUpgradeTitle,
      description: t.stepUpgradeDesc,
      done: billingStatus?.tier === 'PAID',
      action: { label: t.upgrade, onClick: openFreeTrial },
    },
  ];

  // ---------- Render helpers ----------

  const renderFeeRow = (option: { id: string; label: string }) => {
    const state = getFeeState(option.id);
    const checkboxId = `fee-${option.id}`;
    const displayLabel = feeOptionLabel(option.id, option.label);
    return (
      <div
        key={option.id}
        className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2"
      >
        <div className="flex items-center gap-3">
          <Checkbox
            id={checkboxId}
            checked={state.enabled}
            onCheckedChange={(checked) => updateFeeConfig(option.id, { enabled: checked === true })}
          />
          <Label htmlFor={checkboxId} className="cursor-pointer font-normal">
            {displayLabel}
          </Label>
        </div>
        {state.enabled && (
          <div className="flex items-center gap-2">
            <FeeTypeSelect
              value={state.type}
              onChange={(type) => updateFeeConfig(option.id, { type })}
              ariaLabel={tf('feeTypeAria', { label: displayLabel })}
            />
            <AmountInput
              value={state.value}
              type={state.type}
              onChange={(value) => updateFeeConfig(option.id, { value })}
              invalid={showErrors && state.value <= 0}
              ariaLabel={tf('feeAmountAria', { label: displayLabel })}
            />
          </div>
        )}
      </div>
    );
  };

  const renderSectionCheckbox = (optionIds: string[], label: string, disabled = false) => {
    const enabled = optionIds.filter((id) => getFeeState(id).enabled).length;
    const checked =
      optionIds.length > 0 && enabled === optionIds.length
        ? true
        : enabled > 0
          ? 'indeterminate'
          : false;
    return (
      <Checkbox
        aria-label={tf('toggleAllAria', { label })}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => setOptionsEnabled(optionIds, value === true)}
      />
    );
  };

  const renderFeesEditor = (type: TargetType) => {
    if (type !== 'GLOBAL' && hasGlobalConfig) {
      return (
        <Alert>
          <TriangleAlert />
          <AlertTitle>{t.globalActiveTitle}</AlertTitle>
          <AlertDescription>
            <p>
              {type === 'CATEGORY' ? t.globalActiveDescCategory : t.globalActiveDescProduct}
            </p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => openEditor('GLOBAL')}>
              <Globe />
              {t.reviewGlobalFees}
            </Button>
          </AlertDescription>
        </Alert>
      );
    }

    const pickerOptions = (type === 'CATEGORY' ? categories : products).map((item) => ({
      id: item._id as string,
      name: item.name as string,
      configured: configuredIds.has(`${type}:${item._id}`),
    }));

    return (
      <div className="flex flex-col gap-6">
        {type === 'GLOBAL' ? (
          <Alert>
            <Info />
            <AlertTitle>{t.appliesEveryOrderTitle}</AlertTitle>
            <AlertDescription>{t.appliesEveryOrderDesc}</AlertDescription>
          </Alert>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>
                {type === 'CATEGORY' ? t.chooseCategoryTitle : t.chooseProductTitle}
              </CardTitle>
              <CardDescription>
                {type === 'CATEGORY' ? t.chooseCategoryDesc : t.chooseProductDesc}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(type === 'CATEGORY' ? categoriesStatus : productsStatus) === 'loading' ? (
                <Skeleton className="h-9 w-full sm:w-96" />
              ) : (
              <TargetPicker
                options={pickerOptions}
                value={selectedId}
                onChange={(id) => openEditor(type, id)}
                placeholder={
                  type === 'CATEGORY' ? t.selectCategoryPlaceholder : t.selectProductPlaceholder
                }
                searchPlaceholder={
                  type === 'CATEGORY' ? t.searchCategoriesPlaceholder : t.searchProductsPlaceholder
                }
                emptyText={type === 'CATEGORY' ? t.noCategoriesFound : t.noProductsFound}
                icon={type === 'CATEGORY' ? <Tags className="size-4" /> : <Package className="size-4" />}
              />
              )}
            </CardContent>
          </Card>
        )}

        {type === 'GLOBAL' && (
          <Card>
            <CardHeader>
              <CardTitle>{t.feeOptionsTitle}</CardTitle>
              <CardDescription>{t.feeOptionsDescGlobal}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => openEditor('GLOBAL')}>
                {hasGlobalConfig ? <Pencil /> : <Plus />}
                {hasGlobalConfig ? t.reviewGlobalFees : t.configureGlobalFees}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  /** Fee form shown in the modal, for the target in activeTab/selectedId. */
  const renderFeeForm = () => {
    if (activeTab === 'OVERVIEW') return null;
    const type: TargetType = activeTab;
    return (
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl" closeLabel={t.cancelButton}>
        <DialogHeader className="border-b p-6 pe-12">
          <DialogTitle>{t.feeOptionsTitle}</DialogTitle>
          <DialogDescription>
            {type === 'GLOBAL'
              ? t.feeOptionsDescGlobal
              : tf('feeOptionsDescTarget', { name: getTargetName(type, selectedId) })}
          </DialogDescription>
          <div className="flex flex-wrap items-center gap-2">
            {currentConfigId ? (
              <Badge variant="secondary">{t.badgeSaved}</Badge>
            ) : (
              <Badge variant="outline">{t.badgeNotSaved}</Badge>
            )}
            <Badge variant="outline">{tf('badgeEnabledCount', { count: enabledCount })}</Badge>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6">
              {feesLoading ? (
                <div className="flex flex-col gap-3 py-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <Accordion
                  type="multiple"
                  defaultValue={[FEE_CATEGORIES[0].id, CUSTOM_SECTION_ID]}
                >
                  {FEE_CATEGORIES.map((category) => {
                    const Icon = CATEGORY_ICONS[category.id] ?? Receipt;
                    const optionIds = category.options.map((o) => o.id);
                    const enabled = optionIds.filter((id) => getFeeState(id).enabled).length;
                    const categoryTitle = feeCategoryTitle(category.id, category.title);
                    return (
                      <AccordionItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-3">
                          {renderSectionCheckbox(optionIds, categoryTitle)}
                          <AccordionTrigger className="items-center hover:no-underline">
                            <span className="flex items-center gap-2">
                              <Icon className="size-4 text-muted-foreground" />
                              {categoryTitle}
                            </span>
                            <Badge
                              variant={enabled > 0 ? 'default' : 'secondary'}
                              className="ms-auto tabular-nums"
                            >
                              {enabled}/{optionIds.length}
                            </Badge>
                          </AccordionTrigger>
                        </div>
                        <AccordionContent className="divide-y ps-7">
                          {category.options.map(renderFeeRow)}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}

                  <AccordionItem value={CUSTOM_SECTION_ID}>
                    <div className="flex items-center gap-3">
                      {renderSectionCheckbox(
                        customFees.map((f) => f.optionId),
                        t.customFeesTitle,
                        customFees.length === 0,
                      )}
                      <AccordionTrigger className="items-center hover:no-underline">
                        <span className="flex items-center gap-2">
                          <SquarePen className="size-4 text-muted-foreground" />
                          {t.customFeesTitle}
                        </span>
                        <Badge variant="secondary" className="ms-auto tabular-nums">
                          {customFees.length}
                        </Badge>
                      </AccordionTrigger>
                    </div>
                    <AccordionContent className="flex flex-col gap-3 ps-7">
                      {customFees.length === 0 && (
                        <p className="text-muted-foreground">{t.customFeesEmpty}</p>
                      )}
                      {customFees.map((fee) => (
                        <div
                          key={fee.optionId}
                          className="flex flex-wrap items-center gap-2 rounded-lg border p-2"
                        >
                          <Checkbox
                            aria-label={t.enableCustomFeeAria}
                            checked={fee.enabled}
                            onCheckedChange={(checked) =>
                              updateFeeConfig(fee.optionId, { enabled: checked === true })
                            }
                          />
                          <Input
                            placeholder={t.customFeeNamePlaceholder}
                            aria-label={t.customFeeNameAria}
                            className="h-8 min-w-48 flex-1"
                            value={fee.label || ''}
                            onChange={(e) => updateFeeConfig(fee.optionId, { label: e.target.value })}
                          />
                          <FeeTypeSelect
                            value={fee.type}
                            onChange={(feeType) => updateFeeConfig(fee.optionId, { type: feeType })}
                            ariaLabel={t.customFeeTypeAria}
                          />
                          <AmountInput
                            value={fee.value}
                            type={fee.type}
                            onChange={(value) => updateFeeConfig(fee.optionId, { value })}
                            invalid={showErrors && fee.enabled && fee.value <= 0}
                            ariaLabel={t.customFeeAmountAria}
                          />
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t.removeCustomFeeAria}
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => removeCustomFee(fee.optionId)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      ))}
                      <Button variant="outline" size="sm" className="w-fit" onClick={addCustomFee}>
                        <Plus />
                        {t.addCustomFee}
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
        </div>

        <DialogFooter className="flex-wrap items-center justify-between gap-3 border-t px-6 py-4 sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {enabledCount === 0
                  ? t.noFeesSelected
                  : tf(
                      enabledCount === 1
                        ? 'feesWillBeAppliedSingular'
                        : 'feesWillBeAppliedPlural',
                      { count: enabledCount },
                    )}
              </p>
              <div className="flex gap-2">
                {currentConfigId && (
                  <Button
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    disabled={saving || deleting}
                    onClick={() =>
                      setDeleteTarget({
                        targetType: type,
                        targetId: selectedId || undefined,
                        name: getTargetName(type, selectedId),
                      })
                    }
                  >
                    <Trash2 />
                    {t.deleteButton}
                  </Button>
                )}
                <Button onClick={handleSave} disabled={saving || deleting || feesLoading}>
                  {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
                  {saving ? t.savingButton : saveTargetLabels[type]}
                </Button>
              </div>
        </DialogFooter>
      </DialogContent>
    );
  };

  const renderOverview = () => (
    <Card>
      <CardHeader>
        <CardTitle>{t.savedConfigsTitle}</CardTitle>
        <CardDescription>{t.savedConfigsDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        {configsLoading && allConfigs.length === 0 ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : allConfigs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <Receipt className="size-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">{t.noConfigsYet}</p>
              <p className="text-sm text-muted-foreground">{t.noConfigsHint}</p>
            </div>
            <Button size="sm" onClick={() => openEditor('GLOBAL')}>
              <Plus />
              {t.configureGlobalFees}
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="ps-4">{t.tableTarget}</TableHead>
                  <TableHead>{t.tableScope}</TableHead>
                  <TableHead>{t.tableFees}</TableHead>
                  <TableHead className="w-24 pe-4 text-end">{t.tableActions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allConfigs.map((row) => {
                  const name = getTargetName(row.targetType, row.targetId);
                  return (
                    <TableRow key={row._id}>
                      <TableCell className="ps-4 font-medium">{name}</TableCell>
                      <TableCell>
                        <Badge variant={row.targetType === 'GLOBAL' ? 'default' : 'outline'}>
                          {targetLabels[row.targetType]}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <div className="flex flex-wrap gap-1.5">
                          {row.fees.map((f) => {
                            const label = isCustomFee(f)
                              ? f.label || f.optionId
                              : feeOptionLabel(f.optionId, f.label || getFeeOptionLabel(f.optionId));
                            return (
                              <Badge key={f.optionId} variant="secondary" className="font-normal">
                                {label}
                                <span className="font-medium tabular-nums">
                                  · {formatFeeValue(f.type, f.value)}
                                </span>
                              </Badge>
                            );
                          })}
                        </div>
                      </TableCell>
                      <TableCell className="pe-4 text-end">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={tf('editAria', { name })}
                            onClick={() => openEditor(row.targetType, row.targetId)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={tf('deleteAria', { name })}
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setDeleteTarget({ targetType: row.targetType, targetId: row.targetId, name })
                            }
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <PortalContainerContext.Provider value={portalContainer}>
    <div dir={dir} lang={language} className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
            <p className="text-sm text-muted-foreground">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            {billingStatus && (
              <Badge variant="outline">
                {billingStatus.tier === 'PAID' ? t.premiumPlan : t.basicPlan}
              </Badge>
            )}
            {showFreeTrialButton ? (
              <Button onClick={openFreeTrial}>
                <Sparkles />
                {t.startFreeTrial}
              </Button>
            ) : (
              isBasicPlan && (
                <Button onClick={openFreeTrial}>
                  <Sparkles />
                  {t.upgrade}
                </Button>
              )
            )}
          </div>
        </header>

        {/* Checkouts left this month (Basic) or unlimited (paid) */}
        {billingStatus && (
          <Alert variant={basicLimitReached ? 'destructive' : 'default'}>
            {basicLimitReached ? <TriangleAlert /> : <Receipt />}
            <AlertTitle>{basicLimitReached ? t.limitReachedTitle : t.usageTitle}</AlertTitle>
            <AlertDescription>
              {isBasicPlan
                ? tf('usageHint', {
                    left: Math.max(billingStatus.orderLimit - billingStatus.ordersUsed, 0),
                    limit: billingStatus.orderLimit,
                  })
                : t.usageUnlimited}
              {basicLimitReached && <span className="block">{t.limitReachedDesc}</span>}
            </AlertDescription>
          </Alert>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            loading={initialLoading}
            icon={Globe}
            label={t.statGlobalFees}
            value={hasGlobalConfig ? t.statActive : t.statOff}
            hint={
              hasGlobalConfig
                ? tf('statAppliedEveryOrder', { count: stats.globalFees })
                : t.statNotConfigured
            }
          />
          <StatCard
            loading={initialLoading}
            icon={Tags}
            label={t.statCategoryRules}
            value={stats.categoryCount}
            hint={categoriesStatus === 'loaded' ? tf('statOfCategories', { count: categories.length }) : ''}
          />
          <StatCard
            loading={initialLoading}
            icon={Package}
            label={t.statProductRules}
            value={stats.productCount}
            hint={productsStatus === 'loaded' ? tf('statOfProducts', { count: products.length }) : ''}
          />
          <StatCard
            loading={initialLoading}
            icon={Receipt}
            label={t.statActiveFees}
            value={stats.totalFees}
            hint={t.statAcrossAllConfigs}
          />
        </div>

        {/* Main */}
        {initialLoading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-9 w-96" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={handleTabChange} className="gap-4">
            <TabsList>
              <TabsTrigger value="GLOBAL">
                <Globe />
                {t.tabGlobal}
              </TabsTrigger>
              <TabsTrigger value="CATEGORY">
                <Tags />
                {t.tabCategories}
              </TabsTrigger>
              <TabsTrigger value="PRODUCT">
                <Package />
                {t.tabProducts}
              </TabsTrigger>
              <TabsTrigger value="OVERVIEW">
                <LayoutList />
                {t.tabOverview}
                {allConfigs.length > 0 && (
                  <Badge variant="secondary" className="h-5 min-w-5 rounded-full px-1.5 tabular-nums">
                    {allConfigs.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="GLOBAL">{renderFeesEditor('GLOBAL')}</TabsContent>
            <TabsContent value="CATEGORY">{renderFeesEditor('CATEGORY')}</TabsContent>
            <TabsContent value="PRODUCT">{renderFeesEditor('PRODUCT')}</TabsContent>
            <TabsContent value="OVERVIEW">{renderOverview()}</TabsContent>
          </Tabs>
        )}
      </div>

      {!initialLoading && billingStatus && (
        <OnboardingChecklist scope={billingStatus.instanceId || 'default'} steps={checklistSteps} />
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        {renderFeeForm()}
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir={dir} lang={language}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteDialogTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {tf('deleteDialogDesc', { name: deleteTarget?.name ?? '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t.cancelButton}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
            >
              {deleting && <LoaderCircle className="animate-spin" />}
              {deleting ? t.deletingButton : t.deleteButton}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Portal target for popovers, selects and dialogs (keeps them inside the styled page). */}
      <div ref={setPortalContainer} />
    </div>
    </PortalContainerContext.Provider>
  );
};

const Index: FC = () => (
  <I18nProvider>
    <DashboardPage />
  </I18nProvider>
);

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  loading,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint: string;
  loading: boolean;
}) {
  return (
    <Card className="gap-2 py-5">
      <CardHeader className="px-5">
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4" />
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-5">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-2xl font-semibold tabular-nums">{value}</div>
        )}
        <p className="mt-1 text-xs text-muted-foreground">{loading ? ' ' : hint}</p>
      </CardContent>
    </Card>
  );
}

export default Index;
