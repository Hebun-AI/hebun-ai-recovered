CREATE TABLE "unchecked_agent_drafts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"work_item_id" uuid NOT NULL,
	"agent_id" uuid NOT NULL,
	"artifact_id" uuid,
	"ciphertext" text NOT NULL,
	"iv" text NOT NULL,
	"auth_tag" text NOT NULL,
	"key_id" text NOT NULL,
	"algorithm" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "unchecked_agent_drafts_algorithm_chk" CHECK ("unchecked_agent_drafts"."algorithm" = 'aes-256-gcm'),
	CONSTRAINT "unchecked_agent_drafts_lifetime_chk" CHECK ("unchecked_agent_drafts"."expires_at" > "unchecked_agent_drafts"."created_at" and "unchecked_agent_drafts"."expires_at" <= "unchecked_agent_drafts"."created_at" + interval '24 hours')
);
--> statement-breakpoint
ALTER TABLE "unchecked_agent_drafts" ADD CONSTRAINT "unchecked_agent_drafts_tenant_id_companies_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unchecked_agent_drafts" ADD CONSTRAINT "unchecked_agent_drafts_tenant_work_item_fk" FOREIGN KEY ("tenant_id","work_item_id") REFERENCES "public"."work_items"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unchecked_agent_drafts" ADD CONSTRAINT "unchecked_agent_drafts_tenant_agent_fk" FOREIGN KEY ("tenant_id","agent_id") REFERENCES "public"."agents"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unchecked_agent_drafts" ADD CONSTRAINT "unchecked_agent_drafts_tenant_artifact_fk" FOREIGN KEY ("tenant_id","artifact_id") REFERENCES "public"."work_artifacts"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "unchecked_agent_drafts_new_uq" ON "unchecked_agent_drafts" USING btree ("tenant_id","work_item_id","agent_id") WHERE "unchecked_agent_drafts"."artifact_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "unchecked_agent_drafts_revision_uq" ON "unchecked_agent_drafts" USING btree ("tenant_id","work_item_id","agent_id","artifact_id") WHERE "unchecked_agent_drafts"."artifact_id" is not null;--> statement-breakpoint
CREATE INDEX "unchecked_agent_drafts_expires_idx" ON "unchecked_agent_drafts" USING btree ("expires_at");