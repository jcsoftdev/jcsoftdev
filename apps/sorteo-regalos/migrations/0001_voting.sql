CREATE TABLE "sorteo_regalos"."votes" (
	"voter_id" uuid PRIMARY KEY NOT NULL,
	"candidate_id" uuid NOT NULL,
	"room_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_not_self" CHECK ("sorteo_regalos"."votes"."voter_id" <> "sorteo_regalos"."votes"."candidate_id")
);
--> statement-breakpoint
ALTER TABLE "sorteo_regalos"."participants" ADD COLUMN "vote_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sorteo_regalos"."rooms" ADD COLUMN "voting_status" text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "sorteo_regalos"."votes" ADD CONSTRAINT "votes_voter_id_participants_id_fk" FOREIGN KEY ("voter_id") REFERENCES "sorteo_regalos"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sorteo_regalos"."votes" ADD CONSTRAINT "votes_candidate_id_participants_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "sorteo_regalos"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sorteo_regalos"."votes" ADD CONSTRAINT "votes_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "sorteo_regalos"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "votes_room_id_idx" ON "sorteo_regalos"."votes" USING btree ("room_id");