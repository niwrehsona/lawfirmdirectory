/**
 * scripts/fetch-firms.js
 *
 * Fetches businesses from your JSON API and writes one .md file per firm
 * into src/content/firms/.
 *
 * Usage:
 *   FIRMS_API_URL=https://your-api.com/businesses.json node scripts/fetch-firms.js
 *
 * Or with a local JSON file for development:
 *   FIRMS_API_URL=./data/businesses.json node scripts/fetch-firms.js
 *
 * Run automatically before build via package.json:
 *   "build": "npm run fetch-data && astro build"
 */

import fs   from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR   = path.resolve(__dirname, '../src/content/firms');

// ─── Config ────────────────────────────────────────────────────────
const API_URL = process.env.FIRMS_API_URL;

if (!API_URL) {
  console.error('❌  FIRMS_API_URL env variable is not set.');
  console.error('    Set it to your API endpoint or a local JSON file path.');
  process.exit(1);
}

// ─── Helpers ───────────────────────────────────────────────────────

/** Convert any value to a YAML-safe inline string */
function yamlValue(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'boolean')  return String(val);
  if (typeof val === 'number')   return String(val);
  if (typeof val === 'string') {
    // Quote strings that contain special YAML chars
    if (/[:#\[\]{}&*!|>'"%@`]/.test(val) || val.includes('\n') || val.trim() !== val) {
      return JSON.stringify(val);
    }
    return val;
  }
  return JSON.stringify(val);
}

/** Serialize an office_hours object to YAML block */
function serializeOfficeHours(hours) {
  const days = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
  return days.map((d) => `  ${d}: ${yamlValue(hours?.[d] ?? null)}`).join('\n');
}

/** Serialize a string array to YAML block list */
function serializeArray(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '  []';
  return arr.map((item) => `  - ${yamlValue(item)}`).join('\n');
}

/** Build the full frontmatter + body string for one firm */
function buildMarkdown(firm) {
  const frontmatter = [
    `id: ${yamlValue(firm.id)}`,
    `name: ${yamlValue(firm.name)}`,
    // `slug: ${yamlValue(firm.slug)}`,
    `logo: ${yamlValue(firm.logo ?? null)}`,
    `description: ${yamlValue(firm.description ?? '')}`,
    ``,
    `phone: ${yamlValue(firm.phone)}`,
    `email: ${yamlValue(firm.email)}`,
    `website: ${yamlValue(firm.website)}`,
    ``,
    `address:`,
    `  street: ${yamlValue(firm.address.street)}`,
    `  city: ${yamlValue(firm.address.city)}`,
    `  state: ${yamlValue(firm.address.state)}`,
    `  postal: ${yamlValue(String(firm.address.postal))}`,
    `  country: ${yamlValue(firm.address.country ?? 'US')}`,
    ``,
    `embed: ${yamlValue(firm.embed ?? null)}`,
    `direction: ${yamlValue(firm.direction ?? null)}`,
    ``,
    `office_hours:`,
    serializeOfficeHours(firm.office_hours),
    ``,
    `practice_areas:`,
    serializeArray(firm.practice_areas),
    ``,
    `isFeatured: ${firm.isFeatured ?? false}`,
    `isPremium: ${firm.isPremium ?? false}`,
    ``,
    `createdAt: ${yamlValue(firm.createdAt ?? new Date().toISOString())}`,
    `updatedAt: ${yamlValue(firm.updatedAt ?? new Date().toISOString())}`,
  ].join('\n');

  const body = firm.description
    ? `\n${firm.description}\n`
    : '\n';

  return `---\n${frontmatter}\n---\n${body}`;
}

// ─── Fetch ─────────────────────────────────────────────────────────
async function fetchFirms() {
  // Support local file paths for development
  if (API_URL.startsWith('./') || API_URL.startsWith('/')) {
    const raw  = await fs.readFile(path.resolve(__dirname, '..', API_URL), 'utf-8');
    return JSON.parse(raw);
  }

  const res = await fetch(API_URL, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`API responded with ${res.status}: ${res.statusText}`);
  }

  return res.json();
}

// ─── Main ──────────────────────────────────────────────────────────
async function main() {
  console.log(`\n📡  Fetching firms from: ${API_URL}`);

  let firms;
  try {
    firms = await fetchFirms();
  } catch (err) {
    console.error('❌  Failed to fetch firms:', err.message);
    process.exit(1);
  }

  if (!Array.isArray(firms)) {
    // Support { data: [...] } envelope format
    firms = firms.data ?? firms.firms ?? firms.results ?? [];
  }

  console.log(`✅  Fetched ${firms.length} firms`);

  // Ensure output directory exists
  await fs.mkdir(OUT_DIR, { recursive: true });

  // Wipe existing .md files so removed firms don't linger
  const existing = await fs.readdir(OUT_DIR);
  const mdFiles  = existing.filter((f) => f.endsWith('.md'));
  for (const file of mdFiles) {
    await fs.unlink(path.join(OUT_DIR, file));
  }
  console.log(`🗑   Cleared ${mdFiles.length} existing .md files`);

  // Write new .md files
  let written  = 0;
  let skipped  = 0;

  for (const firm of firms) {
    if (!firm.slug || !firm.name) {
      console.warn(`⚠️   Skipping firm missing slug/name:`, firm.id ?? '(no id)');
      skipped++;
      continue;
    }

    const filename = `${firm.slug}.md`;
    const filepath = path.join(OUT_DIR, filename);
    const content  = buildMarkdown(firm);

    await fs.writeFile(filepath, content, 'utf-8');
    written++;
  }

  console.log(`\n✨  Done!`);
  console.log(`    Written : ${written} files`);
  if (skipped > 0) console.log(`    Skipped : ${skipped} firms (missing slug or name)`);
  console.log(`    Output  : ${OUT_DIR}\n`);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
