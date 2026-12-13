import { z } from 'zod';

/** Part 7: response schemas. A schema check catches renamed or missing fields that value checks miss. */
export const ProductSchema = z.object({
  id: z.number().int().positive(),
  sku: z.string().min(3),
  name: z.string().min(1),
  category: z.enum(['Electronics', 'Books', 'Home', 'Toys', 'Fashion', 'Sports', 'Beauty', 'Garden']),
  brand: z.string(),
  price: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative()
});

export const ProductListSchema = z.object({
  total: z.number().int(),
  page: z.number().int(),
  pages: z.number().int(),
  limit: z.number().int(),
  items: z.array(ProductSchema)
});

export const ErrorSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
  fields: z.record(z.string(), z.string()).optional()
});
