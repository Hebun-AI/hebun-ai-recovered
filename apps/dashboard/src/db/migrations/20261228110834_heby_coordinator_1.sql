CREATE TABLE "coordination_plan_steps" (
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
	"plan_id" uuid NOT NULL,
	"step_no" integer NOT NULL,
	"work_item_id" uuid NOT NULL,
	"agent_id" uuid NOT NULL,
	"title" text NOT NULL,
	"instruction" text NOT NULL,
	"artifact_type" text NOT NULL,
	"intended_destination" text,
	"uses_steps" integer[] NOT NULL,
	CONSTRAINT "coordination_plan_steps_step_no_chk" CHECK ("coordination_plan_steps"."step_no" between 1 and 6),
	CONSTRAINT "coordination_plan_steps_title_chk" CHECK (char_length("coordination_plan_steps"."title") between 1 and 120),
	CONSTRAINT "coordination_plan_steps_instruction_chk" CHECK (char_length("coordination_plan_steps"."instruction") between 1 and 600),
	CONSTRAINT "coordination_plan_steps_artifact_type_chk" CHECK ("coordination_plan_steps"."artifact_type" in ('operational-plan', 'message-draft', 'content-draft')),
	CONSTRAINT "coordination_plan_steps_destination_chk" CHECK (("coordination_plan_steps"."artifact_type" = 'content-draft') = ("coordination_plan_steps"."intended_destination" is not null) and ("coordination_plan_steps"."intended_destination" is null or "coordination_plan_steps"."intended_destination" in ('instagram', 'tiktok', 'youtube'))),
	CONSTRAINT "coordination_plan_steps_uses_chk" CHECK (cardinality("coordination_plan_steps"."uses_steps") <= 5 and array_position("coordination_plan_steps"."uses_steps", null) is null and "coordination_plan_steps"."step_no" > all ("coordination_plan_steps"."uses_steps") and 1 <= all ("coordination_plan_steps"."uses_steps"))
);
--> statement-breakpoint
CREATE TABLE "coordination_plans" (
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
	"request_key" uuid NOT NULL,
	"goal" text NOT NULL,
	"approved_by_actor_type" "actor_type" NOT NULL,
	"approved_by_actor_id" uuid NOT NULL,
	"approved_at" timestamp with time zone NOT NULL,
	CONSTRAINT "coordination_plans_human_approver_chk" CHECK ("coordination_plans"."approved_by_actor_type" = 'human'),
	CONSTRAINT "coordination_plans_goal_chk" CHECK (char_length("coordination_plans"."goal") between 1 and 1500)
);
--> statement-breakpoint
-- Before the foreign keys: the steps' key to their plan needs it.
CREATE UNIQUE INDEX "coordination_plans_tenant_id_uq" ON "coordination_plans" USING btree ("tenant_id","id");--> statement-breakpoint
ALTER TABLE "coordination_plan_steps" ADD CONSTRAINT "coordination_plan_steps_tenant_id_companies_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coordination_plan_steps" ADD CONSTRAINT "coordination_plan_steps_tenant_plan_fk" FOREIGN KEY ("tenant_id","plan_id") REFERENCES "public"."coordination_plans"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coordination_plan_steps" ADD CONSTRAINT "coordination_plan_steps_tenant_work_item_fk" FOREIGN KEY ("tenant_id","work_item_id") REFERENCES "public"."work_items"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coordination_plan_steps" ADD CONSTRAINT "coordination_plan_steps_tenant_agent_fk" FOREIGN KEY ("tenant_id","agent_id") REFERENCES "public"."agents"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coordination_plans" ADD CONSTRAINT "coordination_plans_tenant_id_companies_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "coordination_plan_steps_plan_step_uq" ON "coordination_plan_steps" USING btree ("tenant_id","plan_id","step_no");--> statement-breakpoint
CREATE UNIQUE INDEX "coordination_plan_steps_work_item_uq" ON "coordination_plan_steps" USING btree ("tenant_id","work_item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coordination_plans_tenant_request_uq" ON "coordination_plans" USING btree ("tenant_id","request_key");--> statement-breakpoint
CREATE INDEX "coordination_plans_tenant_approved_idx" ON "coordination_plans" USING btree ("tenant_id","approved_at");--> statement-breakpoint
-- A plan is what a person approved. Nothing may change or remove one afterwards.
CREATE FUNCTION "public"."coordination_plans_refuse_change"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '%: approved plans are insert-only (%)', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "coordination_plans_insert_only"
  BEFORE UPDATE OR DELETE ON "coordination_plans"
  FOR EACH ROW EXECUTE FUNCTION "public"."coordination_plans_refuse_change"();--> statement-breakpoint
CREATE TRIGGER "coordination_plans_no_truncate"
  BEFORE TRUNCATE ON "coordination_plans"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."coordination_plans_refuse_change"();--> statement-breakpoint
CREATE TRIGGER "coordination_plan_steps_insert_only"
  BEFORE UPDATE OR DELETE ON "coordination_plan_steps"
  FOR EACH ROW EXECUTE FUNCTION "public"."coordination_plans_refuse_change"();--> statement-breakpoint
CREATE TRIGGER "coordination_plan_steps_no_truncate"
  BEFORE TRUNCATE ON "coordination_plan_steps"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."coordination_plans_refuse_change"();
