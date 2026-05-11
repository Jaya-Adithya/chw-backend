"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeatureKey = exports.PatientStateView = exports.SendMessageInput = exports.InterventionPatchInput = exports.ApprovePlanInput = exports.CheckinInput = exports.IntakeInput = exports.Tokens = exports.LoginInput = exports.Role = void 0;
const zod_1 = require("zod");
exports.Role = zod_1.z.enum(["patient", "champion", "provider", "admin"]);
exports.LoginInput = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
exports.Tokens = zod_1.z.object({
    access: zod_1.z.string(),
    refresh: zod_1.z.string(),
    user: zod_1.z.object({
        id: zod_1.z.string(),
        email: zod_1.z.string(),
        role: exports.Role,
        practiceId: zod_1.z.string().nullable(),
    }),
});
exports.IntakeInput = zod_1.z.object({
    demographics: zod_1.z.object({
        firstName: zod_1.z.string().min(1),
        lastName: zod_1.z.string().min(1),
        dob: zod_1.z.string(),
        sex: zod_1.z.enum(["female", "male", "other", "unknown"]),
        phone: zod_1.z.string().optional(),
        addressLine1: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
        state: zod_1.z.string().optional(),
        postalCode: zod_1.z.string().optional(),
    }),
    conditions: zod_1.z.array(zod_1.z.string()).default([]),
    medications: zod_1.z.array(zod_1.z.string()).default([]),
    primaryConstraint: zod_1.z
        .enum(["execution", "knowledge", "access", "motivation", "biology"])
        .optional(),
});
exports.CheckinInput = zod_1.z.object({
    kind: zod_1.z.enum(["daily", "symptom", "medication"]).default("daily"),
    payload: zod_1.z.object({
        mood: zod_1.z.number().min(1).max(5).optional(),
        energy: zod_1.z.number().min(1).max(5).optional(),
        stress: zod_1.z.number().min(1).max(5).optional(),
        medicationTaken: zod_1.z.boolean().optional(),
        notes: zod_1.z.string().optional(),
        sideEffects: zod_1.z.array(zod_1.z.string()).optional(),
    }),
});
exports.ApprovePlanInput = zod_1.z.object({
    signatureNote: zod_1.z.string().optional(),
});
exports.InterventionPatchInput = zod_1.z.object({
    status: zod_1.z.enum(["planned", "active", "held", "completed"]).optional(),
    dose: zod_1.z.string().optional(),
    reason: zod_1.z.string().min(1),
});
exports.SendMessageInput = zod_1.z.object({
    body: zod_1.z.string().min(1).max(4000),
    clientMessageId: zod_1.z.string().min(1),
});
exports.PatientStateView = zod_1.z.object({
    patientId: zod_1.z.string(),
    asOf: zod_1.z.string(),
    demographics: zod_1.z.record(zod_1.z.string(), zod_1.z.any()),
    clinical: zod_1.z.object({
        latest: zod_1.z.record(zod_1.z.string(), zod_1.z.object({
            value: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]),
            unit: zod_1.z.string().optional(),
            effectiveAt: zod_1.z.string(),
        })),
        medications: zod_1.z.array(zod_1.z.any()),
        problems: zod_1.z.array(zod_1.z.any()),
    }),
    wearable: zod_1.z.record(zod_1.z.string(), zod_1.z.any()),
    behavioral: zod_1.z.record(zod_1.z.string(), zod_1.z.any()),
    carePlan: zod_1.z.any().nullable(),
    alertsOpen: zod_1.z.number(),
});
exports.FeatureKey = zod_1.z.enum([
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
