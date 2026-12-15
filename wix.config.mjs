// @ts-check
import { defineWixConfig } from '@wix/cli/config';
import customExtensions from '@wix/custom-extensions/flow';
import zeroConfig from '@wix/cli-zero-config-flow';

const appId = '56d969fd-3013-43ba-b5e0-a70d0051f235';

export default defineWixConfig({
  flows: [
    customExtensions({
      appId,
      projectId: 'products-additonal-fees',
    }),
    zeroConfig({ appId }),
  ],
});
