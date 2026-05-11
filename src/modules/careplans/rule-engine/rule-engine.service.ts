
import { PrismaService } from "../../../common/prisma/prisma.service";
import { CarePlanTemplateJSON, FeatureMap } from "./rule-engine.types";
import { selectTemplate } from "./evaluator";


export class RuleEngineService {
  private readonly log = console;
  constructor(private readonly prisma: PrismaService) {}

  async loadFeatures(patientId: string): Promise<FeatureMap> {
    const rows = await this.prisma.$queryRaw<Array<{
      feature_key: string; value_num: any; value_text: string | null;
    }>>`
      SELECT DISTINCT ON ("featureKey") "featureKey" AS feature_key,
             "valueNum" AS value_num, "valueText" AS value_text
      FROM "PatientFeature"
      WHERE "patientId" = ${patientId}
      ORDER BY "featureKey", "computedAt" DESC`;
    const out: FeatureMap = {};
    for (const r of rows) {
      if (r.value_num != null) out[r.feature_key] = Number(r.value_num);
      else if (r.value_text === "true") out[r.feature_key] = true;
      else if (r.value_text === "false") out[r.feature_key] = false;
      else out[r.feature_key] = r.value_text ?? null;
    }
    return out;
  }

  async loadTemplates(): Promise<CarePlanTemplateJSON[]> {
    const rows = await this.prisma.carePlanTemplate.findMany({ where: { enabled: true } });
    return rows.map((r) => r.rules as unknown as CarePlanTemplateJSON);
  }

  async evaluate(patientId: string) {
    const [features, templates] = await Promise.all([
      this.loadFeatures(patientId),
      this.loadTemplates(),
    ]);
    return { features, result: selectTemplate(templates, features) };
  }
}
