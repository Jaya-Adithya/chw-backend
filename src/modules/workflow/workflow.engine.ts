import { OutboxPublisher } from "../../common/outbox/outbox.publisher";

/**
 * Saga-style workflow engine. In Phase 1 we hook into outbox events and
 * advance state machines in-process. Production: BullMQ workers.
 *
 * Wiring is intentionally lightweight; each saga listens for the events
 * it cares about. Adding a new flow is: subscribe to a domain event +
 * call domain services.
 */

export class WorkflowEngine {
  private readonly log = console;
  constructor(private readonly bus: OutboxPublisher) {
    this.bus.bus.on("alert.raised", (e) => this.onAlertRaised(e));
    this.bus.bus.on("care_plan.activated", (e) => this.onPlanActivated(e));
    this.bus.bus.on("patient.intake_completed", (e) => this.onIntakeCompleted(e));
  }

  private onAlertRaised(e: any) {
    // Future: notify champion via Spruce. Phase 1 logs it.
    this.log.log(`workflow: alert ${e.aggregateId} raised → champion outreach`);
  }
  private onPlanActivated(e: any) {
    this.log.log(`workflow: plan ${e.aggregateId} activated → patient summary message`);
  }
  private onIntakeCompleted(e: any) {
    this.log.log(`workflow: intake completed for patient ${e.aggregateId} → schedule backfill`);
  }
}
