import { z } from "zod";

/** What the thank-you screen sends: a star rating (and maybe a comment) for each product. */
export const productReviewsSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9]{22}$/),
  reviews: z
    .array(
      z.object({
        product: z.string().regex(/^[0-9]{1,20}$/),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().max(1000, "tooLong").optional(),
      }),
    )
    .min(1)
    .max(20),
  name: z.string().trim().max(40),
  publish: z.boolean(),
});

export type ProductReviewsInput = z.input<typeof productReviewsSchema>;
