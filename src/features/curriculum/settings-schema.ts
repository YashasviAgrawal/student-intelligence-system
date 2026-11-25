import { z } from "zod";

/* App-wide academic settings (M02). Pure module: safe for seed, engine and client. */

export const SettingsSchema = z
  .object({
    board: z.string().min(2).max(40),
    academicYear: z.string().min(4).max(20),
    boardExamDate: z.iso.date("Pick a valid date"),
    weakBelow: z.coerce.number().int().min(20).max(90),
    strongFrom: z.coerce.number().int().min(30).max(100),
    onTrackTolerance: z.coerce.number().min(0).max(10),
    atRiskGap: z.coerce.number().min(1).max(30),
    targetGapFlag: z.coerce.number().min(1).max(40),
  })
  .refine((s) => s.strongFrom > s.weakBelow, {
    message: "“Strong from” must be higher than “Weak below”.",
    path: ["strongFrom"],
  });

export type AppSettings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: AppSettings = {
  board: "CBSE",
  academicYear: "2026–27",
  boardExamDate: "2027-02-17",
  weakBelow: 60,
  strongFrom: 80,
  onTrackTolerance: 2,
  atRiskGap: 10,
  targetGapFlag: 10,
};

export const SETTINGS_KEY = "academic";
