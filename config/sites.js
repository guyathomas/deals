const DEFAULTS = {
  timeout: 30000,
  // Whose tab the site shows under in the web UI: 'guy' or 'arsh'.
  owner: 'guy',
};

const OWNERS = ['guy', 'arsh'];

function defineSite(config) {
  if (config.owner && !OWNERS.includes(config.owner)) {
    throw new Error(`Unknown owner "${config.owner}" for site ${config.key}`);
  }
  return {
    ...DEFAULTS,
    ...config,
    waitFor: config.waitFor ?? config.selectors.product,
  };
}

const sites = [
  defineSite({
    key: 'banana-republic',
    name: 'Banana Republic',
    url: 'https://bananarepublic.gap.com/browse/men/mens-sale?cid=26219#pageId=0&size=20-1:127,869|77-1:968,1131|21-1:134,876|86-1:1220,1221,1231,1232|113-1:1531,1532|30-1:209|31-1:214&department=75',
    selectors: {
      product: '.plp_product-card',
      name: '.plp_product-card-name',
      originalPrice: '.fds__core-web-original-price',
      salePrice: '.fds__core-web-price-small',
      url: 'a[href*="/product"]',
      image: 'img',
    },
    waitFor: '.plp_product-card',
    timeout: 60000,
    // The grid lazy-loads ~30 tiles per scroll and sometimes stalls for a
    // couple of rounds mid-list, so wait longer before calling it done.
    pagination: { strategy: 'scroll', stableRounds: 4 },
  }),
  // Banana Republic Factory runs on the same Gap storefront as Banana Republic,
  // so the tile selectors match. Men's clearance, unfiltered by size.
  defineSite({
    key: 'banana-republic-factory',
    name: 'Banana Republic Factory',
    url: 'https://bananarepublicfactory.gapfactory.com/browse/men/clearance?cid=1045495',
    selectors: {
      product: '.plp_product-card',
      name: '.plp_product-card-name',
      originalPrice: '.fds__core-web-original-price',
      salePrice: '.fds__core-web-price-small',
      url: 'a[href*="/product"]',
      image: 'img',
    },
    waitFor: '.plp_product-card',
    timeout: 60000,
    pagination: { strategy: 'scroll', stableRounds: 4 },
  }),
  defineSite({
    key: 'abercrombie',
    name: 'Abercrombie & Fitch',
    url: 'https://www.abercrombie.com/shop/us/mens-clearance?categoryId=12204&facet=sizes%3A%28%22M%22+%2233%22+%22ONE+SIZE%22%29&facet=lengths%3A%28%22Regular%22+%2232%22%29&filtered=true&rows=90&sort=metricorderedunits&start=0',
    selectors: {
      product: '.product-grid__products [class*="productCard-module__productCard"]',
      name: '[data-testid="catalog-product-card-name"]',
      originalPrice: '.product-price-text[data-variant="original"]',
      salePrice: '.product-price-text[data-variant="discount"]',
      url: 'a[data-testid="catalog-product-card-image-link"]',
      image: '[data-testid="catalog-product-card-image"]',
    },
    // Wait for real tiles: the grid wrapper renders even when no tiles do.
    waitFor: '[data-testid="catalog-product-card"]',
    timeout: 45000,
    // Abercrombie renders its full size-filtered set (~90 products) on scroll;
    // the scroll driver loops until the tile count stabilises.
    pagination: { strategy: 'scroll' },
  }),
  // J.Crew's tiles are CSS-module components ("ProductTileRevamped"); the
  // hashed suffix changes per build, so match on the stable prefix. The sale
  // price is a single amount (nowPrice) or a "$39.99–$54.99" range
  // (selectColorPrice) — both carry the sale-price class, and the parser takes
  // the first number, the low end of a range.
  defineSite({
    key: 'jcrew',
    name: 'J.Crew',
    url: 'https://www.jcrew.com/sale/men?size=11%20MEDIUM%7C33%7C33%2F32%7C42%2FR%7CMEDIUM%7CONE%20SIZE',
    selectors: {
      product: 'li[class*="ProductTileRevamped__tile___"]',
      name: '[class*="ProductTileRevamped__tile-name___"]',
      originalPrice: '.strikethrough-price',
      salePrice: '[class*="ProductTilePrice__sale-price___"]',
      // Product paths are /p/… or /m/… depending on the item, so key on the
      // tile's own link class rather than the path.
      url: 'a[class*="ProductTileImage__tile-link___"]',
      image: 'img[class*="ProductTileImage__tile-image___"]',
    },
    timeout: 45000,
    // J.Crew serves 60 tiles/page with no infinite scroll; paginate via Npge
    // (1-indexed) until a page adds no new products.
    pagination: { strategy: 'query', param: 'Npge', start: 1, step: 1 },
  }),
  // Todd Snyder's grid is rendered by its search provider: size filters live in
  // the hash as one /filter.size=<value> segment per size (values URL-encoded),
  // and the grid pages 72 at a time behind a "View 72 more" button.
  defineSite({
    key: 'todd-snyder',
    name: 'Todd Snyder',
    url: 'https://www.toddsnyder.com/collections/sale#/filter.size=O%2FS/filter.size=M/filter.size=42/filter.size=42R/filter.size=11/filter.size=15.5/filter.size=UK%2010',
    selectors: {
      product: '.ts-plp-card',
      name: '.ts-plp-card__title-link',
      originalPrice: '.ts-plp-card__price-compare',
      salePrice: '.ts-plp-card__price-current',
      url: 'a.ts-plp-card__title-link',
      image: 'img.ts-plp-card__image--primary',
    },
    loadMore: '.ss-pagination__view-more',
  }),
  // Bonobos is a Shopify storefront: filters are ?filter_<Facet Name>=<value>
  // query params and the grid pages by ?page=N (up to 100 tiles each). The
  // space in a facet name must be %20 — the storefront re-encodes "+" to %2B
  // and then matches nothing.
  // Menswear-only, and pants vs. tops use separate size systems, so they're
  // two filtered entries.
  defineSite({
    key: 'bonobos-pants',
    name: 'Bonobos (Pants)',
    url: 'https://bonobos.com/collections/sale?filter_Pant%20Waist=33&filter_Pant%20Length=32',
    selectors: {
      product: '.product-card',
      name: '.product-card__title a',
      originalPrice: '.compare-at-price',
      salePrice: '.price.custom-price--highlight',
      url: 'a.product-card__link',
      image: 'img.product-card__image',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  defineSite({
    key: 'bonobos-tops',
    name: 'Bonobos (Tops)',
    url: 'https://bonobos.com/collections/sale-shirts?filter_Shirt%20Size=M',
    selectors: {
      product: '.product-card',
      name: '.product-card__title a',
      originalPrice: '.compare-at-price',
      salePrice: '.price.custom-price--highlight',
      url: 'a.product-card__link',
      image: 'img.product-card__image',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // Crate & Barrel and CB2 share one storefront platform, so they share selectors.
  // The /sale/ grid ships 100 tiles and reveals the rest behind "View More Products".
  // Prices are label-prefixed ("sugg. $460.00", "Special $289.95"); the parser takes
  // the first number, which is the low end for range-priced items.
  defineSite({
    key: 'crate-and-barrel',
    name: 'Crate & Barrel',
    url: 'https://www.crateandbarrel.com/sale/',
    selectors: {
      product: '.product-card',
      name: '.product-name-text',
      originalPrice: '.regPrice',
      salePrice: '.salePrice',
      url: 'a.product-card-link',
      image: 'img.product-card-main-image',
    },
    loadMore: '.view-all-products',
    waitFor: '.product-card',
    timeout: 60000,
  }),
  defineSite({
    key: 'cb2',
    name: 'CB2',
    url: 'https://www.cb2.com/sale/',
    selectors: {
      product: '.product-card',
      name: '.product-name-text',
      originalPrice: '.regPrice',
      salePrice: '.salePrice',
      url: 'a.product-card-link',
      image: 'img.product-card-main-image',
    },
    loadMore: '.view-all-products',
    waitFor: '.product-card',
    timeout: 60000,
  }),
  // West Elm lazy-loads the sale grid on scroll and caps it at 120 tiles. The tile
  // carries two `.sale-price` nodes — a div holding the "Limited Time Offer" label
  // and a span holding the amount — so the span is qualified explicitly.
  defineSite({
    key: 'west-elm',
    name: 'West Elm',
    // The bare /all-sale/ path serves a 60-tile grid; the left-nav entry point
    // (cm_type=lnav) serves the full 120-tile page.
    url: 'https://www.westelm.com/shop/sale/all-sale/?cm_type=lnav',
    selectors: {
      product: '.product-cell-container',
      name: '.product-name',
      originalPrice: '.suggested-price',
      salePrice: 'span.sale-price',
      url: 'a.product-image-link',
      image: 'img',
    },
    waitFor: '.product-cell-container',
    timeout: 60000,
    pagination: { strategy: 'scroll' },
  }),
  // Williams-Sonoma is the same Williams-Sonoma, Inc. platform as West Elm
  // above (identical .product-cell-container/.product-name markup), but its
  // tile ships a plain-text shortcut for each price — .ossa-reg-amount and
  // .ossa-sale-amount hold the full "$X.XX" string directly, no currency +
  // amount spans to reassemble. /shop/sale-special-offer/ is a category hub,
  // not a product grid; "All Clearance" underneath it (view-all-sale/) is
  // the flat listing. Product-page detail requires a browser that clears
  // this site's edge detection — see the stealth note atop src/scraper.js.
  defineSite({
    key: 'williams-sonoma',
    name: 'Williams-Sonoma',
    url: 'https://www.williams-sonoma.com/shop/sale-special-offer/view-all-sale/',
    selectors: {
      product: '.product-cell-container',
      name: '.product-name',
      originalPrice: '.ossa-reg-amount',
      salePrice: '.ossa-sale-amount',
      url: '.product-image-link',
      image: 'img',
    },
    waitFor: '.product-cell-container',
    timeout: 60000,
    pagination: { strategy: 'scroll' },
  }),
  // Pottery Barn: same platform and tile shape as Williams-Sonoma, but
  // without the .ossa-* shortcut — the sale/original amounts are each
  // buried in their own currency+amount span pair with no distinguishing
  // class of their own, so the selector reaches for the specific wrapper
  // (.sale-price / .suggested-price) rather than the tile-wide .amount,
  // which would otherwise match either price at random. Confirmed against
  // the live tile: a plain .amount selector cannot tell the two apart.
  defineSite({
    key: 'pottery-barn',
    name: 'Pottery Barn',
    url: 'https://www.potterybarn.com/shop/sale/exclusive-savings/',
    selectors: {
      product: '.product-cell-container',
      name: '.product-name',
      originalPrice: '.suggested-price .amount',
      salePrice: '.sale-price .amount',
      url: '.product-image-link',
      image: 'img',
    },
    waitFor: '.product-cell-container',
    timeout: 60000,
    pagination: { strategy: 'scroll' },
  }),
  // Sur La Table needs no browser evasion at all — a plain fetch to a
  // *product* page returns a complete schema.org ProductGroup with a real
  // per-variant price. This listing page still goes through Playwright like
  // every other site here, since the site config has no notion of a
  // fetch-only source; see src/stores in the standalone homewares-price-
  // watch tool for the fetch-based path, kept separate rather than grafted
  // onto this pipeline's browser-only shape.
  //
  // The tile carries the product id in its own testid
  // (product-tile-<id>), shared with two non-numeric testids
  // (product-tile-image-container, product-tile-quick-add-wrapper) that a
  // bare prefix match would also catch — excluded explicitly rather than
  // relying on DOM position, which shifts under a redesign. "Show More"
  // rewrites the URL to ?page=N rather than appending tiles in place —
  // confirmed live: clicking it in an already-open tab left the same
  // products on screen, and only navigating fresh to ?page=2 served new
  // ones — so this is query pagination, not scroll or a load-more button.
  defineSite({
    key: 'sur-la-table',
    name: 'Sur La Table',
    url: 'https://www.surlatable.com/sale/',
    selectors: {
      product:
        '[data-testid^="product-tile-"]:not([data-testid="product-tile-image-container"]):not([data-testid="product-tile-quick-add-wrapper"])',
      name: 'a',
      originalPrice: '[data-testid$="-sale-price-strikeout"]',
      salePrice: '[data-testid$="-sale-price"]',
      url: 'a',
      image: 'img',
    },
    waitFor: '[data-testid^="product-tile-"]',
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // Bed Bath & Beyond and Overstock both still "Access Denied" a Playwright
  // browser even with the stealth plugin wired in above — confirmed across
  // repeat runs, not a one-off. `manualOnly` marks that: `runScrape` skips
  // these without `-s`, and `deals scrape -s bed-bath-beyond` refuses with a
  // pointer to `deals import` instead of burning three retries against a
  // wall that will not move. Selectors are still recorded here — they are
  // exactly what the agent-assisted snippet in extension/ needs, extracted
  // from the real DOM, not reused from the automated sites on a guess.
  //
  // Its sale grid renders each tile's prices as one combined text node —
  // "SaleFrom $32.75" and, when a comparison price exists, "Comparison
  // Price $152.99" appended straight after with no separating markup — so
  // there is no clean CSS split the way there is for every automated site
  // here. `originalPrice`/`salePrice` are left off this config on purpose
  // rather than pointed at a selector that cannot actually isolate either
  // number; extension/bed-bath-beyond.js parses both out of the combined
  // text by hand instead.
  defineSite({
    key: 'bed-bath-beyond',
    name: 'Bed Bath & Beyond',
    url: 'https://www.bedbathandbeyond.com/On-Sale,/sale,/results.html',
    manualOnly: true,
    selectors: {
      product: '[class*="productTile_productTile__"]',
      name: '[class*="title_wrapper__"]',
      url: '[class*="productTile_link__"]',
      image: 'img',
    },
    priceText: '[class*="priceContainer"]',
  }),
  // Overstock's sale campaign is seasonally renamed (this is "Fall Overhaul
  // Sale" as of writing) — there is no evergreen /clearance or /outlet path
  // on the site today, so this URL will need updating when the campaign
  // does. Unlike Bed Bath & Beyond, its two prices ARE cleanly split by
  // testid (product-price-amount vs. ordinary-selling-price-amount-<id>),
  // so the standard selectors apply and extension/overstock.js can reuse
  // them directly rather than needing bespoke parsing.
  defineSite({
    key: 'overstock',
    name: 'Overstock',
    url: 'https://www.overstock.com/Fall-Overhaul-Sale,/link,/results.html',
    manualOnly: true,
    selectors: {
      product: '[data-testid="product-tile__polaroid"]',
      name: '[data-testid="product-tile__product-name"]',
      originalPrice: '[data-testid^="ordinary-selling-price-amount-"]',
      salePrice: '[data-testid="product-price-amount"]',
      url: 'a',
      image: 'img',
    },
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // Madewell is a Next.js storefront with CSS-module classes, so selectors match
  // the stable prefix before the per-build hash. A recommendations carousel
  // below the grid reuses the same tile markup (at full price), so the product
  // root is the grid's <li>. The grid pages 48 at a time via ?offset=N.
  // Sizes are one comma-separated r_size param; a size the grid doesn't
  // offer is ignored.
  defineSite({
    key: 'madewell',
    name: 'Madewell',
    url: 'https://www.madewell.com/sale/mens/?r_size=M%2C33%2C33%2F32%2C11%2COne%20Size',
    selectors: {
      product: 'li[class*="ProductsGrid_plpGridElement__"]',
      name: '[class*="ProductTile_productTileName__"]',
      originalPrice: '[class*="PriceTile_productTileListPrice__"]',
      salePrice: '[class*="PriceTile_productTileSalePrice__"]',
      url: 'a[class*="ProductTile_productTileImgLink__"]',
      image: 'img[class*="ProductTile_productTileImg__"]',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'offset', start: 0, step: 48 },
  }),
  // Industrie is an Australian menswear-only Shopify store, so its prices are
  // AUD. The grid is rendered client-side by Athos Commerce (Searchspring's
  // SNAP UI) into #athos-content; the store's own collection markup is empty.
  // Size filters live in the hash as /filter:ss_instock_sizes:<size> segments
  // (in-stock sizes only), and the grid pages ~27 at a time via ?page=N with
  // the hash kept. Bottoms come in even waists only, so 33 is covered by 32
  // and 34. Inline promo banners share the .ss__result class, hence --item.
  defineSite({
    key: 'industrie',
    name: 'Industrie',
    url: 'https://www.industrie.com.au/collections/sale#/filter:ss_instock_sizes:M/filter:ss_instock_sizes:32/filter:ss_instock_sizes:34',
    selectors: {
      product: 'article.ss__result--item',
      name: '.product-card__title',
      originalPrice: '.price-item--regular',
      salePrice: '.price-item--sale',
      url: 'a.product-card__title',
      image: 'img.ss__image',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // Rapha runs two sale listings (Black Friday and the past-season Archive),
  // combined into this one entry; both take the same gender/size filters and
  // page by ?page=N. Class names are hashed per build, so selectors are
  // structural: the price span follows the title link. Some tiles show only
  // the current price, with the discount in a "40% Off" badge.
  defineSite({
    key: 'rapha',
    name: 'Rapha',
    url: 'https://www.rapha.cc/us/en/shop/black-friday?gender=Unisex%2CMens&sizes=Large',
    extraUrls: [
      'https://www.rapha.cc/us/en/shop/archive?gender=Unisex%2CMens&sizes=Large',
    ],
    selectors: {
      product: '[data-track="product-card"]',
      name: 'h2',
      originalPrice: 'a + span > span:nth-child(2)',
      salePrice: 'a + span > span:first-child',
      discount: 'div:first-child > div:first-child > span',
      url: 'a[href*="/product/"]',
      image: 'img',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // ── Arsh ──────────────────────────────────────────────────────────────
  // Sizes: tops XS/S, bottoms 2–4, shoes 8.5–9. Where a store takes size
  // filters in the URL they're baked in below; where it doesn't (Zara), the
  // whole sale grid is tracked.
  //
  // Selectors checked against the live sites 2026-11-08 (see TODO.md).
  //
  // Abercrombie and J.Crew reuse the men's entries' platforms and selectors.
  // Unknown size values in an OR'd size facet are ignored by these sites, so
  // both spellings of the half shoe size are listed.
  defineSite({
    key: 'reformation',
    name: 'Reformation',
    owner: 'arsh',
    // Salesforce Commerce Cloud: refinements are prefn/prefv pairs, values
    // pipe-separated.
    url: 'https://www.thereformation.com/sale?prefn1=size&prefv1=XS%7CS%7C2%7C4%7C8.5%7C9',
    selectors: {
      product: '.product-tile',
      name: '.product-tile__name',
      originalPrice: '.price .strike-through .value',
      salePrice: '.price .sales .value',
      url: 'a',
      image: 'img',
    },
    timeout: 60000,
    pagination: { strategy: 'scroll' },
  }),
  defineSite({
    key: 'abercrombie-womens',
    name: 'Abercrombie & Fitch (Women)',
    owner: 'arsh',
    url: 'https://www.abercrombie.com/shop/us/womens-clearance?facet=sizes%3A%28%22XS%22+%22S%22+%222%22+%224%22+%228.5%22+%228+1%2F2%22+%229%22%29&filtered=true&rows=90&sort=metricorderedunits&start=0',
    selectors: {
      product: '.product-grid__products [class*="productCard-module__productCard"]',
      name: '[data-testid="catalog-product-card-name"]',
      originalPrice: '.product-price-text[data-variant="original"]',
      salePrice: '.product-price-text[data-variant="discount"]',
      url: 'a[data-testid="catalog-product-card-image-link"]',
      image: '[data-testid="catalog-product-card-image"]',
    },
    waitFor: '[data-testid="catalog-product-card"]',
    timeout: 45000,
    pagination: { strategy: 'scroll' },
  }),
  // Zara has no size filter in its listing URLs, so this tracks the whole
  // women's sale grid. The sale category is seasonal; when Zara isn't running
  // a sale this page redirects and scrapes 0 products.
  defineSite({
    key: 'zara',
    name: 'Zara',
    owner: 'arsh',
    url: 'https://www.zara.com/us/en/woman-special-prices-l1314.html',
    selectors: {
      // Zara renders image and info as separate siblings, and one grid block
      // can hold several products — so the info node is the product root and
      // tiles come through without an image.
      product: '.product-grid-product-info',
      name: '.product-grid-product-info__name',
      originalPrice: '.price__amount-old .money-amount__main',
      salePrice: '.price__amount--on-sale .money-amount__main',
      url: 'a.product-link',
      image: 'img',
    },
    timeout: 60000,
    pagination: { strategy: 'scroll' },
  }),
  defineSite({
    key: 'jcrew-womens',
    name: 'J.Crew (Women)',
    owner: 'arsh',
    url: 'https://www.jcrew.com/sale/women?size=X-SMALL%7CSMALL%7C2%7C4%7C8%201%2F2%20MEDIUM%7C8.5%20MEDIUM%7C9%20MEDIUM',
    selectors: {
      product: 'li[class*="ProductTileRevamped__tile___"]',
      name: '[class*="ProductTileRevamped__tile-name___"]',
      originalPrice: '.strikethrough-price',
      salePrice: '[class*="ProductTilePrice__sale-price___"]',
      url: 'a[class*="ProductTileImage__tile-link___"]',
      image: 'img[class*="ProductTileImage__tile-image___"]',
    },
    timeout: 45000,
    pagination: { strategy: 'query', param: 'Npge', start: 1, step: 1 },
  }),
  // Anthropologie (URBN platform) pages its sale grid with ?page=N.
  defineSite({
    key: 'anthropologie',
    name: 'Anthropologie',
    owner: 'arsh',
    url: 'https://www.anthropologie.com/sale-all?size=XS&size=S&size=2&size=4&size=8.5&size=9',
    selectors: {
      product: '.o-pwa-product-tile',
      name: '.o-pwa-product-tile__heading',
      originalPrice: '.c-pwa-product-price__original',
      salePrice: '.c-pwa-product-price__current',
      url: 'a',
      image: 'img',
    },
    timeout: 60000,
    pagination: { strategy: 'query', param: 'page', start: 1, step: 1 },
  }),
  // Aritzia's grid is data-testid driven; the size facet is `sizeRun`. It
  // sells almost no shoes, so only the clothing sizes are filtered.
  defineSite({
    key: 'aritzia',
    name: 'Aritzia',
    owner: 'arsh',
    url: 'https://www.aritzia.com/us/en/sale?sizeRun=XS%7CS%7C2%7C4',
    selectors: {
      product: '[data-testid^="plp-product-tile-"]',
      name: '[data-testid="plp-product-name"]',
      originalPrice: '[data-testid="plp-list-price-text"]',
      salePrice: '[data-testid="plp-sale-price-text"]',
      url: 'a[href*="/product/"]',
      image: 'img',
    },
    timeout: 60000,
    // A big sale runs past the default 40-round cap (24 tiles a round), and the
    // grid sometimes stalls for a few rounds mid-list.
    pagination: { strategy: 'scroll', stableRounds: 5, maxPages: 120 },
  }),
];

module.exports = { sites, OWNERS };
