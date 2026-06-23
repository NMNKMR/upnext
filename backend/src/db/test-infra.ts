import { qdrant } from "./qdrant.js";
import { redis } from "./redis.js";

// Test Qdrant
try {
  const result = await qdrant.getCollections();
  console.log("✓ Qdrant connected. Collections:", result.collections);
} catch (e: any) {
  console.error("✗ Qdrant failed:", e.message);
}

// Test Redis
try {
  await redis.set("test_key", "hello");
  const val = await redis.get("test_key");
  console.log("✓ Redis connected. test_key =", val);
  await redis.del("test_key");
} catch (e: any) {
  console.error("✗ Redis failed:", e.message);
}

process.exit(0);
