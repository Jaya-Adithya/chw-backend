export type Predicate =
  | { feature: string; op: "<" | "<=" | "==" | ">=" | ">"; value: number | string | boolean }
  | { feature: string; op: "between"; value: [number, number] }
  | { all: Predicate[] }
  | { any: Predicate[] };

export interface Intervention {
  code: string;
  title: string;
  category: "behavioral" | "physiologic" | "adjunctive" | "clinical" | "specialist";
  dose?: string;
  frequency?: string;
  target?: Record<string, unknown>;
  decision_rules?: Record<string, Array<{ if: Predicate; then: Record<string, unknown> }>>;
}

export interface Phase {
  name: string;
  weeks: [number, number];
  interventions: Intervention[];
}

export interface MonitoringConfig {
  metric: string;
  frequency: string;
  source: string;
  target?: Record<string, unknown>;
  trigger: { when: any; action: string };
}

export interface CarePlanTemplateJSON {
  slug: string;
  version: number;
  select_when: Predicate;
  primary_constraint: string;
  phases: Phase[];
  monitoring: MonitoringConfig[];
}

export type FeatureMap = Record<string, number | string | boolean | null | undefined>;

export interface RuleEvaluationResult {
  templateSlug: string;
  templateVersion: number;
  matched: true;
  rationale: { matched: Predicate; features: FeatureMap };
  primaryConstraint: string;
  phases: Phase[];
  monitoring: MonitoringConfig[];
}

export interface NoMatchResult {
  matched: false;
  reason: string;
  considered: Array<{ slug: string; failedAt: Predicate }>;
}
