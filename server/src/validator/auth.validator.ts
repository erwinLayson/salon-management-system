import { z } from "zod";

export const loginSchema = z.object({
    identifier: z
        .string()
        .trim()
        .min(1, "Please enter your email or phone number."),
    password: z.string().min(1, "Please enter your password."),
});

export type LoginInput = z.infer<typeof loginSchema>;
