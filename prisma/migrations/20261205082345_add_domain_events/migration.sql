-- CreateTable
CREATE TABLE "domain_events" (
    "id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "domain_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "domain_events_aggregate_id_created_at_idx" ON "domain_events"("aggregate_id", "created_at");

-- CreateIndex
CREATE INDEX "domain_events_type_created_at_idx" ON "domain_events"("type", "created_at");
