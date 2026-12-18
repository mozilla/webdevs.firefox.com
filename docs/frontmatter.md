# Frontmatter

The YAML block at the top of each MDX page, between the `---` lines. The schemas are in `src/content.config.ts`, and a missing required field, a wrong type or an unknown author fails the build with the file's name.

For what goes in the body, see [Prose components](./prose-components.md).

## Hero image

Any of the pages below can have an image in its hero, below the headline. Both fields are optional, but `heroImageAlt` is required when `heroImage` is set.

```yaml
heroImage: ./hero.avif
heroImageAlt: A custom select with its picker open
```

- `heroImage`: The image, with its path relative to the MDX file. It's drawn 696 wide at a 696:344 shape and cropped to fit, so supply it 1392×688 or the same shape.
- `heroImageAlt`: Alt text for `heroImage`.

## Blog posts

`src/content/blog/<year>/<slug>/index.mdx`, published at `/blog/<year>/<slug>/`.

```yaml
---
title: The Goldilocks customizable select height
date: 2026-06-29
summary: The 'ideal' sizing is more complicated than you think…
author: jake-archibald
heroImage: ./hero.avif
heroImageAlt: A custom select with its picker open
thumbnail: ./thumb.avif
---
```

- `title` (required): The headline, the page title and the post's title in lists and the feed.
- `date` (required): The publication date, as `YYYY-MM-DD`, unquoted. Its year is the year in the URL, and must match the year folder the post is in, or the build fails. Posts are listed newest first by it.
- `summary` (required): One sentence. It's shown under the title on the blog index, in the feed, and as the page's description for search engines and social previews. It can use inline code, emphasis and strong, written as markdown. Anything else, such as a link, raw HTML or a second paragraph, fails the build. The feed and description get it as plain text. A `<` in prose is fine, but write an element name like `` `<select>` `` as code.
- `author` (required): The name of a file in `src/content/authors/`, without `.yaml`. The author's name goes under the headline, and their name, bio, links and avatar go in the block at the end of the post. To add an author, copy `src/content/authors/_template.yaml`, which explains each field.
- `heroImage`, `heroImageAlt`: See [Hero image](#hero-image).
- `thumbnail`: The image beside the post on the blog index, cropped to a 221:109 shape. Without it, the index uses `heroImage`, and without either, the row has no image. It needs no alt text, because the title next to it says what the link is.

The page's date and author come from here, so don't repeat them in the body.

## Release notes

`src/content/release-notes/<version>/index.mdx`, and `<version>/<sub-page>/index.mdx` for a release's extra pages, published at `/release-notes/<year>/<version>/` and `/release-notes/<year>/<version>/<sub-page>/`.

These are currently imported from MDN by `pnpm run import:release-notes`.

The release date, the year in the URL and the channel label come from browser-compat-data, not from the page.

```yaml
---
title: 'Security changes in Firefox 3.5'
---
```

All the fields are optional, and a release's own page usually has none.

- `title`: The headline and page title. Defaults to `Firefox <version> release notes for developers`. Every sub-page sets it, because its title can't be worked out from the version.
- `shortTitle`: A shorter title. Defaults to `Firefox <version>`. Nothing on the site shows it yet.
- `version`: The Firefox version, where it differs from the directory name. Defaults to the directory name, and no current page sets it.
- `heroImage`, `heroImageAlt`: See [Hero image](#hero-image).

## Experimental features

`src/content/experiments/index.mdx`, published at `/experiments/`. There is one page, imported from MDN by `pnpm run import:experimental-features`, which overwrites it, so change the source on MDN.

```yaml
---
title: 'Experimental features in Firefox'
---
```

- `title` (required): The headline and page title.
- `heroImage`, `heroImageAlt`: See [Hero image](#hero-image).
