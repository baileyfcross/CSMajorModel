import { fetchJson } from "../http.mjs";
import { normalizePandaScoreMatch } from "../normalizers.mjs";
import { createProviderStatus } from "../types.mjs";

function normalizeRows(rows) {
  const matches = [];
  let skippedRows = 0;

  for (const row of rows) {
    try {
      matches.push(normalizePandaScoreMatch(row));
    } catch {
      skippedRows += 1;
    }
  }

  return { matches, skippedRows };
}

export async function fetchPandaScoreMatches(config, searchParams) {
  if (!config.apiKey) {
    return {
      source: "pandascore",
      status: createProviderStatus("pandascore", false, "skipped", "Missing PANDASCORE_API_KEY."),
      matches: [],
    };
  }

  const eventQuery = searchParams.get("event") || "";
  const perPage = searchParams.get("per_page") || "50";
  const endpoints = ["/matches/running", "/matches/upcoming"];
  const matches = [];
  let skippedRows = 0;

  for (const endpoint of endpoints) {
    const url = new URL(`${config.baseUrl}${endpoint}`);
    url.searchParams.set("per_page", perPage);

    if (eventQuery) {
      url.searchParams.set("search[name]", eventQuery);
    }

    const data = await fetchJson(url, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
    });

    const rows = Array.isArray(data) ? data : data?.data ?? [];
    const normalized = normalizeRows(rows);
    matches.push(...normalized.matches);
    skippedRows += normalized.skippedRows;
  }

  return {
    source: "pandascore",
    status: createProviderStatus(
      "pandascore",
      true,
      "ok",
      `Fetched ${matches.length} matches${skippedRows ? `; skipped ${skippedRows} malformed rows` : ""}.`,
    ),
    matches,
  };
}
