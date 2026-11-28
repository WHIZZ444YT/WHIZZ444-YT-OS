# Public APIs research

Screens the GitHub Public APIs directory for relevant providers.

[Documentation index](README.md)

## Directory screening and official alternatives

Inspected the [actual directory](https://github.com/public-apis/public-apis/blob/master/README.md), [validation documentation](https://github.com/public-apis/public-apis/blob/master/scripts/README.md), and [PR validation source](https://github.com/public-apis/public-apis/blob/master/scripts/github_pull_request.sh). The latter validates URLs in additions. A passing URL check does not test authenticated operations, schema, billing, provenance or display rights. The inspected README blob SHA was b2810a1ff95970d7a75f4eed1a9d402262003a41.

| Relevant directory area | Candidates and screening result |
|---|---|
| Government, Science & Math | BLS and World Bank are strong baseline sources. Census, federal/open-data catalogs and USGS should be used for a specific scoped feature if needed. |
| Finance | SEC EDGAR and FRED merit adoption under their respective rules. Alpha Vantage advertises 25 free requests/day; premium features and public display remain separate. FMP publishes a free allowance but markets redistribution separately. Finnhub, Marketstack, Polygon/Massive, Twelve Data, EOD Historical Data, Tradier and Yahoo Finance remain excluded from public quotes until an official no-card license explicitly supports the feature. OpenFIGI is optional security metadata after terms and quota checks, with no quotes implied. |
| Cryptocurrency | Directory lists Binance, Bybit, OKEx, BitMEX, Kraken, Coinbase, CoinGecko, Coinpaprika, DefiLlama, Hyperliquid and others. Prioritize one approved venue and one fallback candidate, plus an independent spot breadth provider only if rights and quotas clear. Directory aliases and listings can lag provider changes. |
| Currency Exchange | Frankfurter is technically suitable for reference lookup and history subject to the underlying rate source. ECB primary data remains the initial choice. Fixer, Open Exchange Rates and Currencylayer offer no necessary advantage for this scope. |
| News and Business | AP, Guardian, NYT, MediaStack, GNews and MarketAux are discovery candidates with separate licensing; default to official agency RSS and SEC. Avoid enrichment/account APIs unrelated to futures research. |
| Open Data | Socrata supports CFTC PRE. Nasdaq Data Link is dataset-specific; a provider login or publicly documented API does not prove free CME rights. |
| Video and Social | Use YouTube official iframe plus curated metadata, with channel feed discovery. Keep social discovery as source links. Vimeo or social embeds add review and are optional. Avoid transcript extraction services. |
| Weather and Science | NOAA/NWS is optional for energy/agriculture context. USDA public reports are higher priority. Weather API data cannot stand in for a commodity price series. |

[Alpha Vantage](https://www.alphavantage.co/premium/) · [FMP pricing](https://site.financialmodelingprep.com/developer/docs/pricing?planType=commercial) · [Twelve Data attribution](https://support.twelvedata.com/en/articles/12647398-attribution-guidelines-for-using-twelve-data) · [Frankfurter license](https://frankfurter.dev/license/)

Economics overlaps government and finance in the directory. For project use, prioritize issuer-owned macro series. For data and open-data listings, record the dataset license and coverage independently of the catalog. Consult the [provider matrix](16-api-provider-selection-matrix.md) for eligibility, rates, history and display status. Missing vendor limits, card requirements and licenses are UNVERIFIED — requires confirmation.

## What to carry into implementation

| Candidate discovered in directory | Data placement | Adoption decision |
|---|---|---|
| BLS, World Bank, FRED | Macro / Global Macro | Existing adapters. Preserve no-key BLS/World Bank; FRED only for a reviewed series. |
| SEC EDGAR | Reports and Publications | Add bounded issuer research from its official API. See [SEC build recipe](12-financial-news-sec.md). |
| Binance, Bybit, OKX (listed as OKEx) | Proposed Markets → Crypto Futures | Technical candidates with documented public market data. Pilot one approved venue. See [Crypto recipe](09-crypto-futures-data.md). |
| Frankfurter | Macro → Global Macro | Optional reference FX if ECB data is insufficient; do not relabel reference as tradable. |
| YouTube | Academy, ICT Lab | Use the official iframe and curated catalog. Channel Atom is optional discovery. |
| FMP, Alpha Vantage, Finnhub, Twelve Data, Marketstack, Polygon/Massive, Yahoo Finance | No baseline page consumes their quotes | Exclude from the public quote rollout until a verified free display grant exists. |
| CoinGecko, Coinpaprika, DefiLlama, Hyperliquid, Kraken, Coinbase, BitMEX | Optional research only | No default adoption. Scope, field meaning, rights and quotas remain unverified for this project. |
| Socrata | Existing CFTC workflow | Use official CFTC dataset and report identifiers; use archive fallback at the same scope. |
| NWS and open-data catalogs | Optional energy/agriculture context | Add only for an approved, distinct dataset. |

NY Fed, Treasury XML, publisher calendars, official Fed RSS and agency bulk files are complementary sources with their own publisher evidence. A listing in the GitHub directory is a discovery input, not evidence that an integration exists, works, permits reuse, or should be built.

## Limitations and verification status

Directory entries are discovery leads; production rights require exact checks. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Free API key providers](06-free-api-key-providers.md) · [API provider selection matrix](16-api-provider-selection-matrix.md)
