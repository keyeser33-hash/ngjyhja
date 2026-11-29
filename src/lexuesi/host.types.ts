import type { Ref } from 'react';
import type { MesazhPerFaqen } from './logjika';

export interface HostiLexuesit {
  dergo(m: MesazhPerFaqen): void;
}
export interface HostProps {
  /** The reader page as one HTML string. */
  html: string;
  /** Raw message from the page (JSON string). */
  onMesazh: (raw: string) => void;
  /** The reader page could not load, or the WebView process died. `mbyllur` is true when the phone killed it. */
  onGabim?: (mbyllur: boolean, detaji: string) => void;
  ref?: Ref<HostiLexuesit>;
}
