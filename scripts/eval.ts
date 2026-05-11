import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { FeatureService } from "../src/modules/features/feature.service";
import { MonitoringEvaluator } from "../src/modules/monitoring/monitoring.evaluator";
import { PrismaService } from "../src/common/prisma/prisma.service";

(async () => {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["log", "error", "warn"] });
  const features = app.get(FeatureService);
  const monitoring = app.get(MonitoringEvaluator);
  const prisma = app.get(PrismaService);
  const sarah = await prisma.user.findUnique({ where: { email: "sarah@centered.dev" }, include: { patient: true } });
  if (!sarah?.patient) throw new Error("seed missing");
  await features.recompute(sarah.patient.id);
  console.log("features recomputed");
  await monitoring.evaluateAllActive();
  console.log("monitoring evaluated");
  const alerts = await prisma.alert.findMany({ where: { patientId: sarah.patient.id }, orderBy: { triggeredAt: "desc" } });
  console.log(`alerts (${alerts.length}):`, alerts.map((a) => ({ ruleId: a.ruleId, severity: a.severity, title: a.title, summary: a.summary, status: a.status })));
  await app.close();
})();
