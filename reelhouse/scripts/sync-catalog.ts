/**
 * Import the content manifests (content/*.json) into the database.
 *   npm run catalog:sync               import when the manifests changed
 *   npm run catalog:sync -- --force    re-import everything
 *   npm run catalog:sync -- --popularity  also refresh Internet Archive view counts
 * A running server picks the change up after POST /api/admin/sync (or a restart).
 */
import { refreshPopularity, syncCatalog } from "../src/server/catalog/sync";

async function main() {
  const args = new Set(process.argv.slice(2));
  const { changed, count } = syncCatalog({ force: args.has("--force") });
  console.log(changed ? `Imported ${count} titles.` : `Catalogue already up to date (${count} titles).`);
  if (args.has("--popularity")) console.log(`Updated popularity for ${await refreshPopularity()} titles.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
