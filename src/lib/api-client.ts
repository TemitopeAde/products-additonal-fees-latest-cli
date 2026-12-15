import { httpClient } from '@wix/essentials';

type FeeTarget = 'PRODUCT' | 'CATEGORY' | 'GLOBAL';
type FeeConfigInput = {
  targetType: FeeTarget;
  targetId?: string;
  fees: unknown[];
};

const baseApiUrl = new URL(import.meta.url).origin;

async function callEndpoint<TResult>(route: string, args: unknown[] = []): Promise<TResult> {
  const response = await httpClient.fetchWithAuth(`${baseApiUrl}/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Keep the status message when the server response isn't JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as TResult;
}

export const getCurrentMember = () => callEndpoint<any>('get-current-member');
export const getAllProducts = (options?: { limit?: number; skip?: number; collectionId?: string }) =>
  callEndpoint<any>('get-all-products', [options]);
export const getProductById = (productId: string) => callEndpoint<any>('get-product-by-id', [productId]);
export const addToCart = (
  productId: string,
  variantId: string | undefined,
  quantity: number,
  choices?: Record<string, string>,
  customTextFields?: Record<string, string>,
) => callEndpoint<any>('add-to-cart', [productId, variantId, quantity, choices, customTextFields]);
export const getAppInstance = () => callEndpoint<any>('get-app-instance');
export const getUpgradeUrl = (productId: string, selectedPlan: unknown) =>
  callEndpoint<any>('get-upgrade-url', [productId, selectedPlan]);
export const isPremiumUser = () => callEndpoint<any>('is-premium-user');
export const getAllStoreCategories = () => callEndpoint<any>('get-all-store-categories');
export const getProductsByCollection = (
  collectionId: string,
  options?: { limit?: number; skip?: number; minPrice?: number; maxPrice?: number },
) => callEndpoint<any>('get-products-by-collection', [collectionId, options]);
export const saveFeesConfig = (config: FeeConfigInput) => callEndpoint<any>('save-fees-config', [config]);
export const getFeesConfig = (targetType?: FeeTarget, targetId?: string) =>
  callEndpoint<any>('get-fees-config', [targetType, targetId]);
export const deleteFeesConfig = (targetType: FeeTarget, targetId?: string) =>
  callEndpoint<any>('delete-fees-config', [targetType, targetId]);
export const getFeesConfigByProductId = (productId: string) =>
  callEndpoint<any>('get-fees-config-by-product-id', [productId]);
