import { readFile, writeFile } from "node:fs/promises";

// Wrangler 4.170 groups Pages asset uploads into 40 MB buckets. Cloudflare's
// asset upload endpoint intermittently rejects those large requests on big
// sites. Use smaller buckets, bounded concurrency and more retries instead.
const file = "node_modules/wrangler/wrangler-dist/cli.js";

const MAX_BUCKET_SIZE = 4194304;
const MAX_BUCKET_FILE_COUNT = 60;
const UPLOAD_CONCURRENCY = 3;

try {
  let source = await readFile(file, "utf8");
  let changed = false;

  for (const size of ["41943040", "1048576", "2097152", String(MAX_BUCKET_SIZE)]) {
    const needle = `MAX_BUCKET_SIZE$1 = ${size};`;
    if (source.includes(needle)) {
      if (needle !== `MAX_BUCKET_SIZE$1 = ${MAX_BUCKET_SIZE};`) {
        source = source.replace(needle, `MAX_BUCKET_SIZE$1 = ${MAX_BUCKET_SIZE};`);
        changed = true;
      }
      break;
    }
  }

  for (const count of [
    "isWindows$3 ? 1e3 : 2e3",
    "40",
    "60",
    String(MAX_BUCKET_FILE_COUNT),
  ]) {
    const needle = `MAX_BUCKET_FILE_COUNT = ${count};`;
    if (source.includes(needle)) {
      if (needle !== `MAX_BUCKET_FILE_COUNT = ${MAX_BUCKET_FILE_COUNT};`) {
        source = source.replace(needle, `MAX_BUCKET_FILE_COUNT = ${MAX_BUCKET_FILE_COUNT};`);
        changed = true;
      }
      break;
    }
  }

  const queueStart = source.indexOf(
    "const { update, stop } = renderProgress(counter, args.fileMap.size);",
  );
  const queueEnd = source.indexOf("const queuePromises = [];", queueStart);
  if (queueStart >= 0 && queueEnd > queueStart) {
    const queueBlock = source.slice(queueStart, queueEnd);
    const nextBlock = queueBlock.replace(
      /concurrency: \d+/,
      `concurrency: ${UPLOAD_CONCURRENCY}`,
    );
    if (nextBlock !== queueBlock) {
      source = source.slice(0, queueStart) + nextBlock + source.slice(queueEnd);
      changed = true;
    }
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
    changed = true;
  }

  // Cap the first retry delay too, so a run of errors cannot wait for hours.
  source = source.replaceAll(
    "await new Promise((resolvePromise) => setTimeout(resolvePromise, Math.pow(2, attempts) * 1e3));",
    "await new Promise((resolvePromise) => setTimeout(resolvePromise, Math.min(Math.pow(2, attempts) * 1e3, 10000)));",
  );

  if (changed) {
    await writeFile(file, source, "utf8");
    console.log(
      `Patched Wrangler Pages uploads (${MAX_BUCKET_SIZE} bytes, ${MAX_BUCKET_FILE_COUNT} files, concurrency ${UPLOAD_CONCURRENCY}).`,
    );
  } else {
    console.log("Wrangler upload limits already patched.");
  }
} catch (error) {
  console.warn(`Could not patch Wrangler: ${String(error.message || error)}`);
}
