// @vitest-environment node
// Runs scripts/updater.sh under a POSIX sh with fake luna-send and curl, the way it runs on the TV.
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const UPDATER = resolve(__dirname, 'updater.sh');
const APP_ID = 'io.github.bjohnso88.lgcustomlauncher';

let dir: string;

const lunaShim = `#!/bin/sh
# usage: luna-send -n 1 -w N <uri> <json>
uri=$5; echo "$uri $6" >>"$FAKE/luna.log"
case "$uri" in
  */getAppInfo)
    if [ -f "$FAKE/version" ]; then echo "{\\"returnValue\\": true, \\"appInfo\\": {\\"id\\": \\"x\\", \\"version\\": \\"$(cat "$FAKE/version")\\"}}"
    else echo '{"returnValue":false,"errorText":"not installed"}'; fi ;;
  */getForegroundAppInfo) echo "{\\"returnValue\\":true,\\"appId\\":\\"$(cat "$FAKE/fg" 2>/dev/null)\\"}" ;;
  */dev/install) cp "$FAKE/pending" "$FAKE/version"; echo '{"returnValue":true}' ;;
  */launch) echo '{"returnValue":true}' ;;
esac
`;

const curlShim = `#!/bin/sh
out=; url=
while [ $# -gt 0 ]; do
  case "$1" in
    -o) out=$2; shift ;;
    -H) echo "header: $2" >>"$FAKE/curl.log"; shift ;;
    --max-time) shift ;;
    -*) ;;
    *) url=$1 ;;
  esac
  shift
done
echo "url: $url" >>"$FAKE/curl.log"
case "$url" in
  */releases/latest) f="$FAKE/release.json" ;;
  */releases/assets/1) f="$FAKE/app.ipk" ;;
  */releases/assets/2) f="$FAKE/SHA256SUMS" ;;
  *) exit 22 ;;
esac
[ -f "$f" ] || exit 22
if [ -n "$out" ]; then cp "$f" "$out"; else cat "$f"; fi
`;

function release(tag: string, pretty: boolean) {
  const body = {
    url: 'https://api.github.com/repos/o/r/releases/9',
    tag_name: tag,
    name: `Release ${tag}`,
    author: { login: 'x', url: 'https://api.github.com/users/x' },
    assets: [
      { url: 'https://api.github.com/repos/o/r/releases/assets/1', id: 1, name: `${APP_ID}_${tag.slice(1)}_all.ipk`,
        uploader: { login: 'x', url: 'https://api.github.com/users/x' },
        browser_download_url: 'https://github.com/o/r/releases/download/x.ipk' },
      { url: 'https://api.github.com/repos/o/r/releases/assets/2', id: 2, name: 'SHA256SUMS',
        uploader: { login: 'x', url: 'https://api.github.com/users/x' } },
    ],
  };
  writeFileSync(join(dir, 'release.json'), JSON.stringify(body, null, pretty ? 2 : 0));
}

function setup({ installed, tag, pretty = true, badSum = false, foreground = '' }:
  { installed?: string; tag: string; pretty?: boolean; badSum?: boolean; foreground?: string }) {
  if (installed) writeFileSync(join(dir, 'version'), installed);
  writeFileSync(join(dir, 'pending'), tag.slice(1));
  writeFileSync(join(dir, 'fg'), foreground);
  writeFileSync(join(dir, 'app.ipk'), `fake ipk ${tag}`);
  const sum = execFileSync('sha256sum', [join(dir, 'app.ipk')]).toString().split(' ')[0];
  writeFileSync(join(dir, 'SHA256SUMS'), `${badSum ? '0'.repeat(64) : sum}  ${APP_ID}_${tag.slice(1)}_all.ipk\n`);
  release(tag, pretty);
}

function run() {
  const r = spawnSync('sh', [UPDATER, '--once'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
      FAKE: dir,
      LGCL_CONF_DIR: join(dir, 'conf'),
      LGCL_TMP: join(dir, 'tmp'),
    },
  });
  const luna = existsSync(join(dir, 'luna.log')) ? readFileSync(join(dir, 'luna.log'), 'utf8') : '';
  const curl = existsSync(join(dir, 'curl.log')) ? readFileSync(join(dir, 'curl.log'), 'utf8') : '';
  return { code: r.status, out: r.stdout + r.stderr, luna, curl };
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'lgcl-updater-'));
  execFileSync('mkdir', ['-p', join(dir, 'bin'), join(dir, 'conf')]);
  writeFileSync(join(dir, 'bin', 'luna-send'), lunaShim);
  writeFileSync(join(dir, 'bin', 'curl'), curlShim);
  chmodSync(join(dir, 'bin', 'luna-send'), 0o755);
  chmodSync(join(dir, 'bin', 'curl'), 0o755);
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('updater.sh', () => {
  it('installs a newer release after checking its checksum', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.12' });
    const r = run();
    expect(r.out).toContain('updating 0.0.3 -> 0.0.12');
    expect(r.out).toContain('installed 0.0.12');
    expect(r.code).toBe(0);
    expect(r.luna).toContain('/dev/install');
    expect(r.luna).not.toContain('/launch'); // launcher wasn't in front: don't interrupt
    expect(existsSync(join(dir, 'tmp'))).toBe(false);
  });

  it('parses compact JSON the same as pretty-printed', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.4', pretty: false });
    expect(run().out).toContain('installed 0.0.4');
  });

  it('does nothing when already up to date', () => {
    setup({ installed: '0.0.12', tag: 'v0.0.12' });
    const r = run();
    expect(r.out).toContain('up to date (0.0.12)');
    expect(r.luna).not.toContain('/dev/install');
  });

  it('compares versions numerically, not as text', () => {
    setup({ installed: '0.0.9', tag: 'v0.0.10' });
    expect(run().out).toContain('installed 0.0.10');
    setup({ installed: '0.1.0', tag: 'v0.0.99' });
    expect(run().out).toContain('up to date (0.1.0)');
  });

  it('refuses a download whose checksum does not match', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.4', badSum: true });
    const r = run();
    expect(r.out).toContain('checksum mismatch');
    expect(r.code).not.toBe(0);
    expect(r.luna).not.toContain('/dev/install');
  });

  it('installs the app when it is not installed yet', () => {
    setup({ tag: 'v0.0.4' });
    expect(run().out).toContain('updating none -> 0.0.4');
  });

  it('brings the launcher back to the front only if it was in front', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.4', foreground: APP_ID });
    expect(run().luna).toContain('/launch');
  });

  it('sends the GitHub token when one is configured', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.4' });
    writeFileSync(join(dir, 'conf', 'github-token'), 'ghp_test123\n');
    const r = run();
    expect(r.curl).toContain('header: Authorization: Bearer ghp_test123');
    expect(r.out).toContain('installed 0.0.4');
  });

  it('explains a failed release lookup', () => {
    setup({ installed: '0.0.3', tag: 'v0.0.4' });
    rmSync(join(dir, 'release.json'));
    const r = run();
    expect(r.code).not.toBe(0);
    expect(r.out).toContain('needs');
    expect(r.out).toContain('github-token');
  });
});
