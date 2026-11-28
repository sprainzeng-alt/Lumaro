import { z } from 'zod';
export const profileSchema = z.object({
  nickname: z.string().trim().min(1,'请填写称呼').max(30,'称呼最多30字'),
  grade: z.enum(['高一','高二','高三']),
  textbook: z.literal('人教A版 · 必修第一册'),
  current_unit: z.enum(['未设置','sets','quadratic','functions','exp-log','modelling','trigonometry']),
  subjects: z.array(z.enum(['物理','化学','生物','政治','历史','地理'])).max(6),
  daily_minutes: z.coerce.number().int().min(5,'至少5分钟').max(180,'最多180分钟'),
});
export type StudyProfile = z.infer<typeof profileSchema>;
export const defaultProfile: StudyProfile = {nickname:'',grade:'高一',textbook:'人教A版 · 必修第一册',current_unit:'未设置',subjects:[],daily_minutes:15};
