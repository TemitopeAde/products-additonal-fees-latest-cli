import { extensions } from '@wix/custom-extensions';

export default extensions.ecomAdditionalFees({
  id: 'f55ab07c-fd4c-4ab5-83ef-0b1edcfdd94c',
  name: 'Product Additional Fees',
  source: './extensions/backend/service-plugins/product-additional-fees/product-additional-fees.ts',
  aiContext: {
    description:
      'Adds the per-product, per-category and global fees configured in the Products Additional Fees dashboard to the cart and checkout.',
  },
});
