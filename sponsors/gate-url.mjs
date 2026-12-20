export function gateUrl(analysisId) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  if (typeof analysisId !== 'string' || !uuidRegex.test(analysisId)) {
    throw new Error('Invalid analysis ID');
  }

  const url = new URL('https://sonarcloud.io/api/qualitygates/project_status');
  url.searchParams.set('analysisId', analysisId);
  return url.href;
}