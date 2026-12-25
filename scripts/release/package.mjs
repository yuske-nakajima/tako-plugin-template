/** 公開するパッケージ。required は、tarball に必ず入れるファイル。 */
export const PACKAGE = {
  name: "@yuske-nakajima/tako-example",
  required: [
    "dist/cli.js",
    "dist/web/pane/index.html",
    "dist/web/message/index.html",
  ],
};

/** `pnpm pack` が付ける tarball のファイル名。 */
export function tarballName(version) {
  return `${PACKAGE.name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`;
}
