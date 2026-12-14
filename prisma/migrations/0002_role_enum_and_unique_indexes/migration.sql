-- Convert the existing VARCHAR role column to the Prisma enum.
CREATE TYPE "Role" AS ENUM ('customer', 'admin');

ALTER TABLE "users" DROP CONSTRAINT "users_role_check";
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users"
  ALTER COLUMN "role" TYPE "Role"
  USING ("role"::text::"Role");
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'customer';

-- Add the standard unique indexes required by the Prisma schema.
-- Existing case-insensitive and partial unique indexes are preserved.
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_github_id_key" ON "users"("github_id");
