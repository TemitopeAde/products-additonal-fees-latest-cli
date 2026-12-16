import { additionalFees } from '@wix/ecom/service-plugins';
import { appInstances } from '@wix/app-management';
import { items } from '@wix/data';
import { auth } from '@wix/essentials';
import { FEE_CATEGORIES, type FeeConfig } from '../../../../dashboard/fees-data.ts';
import {
  BASIC_MONTHLY_CHECKOUT_LIMIT,
  CONFIG_COLLECTION_NAME,
  FEE_CODE_PREFIX,
  countCheckoutsThisMonth,
  getPlanTier,
  isCheckoutCounted,
  recordCheckout,
} from '../../../../lib/plan.ts';

const FEE_LABELS = new Map<string, string>(
  FEE_CATEGORIES.flatMap((category) => category.options.map((option) => [option.id, option.label] as const)),
);

type UsageState = { tier: 'PAID' | 'BASIC'; checkoutsUsed: number; alreadyCounted: boolean } | null;

/** Plan tier and this month's Basic-plan usage. null means the lookup failed. */
async function getUsageState(purchaseFlowId: string | null | undefined): Promise<UsageState> {
  try {
    const [{ instance }, checkoutsUsed, alreadyCounted] = await Promise.all([
      auth.elevate(appInstances.getAppInstance)(),
      countCheckoutsThisMonth(),
      purchaseFlowId ? isCheckoutCounted(purchaseFlowId) : Promise.resolve(false),
    ]);
    return { tier: getPlanTier(instance), checkoutsUsed, alreadyCounted };
  } catch (error) {
    console.error('[additional-fees] Plan/usage lookup failed; no fees applied:', error);
    return null;
  }
}

/**
 * Basic plan: each checkout (purchase flow) that gets fees counts once per month, however many
 * times Wix recalculates fees for it. Returns false once the monthly limit is used up.
 */
async function allowFees(usage: UsageState, purchaseFlowId: string | null | undefined): Promise<boolean> {
  if (!usage) return false;
  if (usage.tier === 'PAID' || usage.alreadyCounted) return true;
  if (usage.checkoutsUsed >= BASIC_MONTHLY_CHECKOUT_LIMIT) {
    console.log('[additional-fees] Basic plan monthly checkout limit reached', usage);
    return false;
  }
  if (purchaseFlowId) {
    try {
      await recordCheckout(purchaseFlowId);
    } catch (error) {
      console.error('[additional-fees] Failed to record checkout usage', purchaseFlowId, error);
    }
  }
  return true;
}

async function getFeesByProductId(productIds: string[]): Promise<Map<string, FeeConfig[]>> {
  const result = new Map<string, FeeConfig[]>();
  if (productIds.length === 0) return result;

  const { items: configItems } = await auth
    .elevate(items.query)(CONFIG_COLLECTION_NAME)
    .hasSome('productId', productIds)
    .limit(1000)
    .find();

  for (const item of configItems) {
    try {
      const fees = typeof item.fees === 'string' ? JSON.parse(item.fees) : item.fees;
      if (Array.isArray(fees)) result.set(item.productId, fees);
    } catch (error) {
      console.error('[additional-fees] Could not parse fees for product', item.productId, error);
    }
  }
  return result;
}

const toCents = (amount: number) => Math.round(amount * 100);

additionalFees.provideHandlers({
  calculateAdditionalFees: async ({ request, metadata }) => {
    const currency = metadata?.currency ?? undefined;
    const lineItems = request.lineItems ?? [];
    const productIds = [
      ...new Set(lineItems.map((li) => li.catalogReference?.catalogItemId).filter((id): id is string => !!id)),
    ];

    if (productIds.length === 0) return { additionalFees: [], currency };

    // Wix drops the fees if we take longer than 3 seconds, so run the lookups at once.
    const purchaseFlowId = request.purchaseFlowId;
    const [usage, feesByProductId] = await Promise.all([
      getUsageState(purchaseFlowId),
      getFeesByProductId(productIds),
    ]);

    // Aggregate by fee option across all cart lines, in cents to avoid float drift.
    const totals = new Map<string, { name: string; cents: number; lineItemIds: Set<string> }>();

    for (const lineItem of lineItems) {
      const productId = lineItem.catalogReference?.catalogItemId;
      if (!productId) continue;
      const fees = feesByProductId.get(productId);
      if (!fees) continue;

      const quantity = lineItem.quantity || 1;
      const lineTotal = (parseFloat(lineItem.price ?? '0') || 0) * quantity;

      for (const fee of fees) {
        if (!fee.enabled) continue;
        const value = Number(fee.value) || 0;

        let amount: number;
        switch (fee.type) {
          case 'PERCENTAGE':
            amount = (value / 100) * lineTotal;
            break;
          case 'PER_ITEM':
            amount = value * quantity;
            break;
          case 'FIXED':
          default:
            amount = value;
        }

        const entry = totals.get(fee.optionId) ?? {
          name: fee.label || FEE_LABELS.get(fee.optionId) || fee.optionId,
          cents: 0,
          lineItemIds: new Set<string>(),
        };
        entry.cents += toCents(amount);
        if (lineItem._id) entry.lineItemIds.add(lineItem._id);
        totals.set(fee.optionId, entry);
      }
    }

    const fees = [...totals.entries()]
      .filter(([, fee]) => fee.cents > 0)
      .map(([code, fee]) => ({
        code: `${FEE_CODE_PREFIX}${code}`,
        name: fee.name,
        price: (fee.cents / 100).toFixed(2),
        lineItemIds: [...fee.lineItemIds],
        taxDetails: { taxable: true },
      }));

    // Only checkouts that actually get fees use up the Basic plan's monthly allowance.
    if (fees.length === 0 || !(await allowFees(usage, purchaseFlowId))) {
      return { additionalFees: [], currency };
    }
    return { additionalFees: fees, currency };
  },
});
