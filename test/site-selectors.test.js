const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { sites } = require('../config/sites');
const { normalizeProducts } = require('../src/parser');

// Mirrors extractProducts' in-page loop over a saved tile fixture, so a
// site's configured selectors are checked against its real markup without
// a browser. Fixtures are two tiles trimmed from the live listing page.
function extractFromFixture(fixture, siteKey) {
  const site = sites.find((s) => s.key === siteKey);
  const $ = cheerio.load(fs.readFileSync(path.join(__dirname, 'fixtures', fixture), 'utf8'));
  const { selectors } = site;
  const text = (el, sel) => el.find(sel).first().text().trim() || null;

  const raw = $(selectors.product).toArray().map((node) => {
    const el = $(node);
    const img = el.find(selectors.image).first();
    return {
      name: text(el, selectors.name),
      url: el.find(selectors.url).first().attr('href') || null,
      imageUrl: img.attr('src') || img.attr('data-src') || null,
      originalPriceText: text(el, selectors.originalPrice),
      salePriceText: text(el, selectors.salePrice),
      discountText: selectors.discount ? text(el, selectors.discount) : null,
    };
  });
  return normalizeProducts(raw, site.url);
}

const prices = (products) => products.map((p) => [p.name, p.originalPrice, p.salePrice]);

describe('site selectors against live-markup fixtures', () => {
  it('jcrew: revamped tile, single and range sale prices', () => {
    const products = extractFromFixture('jcrew.html', 'jcrew');
    assert.deepStrictEqual(prices(products), [
      ['Short-sleeve cotton waffle-knit johnny-collar sweater-polo', 98, 39.99],
      ['Textured jacquard dress socks', 24.5, 21.99],
    ]);
    assert.match(products[0].url, /^https:\/\/www\.jcrew\.com\/p\/mens\//);
    assert.match(products[0].imageUrl, /^https:\/\/www\.jcrew\.com\/s7-img-facade\//);
  });

  it('todd-snyder: ts-plp-card tile', () => {
    const products = extractFromFixture('todd-snyder.html', 'todd-snyder');
    assert.deepStrictEqual(prices(products), [
      ['Sueded Tencel Hollywood Shirt', 248, 124],
      ['Brushed Poplin Camp Collar Shirt', 158, 74],
    ]);
    assert.strictEqual(
      products[0].url,
      'https://www.toddsnyder.com/collections/sale/products/sueded-tencel-hollywood-shirttaupe',
    );
    assert.match(products[0].imageUrl, /^https:\/\/cdn\.shopify\.com\//);
  });

  for (const key of ['bonobos-pants', 'bonobos-tops']) {
    it(`${key}: shopify product-card tile`, () => {
      const products = extractFromFixture('bonobos.html', key);
      assert.deepStrictEqual(prices(products), [
        ['Gramercy Jean', 139, 79],
        ['The Boulevard Bomber', 189, 99],
      ]);
      assert.strictEqual(
        products[0].url,
        'https://bonobos.com/products/gramercy-premium-jean-roebling-wash-0?color=roebling-wash',
      );
      assert.match(products[0].imageUrl, /^https:\/\/cdn\.shopify\.com\//);
    });
  }

  it('madewell: grid tiles only, not the recommendations carousel', () => {
    const products = extractFromFixture('madewell.html', 'madewell');
    assert.deepStrictEqual(prices(products), [
      ['The McCarren Field Hoodie', 118, 89.99],
      ['Crewneck Sweater in Textured Cotton', 118, 39.99],
    ]);
    assert.strictEqual(
      products[0].url,
      'https://www.madewell.com/p/mens/clothing/hoodies-sweatshirts/the-mccarren-field-hoodie/OB029/',
    );
    assert.strictEqual(products[0].imageUrl, 'https://www.madewell.com/images/OB029_GR0578_m');
  });

  it('industrie: product tiles only, not inline promo banners', () => {
    const products = extractFromFixture('industrie.html', 'industrie');
    assert.deepStrictEqual(prices(products), [
      ['The Vincenzo Short Sleeve Shirt', 69.95, 48.95],
      ['The Del Sur Tee', 34.95, null],
    ]);
    assert.strictEqual(
      products[0].url,
      'https://www.industrie.com.au/collections/sale/products/mls42380ss-taupe-aqua',
    );
    assert.match(products[0].imageUrl, /^https:\/\/cdn\.shopify\.com\/.*MLS42380SS-TAUPEAQUA-01/);
  });

  it('rapha: strike price tiles and badge-only tiles', () => {
    const products = extractFromFixture('rapha.html', 'rapha');
    assert.deepStrictEqual(
      products.map((p) => [p.name, p.originalPrice, p.salePrice, p.discountPct]),
      [
        ["Men's Core Jersey", 110, 82, 25],
        ["Men's Pro Team Training Jersey III", null, 105, 40],
      ],
    );
    assert.strictEqual(
      products[0].url,
      'https://www.rapha.cc/us/en/product/mens-core-jersey/COR05XXFEW',
    );
    assert.match(products[0].imageUrl, /^https:\/\/media\.rapha\.cc\//);
  });

  it('rapha: covers both sale listings, filtered to men and size L', () => {
    const { url, extraUrls } = sites.find((s) => s.key === 'rapha');
    const listings = [url, ...extraUrls].map((u) => new URL(u));
    assert.deepStrictEqual(
      listings.map((u) => u.pathname),
      ['/us/en/shop/black-friday', '/us/en/shop/archive'],
    );
    for (const u of listings) {
      assert.strictEqual(u.searchParams.get('sizes'), 'Large');
      assert.strictEqual(u.searchParams.get('gender'), 'Unisex,Mens');
    }
  });
});
