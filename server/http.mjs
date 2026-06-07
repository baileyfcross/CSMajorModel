function safeJsonStringify(body) {
  return JSON.stringify(
    body,
    (_key, value) => {
      if (typeof value === "bigint") return value.toString();
      if (value instanceof Error) return value.message;

      return value;
    },
    2,
  );
}

export function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(safeJsonStringify(body));
}

export function sendOptions(response) {
  response.writeHead(204, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end();
}

export async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message = typeof data === "string" ? data : safeJsonStringify(data);
    throw new Error(`${response.status} ${response.statusText}: ${message.slice(0, 300)}`);
  }

  return data;
}
