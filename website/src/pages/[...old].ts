/** Every old address of the journal and of a renamed note: a small page that leads on. The list stands in scripts/addresses.mjs. */
import type { APIRoute } from 'astro';
import entries from '@/journal/entries.json';
import { forwarding, forwards } from '../../scripts/addresses.mjs';
import { brain } from '../../scripts/brain-pages.mjs';

export const getStaticPaths = () => forwards(entries, brain('en').moved).all.map(({ from, ...props }) => ({ params: { old: from }, props }));

export const GET: APIRoute = ({ props, site }) => new Response(forwarding(props.to, site!, props.note), { headers: { 'content-type': 'text/html; charset=utf-8' } });
