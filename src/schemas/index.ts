import { z } from "zod";

export const Role = z.enum(["patient", "champion", "provider", "admin"]);
export type Role = z.infer<typeof Role>;

export const LoginInput = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof LoginInput>;

export const Tokens = z.object({
  access: z.string(),
  refresh: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    role: Role,
    practiceId: z.string().nullable(),
  }),
});
export type Tokens = z.infer<typeof Tokens>;

export const IntakeInput = z.object({
  demographics: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    dob: z.string(),
    sex: z.enum(["female", "male", "other", "unknown"]),
    phone: z.string().optional(),
    addressLine1: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
  }),
  conditions: z.array(z.string()).default([]),
  medications: z.array(z.string()).default([]),
  primaryConstraint: z
    .enum(["execution", "knowledge", "access", "motivation", "biology"])
    .optional(),
});
export type IntakeInput = z.infer<typeof IntakeInput>;

export const CheckinInput = z.object({
  kind: z.enum(["daily", "symptom", "medication"]).default("daily"),
  payload: z.object({
    mood: z.number().min(1).max(5).optional(),
    energy: z.number().min(1).max(5).optional(),
    stress: z.number().min(1).max(5).optional(),
    medicationTaken: z.boolean().optional(),
    notes: z.string().optional(),
    sideEffects: z.array(z.string()).optional(),
  }),
});
export type CheckinInput = z.infer<typeof CheckinInput>;

export const ApprovePlanInput = z.object({
  signatureNote: z.string().optional(),
});
export type ApprovePlanInput = z.infer<typeof ApprovePlanInput>;

export const InterventionPatchInput = z.object({
  status: z.enum(["planned", "active", "held", "completed"]).optional(),
  dose: z.string().optional(),
  reason: z.string().min(1),
});
export type InterventionPatchInput = z.infer<typeof InterventionPatchInput>;

export const SendMessageInput = z.object({
  body: z.string().min(1).max(4000),
  clientMessageId: z.string().min(1),
});
export type SendMessageInput = z.infer<typeof SendMessageInput>;

export const PatientStateView = z.object({
  patientId: z.string(),
  asOf: z.string(),
  demographics: z.record(z.string(), z.any()),
  clinical: z.object({
    latest: z.record(
      z.string(),
      z.object({
        value: z.union([z.number(), z.string()]),
        unit: z.string().optional(),
        effectiveAt: z.string(),
      }),
    ),
    medications: z.array(z.any()),
    problems: z.array(z.any()),
  }),
  wearable: z.record(z.string(), z.any()),
  behavioral: z.record(z.string(), z.any()),
  carePlan: z.any().nullable(),
  alertsOpen: z.number(),
});
export type PatientStateView = z.infer<typeof PatientStateView>;

export const FeatureKey = z.enum([
  "latest_hba1c",
  "latest_ldl",
  "latest_bp_systolic",
  "latest_bp_diastolic",
  "sleep_7d_avg_minutes",
  "sleep_30d_avg_minutes",
  "hrv_30d_avg_ms",
  "steps_7d_avg",
  "steps_trend_14d",
  "adherence_score",
  "engagement_score",
  "side_effects_present",
  "primary_constraint",
  "hba1c_trend_8w",
]);
export type FeatureKey = z.infer<typeof FeatureKey>;
