function validateParams(params) {
  if (typeof params !== 'string') return 'params must be a string';
  if (!params.startsWith('?') && !params.startsWith('#')) return 'params must start with ? or #';
  if (params.includes('://') || params.includes('//')) return 'params must not contain protocol or double slashes';
  return null;
}

function buildEffectiveUrl(baseUrl, customParams) {
  const parsed = new URL(baseUrl);
  if (customParams) {
    if (customParams.startsWith('#')) {
      parsed.hash = customParams;
    } else {
      const customSearch = new URLSearchParams(customParams.slice(1));
      for (const [key, value] of customSearch) {
        parsed.searchParams.set(key, value);
      }
    }
  }
  return parsed.toString();
}

// A site's custom params apply to all of its listing URLs, not just the main one.
function applyCustomParams(site, customParams) {
  if (!customParams) return site;
  const apply = (url) => buildEffectiveUrl(url, customParams);
  return { ...site, url: apply(site.url), extraUrls: (site.extraUrls || []).map(apply) };
}

function extractDefaultParams(url) {
  const parsed = new URL(url);
  if (parsed.hash) return parsed.hash;
  return parsed.search || '';
}

module.exports = {
  validateParams,
  buildEffectiveUrl,
  applyCustomParams,
  extractDefaultParams,
};
