/**
 * Seed: Sarah M. — the canonical Phase 1 fixture.
 *
 * Creates: practice, provider, champion, Sarah (patient), identity mappings,
 * Athena-sourced clinical observations + meds + problems,
 * Keragon-sourced wearable samples (last 30 days), check-ins,
 * a care plan template (prediabetes_execution_constraint_v1).
 *
 * After seeding, hitting POST /patients/:sarah/care-plan/generate produces
 * the exact plan the spec describes.
 */

import { PrismaClient, Prisma } from "@prisma/client";
import * as argon2 from "argon2";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();

async function main() {
  console.log("→ seeding CENTERED fixture (Sarah M.)");

  const practice = await prisma.practice.upsert({
    where: { athenaPracticeId: "ATH-PRACTICE-DEMO-001" },
    update: {},
    create: {
      name: "Demo Primary Care",
      athenaPracticeId: "ATH-PRACTICE-DEMO-001",
      spruceOrgId: "SPR-ORG-DEMO-001",
    },
  });

  const passwordHash = await argon2.hash("password");

  const provider = await prisma.user.upsert({
    where: { email: "provider@centered.dev" },
    update: { passwordHash },
    create: {
      email: "provider@centered.dev",
      passwordHash,
      role: "provider",
      practiceId: practice.id,
    },
  });

  const champion = await prisma.user.upsert({
    where: { email: "champion@centered.dev" },
    update: { passwordHash },
    create: {
      email: "champion@centered.dev",
      passwordHash,
      role: "champion",
      practiceId: practice.id,
    },
  });

  const sarahUser = await prisma.user.upsert({
    where: { email: "sarah@centered.dev" },
    update: { passwordHash },
    create: {
      email: "sarah@centered.dev",
      passwordHash,
      role: "patient",
      practiceId: practice.id,
    },
  });

  const sarah = await prisma.patient.upsert({
    where: { userId: sarahUser.id },
    update: {},
    create: {
      userId: sarahUser.id,
      practiceId: practice.id,
      primaryProviderId: provider.id,
      championId: champion.id,
      intakeCompletedAt: new Date(),
      demographics: {
        firstName: "Sarah",
        lastName: "M.",
        dob: "1979-08-14",
        sex: "female",
        phone: "+15555550100",
        addressLine1: "123 Market St",
        city: "Austin",
        state: "TX",
        postalCode: "78701",
        primaryConstraint: "execution",
      },
    },
  });

  await prisma.identityMapping.upsert({
    where: { userId: sarahUser.id },
    update: {
      athenaPatientId: "ATH-PT-SARAH-001",
      athenaDepartmentId: "ATH-DEPT-PRIMARY-1",
      keragonConnectionId: "KER-CONN-SARAH-001",
      keragonProvider: "apple_health",
      spruceContactId: "SPR-CT-SARAH-001",
      athenaLinkedAt: new Date(),
      keragonLinkedAt: new Date(),
      spruceLinkedAt: new Date(),
    },
    create: {
      userId: sarahUser.id,
      athenaPatientId: "ATH-PT-SARAH-001",
      athenaDepartmentId: "ATH-DEPT-PRIMARY-1",
      keragonConnectionId: "KER-CONN-SARAH-001",
      keragonProvider: "apple_health",
      spruceContactId: "SPR-CT-SARAH-001",
      athenaLinkedAt: new Date(),
      keragonLinkedAt: new Date(),
      spruceLinkedAt: new Date(),
    },
  });

  // Clinical observations — Sarah baseline from spec
  const now = new Date();
  const days = (n: number) => new Date(now.getTime() - n * 86400000);

  const observations: Array<Omit<Prisma.ClinicalObservationCreateInput, "patient">> = [
    {
      source: "athena", sourceId: "ATH-OBS-HBA1C-001",
      loincCode: "4548-4", displayName: "Hemoglobin A1c",
      valueNum: new Prisma.Decimal("6.1"), unit: "%",
      effectiveAt: days(20),
      raw: { source: "seed" },
    },
    {
      source: "athena", sourceId: "ATH-OBS-LDL-001",
      loincCode: "13457-7", displayName: "LDL Cholesterol",
      valueNum: new Prisma.Decimal("145"), unit: "mg/dL",
      effectiveAt: days(20),
      raw: { source: "seed" },
    },
    {
      source: "athena", sourceId: "ATH-OBS-BPSYS-001",
      loincCode: "8480-6", displayName: "Systolic BP",
      valueNum: new Prisma.Decimal("138"), unit: "mmHg",
      effectiveAt: days(15),
      raw: { source: "seed" },
    },
    {
      source: "athena", sourceId: "ATH-OBS-BPDIA-001",
      loincCode: "8462-4", displayName: "Diastolic BP",
      valueNum: new Prisma.Decimal("85"), unit: "mmHg",
      effectiveAt: days(15),
      raw: { source: "seed" },
    },
  ];
  for (const o of observations) {
    await prisma.clinicalObservation.upsert({
      where: { source_sourceId: { source: o.source!, sourceId: o.sourceId! } },
      update: {},
      create: { ...o, patient: { connect: { id: sarah.id } } },
    });
  }

  await prisma.problem.upsert({
    where: { source_sourceId: { source: "athena", sourceId: "ATH-PROB-PREDIAB" } },
    update: {},
    create: {
      patientId: sarah.id, source: "athena", sourceId: "ATH-PROB-PREDIAB",
      icd10Code: "R73.03", displayName: "Prediabetes",
      onsetDate: days(180), status: "active", raw: { source: "seed" },
    },
  });
  await prisma.problem.upsert({
    where: { source_sourceId: { source: "athena", sourceId: "ATH-PROB-HTN1" } },
    update: {},
    create: {
      patientId: sarah.id, source: "athena", sourceId: "ATH-PROB-HTN1",
      icd10Code: "I10", displayName: "Stage 1 Hypertension",
      onsetDate: days(180), status: "active", raw: { source: "seed" },
    },
  });
  await prisma.problem.upsert({
    where: { source_sourceId: { source: "athena", sourceId: "ATH-PROB-DYSLIP" } },
    update: {},
    create: {
      patientId: sarah.id, source: "athena", sourceId: "ATH-PROB-DYSLIP",
      icd10Code: "E78.5", displayName: "Dyslipidemia",
      onsetDate: days(180), status: "active", raw: { source: "seed" },
    },
  });

  // Wearable samples — 30 days of daily aggregates near Sarah's baseline
  const wearables: Array<{ metric: string; mean: number; jitter: number; unit: string }> = [
    { metric: "sleep_minutes", mean: 366, jitter: 35, unit: "min" }, // ~6.1h
    { metric: "hrv_rmssd",     mean: 22,  jitter: 4,  unit: "ms"  },
    { metric: "steps_daily",   mean: 4200, jitter: 600, unit: "steps" },
    { metric: "heart_rate_avg", mean: 74, jitter: 5, unit: "bpm" },
  ];
  for (let d = 30; d >= 1; d--) {
    const bucketStart = new Date(now);
    bucketStart.setHours(0, 0, 0, 0);
    bucketStart.setDate(bucketStart.getDate() - d);
    const bucketEnd = new Date(bucketStart.getTime() + 86400000);
    for (const w of wearables) {
      const v = w.mean + (Math.random() - 0.5) * 2 * w.jitter;
      await prisma.wearableSample.upsert({
        where: {
          patientId_metric_bucketStart: {
            patientId: sarah.id, metric: w.metric, bucketStart,
          },
        },
        update: {},
        create: {
          patientId: sarah.id,
          source: "keragon",
          provider: "apple_health",
          metric: w.metric,
          valueNum: new Prisma.Decimal(v.toFixed(2)),
          unit: w.unit,
          bucketStart, bucketEnd,
          raw: { source: "seed" },
        },
      });
    }
  }

  // Check-ins — 7 days, ~70% adherence reported
  for (let d = 6; d >= 0; d--) {
    const submittedAt = days(d);
    await prisma.checkin.create({
      data: {
        patientId: sarah.id,
        kind: "daily",
        payload: {
          mood: 3,
          energy: 2,
          stress: 4,
          medicationTaken: Math.random() < 0.7,
          sideEffects: [],
          notes: d === 0 ? "Tired this week, hard to keep schedule" : "",
        },
        submittedAt,
      },
    });
  }

  // Engagement — sparse, supports low engagement_score
  for (const [d, kind] of [[6, "app_open"], [3, "plan_view"], [1, "app_open"]] as const) {
    await prisma.engagementEvent.create({
      data: { patientId: sarah.id, kind, occurredAt: days(d) },
    });
  }

  // Care plan template — load from JSON
  const tplJson = JSON.parse(
    readFileSync(join(__dirname, "templates", "prediabetes_execution_v1.json"), "utf-8"),
  );
  await prisma.carePlanTemplate.upsert({
    where: { slug: tplJson.slug },
    update: { rules: tplJson, version: tplJson.version, enabled: true },
    create: {
      slug: tplJson.slug,
      version: tplJson.version,
      rules: tplJson,
      enabled: true,
    },
  });

  console.log("✓ seeded");
  console.log(`  practice  : ${practice.id}`);
  console.log(`  provider  : provider@centered.dev / password`);
  console.log(`  champion  : champion@centered.dev / password`);
  console.log(`  patient   : sarah@centered.dev    / password`);
  console.log(`  patient.id: ${sarah.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
