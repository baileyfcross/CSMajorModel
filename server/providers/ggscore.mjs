import { fetchJson } from "../http.mjs";
import { normalizeGgScoreMatch } from "../normalizers.mjs";
import { createProviderStatus } from "../types.mjs";

function normalizeRows(rows) {
  const matches = [];
  let skippedRows = 0;

  for (const row of rows) {
    try {
      matches.push(normalizeGgScoreMatch(row));
    } catch {
      skippedRows += 1;
    }
  }

  return { matches, skippedRows };
}

export async function fetchGgScoreMatches(config, searchParams) {
  if (!config.apiKey) {
    return {
      source: "ggscore",
      status: createProviderStatus("ggscore", false, "skipped", "Missing GGSCORE_API_KEY."),
      matches: [],
    };
  }

  const eventQuery = searchParams.get("event") || "";
  const limit = searchParams.get("limit") || "50";
  const endpoints = ["/upcoming_matches", "/matches"];
  const matches = [];
  let skippedRows = 0;

  for (const endpoint of endpoints) {
    const url = new URL(`${config.baseUrl}${endpoint}`);
    url.searchParams.set("limit", limit);

    if (eventQuery) {
      url.searchParams.set("search", eventQuery);
    }

    const data = await fetchJson(url, {
      headers: {
        Accept: "application/json",
        "X-API-Key": config.apiKey,
      },
    });

    const rows = Array.isArray(data) ? data : data?.data ?? data?.matches ?? [];
    const normalized = normalizeRows(rows);
    matches.push(...normalized.matches);
    skippedRows += normalized.skippedRows;
  }

  return {
    source: "ggscore",
    status: createProviderStatus(
      "ggscore",
      true,
      "ok",
      `Fetched ${matches.length} matches${skippedRows ? `; skipped ${skippedRows} malformed rows` : ""}.`,
    ),
    matches,
  };
}
