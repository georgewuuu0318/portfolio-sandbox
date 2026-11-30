import type { APIRoute } from 'astro';
import { sha } from '../admin/deployment';

export const GET: APIRoute = () => new Response(JSON.stringify({ commit: sha || null }), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
