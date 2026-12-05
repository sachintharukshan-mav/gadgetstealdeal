import { readFile, writeFile } from "node:fs/promises";

// Wrangler 4.170 groups Pages asset uploads into 40 MB buckets. Cloudflare's
// asset upload endpoint intermittently rejects those large requests on big
// sites. Use smaller buckets, serial uploads and more retries instead.
const file = "node_modules/wrangler/wrangler-dist/cli.js";

try {
  let source = await readFile(file, "utf8");
  if (source.includes("MAX_BUCKET_SIZE$1 = 1048576;")) {
    console.log("Wrangler upload limits already patched.");
    process.exit(0);
  }
  if (!source.includes("MAX_BUCKET_SIZE$1 = 41943040;")) {
    console.warn("Wrangler upload constants not found; skipping patch. A large deploy may fail.");
    process.exit(0);
  }

  source = source
    .replace("MAX_BUCKET_SIZE$1 = 41943040;", "MAX_BUCKET_SIZE$1 = 1048576;")
    .replace("MAX_BUCKET_FILE_COUNT = isWindows$3 ? 1e3 : 2e3;", "MAX_BUCKET_FILE_COUNT = 40;");

  const queueStart = source.indexOf("const { update, stop } = renderProgress(counter, args.fileMap.size);");
  const queueEnd = source.indexOf("const queuePromises = [];", queueStart);
  if (queueStart >= 0 && queueEnd > queueStart) {
    const queueBlock = source
      .slice(queueStart, queueEnd)
      .replace("concurrency: 3", "concurrency: 1");
    source = source.slice(0, queueStart) + queueBlock + source.slice(queueEnd);
  }

  const postIndex = source.indexOf('logger$4.debug("POST /pages/assets/upload");');
  const retryIndex = source.indexOf("if (attempts < 5) {", postIndex);
  if (retryIndex >= 0) {
    const retryBlock = source
      .slice(retryIndex, retryIndex + 900)
      .replace("if (attempts < 5) {", "if (attempts < 100) {")
      .replace(
        "Math.pow(2, gatewayErrors) * 5e3",
        "Math.min(Math.pow(2, gatewayErrors) * 1000, 10000)",
      );
    source = source.slice(0, retryIndex) + retryBlock + source.slice(retryIndex + 900);
  }

  await writeFile(file, source, "utf8");
  console.log("Patched Wrangler Pages uploads for large deployments.");
} catch (error) {
  console.warn(`Could not patch Wrangler: ${String(error.message || error)}`);
}
