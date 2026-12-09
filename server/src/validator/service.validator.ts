import { z } from "zod";

export const createCategorySchema = z.object({
    name: z.string().trim().min(1, "Category name is required.").max(100),
    sortOrder: z.coerce.number().int().min(0).default(0),
});

export const updateCategorySchema = z.object({
    name: z.string().trim().min(1, "Category name is required.").max(100).optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
});

export const listServicesQuerySchema = z.object({
    categoryId: z.coerce.number().int().positive().optional(),
    includeInactive: z
        .enum(["true", "false"])
        .optional()
        .transform((val) => val === "true"),
});

export const createServiceSchema = z.object({
    categoryId: z.coerce.number().int().positive("Please select a category."),
    name: z.string().trim().min(1, "Service name is required.").max(150),
    price: z.coerce.number().min(0, "Price cannot be negative.").max(999999),
    durationMinutes: z.coerce
        .number()
        .int()
        .min(5, "Duration must be at least 5 minutes.")
        .max(600, "Duration cannot exceed 600 minutes."),
});

export const updateServiceSchema = z.object({
    categoryId: z.coerce.number().int().positive().optional(),
    name: z.string().trim().min(1, "Service name is required.").max(150).optional(),
    price: z.coerce.number().min(0, "Price cannot be negative.").max(999999).optional(),
    durationMinutes: z.coerce
        .number()
        .int()
        .min(5, "Duration must be at least 5 minutes.")
        .max(600)
        .optional(),
    isActive: z.boolean().optional(),
});

export const toggleServiceStatusSchema = z.object({
    isActive: z.boolean(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ToggleServiceStatusInput = z.infer<typeof toggleServiceStatusSchema>;
