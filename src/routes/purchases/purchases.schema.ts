import { z } from 'zod';

export const PurchaseBodySchema = z.object({
  userId: z.number().int().min(1),
  productId: z.number().int().min(1),
  quantity: z.number().int().min(1)
});

export const PurchaseResponseSchema = z.object({
  userId: z.number().int(),
  productId: z.number().int(),
  quantity: z.number().int(),
  totalPrice: z.number(),
  remainingBalance: z.number(),
  productName: z.string()
});

export const ErrorResponseSchema = z.object({
  message: z.string(),
  code: z.string()
});

export type PurchaseBody = z.infer<typeof PurchaseBodySchema>;
export type PurchaseResponse = z.infer<typeof PurchaseResponseSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
