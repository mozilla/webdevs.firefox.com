---
name: write-blog-post
description: How to write, edit or review a blog post on this site, or add a new author — where the files go, the frontmatter, hero images and thumbnails, which prose components and code-fence options are available, and how to preview the result. Load whenever someone wants to start a new post, draft or edit an article, add or change an author's bio or avatar, or asks what they can use in an MDX page.
---

# Writing a blog post

The references are `docs/frontmatter.md` and `docs/prose-components.md`. Read them before writing rather than working from memory or from another post: they are short, kept current with the code, and say what fails the build. The Writing rules in `AGENTS.md` apply too — US spelling, and no hard-wrapping.

## A new post

1. Create `src/content/blog/<year>/<slug>/index.mdx`. `<slug>` is lowercase words joined by hyphens and becomes the URL, `/blog/<year>/<slug>/`. `<year>` must match the year of the frontmatter `date`, or the build fails.
2. Write the frontmatter as `docs/frontmatter.md` describes under "Blog posts". The date and author shown on the page come from it, so don't repeat them in the body.
3. Put images beside `index.mdx` and refer to them relatively, `./hero.avif`. The hero image wants 1392×688 or the same shape; `docs/frontmatter.md` has the thumbnail's shape too.
4. Write the body with what `docs/prose-components.md` lists. A component an author calls by name, such as `<Note>`, is imported at the top of the MDX file; markdown syntax like `>` needs no import.
5. Preview with `pnpm dev` and open the post. `/test/prose/` shows every component and code-fence option rendered, beside the markup that made it — the quickest way to see what something will look like.

The build checks the frontmatter, the author and the year folder, and names the file when one is wrong. Run `pnpm check` before committing; it also runs the formatter's check, though it doesn't reformat MDX.

## A new author

Copy `src/content/authors/_template.yaml` to `src/content/authors/<id>.yaml`, where `<id>` is what posts will put in `author`. The template explains each field. The avatar goes in `src/content/authors/avatars/`.

## What not to touch

- `src/content/release-notes/` and `src/content/experiments/` are imported from MDN and overwritten on the next import. Change them on MDN.
- The posts currently in `src/content/blog/` are placeholders converted from jakearchibald.com. Replace them rather than polishing them.
- If a post needs something `docs/prose-components.md` doesn't offer, that is site development, not authoring: ask for it rather than writing raw HTML and CSS into the post.

## MDX traps

These produce wrong output silently, so they are worth checking in a finished post:

- **Leave text bare inside an element or component.** MDX wraps text on its own line in a paragraph, so a `<p>` of yours nests inside it, which is invalid.
- **A list written as JSX (`<ul>`, `<li>`) bypasses the markdown parser,** so its items don't get the paragraph a markdown list item does. Prefer the markdown form.
- **Write a definition list's `: description` directly under its term**, with no blank line between.
