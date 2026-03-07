import type { TransactionClient } from "../seed";

export async function seedSystemSettings(tx: TransactionClient): Promise<void> {
  console.log("⚙️ Seeding system settings...");

  await tx.systemSetting.upsert({
    where: { key: "session_timeout_minutes" },
    update: {},
    create: { key: "session_timeout_minutes", value: "30" },
  });

  console.log("✓ Seeded system setting: session_timeout_minutes");
}
