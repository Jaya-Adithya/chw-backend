/**
 * Pure evaluator for predicates and template selection.
 * No I/O. Easy to unit test.
 */
import {
  CarePlanTemplateJSON, FeatureMap, NoMatchResult, Predicate, RuleEvaluationResult,
} from "./rule-engine.types";

export function evalPredicate(p: Predicate, features: FeatureMap): boolean {
  if ("all" in p) return p.all.every((q) => evalPredicate(q, features));
  if ("any" in p) return p.any.some((q) => evalPredicate(q, features));

  const v = features[p.feature];
  if (v === undefined || v === null) return false;

  if (p.op === "between") {
    const n = toNumber(v);
    if (n === null) return false;
    return n >= p.value[0] && n <= p.value[1];
  }

  if (typeof p.value === "boolean") {
    return Boolean(v) === p.value && p.op === "==";
  }
  if (typeof p.value === "string") {
    return String(v) === p.value && p.op === "==";
  }
  const n = toNumber(v);
  if (n === null) return false;
  switch (p.op) {
    case "<":  return n <  (p.value as number);
    case "<=": return n <= (p.value as number);
    case "==": return n === (p.value as number);
    case ">=": return n >= (p.value as number);
    case ">":  return n >  (p.value as number);
  }
  return false;
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return null;
}

/**
 * Score templates by clause-count specificity (more clauses = more specific).
 * Higher specificity wins; ties broken by version.
 */
export function selectTemplate(
  templates: CarePlanTemplateJSON[],
  features: FeatureMap,
): RuleEvaluationResult | NoMatchResult {
  const considered: NoMatchResult["considered"] = [];
  const matches: Array<{ tpl: CarePlanTemplateJSON; specificity: number }> = [];

  for (const tpl of templates) {
    if (evalPredicate(tpl.select_when, features)) {
      matches.push({ tpl, specificity: countClauses(tpl.select_when) });
    } else {
      considered.push({ slug: tpl.slug, failedAt: tpl.select_when });
    }
  }
  if (matches.length === 0) {
    return { matched: false, reason: "no_template_matched", considered };
  }
  matches.sort((a, b) => (b.specificity - a.specificity) || (b.tpl.version - a.tpl.version));
  const winner = matches[0].tpl;
  return {
    matched: true,
    templateSlug: winner.slug,
    templateVersion: winner.version,
    rationale: { matched: winner.select_when, features },
    primaryConstraint: winner.primary_constraint,
    phases: winner.phases,
    monitoring: winner.monitoring,
  };
}

function countClauses(p: Predicate): number {
  if ("all" in p) return p.all.reduce((n, q) => n + countClauses(q), 0);
  if ("any" in p) return p.any.reduce((n, q) => n + countClauses(q), 0);
  return 1;
}
