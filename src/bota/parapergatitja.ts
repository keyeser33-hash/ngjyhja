// What the host does to the scene's page before opening it. Pure text in, pure text out: the scene file itself is not edited here (rule 3)
// (contract rule 69). Three things are missing for a phone: the page does not say how wide a phone is, it asks Google Fonts for its
// typefaces on every start, and it does not reach the edges of the screen.

/** The scene's stylesheet link: a `<link>` with a web address. */
const LIDHJA_E_SHKRONJAVE = /<link\b[^>]*\bhref="https?:\/\/[^"]*"[^>]*>/gi;

/** Without a viewport tag a phone's WebView (iOS always, Android through react-native-webview's `scalesPageToFit`) lays the page out
 *  980 px wide, and the scene then draws its wide layout: a small figure beside the designer's notes. In the web build the scene sits in
 *  an iframe, which is why this never showed there (lesson 90). */
export const PAMJA_E_TELEFONIT = '<meta name="viewport" content="width=device-width,initial-scale=1">';

/** Edge to edge at every width: without the browser's own 8 px margin, and without the scene's 430 px limit, which leaves a strip beside the figure on
 *  the widest phones (440 points on the largest iPhone), and without its layout for a desk from 900 px, which puts the figure in a small card
 *  beside the designer's notes and a button that empties it (an Android tablet on its side gets there: Android 16 ignores the portrait lock on
 *  large screens). `body .app` outweighs the scene's own rules, which come later in the page. */
export const STILI_I_HOSTIT = 'body{margin:0}body .map{display:none}body .app{width:100%;max-width:none;height:100%;border:0;border-radius:0}'
  + 'body .wrap{grid-template-columns:minmax(0,1fr);align-items:stretch;column-gap:0;padding:0}';

/** The scene's page, ready for a phone. `shkronjat` is a `<style>` with the scene's own typefaces, kept in the app; null when it could
 *  not be read: the phone's fonts then, never the network. */
export function pergatitSkenen(html: string, shkronjat: string | null): string {
  const pa = html.replace(LIDHJA_E_SHKRONJAVE, '');
  const shtesa = `${PAMJA_E_TELEFONIT}\n${shkronjat ?? ''}<style>${STILI_I_HOSTIT}</style>`;
  // Before the scene's own styles, where its link stood. A function, not a string: `$` in the text must stay as it is.
  return pasTitullit(pa, shtesa);
}

function pasTitullit(html: string, shtesa: string): string {
  return /<\/title>/i.test(html) ? html.replace(/<\/title>/i, (t) => `${t}\n${shtesa}`) : shtesa + html;
}

/** The page with one more script in its head, before every script of the scene: the only place both phones run it in time. */
export function meSkriptNeKrye(html: string, skripti: string): string {
  return pasTitullit(html, `<script>${skripti}</script>`);
}
