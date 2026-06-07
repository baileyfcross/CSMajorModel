import type { LiveDataResponse } from "../types/liveData";

function normalizeLiveDataResponse(value: LiveDataResponse): LiveDataResponse {
  return {
    fetchedAt: value.fetchedAt ?? new Date().toISOString(),
    sourceWeights: value.sourceWeights ?? { grid: 1, pandascore: 0.85, ggscore: 0.75 },
    providerStatus: Array.isArray(value.providerStatus) ? value.providerStatus : [],
    events: Array.isArray(value.events) ? value.events : [],
    stages: Array.isArray(value.stages) ? value.stages : [],
    matches: Array.isArray(value.matches) ? value.matches : [],
  };
}

export async function fetchLiveData(eventQuery: string): Promise<LiveDataResponse> {
  const url = new URL("/api/live-data", window.location.origin);

  if (eventQuery.trim()) {
    url.searchParams.set("event", eventQuery.trim());
  }

  let response: Response;

  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(
      `Could not reach the backend API. Make sure npm run api is running on http://127.0.0.1:8787. ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;

    try {
      const body = await response.json();
      message = body.error || JSON.stringify(body);
    } catch {
      const text = await response.text();

      if (text) {
        message = text.slice(0, 300);
      }
    }

    if (response.status === 500 && message.includes("ECONNREFUSED")) {
      throw new Error("The frontend is running, but the backend API is not. Restart with npm run dev, or run npm run api in a second terminal.");
    }

    throw new Error(`Live data request failed: ${message}`);
  }

  return normalizeLiveDataResponse((await response.json()) as LiveDataResponse);
}
