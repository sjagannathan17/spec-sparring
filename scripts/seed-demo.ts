import { prisma } from "../src/lib/db";
import { seedDemoSpecs } from "../src/lib/demo";

try {
  process.loadEnvFile();
} catch {
  // no .env file — rely on the environment (docker compose sets DATABASE_URL)
}

async function main() {
  const result = await seedDemoSpecs();
  for (const title of result.created) {
    console.log(`created: ${title}`);
  }
  for (const title of result.skipped) {
    console.log(`skipped (already exists): ${title}`);
  }
  console.log("Demo seed complete. Open http://localhost:3000 to see the demo specs.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
