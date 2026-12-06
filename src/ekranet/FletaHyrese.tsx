// Phase 9: the panel of a sheet. It rises from below when it mounts (useHyrja), and does not move when the phone asks for less motion.
import type { JSX } from 'react';
import { Animated, type ScrollViewProps, type ViewProps } from 'react-native';
import { useHyrja } from '../kontrata/levizja';

/** A sheet panel that arrives from below. Use in place of the panel's View. */
export function FletaView({ style, ...p }: ViewProps): JSX.Element {
  const hyrja = useHyrja('poshte');
  return <Animated.View {...p} style={[style, hyrja]} />;
}

/** The same, for a sheet whose panel scrolls. */
export function FletaScroll({ style, ...p }: ScrollViewProps): JSX.Element {
  const hyrja = useHyrja('poshte');
  return <Animated.ScrollView {...p} style={[style, hyrja]} />;
}
