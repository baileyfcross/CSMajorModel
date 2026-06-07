const healthUrl = "http://127.0.0.1:8787/api/health";

try {
  const response = await fetch(healthUrl);
  const body = await response.text();

  if (!response.ok) {
    console.error(`API health check failed: ${response.status} ${response.statusText}`);
    console.error(body);
    process.exit(1);
  }

  console.log(body);
} catch (error) {
  console.error(`Could not reach ${healthUrl}. Start the backend with npm run api or restart everything with npm run dev.`);
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
