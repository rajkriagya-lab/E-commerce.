-- Add account lifecycle fields used by authentication and account management.
-- Existing accounts predate email verification, so preserve their access.
ALTER TABLE "User"
ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "deletedAt" TIMESTAMP(3);

-- New registrations must verify their email address.
ALTER TABLE "User"
ALTER COLUMN "emailVerified" SET DEFAULT false;
