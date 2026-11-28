import { z } from "zod";
export const newAttemptSchema = z.object({
  id: z.uuid(), topic: z.enum(["sets", "cases", "model"]),
  variant: z.number().int().min(0).max(999), selected: z.number().int().min(0).max(3),
  note: z.string().max(3000), cause: z.string().max(180), assisted: z.boolean(),
  time: z.number().int().positive(), due: z.number().int().positive(),
}).strict();
export const correctAttemptSchema = z.object({
  id: z.uuid(), cause: z.string().max(180), voided: z.boolean(),
}).strict();
