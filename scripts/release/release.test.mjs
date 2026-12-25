import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanupFixtures,
  createReleaseFixture,
  NOTES,
  TAG,
} from "./fixture.mjs";
import { PACKAGE } from "./package.mjs";

const { name: NAME } = PACKAGE;
const PUBLISH = `npm ${NAME}@0.2.0 provenance`;
const RELEASE = `release ${TAG} latest=legacy`;
const FIELDS = [
  "id",
  "tag_name",
  "target_commitish",
  "draft",
  "prerelease",
  "body",
];
const changeReleases = (changes) => (state) => ({
  releases: state.releases.map((release) => ({ ...release, ...changes })),
});

afterEach(cleanupFixtures);

describe("公開", () => {
  it("npm、GitHub Release の順に公開し、タグと対象のコミットを保つ", () => {
    const fixture = createReleaseFixture();
    expect(fixture.run("publish.mjs").status).toBe(0);
    expect(fixture.readState().log).toEqual([PUBLISH, RELEASE]);
    expect(fixture.release()).toMatchObject({
      draft: false,
      tag_name: TAG,
      target_commitish: fixture.sha,
    });
  });

  it("npm の公開に失敗したら、Release を下書きのまま残す", () => {
    const fixture = createReleaseFixture({ npmFails: NAME });
    expect(fixture.run("publish.mjs").status).not.toBe(0);
    expect(fixture.readState().log).toEqual([`${PUBLISH} failed`]);
    expect(fixture.release().draft).toBe(true);
  });

  it("npm の公開のあとに Release の更新が失敗したら、Release だけを再開する", () => {
    const fixture = createReleaseFixture({ corruptResponse: "body" });
    expect(fixture.run("publish.mjs").status).not.toBe(0);
    fixture.update((state) => ({
      ...changeReleases({ draft: true })(state),
      corruptResponse: null,
      log: [],
    }));
    expect(fixture.run("publish.mjs").status).toBe(0);
    expect(fixture.readState().log).toEqual([RELEASE]);
  });

  it.each([
    [
      "公開済みの内容が違う",
      ({ npm }) => ({
        npm: {
          [NAME]: {
            ...npm[NAME],
            "0.2.0": {
              name: NAME,
              version: "0.2.0",
              dist: { integrity: "sha512-other" },
            },
          },
        },
      }),
    ],
    [
      "latest のほうが新しい",
      () => ({
        npm: { [NAME]: { latest: { name: NAME, version: "0.10.0" } } },
      }),
    ],
    ["最初の版が未公開", () => ({ npm: { [NAME]: {} } })],
    ["npm が応答しない", () => ({ registryStatus: 503 })],
    ["プレリリースになっている", changeReleases({ prerelease: true })],
    ["承認した変更履歴と本文が違う", changeReleases({ body: "別の本文" })],
  ])("%s ときは、何も書き込まずに止まる", (_name, change) => {
    const fixture = createReleaseFixture();
    fixture.update(change);
    expect(fixture.run("publish.mjs").status).not.toBe(0);
    expect(fixture.readState().log).toEqual([]);
  });

  it("main に含まれないコミットは公開しない", () => {
    const fixture = createReleaseFixture();
    writeFileSync(
      path.join(fixture.repository, ".git/refs/remotes/origin/main"),
      "",
    );
    expect(fixture.run("publish.mjs").status).not.toBe(0);
    expect(fixture.readState().log).toEqual([]);
  });
});

describe("検証", () => {
  it("下書きの本文を CHANGELOG.md に合わせ、タグを保つ", () => {
    const fixture = createReleaseFixture();
    fixture.update(changeReleases({ body: "PR の本文" }));
    expect(fixture.run("validate.mjs").status).toBe(0);
    expect(fixture.readState().log).toEqual([`notes ${TAG}`]);
    expect(fixture.release()).toMatchObject({
      body: NOTES,
      draft: true,
      target_commitish: fixture.sha,
    });
  });

  it.each(
    FIELDS.flatMap((field) => [
      ["更新の応答", "corruptResponse", field],
      ["保存後の状態", "corruptStored", field],
    ]),
  )("%s (%s) で %s が変わったら止まる", (_name, kind, field) => {
    const fixture = createReleaseFixture({ [kind]: field });
    fixture.update(changeReleases({ body: "PR の本文" }));
    expect(fixture.run("validate.mjs").status).not.toBe(0);
    expect(fixture.readState().log).toHaveLength(1);
  });
});

describe("リリースの対象", () => {
  it("タグと、そのコミットを渡す", () => {
    const fixture = createReleaseFixture();
    const result = fixture.run("resolve.mjs", { RELEASE_SHA: fixture.sha });
    expect(result.status).toBe(0);
    expect(fixture.output()).toBe(`tag=${TAG}\nsha=${fixture.sha}\n`);
  });

  it("release-please の出力が空でも、コミットを指す下書きを対象にする", () => {
    const fixture = createReleaseFixture();
    const result = fixture.run("resolve.mjs", {
      RELEASE_TAG: "",
      RELEASE_SHA: fixture.sha,
    });
    expect(result.status).toBe(0);
    expect(fixture.output()).toContain(`tag=${TAG}\n`);
  });

  it("コミットを指す下書きがなければ、何も渡さずに成功する", () => {
    const fixture = createReleaseFixture();
    const result = fixture.run("resolve.mjs", {
      RELEASE_TAG: "",
      RELEASE_SHA: "b".repeat(40),
    });
    expect(result.status).toBe(0);
    expect(result.output).toContain("公開するリリースはありません");
  });

  it.each([
    ["release-please のコミットと違う", { RELEASE_SHA: "b".repeat(40) }],
    ["タグがない", { RELEASE_TAG: "" }],
    ["タグの形が違う", { RELEASE_TAG: "main" }],
    ["Release がない", { RELEASE_TAG: "v9.9.9" }],
  ])("%s ときは止まる", (_name, environment) => {
    const fixture = createReleaseFixture();
    expect(fixture.run("resolve.mjs", environment).status).not.toBe(0);
  });
});
