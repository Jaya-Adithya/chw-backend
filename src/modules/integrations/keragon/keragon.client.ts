/**
 * Keragon ingestion client — interface only in Phase 1.
 * Webhook payload schema is the §0 Open Question. Until confirmed, the
 * normalizer treats payload as { provider, samples:[{metric, ts, value, unit}] }
 * and quarantines unknown metric kinds.
 */
export interface KeragonSample {
  metric: string;          // 'sleep_minutes', 'hrv_rmssd', 'steps_daily', 'heart_rate_avg' (allowlist)
  bucketStart: string;     // ISO
  bucketEnd: string;
  value: number;
  unit: string;
}

export interface KeragonIngestEnvelope {
  connectionId: string;
  provider: string;        // 'apple_health' | 'fitbit' | ...
  samples: KeragonSample[];
}

export interface KeragonClient {
  pollLatest(connectionId: string, since?: Date): Promise<KeragonIngestEnvelope>;
}

export class KeragonFakeClient implements KeragonClient {
  async pollLatest(connectionId: string): Promise<KeragonIngestEnvelope> {
    return { connectionId, provider: "apple_health", samples: [] };
  }
}
