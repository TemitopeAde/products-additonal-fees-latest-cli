import type { APIRoute } from '@wix/custom-extensions/types';
import { getProductsByCollection } from '../lib/backend.ts';
import { invoke } from '../lib/http.ts';

export const POST: APIRoute = ({ request }) => invoke(getProductsByCollection, request);
