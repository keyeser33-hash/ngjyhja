// The shield of one place (rule 139): an error while drawing takes down only what is inside it, is written down, and leaves a way on. Without it
// React unmounts the whole app. The only class of the app: React has no hook for this.
import { Component, type ReactNode } from 'react';

interface Props {
  /** Where this is, for the list of errors: "biblioteka", "figura". */
  vendi: string;
  onGabim: (vendi: string, e: unknown) => void;
  /** What stands there instead. `provo` draws the content again from the start. */
  rezerva: (provo: () => void) => ReactNode;
  children: ReactNode;
}

export class Mburoja extends Component<Props, { ra: boolean }> {
  state = { ra: false };
  static getDerivedStateFromError(): { ra: boolean } { return { ra: true }; }
  componentDidCatch(e: unknown): void {
    try { this.props.onGabim(this.props.vendi, e); } catch (x) { console.warn('gabimi nuk u shënua', x); }
  }
  provo = (): void => this.setState({ ra: false });
  render(): ReactNode { return this.state.ra ? this.props.rezerva(this.provo) : this.props.children; }
}
