// The web check build has no local notifications: every method says so. No notification module is imported here.
import type { GjendjaEKujteses, KujtesaDitore } from '../kontrata/aplikacioni';

export { sinkronizoKujtesen } from './logjika';

export function krijoKujtesen(): KujtesaDitore {
  const pa = async (): Promise<GjendjaEKujteses> => 'pa-mbeshtetje';
  return { gjendja: pa, kerkoLeje: pa, planifiko: pa };
}
