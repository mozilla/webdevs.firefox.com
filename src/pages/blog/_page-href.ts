/**
 * The URL of blog index page `n`, counting from 1.
 *
 * In a module of its own, so the page-number input's script can import it
 * without pulling `astro:content` into the browser bundle.
 */
export const pageHref = (n: number): string =>
  n === 1 ? '/blog/' : `/blog/page/${n}/`;
