import { app } from '@wix/custom-extensions';
import productsAdditonalFees from './extensions/dashboard/pages/products-additonal-fees/products-additonal-fees.extension.ts';

export default app().use(productsAdditonalFees);
