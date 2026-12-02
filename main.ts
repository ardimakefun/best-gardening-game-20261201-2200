// Cloverstone Garden — make.fun entry point (Node 22, standard library only).
// Copies static game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output in the grader)
// and generates dossier.json via the unchanged vendored makefun-game.ts helper.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const outShots = join(outputDir, 'screenshots');
mkdirSync(outShots, { recursive: true });
const srcShots = join(repoRoot, 'screenshots');
if (existsSync(srcShots)) {
  cpSync(srcShots, outShots, { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, GATE_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(formatRefusals(outputDir, 'game', GATE_CAPS, error));
  process.exitCode = 1;
}

function formatRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  const issues = inspectOutputRefusals(dir, root, caps);
  if (issues.length === 0) return `main.ts: dossier generation failed: ${err.message}`;
  return [
    `main.ts: buildDossier rejected entry (${issues.length} issue${issues.length === 1 ? '' : 's'}):`,
    ...issues.map((line) => `  - ${line}`),
    `First refusal: ${err.message}`,
  ].join('\n');
}

function inspectOutputRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');
  const treeDir = join(dir, root);

  let rootIsDir = false;
  try {
    rootIsDir = lstatSync(treeDir).isDirectory();
  } catch {
    rootIsDir = false;
  }
  if (!rootIsDir) {
    problems.push(`${root}/ directory is missing`);
  } else {
    const stack = [''];
    const files: { path: string; bytes: number }[] = [];
    let count = 0;
    let indexHtml: { path: string; bytes: number } | undefined;

    while (stack.length > 0) {
      const rel = stack.pop()!;
      const full = rel === '' ? treeDir : join(treeDir, rel);
      for (const entry of readdirSync(full, { withFileTypes: true })) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(relPath);
        const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
        if (pathBytes > maxPathBytes) {
          problems.push(`${root}/${relPath} exceeds ${fmt(maxPathBytes)} UTF-8 bytes`);
        }
        count += 1;
        const st = lstatSync(join(treeDir, relPath));
        if (st.isDirectory()) {
          stack.push(relPath);
        } else if (st.isFile()) {
          const item = { path: relPath, bytes: st.size };
          files.push(item);
          if (relPath === 'index.html') indexHtml = item;
        } else {
          problems.push(`${root}/${relPath} must be a regular file or directory`);
        }
      }
    }

    if (caps.game_max_files !== undefined && count > caps.game_max_files) {
      problems.push(`${root}/ has ${fmt(count)} entries (max ${fmt(caps.game_max_files)})`);
    }
    const totalBytes = files.reduce((acc, f) => acc + f.bytes, 0);
    if (caps.game_max_bytes !== undefined && totalBytes > caps.game_max_bytes) {
      problems.push(`${root}/ totals ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
    if (!indexHtml) {
      problems.push(`${root}/index.html is missing`);
    } else if (indexHtml.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`${root}/index.html is ${fmt(indexHtml.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ directory is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ has no image files');
    if (shots.length > maxShots) problems.push(`screenshots/ has ${shots.length} images (max ${maxShots})`);
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const header = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isJpg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!header.equals(pngSig) && !isJpg) {
        problems.push(`screenshots/${name} is not a valid PNG or JPEG`);
      }
    }
  }
  return problems;
}
