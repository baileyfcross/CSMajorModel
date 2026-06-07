import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) return;

  const content = readFileSync(filePath, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) continue;

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) continue;

    const key = trimmed.slice(0, equalsIndex).trim();
    const rawValue = trimmed.slice(equalsIndex + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

parseEnvFile(resolve(process.cwd(), ".env"));

export const config = {
  port: Number(process.env.API_PORT || 8787),
  pandaScore: {
    apiKey: process.env.PANDASCORE_API_KEY || "",
    baseUrl: process.env.PANDASCORE_BASE_URL || "https://api.pandascore.co/csgo",
  },
  ggScore: {
    apiKey: process.env.GGSCORE_API_KEY || "",
    baseUrl: process.env.GGSCORE_BASE_URL || "https://ggscore.net/api/v2",
  },
  grid: {
    apiKey: process.env.GRID_API_KEY || "",
    baseUrl: process.env.GRID_BASE_URL || "",
    mode: process.env.GRID_MODE || "graphql",
    graphqlQuery: process.env.GRID_GRAPHQL_QUERY || "",
  },
  sourceWeights: {
    grid: Number(process.env.SOURCE_WEIGHT_GRID || 1),
    pandascore: Number(process.env.SOURCE_WEIGHT_PANDASCORE || 0.85),
    ggscore: Number(process.env.SOURCE_WEIGHT_GGSCORE || 0.75),
  },
};
