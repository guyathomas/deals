const { describe, it } = require('node:test');
const assert = require('node:assert');
const { applyCustomParams } = require('../src/url-utils');

describe('applyCustomParams', () => {
  const site = {
    key: 'x',
    url: 'https://example.com/sale?size=L',
    extraUrls: ['https://example.com/archive?size=L'],
  };

  it('overrides params on every listing url', () => {
    const effective = applyCustomParams(site, '?size=M');
    assert.strictEqual(effective.url, 'https://example.com/sale?size=M');
    assert.deepStrictEqual(effective.extraUrls, ['https://example.com/archive?size=M']);
  });

  it('returns the site untouched without custom params', () => {
    assert.strictEqual(applyCustomParams(site, null), site);
  });

  it('works for a site with a single listing', () => {
    const effective = applyCustomParams({ url: site.url }, '?size=M');
    assert.strictEqual(effective.url, 'https://example.com/sale?size=M');
    assert.deepStrictEqual(effective.extraUrls, []);
  });
});
