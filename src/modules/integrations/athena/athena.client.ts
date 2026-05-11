/**
 * Athena HTTP client — interface only in Phase 1.
 * The real implementation will hit athenahealth FHIR R4 / proprietary REST.
 * Until tenant capabilities are confirmed (§0 Open Q), `AthenaFakeClient`
 * is wired by default. Set ATHENA_BASE_URL to switch to a real client
 * (which you'll fill in once auth + endpoints are confirmed).
 */
export interface AthenaPatientMatch {
  athenaPatientId: string;
  athenaDepartmentId: string;
  firstName: string;
  lastName: string;
  dob: string;
}

export interface AthenaObservation {
  sourceId: string;
  loincCode: string | null;
  displayName: string | null;
  valueNum: number | null;
  valueText: string | null;
  unit: string | null;
  effectiveAt: string;
  raw: Record<string, unknown>;
}

export interface AthenaMedication {
  sourceId: string;
  rxnormCode: string | null;
  name: string;
  dose: string | null;
  route: string | null;
  frequency: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
  raw: Record<string, unknown>;
}

export interface AthenaProblem {
  sourceId: string;
  icd10Code: string | null;
  displayName: string;
  onsetDate: string | null;
  status: string;
  raw: Record<string, unknown>;
}

export interface AthenaClient {
  searchPatient(q: { firstName: string; lastName: string; dob: string; practiceId?: string }): Promise<AthenaPatientMatch[]>;
  createPatient(p: { firstName: string; lastName: string; dob: string; sex: string; practiceId: string }): Promise<{ athenaPatientId: string; athenaDepartmentId: string }>;
  fetchObservations(athenaPatientId: string, since?: Date): Promise<AthenaObservation[]>;
  fetchMedications(athenaPatientId: string): Promise<AthenaMedication[]>;
  fetchProblems(athenaPatientId: string): Promise<AthenaProblem[]>;
}

let counter = 1000;
const nextId = (prefix: string) => `${prefix}-${++counter}-${Date.now()}`;

export class AthenaFakeClient implements AthenaClient {
  private patients = new Map<string, AthenaPatientMatch>();

  async searchPatient(q: { firstName: string; lastName: string; dob: string }) {
    const key = `${q.firstName}|${q.lastName}|${q.dob}`.toLowerCase();
    const hit = [...this.patients.values()].find(
      (p) => `${p.firstName}|${p.lastName}|${p.dob}`.toLowerCase() === key,
    );
    return hit ? [hit] : [];
  }

  async createPatient(p: { firstName: string; lastName: string; dob: string; sex: string; practiceId: string }) {
    const id = nextId("ATH-PT");
    const dept = `ATH-DEPT-${p.practiceId}`;
    this.patients.set(id, {
      athenaPatientId: id, athenaDepartmentId: dept,
      firstName: p.firstName, lastName: p.lastName, dob: p.dob,
    });
    return { athenaPatientId: id, athenaDepartmentId: dept };
  }

  async fetchObservations(_athenaPatientId: string): Promise<AthenaObservation[]> {
    // No additional observations from the fake during normal operation.
    // Seed populates baseline directly so Phase 1 demos work.
    return [];
  }

  async fetchMedications(_athenaPatientId: string) { return []; }
  async fetchProblems(_athenaPatientId: string) { return []; }
}
