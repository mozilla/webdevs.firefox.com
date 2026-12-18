# Blog

## Brief

Let's add a blog!

`/blog/` - index of the blog. `/blog/[year]/[slug]/` - individual blog post page.

There are figma designs for this already, and the posts should build on the generic article styles that release notes use.

Feel free to use content from https://github.com/jakearchibald/jakearchibald.com/tree/main/static-build/posts as placeholder content. Just strip out any inline styles & script.

The figma also has the ability to have a featured image in the article header - this should be in the frontmatter. Same goes for other header features.

There's also an 'author' section at the end of an article, and name at the top. The frontmatter should use some kind of author id, which can then be mapped to the author's details elsewhere.

## Decisions

- **No tag filters** on the index for now, and **no tag pills in the article hero**. `ArticleHero`'s existing single `tag` (release notes' channel) stays as it is.
- **Images**: separate `heroImage` and `thumbnail` fields. The index thumbnail uses `thumbnail`, falling back to `heroImage`.
- **One author per post.**
- **Pagination** at `/blog/page/2/` and up. Page 1 is `/blog/` only. `/blog/[year]/` doesn't exist and 404s.
- **No tags** at all for now: no field, no filters, no pills anywhere.
- **Latest Posts** is always the 5 newest posts, including the current one if it's among them. So it's the same list on every post.
- **Index intro** stays lorem ipsum for now.
- **RSS** ships with this work, and covers shipped Firefox release notes as well as blog posts.
- **Latest Posts lists the same stream as RSS**: posts plus shipped releases, by date. A release row is a plain row: no thumbnail yet, and no pill. The index lists posts alone.
- **No drafts.** Deploy previews cover reviewing unpublished posts, so everything merged publishes.

## The designs

All in the "Final Pages" canvas. Dark twins are the same frame at `y=10988`.

| Frame                                        | Light     | Dark      |
| -------------------------------------------- | --------- | --------- |
| Blog index                                   | `42:2003` | `42:3884` |
| Article (no featured image)                  | `42:1672` | `42:3553` |
| Article with Image                           | `42:1539` | `42:3420` |
| Home (has a "Latest Posts" block, `42:1805`) | `42:1742` | `42:3623` |

### Blog index (`42:2003`)

A plain page, not the gradient article shell — the same shape as the release notes index.

- **Intro** (`42:2020`): centered "Blog" headline and a one-paragraph description, 696 wide. The copy is lorem ipsum.
- **Filters column** (`42:2012`): not built (see Decisions). Without it, the results column is centered under the intro rather than offset to the right of a gap. It keeps its own 1171, as Latest Posts keeps its 1169.
- **Results column** (`42:2005`), 1171 wide, headed `// 1-16 of 168 Entries`:
  - **Post Tease rows**: top border `--color-border`, 20 block padding, 16 gap, three tracks — date (221, body-xs, text color), titles (title-xs heading, then the summary in body-sm, 16 apart), and an optional thumbnail (221×109, 6 radius, `object-fit: cover`). Rows without an image just have no third cell; the title column doesn't grow into it.
  - The list has a bottom border in `--color-background-spot`.
  - **Pagination** (`42:1297`), 60 below: back button, `1 / 33` with the current page boxed, forward button. Back is drawn at 50% opacity on page 1. This is nearly the release index's paginator, minus the popover.
- The page-number in the design is placeholder (16 per page of 168 would be 11 pages, not 33).

### Article (`42:1672`, `42:1539`)

The existing `ArticleLayout` — gradient band, rounded panel, prose beside the sticky TOC — with these differences in the hero and after the prose.

- **Tags** (`42:1585`): not built (see Decisions).
- **Headline**: unchanged from `ArticleHero`.
- **Meta Data** (`42:1591`): two lines, 8 apart, label-xs uppercase — date ("29 June 2026", day first), then author name. Today's byline is one line.
- **Art** (`42:1594`), only in the "with Image" frame: 60 below the titles, 696×344, 20 radius, no border (the design's 2px Midnight Purple one was dropped), image `object-fit: cover`. The hero grows to contain it and the panel starts below.
- **Author** (`42:1597`), after the prose, 696 wide: top rule, `// Author` in purple headline 12, name in title-xs, bio in body 16/1.65 text color (576 wide, leaving room for the avatar), an underlined "Website" link with the external-link-12 icon, and an 80×80 circular avatar at the end.
- **Latest Posts** (`42:1605`) — always the 5 newest posts (see Decisions), centered heading in title-sm, then 60 below a list of Post Tease rows in a different variant — date, title, and a single tag pill at the end (background-spot fill, label-xs caps) — no summary, no image. 1169 wide, so it is wider than the prose column. Then a "View all posts" outlined pill linking to `/blog/`. With no tags in v1 the pill is left out, and the title track keeps its width rather than growing into the empty slot.
- The Code Block in this frame has a light/dark "Mode Toggle". That is not blog-specific and is out of scope here.

The Home page's Latest Posts block is the same component at 10 rows. Home is currently a stub, so this plan only makes the component reusable rather than placing it.

## Content model

### Posts

A `blog` content collection.

```text
src/content/blog/<year>/<slug>/index.mdx
src/content/blog/<year>/<slug>/<assets>
```

The URL's year comes from `date`, and the build fails if the year folder disagrees with it. The id is the `<year>/<slug>` path, with the same verbatim `generateId` as `releaseNotes`, and the URL uses only the slug part.

```yaml
---
title: The Goldilocks customizable select height
date: 2026-06-29
summary: The 'ideal' sizing is more complicated than you think…
author: jake-archibald
heroImage: ./hero.png # optional
heroImageAlt: A custom select with its picker open # required when `heroImage` is set
thumbnail: ./thumb.png # optional, falls back to heroImage
---
```

- `date`: a plain date. Parse to `Temporal.PlainDate` like the release notes do, so there's no timezone drift in the URL year.
- `summary`: the row's second line on the index, and the page's meta description.
- `author`: `reference('authors')`.
- `heroImage`: Astro's `image()` schema helper, so it's a processed local asset. Rendered as the hero's Art block.
- `heroImageAlt`: alt text for the hero, where the image is content. A Zod `refine` makes it required when `heroImage` is present.
- `thumbnail`: `image()`, optional. The index row shows `thumbnail ?? heroImage`, or no image cell if neither is set. It needs no alt field: the image is decorative next to the title, which is the link text, so it always gets `alt=""`.
- No `tags` field yet. Adding one later, with filters, is additive, so nothing here has to be decided ahead of it.

### Authors

An `authors` collection, one YAML file per person in `src/content/authors/` (`jake-archibald.yaml`), with avatars beside them and a `_template.yaml` that isn't loaded:

```yaml
name: Jake Archibald
bio: …
website: https://jakearchibald.com/
avatar: ./avatars/jake-archibald.jpg
```

Schema: `name`, `bio` (plain string — one short paragraph, no markdown), `website` (optional URL), `avatar` (`image()`). An unknown author id fails the build, via `reference()`.

No author pages; the design has none.

## Routes

| Route                  | File                                       |
| ---------------------- | ------------------------------------------ |
| `/blog/`               | `src/pages/blog/index.astro`               |
| `/blog/page/[n]/`      | `src/pages/blog/page/[n]/index.astro`      |
| `/blog/[year]/[slug]/` | `src/pages/blog/[year]/[slug]/index.astro` |

`/blog/page/[n]/` generates only `n >= 2`, so page 1 has a single URL. Page size is 20, rounder than the design's 16 ("1-16 of …"). Out-of-range pages don't exist, and no `/blog/[year]/index` is generated, so `/blog/2026/` 404s like any unknown path.

A shared `src/pages/blog/_posts.ts` loads the collection once, sorts newest first, and derives `year`, `href` and the formatted date, mirroring `release-notes/_release-note.ts`. Everything else reads from it.

## Components

- **`ArticleHero`**: `tag` is unchanged. Gains an optional `image` (`ImageMetadata` + `alt`) rendered as the Art block, 60 below the titles. The byline slot has to hold two lines (date, then author) 8 apart; the release note keeps its one line.
- **`PostList`** (new, `src/components/PostList/`): the Post Tease list in two variants — `full` (date, title, summary, optional thumbnail) for the index, and `compact` (date, title) for Latest Posts. Each row is one link around the title, with the rest of the row clickable via a pseudo-element, so the accessible name is just the title.
- **`AuthorCard`** (new): the Author block.
- **`LatestPosts`** (new): heading + compact `PostList` + "View all posts", taking a count (5 here, 10 for Home's version of the block later). It takes no current-post argument, as the list doesn't depend on which post is being read.
- **`Pagination`**: extract the step buttons from `ReleaseIndex` so both indexes share them. The blog's middle is `n / total`; the release index keeps its year popover.

`ArticleLayout` needs a slot after the prose for the author and latest posts, inside the panel. The latest-posts list is wider than the prose column and should use the same breakout reach the panel already computes.

## RSS

One feed at `/rss.xml`, where the footer's "RSS" link already points, built with `@astrojs/rss` (a new dependency) from `src/pages/rss.xml.ts`.

- **Items**: every blog post, plus the release notes for every _shipped_ Firefox version — `hasShipped` from `_release-note.ts`. Release pages only, not their sub-pages, so each release is one item. A scheduled release joins the feed on the first daily deploy after its date, which is the same mechanism that already moves its channel label.
- **Order and length**: merged, newest first, capped at the 30 newest. At one release every two weeks, 30 releases alone would span over a year, and readers only poll the head of a feed. Without a cap, the release notes back to 1.5 would put well over a hundred items in every fetch.
- **Fields**: `title`, absolute `link`, `pubDate`, and `description`. A post's description is its `summary`. A release note has no summary field, so its description is the same "Firefox N release notes for developers" its title already gives. An `<item>` with only a title is valid, but some readers show the description in their list view, so it should be set.
- **Dates**: both kinds are `Temporal.PlainDate`. Convert at midnight UTC, so an item's date in a reader matches the date on the page.
- **No full content.** Rendering MDX into a feed means the container API plus absolute URLs for every image and link, and the code blocks' multiple width variants would be noise in a reader. A feed of links is enough for now.
- **Discovery**: add `<link rel="alternate" type="application/rss+xml">` to `Head`, so it's on every page rather than only the blog's.
- **Test**: a unit test over the item-building function (pure, separate from the endpoint) checks that unshipped releases and sub-pages are left out, both kinds are merged and sorted, and the cap applies.

## Placeholder content

Copy roughly 20 of the most recent posts from jakearchibald.com, enough to fill more than one index page:

- `index.md` → `index.mdx`, keep `title`, `date` (date part only), `summary`. Drop `meta`.
- Their `image` is the social image, about 2:1. Map it to `thumbnail` on most posts, and to `heroImage` (plus a written `heroImageAlt`) on a few, so the index exercises both the fallback and the explicit thumbnail, and some posts have a hero and some don't.
- Add `author: jake-archibald`.
- Shift headings down a level: those posts use `#` for sections, and here the page's `h1` is the hero, so `#` → `##`.
- Strip inline `<style>`, `<script>` and custom elements/demos. Where a post's point depends on an interactive demo, replace it with a short note or drop the post.
- Unwrap any hard-wrapped paragraphs (CLAUDE.md "Writing").
- Copy the referenced local images alongside.

One-off copy, not a re-runnable importer — it's placeholder content and will be replaced.

## Test pages and VRT

- Specimens at `/test/blog-index/` (and `/last/`) and `/test/blog-post/`, rendered from fixed data in `src/pages/_test/blog/fixture.ts` rather than the real posts. The real routes would move every time a post is added, as the release index's would, so they follow its fixture pattern instead.
- Targets in `tests/visual/targets.ts`: both, in both schemes.

## Docs

- CLAUDE.md: a short "Blog" section covering the content layout, the authors file, the thumbnail fallback, why the year is derived, and what the RSS feed contains.
- `docs/prose-components.md` doesn't need changes unless a post needs a new prose component.
