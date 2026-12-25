import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { updateRelease } from "./github.mjs";
import { PACKAGE, tarballName } from "./package.mjs";
import { parseTag } from "./policy.mjs";
import {
  assertNewerThanLatest,
  checkPublication,
  waitForArtifact,
} from "./registry.mjs";
import { readManifest } from "./tarball.mjs";
import { validateCheckout } from "./validate.mjs";

const { GITHUB_REPOSITORY, RELEASE_DIRECTORY, RELEASE_TAG } = process.env;
if (!RELEASE_DIRECTORY) throw new Error("検証した tarball の場所がありません");

const { name } = PACKAGE;
const version = parseTag(RELEASE_TAG);
validateCheckout(RELEASE_TAG);
const tarball = path.join(RELEASE_DIRECTORY, tarballName(version));
const manifest = readManifest(tarball);
if (manifest.name !== name || manifest.version !== version)
  throw new Error(`${RELEASE_TAG}: tarball の名前か版が違います`);
const hash = createHash("sha512").update(readFileSync(tarball));
const artifact = {
  name,
  version,
  integrity: `sha512-${hash.digest("base64")}`,
};

if ((await checkPublication(artifact)) === "publish") {
  await assertNewerThanLatest(artifact);
  execFileSync(
    "npm",
    [
      "publish",
      tarball,
      "--access",
      "public",
      "--provenance",
      "--ignore-scripts",
    ],
    { stdio: "inherit" },
  );
  await waitForArtifact(artifact);
} else {
  console.log(`${name}@${version} は公開済みです`);
}

const { release, sha } = validateCheckout(RELEASE_TAG);
if (release.draft)
  updateRelease(GITHUB_REPOSITORY, release, sha, {
    draft: false,
    make_latest: "legacy",
  });
console.log(`${RELEASE_TAG} を公開しました`);
