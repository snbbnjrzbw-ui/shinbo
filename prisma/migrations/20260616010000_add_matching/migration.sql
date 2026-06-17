-- CreateEnum
CREATE TYPE "MatchActionType" AS ENUM ('like', 'pass');

-- CreateTable
CREATE TABLE "MatchAction" (
  "id" SERIAL NOT NULL,
  "actorId" INTEGER NOT NULL,
  "targetId" INTEGER NOT NULL,
  "action" "MatchActionType" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MatchAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchProfile" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "loveStyle" TEXT,
  "hobbies" TEXT,
  "idealDate" TEXT,
  "lookingFor" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MatchProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MatchAction_actorId_targetId_key" ON "MatchAction"("actorId", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchProfile_userId_key" ON "MatchProfile"("userId");

-- AddForeignKey
ALTER TABLE "MatchAction" ADD CONSTRAINT "MatchAction_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchAction" ADD CONSTRAINT "MatchAction_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchProfile" ADD CONSTRAINT "MatchProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
