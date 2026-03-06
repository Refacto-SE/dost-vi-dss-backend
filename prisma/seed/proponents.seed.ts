import type { TransactionClient } from "../seed";
import type { Proponent } from "../../src/generated/prisma/client";

export async function seedProponents(tx: TransactionClient): Promise<{
  techInnovations: Proponent;
  greenEnergy: Proponent;
}> {
  console.log("🏢 Creating sample proponents...");

  // use valid UUIDs – hard‑coded for determinism
  const techId = "c1a9f8e2-7d34-4b6a-9f2a-8b6f3d9c4a71";
  const greenId = "9f3d7c42-2a6b-4c9e-8e1b-7b2f6a4d5c83";

  const techInnovations = await tx.proponent.upsert({
    where: { id: techId },
    update: {},
    create: {
      id: techId,
      name: "Tech Innovations Inc.",
      email: "contact@techinnovations.com",
      address: "123 Innovation Drive, Quezon City, Metro Manila",
      contact_number: "+63-917-123-4567",
    },
  });

  const greenEnergy = await tx.proponent.upsert({
    where: { id: greenId },
    update: {},
    create: {
      id: greenId,
      name: "Green Energy Solutions Ltd.",
      email: "info@greenenergy.ph",
      address: "456 Sustainability Ave, Makati City, Metro Manila",
      contact_number: "+63-917-987-6543",
    },
  });

  console.log(
    `✓ Created proponents: ${techInnovations.name}, ${greenEnergy.name}`,
  );

  return { techInnovations, greenEnergy };
}
