export const matchStatuses = ["running", "upcoming", "completed", "unknown"];

export function createProviderStatus(source, configured, status, message, fetchedAt = new Date().toISOString()) {
  return { source, configured, status, message, fetchedAt };
}
