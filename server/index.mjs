import { createServer } from "node:http";
import { config } from "./config.mjs";
import { buildConsensus, buildEvents, buildStages } from "./consensus.mjs";
import { sendJson, sendOptions } from "./http.mjs";
import { fetchGgScoreMatches } from "./providers/ggscore.mjs";
import { fetchGridMatches } from "./providers/grid.mjs";
import { fetchPandaScoreMatches } from "./providers/pandascore.mjs";
import { createProviderStatus } from "./types.mjs";

async function safeProviderCall(source, providerCall) {
  try {
    return await providerCall();
  } catch (error) {
    return {
      source,
      status: createProviderStatus(source, true, "error", error instanceof Error ? error.message : String(error)),
      matches: [],
    };
  }
}

async function handleLiveData(requestUrl) {
  const providerResults = await Promise.all([
    safeProviderCall("grid", () => fetchGridMatches(config.grid, requestUrl.searchParams)),
    safeProviderCall("pandascore", () => fetchPandaScoreMatches(config.pandaScore, requestUrl.searchParams)),
    safeProviderCall("ggscore", () => fetchGgScoreMatches(config.ggScore, requestUrl.searchParams)),
  ]);

  const consensusMatches = buildConsensus(providerResults, config.sourceWeights);

  return {
    fetchedAt: new Date().toISOString(),
    sourceWeights: config.sourceWeights,
    providerStatus: providerResults.map((result) => result.status),
    events: buildEvents(consensusMatches),
    stages: buildStages(consensusMatches),
    matches: consensusMatches,
  };
}

const server = createServer(async (request, response) => {
  if (!request.url) {
    sendJson(response, 404, { error: "Missing URL." });
    return;
  }

  if (request.method === "OPTIONS") {
    sendOptions(response);
    return;
  }

  const requestUrl = new URL(request.url, `http://${request.headers.host}`);

  try {
    if (request.method === "GET" && requestUrl.pathname === "/api/health") {
      sendJson(response, 200, {
        status: "ok",
        configuredSources: {
          grid: Boolean(config.grid.apiKey && config.grid.baseUrl),
          pandascore: Boolean(config.pandaScore.apiKey),
          ggscore: Boolean(config.ggScore.apiKey),
        },
      });
      return;
    }

    if (request.method === "GET" && requestUrl.pathname === "/api/live-data") {
      sendJson(response, 200, await handleLiveData(requestUrl));
      return;
    }

    sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) });
  }
});

server.listen(config.port, () => {
  console.log(`CS2 data API listening on http://127.0.0.1:${config.port}`);
});
