import type { TransactionClient } from "../seed";
import type { Proponent } from "../../src/generated/prisma/client";

export async function seedProponents(tx: TransactionClient): Promise<{
  techInnovations: Proponent;
  greenEnergy: Proponent;
}> {
  console.log("🏢 Creating sample proponents...");

  const techInnovations = await tx.proponent.upsert({
    where: { email: "contact@techinnovations.com" },
    update: {},
    create: {
      name: "Tech Innovations Inc.",
      email: "contact@techinnovations.com",
      address: "123 Innovation Drive, Quezon City, Metro Manila",
      contact_number: "+63-917-123-4567",
    },
  });

  const greenEnergy = await tx.proponent.upsert({
    where: { email: "info@greenenergy.ph" },
    update: {},
    create: {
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
