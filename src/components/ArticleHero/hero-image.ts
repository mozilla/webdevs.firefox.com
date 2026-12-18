import type { ImageMetadata } from 'astro';
import type { SchemaContext } from 'astro:content';
import { z } from 'astro/zod';

/**
 * The hero image any article page can carry in its frontmatter: `heroImage`,
 * and `heroImageAlt`, which is required alongside it. Shared by every
 * collection whose pages render through `ArticleHero`, so the fields, the
 * rule and the error read the same everywhere.
 */
export function withHeroImage<T extends z.ZodRawShape>(
  image: SchemaContext['image'],
  shape: T,
) {
  return z
    .object({
      ...shape,
      /** Shown in the article hero, below the byline. */
      heroImage: image().optional(),
      heroImageAlt: z.string().optional(),
    })
    .refine(
      /* Typed by hand: TypeScript can't see these two keys through the
         generic spread above, though they're always there. */
      ({
        heroImage,
        heroImageAlt,
      }: {
        heroImage?: unknown;
        heroImageAlt?: unknown;
      }) => heroImage === undefined || heroImageAlt !== undefined,
      {
        error: '`heroImageAlt` is required with `heroImage`',
        path: ['heroImageAlt'],
      },
    );
}

/**
 * `ArticleHero`'s art below the byline, drawn at the prose column's width:
 * an image and its alt text, or neither.
 */
export type HeroImageProps =
  | { image: ImageMetadata; imageAlt: string }
  | { image?: undefined; imageAlt?: undefined };

/** `ArticleHero`'s image props from an entry's data, to spread onto it. */
export function heroImageOf({
  heroImage,
  heroImageAlt,
}: {
  heroImage?: ImageMetadata | undefined;
  heroImageAlt?: string | undefined;
}): HeroImageProps {
  return heroImage && heroImageAlt !== undefined
    ? { image: heroImage, imageAlt: heroImageAlt }
    : {};
}
