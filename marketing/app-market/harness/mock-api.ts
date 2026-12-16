// Sample store used for App Market screenshots. Scenario comes from ?s=...
type Fee = { optionId: string; enabled: boolean; type: 'FIXED' | 'PERCENTAGE' | 'PER_ITEM'; value: number; label?: string };
type Cfg = { _id: string; targetType: 'GLOBAL' | 'CATEGORY' | 'PRODUCT'; targetId?: string; fees: Fee[] };

const categories = [
  { _id: 'c-furniture', name: 'Furniture' },
  { _id: 'c-lighting', name: 'Lighting' },
  { _id: 'c-decor', name: 'Home Decor' },
  { _id: 'c-kitchen', name: 'Kitchen & Dining' },
  { _id: 'c-outdoor', name: 'Outdoor' },
  { _id: 'c-gifts', name: 'Gift Sets' },
  { _id: 'c-textiles', name: 'Textiles' },
  { _id: 'c-art', name: 'Wall Art' },
];
const productNames = [
  'Oak Dining Table', 'Linen Lounge Chair', 'Walnut Bookshelf', 'Ceramic Pendant Lamp', 'Velvet Sofa',
  'Rattan Floor Lamp', 'Marble Side Table', 'Wool Area Rug', 'Stoneware Dinner Set', 'Teak Garden Bench',
  'Brass Table Lamp', 'Glass Vase Trio', 'Candle Gift Box', 'Framed Botanical Print', 'Cotton Throw',
  'Oak Bed Frame', 'Leather Ottoman', 'Copper Cookware Set', 'Bamboo Planter', 'Wall Mirror',
  'Patio Dining Set', 'Desk Organizer', 'Bar Stool Pair', 'Kids Play Table',
];
const products = productNames.map((name, i) => ({ _id: `p-${i}`, name }));

const f = (optionId: string, type: Fee['type'], value: number, label?: string): Fee => ({ optionId, enabled: true, type, value, label });

const s = new URLSearchParams(location.search).get('s') ?? 'global';

const scenarios: Record<string, Cfg[]> = {
  global: [
    { _id: 'g', targetType: 'GLOBAL', fees: [
      f('premium_packaging', 'FIXED', 4), f('custom_branding', 'FIXED', 2.5),
      f('express_shipping', 'PERCENTAGE', 5), f('same_day', 'FIXED', 12),
    ] },
  ],
  custom: [
    { _id: 'g', targetType: 'GLOBAL', fees: [
      f('premium_packaging', 'FIXED', 4), f('waterproof', 'FIXED', 3),
      f('custom_1', 'FIXED', 6, 'Gift wrapping'), f('custom_2', 'PERCENTAGE', 3, 'Rush order handling'),
      f('custom_3', 'PER_ITEM', 1.5, 'Handwritten note'),
    ] },
  ],
  targets: [
    { _id: 'k1', targetType: 'CATEGORY', targetId: 'c-furniture', fees: [
      f('assembly', 'PER_ITEM', 25), f('heavy_item', 'FIXED', 40), f('stair_carry', 'FIXED', 15),
    ] },
    { _id: 'k2', targetType: 'CATEGORY', targetId: 'c-gifts', fees: [f('custom_g', 'FIXED', 5, 'Gift wrapping'), f('premium_packaging', 'FIXED', 3)] },
    { _id: 'k3', targetType: 'CATEGORY', targetId: 'c-lighting', fees: [f('installation', 'FIXED', 35)] },
    { _id: 'p1', targetType: 'PRODUCT', targetId: 'p-0', fees: [
      f('assembly', 'PER_ITEM', 30), f('personalization', 'FIXED', 20),
    ] },
    { _id: 'p2', targetType: 'PRODUCT', targetId: 'p-4', fees: [f('heavy_item', 'FIXED', 45), f('express_shipping', 'PERCENTAGE', 8)] },
    { _id: 'p3', targetType: 'PRODUCT', targetId: 'p-12', fees: [f('personalization', 'FIXED', 8)] },
  ],
};

const configs = scenarios[s] ?? scenarios.global;
const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 30));

export const getAllProducts = () => delay({ items: products });
export const getAllStoreCategories = () => delay(categories);
export const isPremiumUser = () => delay({ isFree: false, planName: 'Premium', freeTrialAvailable: false, instance: { instanceId: 'demo' } });
export const getFeesConfig = (targetType?: string, targetId?: string) =>
  delay(configs.filter((c) => (!targetType || c.targetType === targetType) && (!targetId || c.targetId === targetId)));
export const saveFeesConfig = (_c: unknown) => delay({ ok: true });
export const deleteFeesConfig = (_t: string, _id?: string) => delay({ ok: true });
export const getCurrentMember = () => delay(null);
export const getProductById = () => delay(null);
export const addToCart = () => delay(null);
export const getAppInstance = () => delay(null);
export const getUpgradeUrl = () => delay(null);
export const getProductsByCollection = () => delay(null);
export const getFeesConfigByProductId = () => delay(null);
