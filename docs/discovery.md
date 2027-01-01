# Project discoverability

This is an automatically updated GitHub repository showcase, not a ranking service. Use clear, searchable terms and claim only features that actually work.

## Suggested GitHub About

- **Description:** Automatically discover and showcase every public GitHub repository with a searchable, responsive catalog and an agent-friendly Markdown API on Cloudflare Workers.
- **Website:** https://lovedolove.qzz.io/
- **Topics:** `open-source`, `github`, `github-api`, `developer-portfolio`, `portfolio`, `repository-showcase`, `repository-discovery`, `cloudflare-workers`, `static-site`, `javascript`, `markdown`, `github-actions`, `coding-agents`, `accessibility`, `responsive-design`.

## Trendshift

[Trendshift](https://trendshift.io/) tracks trending public GitHub repositories and offers a **Submit repository** entry on its homepage. If the project is not listed, the maintainer can choose whether to submit:

`https://github.com/LoveDoLove/open-source-projects`

If a repository page and official embed badge are available after submission, verify that they identify this repository before adding the badge to README. Do not invent a Trendshift repository ID, ranking, stars, or badge. Search engine indexing and leaderboard placement cannot be guaranteed.
 
## Ongoing quality

Keep the English default README, Chinese translation, live domain, screenshot, metadata, license and tests consistent. Prefer actual usage examples over inflated claims about speed, token savings or popularity.


## Search engine visibility

The canonical homepage is the repository catalog. The Worker renders the current deployed snapshot into HTML for every visitor and crawler before JavaScript runs; all public repository links and descriptions are present in the first response. The browser hydrates the same snapshot, so the initial view does not depend on a second request to the JSON endpoint. Filtering, topic selection, sorting and Show more remain available.

- Canonical: [https://lovedolove.qzz.io/](https://lovedolove.qzz.io/). Legacy `/index.html` redirects to the root, preserving query parameters. Filter URLs remain shareable but carry `X-Robots-Tag: noindex, follow`; the raw JSON endpoint is also excluded from search results. The sitemap lists only the canonical HTML page.
- The homepage includes consistent title, description, Open Graph and Twitter metadata, its real preview image, and truthful Schema.org WebSite, CollectionPage and ItemList data. These do not guarantee rich results or rankings.
- All repository names link to actual public repository URLs from the snapshot. There are no generated thin mirror pages or invented ratings.

References: [Google's JavaScript SEO guide](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [Google's crawlable links guide](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [Google's sitemap guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), and [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a).

The owner may verify this exact custom domain in Google Search Console and Bing Webmaster Tools, submit `https://lovedolove.qzz.io/sitemap.xml` and inspect the canonical homepage. Search performance, crawl status and real-user Core Web Vitals require service access or sufficient public field data; do not infer them from technical tests alone.
