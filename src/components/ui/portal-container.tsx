import { createContext, useContext } from 'react';

/**
 * Where popovers, selects and dialogs render. The Wix dashboard isolates the page, so portals
 * that go to document.body end up outside the app's styles (invisible). The page provides an
 * element inside its own tree instead.
 */
export const PortalContainerContext = createContext<HTMLElement | null>(null);

export const usePortalContainer = () => useContext(PortalContainerContext) ?? undefined;
