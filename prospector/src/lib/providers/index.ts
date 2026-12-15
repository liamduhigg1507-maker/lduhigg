import "server-only";
import { demoProvider } from "./demo";
import { apolloProvider } from "./apollo";
import type { DataProvider } from "./types";

const csvProvider: DataProvider = {
  id: "csv", name: "CSV upload", description: "Import your own contacts from a CSV file. Imported records are marked unverified.",
  capabilities: ["import"], quality: "UNVERIFIED", isConfigured: () => true, setupHint: "Settings → Import CSV.",
};
const manualProvider: DataProvider = {
  id: "manual", name: "Manual entry", description: "Add contacts by hand. Marked unverified.",
  capabilities: ["import"], quality: "UNVERIFIED", isConfigured: () => true, setupHint: "Settings → Add contact.",
};
export const PROVIDERS: DataProvider[] = [demoProvider, apolloProvider, csvProvider, manualProvider];
export const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);
/** The enrichment provider used by default: a configured real provider wins over demo. */
export const defaultEnricher = () => (apolloProvider.isConfigured() ? apolloProvider : demoProvider);
export const providerStatus = () => PROVIDERS.map((p) => ({ id: p.id, name: p.name, description: p.description, capabilities: p.capabilities, quality: p.quality, configured: p.isConfigured(), setupHint: p.setupHint }));
