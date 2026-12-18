import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const filename = "DigitalFace-Brochure-ES.pdf";
const previousName = "DigitalFace-Brochure.pdf";

async function checkDownload(directory, expected) {
  const files = await readdir(directory);
  assert.ok(
    !files.includes(previousName),
    "Remove the retired English PDF from " + directory,
  );
  const path = join(directory, filename);
  const bytes = await readFile(path);
  assert.equal(
    bytes.subarray(0, 5).toString(),
    "%PDF-",
    "Invalid PDF: " + path,
  );
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    expected,
    "Unexpected PDF contents: " + path,
  );
}

export async function checkBrochurePdfs(buildDirectory) {
  const manifest = JSON.parse(
    await readFile("scripts/brochure-pdfs.json", "utf8"),
  );
  assert.deepEqual(Object.keys(manifest), ["es"]);
  assert.equal(manifest.es.source, "manual");
  assert.equal(manifest.es.file, filename);
  assert.match(manifest.es.sha256, /^[a-f0-9]{64}$/);

  const copy = JSON.parse(
    await readFile("client/i18n/content/brochure.json", "utf8"),
  );
  for (const locale of ["en", "es"]) {
    assert.equal(
      copy[locale].pdfFile,
      filename,
      "Incorrect download for " + locale,
    );
  }
  const { redirects } = JSON.parse(await readFile("vercel.json", "utf8"));
  const redirect = redirects.find(
    (rule) => rule.source === "/downloads/" + previousName,
  );
  assert.equal(
    redirect?.destination,
    "/downloads/" + filename,
    "Missing brochure redirect",
  );
  assert.equal(redirect.permanent, false);
  await checkDownload("public/downloads", manifest.es.sha256);
  if (buildDirectory) {
    await checkDownload(join(buildDirectory, "downloads"), manifest.es.sha256);
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await checkBrochurePdfs();
  console.log(
    "Verified the approved Spanish PDF, both reader targets and the old URL redirect.",
  );
}
