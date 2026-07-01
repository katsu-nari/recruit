import { z } from "zod";

export const createUserSchema = z.object({
  email: z.string().trim().email("メールアドレスの形式が正しくありません"),
  full_name: z.string().trim().min(1, "氏名を入力してください").max(100),
  role: z.enum(["admin", "user"]),
  password: z
    .string()
    .min(8, "パスワードは8文字以上で入力してください")
    .regex(/[A-Za-z]/, "パスワードには英字を含めてください")
    .regex(/[0-9]/, "パスワードには数字を含めてください"),
});

export type CreateUserValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  full_name: z.string().trim().min(1).max(100),
  role: z.enum(["admin", "user"]),
  is_active: z.boolean(),
});

export type UpdateUserValues = z.infer<typeof updateUserSchema>;
