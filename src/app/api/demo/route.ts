import { seedDemoSpecs } from "@/lib/demo";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const result = await seedDemoSpecs();
    return jsonOk(result);
  } catch (error) {
    console.error("[POST /api/demo]", error);
    return jsonError("Demo seed failed", 500);
  }
}
