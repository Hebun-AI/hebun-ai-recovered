ALTER TYPE "public"."governance_domain" ADD VALUE 'agent-task-data-grant';--> statement-breakpoint
CREATE TABLE "agent_task_data_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"created_by_type" "actor_type",
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"updated_by_type" "actor_type",
	"version" integer DEFAULT 1 NOT NULL,
	"lifecycle_status" "lifecycle_status" DEFAULT 'active' NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid,
	"deleted_by_type" "actor_type",
	"tenant_id" uuid NOT NULL,
	"work_item_id" uuid NOT NULL,
	"agent_id" uuid NOT NULL,
	"grant_revision" integer NOT NULL,
	"state" text NOT NULL,
	"include_role" boolean NOT NULL,
	"role_mandate_id" uuid,
	"input_refs" text[] NOT NULL,
	"not_before" timestamp with time zone NOT NULL,
	"not_after" timestamp with time zone NOT NULL,
	"max_calls" integer NOT NULL,
	"max_cost_micro_usd" integer NOT NULL,
	"governance_decision_id" uuid NOT NULL,
	"governance_session_id" uuid NOT NULL,
	"authorized_by_actor_type" "actor_type" NOT NULL,
	"authorized_by_actor_id" uuid NOT NULL,
	"authorized_at" timestamp with time zone NOT NULL,
	"supersedes_grant_id" uuid,
	CONSTRAINT "agent_task_data_grants_state_chk" CHECK ("agent_task_data_grants"."state" in ('active', 'withdrawn')),
	CONSTRAINT "agent_task_data_grants_human_authorizer_chk" CHECK ("agent_task_data_grants"."authorized_by_actor_type" = 'human'),
	CONSTRAINT "agent_task_data_grants_revision_chk" CHECK ("agent_task_data_grants"."grant_revision" >= 1),
	CONSTRAINT "agent_task_data_grants_lineage_chk" CHECK (("agent_task_data_grants"."grant_revision" = 1) = ("agent_task_data_grants"."supersedes_grant_id" is null)),
	CONSTRAINT "agent_task_data_grants_supersedes_not_self_chk" CHECK ("agent_task_data_grants"."supersedes_grant_id" is null or "agent_task_data_grants"."supersedes_grant_id" <> "agent_task_data_grants"."id"),
	CONSTRAINT "agent_task_data_grants_first_revision_active_chk" CHECK ("agent_task_data_grants"."grant_revision" > 1 or "agent_task_data_grants"."state" = 'active'),
	CONSTRAINT "agent_task_data_grants_role_chk" CHECK ("agent_task_data_grants"."include_role" = ("agent_task_data_grants"."role_mandate_id" is not null)),
	CONSTRAINT "agent_task_data_grants_inputs_chk" CHECK (cardinality("agent_task_data_grants"."input_refs") <= 5 and array_position("agent_task_data_grants"."input_refs", null) is null),
	CONSTRAINT "agent_task_data_grants_window_chk" CHECK ("agent_task_data_grants"."not_after" > "agent_task_data_grants"."not_before" and "agent_task_data_grants"."not_after" <= "agent_task_data_grants"."not_before" + interval '24 hours'),
	CONSTRAINT "agent_task_data_grants_limits_chk" CHECK ("agent_task_data_grants"."max_calls" between 1 and 10 and "agent_task_data_grants"."max_cost_micro_usd" between 1 and 1000000)
);
--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_tenant_id_companies_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_governance_decision_id_decision_records_id_fk" FOREIGN KEY ("governance_decision_id") REFERENCES "public"."decision_records"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_governance_session_id_governance_sessions_id_fk" FOREIGN KEY ("governance_session_id") REFERENCES "public"."governance_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_supersedes_grant_id_agent_task_data_grants_id_fk" FOREIGN KEY ("supersedes_grant_id") REFERENCES "public"."agent_task_data_grants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_tenant_work_item_fk" FOREIGN KEY ("tenant_id","work_item_id") REFERENCES "public"."work_items"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_tenant_agent_fk" FOREIGN KEY ("tenant_id","agent_id") REFERENCES "public"."agents"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_task_data_grants" ADD CONSTRAINT "agent_task_data_grants_tenant_role_mandate_fk" FOREIGN KEY ("tenant_id","role_mandate_id") REFERENCES "public"."agent_mandates"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "agent_task_data_grants_lineage_revision_uq" ON "agent_task_data_grants" USING btree ("tenant_id","work_item_id","agent_id","grant_revision");--> statement-breakpoint
CREATE UNIQUE INDEX "agent_task_data_grants_decision_uq" ON "agent_task_data_grants" USING btree ("governance_decision_id");--> statement-breakpoint
CREATE UNIQUE INDEX "agent_task_data_grants_supersedes_uq" ON "agent_task_data_grants" USING btree ("supersedes_grant_id") WHERE "agent_task_data_grants"."supersedes_grant_id" is not null;--> statement-breakpoint
-- A grant is what a person decided. Nothing may change or remove one afterwards; ending it is a new revision.
CREATE FUNCTION "public"."agent_task_data_grants_refuse_change"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '%: task data grants are insert-only (%)', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "agent_task_data_grants_insert_only"
  BEFORE UPDATE OR DELETE ON "agent_task_data_grants"
  FOR EACH ROW EXECUTE FUNCTION "public"."agent_task_data_grants_refuse_change"();--> statement-breakpoint
CREATE TRIGGER "agent_task_data_grants_no_truncate"
  BEFORE TRUNCATE ON "agent_task_data_grants"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."agent_task_data_grants_refuse_change"();
