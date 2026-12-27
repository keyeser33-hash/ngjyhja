// The free shelf (phase 5). The platform file is picked by Metro: platforma.ts on phones, platforma.web.ts in a browser.
import type { Depo } from '../kontrata/depo';
import type { RaftiFalas } from '../kontrata/rafti';
import * as platforma from './platforma';
import { krijoRaftinMe } from './rafti';

/** `o.fetch` replaces the platform's fetch; only tests use it. */
export function krijoRaftinFalas(depo: Depo, o?: { fetch?: typeof fetch }): RaftiFalas {
  return krijoRaftinMe(depo, { dergoUserAgent: platforma.DERGO_USER_AGENT, merrFetch: platforma.merrFetch, pergatitSkedarin: platforma.pergatitSkedarin }, { fetch: o?.fetch });
}
export { krijoShkarkimet } from './shkarkimet';
