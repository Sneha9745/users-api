-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20),
    "date_of_birth" DATE,
    "address" TEXT,
    "role" VARCHAR(20) NOT NULL DEFAULT 'customer',
    "password_hash" TEXT,
    "github_id" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "avatar" JSONB,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_migrations" (
    "id" VARCHAR(255) NOT NULL,
    "applied_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schema_migrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at" DESC);

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;


-- Preserve the existing case-insensitive email uniqueness rule.
CREATE UNIQUE INDEX "users_email_lower_uidx" ON "users" (lower("email"));

-- Preserve the existing partial GitHub ID uniqueness rule.
CREATE UNIQUE INDEX "users_github_id_uidx" ON "users" ("github_id") WHERE "github_id" IS NOT NULL;

-- Preserve the existing role validation while role is still VARCHAR.
ALTER TABLE "users"
ADD CONSTRAINT "users_role_check"
CHECK ("role" IN ('customer', 'admin'));

-- Match the UUID defaults in the existing PostgreSQL database.
ALTER TABLE "users"
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

ALTER TABLE "audit_events"
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid();
