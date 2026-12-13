import { card } from '../../lib/astro-opengraph-image';

export const prerender = true;
export const GET = () => card('today-i-learned');
