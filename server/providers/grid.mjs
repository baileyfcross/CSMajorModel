import { fetchJson } from "../http.mjs";
import { normalizeGridMatch } from "../normalizers.mjs";
import { createProviderStatus } from "../types.mjs";

const defaultGridQuery = `
query LiveAndUpcomingCsMatches {
  matches {
    id
    name
    status
    startTime
    format
    competitors {
      id
      name
    }
    tournament {
      name
    }
  }
}
`;

function extractGridRows(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data?.matches)) return data.data.matches;
  if (Array.isArray(data?.data?.series)) return data.data.series;
  if (Array.isArray(data?.matches)) return data.matches;
  if (Array.isArray(data?.series)) return data.series;

  return [];
}

export async function fetchGridMatches(config) {
  if (!config.apiKey || !config.baseUrl) {
    return {
      source: "grid",
      status: createProviderStatus("grid", false, "skipped", "Missing GRID_API_KEY or GRID_BASE_URL."),
      matches: [],
    };
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };

  const data =
    config.mode === "rest"
      ? await fetchJson(config.baseUrl, { headers })
      : await fetchJson(config.baseUrl, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ query: config.graphqlQuery || defaultGridQuery }),
        });

  const rows = extractGridRows(data);
  const matches = [];
  let skippedRows = 0;

  for (const row of rows) {
    try {
      matches.push(normalizeGridMatch(row));
    } catch {
      skippedRows += 1;
    }
  }

  return {
    source: "grid",
    status: createProviderStatus(
      "grid",
      true,
      "ok",
      `Fetched ${matches.length} matches${skippedRows ? `; skipped ${skippedRows} malformed rows` : ""}.`,
    ),
    matches,
  };
}
