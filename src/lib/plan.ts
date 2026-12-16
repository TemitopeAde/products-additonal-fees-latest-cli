import { auth } from '@wix/essentials';
import { items } from '@wix/data';

// Shared by the dashboard backend, the checkout service plugin and the order event,
// so all three agree on who is on which plan.

export const CONFIG_COLLECTION_NAME = '@hi-konsult/products-additonal-fees/ProductsSetup';

export type PlanTier = 'PAID' | 'BASIC';

/** Paid package name configured in the app's pricing. Anything else is the free Basic plan. */
const PAID_PACKAGE_NAME = 'basic1';
const ACTIVE_TRIAL_STATUSES = new Set(['in_progress', 'active']);

/** Free Basic plan: fees are applied to this many checkouts per calendar month (UTC). */
export const BASIC_MONTHLY_CHECKOUT_LIMIT = 3;

/** Prefix on every fee code this app returns, so this app's fees are identifiable on orders. */
export const FEE_CODE_PREFIX = 'hkaf_';

/** Rows in the config collection that count checkouts, one per purchase flow. */
const USAGE_TARGET_TYPE = 'USAGE';
export { USAGE_TARGET_TYPE };

export function getPlanTier(instance: any): PlanTier {
  const billing = instance?.billing;
  const trialStatus = String(billing?.freeTrialInfo?.status ?? '').toLowerCase();
  if (billing?.packageName === PAID_PACKAGE_NAME || ACTIVE_TRIAL_STATUSES.has(trialStatus)) {
    return 'PAID';
  }
  return 'BASIC';
}

export function currentUsageMonth(date = new Date()): string {
  return date.toISOString().slice(0, 7); // YYYY-MM
}

export async function countCheckoutsThisMonth(): Promise<number> {
  return auth
    .elevate(items.query)(CONFIG_COLLECTION_NAME)
    .eq('targetType', USAGE_TARGET_TYPE)
    .eq('targetId', currentUsageMonth())
    .count();
}

/** True if this checkout (purchase flow) was already counted this month. */
export async function isCheckoutCounted(purchaseFlowId: string): Promise<boolean> {
  const item = await auth.elevate(items.get)(CONFIG_COLLECTION_NAME, purchaseFlowId);
  return item?.targetType === USAGE_TARGET_TYPE && item?.targetId === currentUsageMonth();
}

/** Idempotent: the purchase flow ID is the item ID, so repeated cart/checkout calls count once. */
export async function recordCheckout(purchaseFlowId: string): Promise<void> {
  await auth.elevate(items.save)(CONFIG_COLLECTION_NAME, {
    _id: purchaseFlowId,
    targetType: USAGE_TARGET_TYPE,
    targetId: currentUsageMonth(),
    productId: purchaseFlowId,
    updatedDate: new Date().toISOString(),
  });
}
