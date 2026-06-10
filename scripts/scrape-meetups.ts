/**
 * Scrape the ACX "Meetups Everywhere" post into static data files.
 *
 *   npm run scrape
 *
 * Fetches the live post (falling back to the saved fixture if offline),
 * parses it, and writes data/meetups.json + data/regions.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseMeetups, buildRegionTree } from "../lib/parse-meetups";

const SOURCE_URL =
  "https://www.astralcodexten.com/p/meetups-everywhere-spring-2026-times";
const FIXTURE = join(__dirname, "__fixtures__/meetups.html");
const DATA_DIR = join(__dirname, "../data");

async function getHtml(): Promise<string> {
  try {
    const res = await fetch(SOURCE_URL, {
      headers: { "user-agent": "Mozilla/5.0 (acx-meetups scraper)" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    writeFileSync(FIXTURE, html); // refresh the fixture
    console.log(`Fetched live post (${html.length} bytes).`);
    return html;
  } catch (err) {
    console.warn(`Live fetch failed (${err}); using saved fixture.`);
    return readFileSync(FIXTURE, "utf-8");
  }
}

async function main() {
  const html = await getHtml();
  const meetups = parseMeetups(html);
  const tree = buildRegionTree(meetups);

  writeFileSync(
    join(DATA_DIR, "meetups.json"),
    JSON.stringify(meetups, null, 0) + "\n",
  );
  writeFileSync(
    join(DATA_DIR, "regions.json"),
    JSON.stringify(tree, null, 0) + "\n",
  );

  const countries = tree.reduce((s, r) => s + r.countries.length, 0);
  console.log(
    `Wrote ${meetups.length} meetups across ${tree.length} regions / ${countries} countries.`,
  );
  for (const r of tree) console.log(`  ${r.name}: ${r.count}`);
}

main();
