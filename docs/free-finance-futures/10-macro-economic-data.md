# Macro economic data

Maps issuer datasets and event schedules to macro research pages.

[Documentation index](README.md)

## Official series and calendar mapping

| Source | Observations | Existing destination |
|---|---|---|
| BLS | CPI CUSR0000SA0, core CPI CUSR0000SA0L1E, PPI WPSFD4, payrolls CES0000000001, unemployment LNS14000000 | /macro/; /sessions/ calendar via separate BLS ICS |
| BEA | GDP, PCE and revisions | /macro/; BEA release schedule separately |
| Treasury / NY Fed | Daily nominal and real par curves, monthly fiscal rate aggregates, SOFR and EFFR | /macro/ and funding panels |
| ECB / World Bank | Reference FX, global GDP/inflation; publisher-approved series | /macro/global/ |
| Fed, ECB, BoE, BoC, RBA | Central bank rate meetings and published reference context | /sessions/ |
| EIA | Inventories, production and energy reference series | /macro/energy/ and EIA schedule |

Use actual issuer values only. Consensus forecasts, previous values and impact stay null unless explicitly sourced. Store observation date and release/revision timing independently. Central bank schedules are not rate observation feeds.

- **Treasury and rates:** Treasury nominal/real daily par curve XML, Fiscal Data average rates, and NY Fed SOFR/EFFR. Use effective date and distinct definitions per series. The NY Fed sample returned JSON in the read-only web probe. [Treasury XML](https://home.treasury.gov/treasury-daily-interest-rate-xml-feed) · [Fiscal Data API](https://fiscaldata.treasury.gov/api-documentation/) · [NY Fed Markets API](https://markets.newyorkfed.org/static/docs/markets-api.html)
- **Energy:** EIA weekly petroleum data, production/stocks and WTI reference history via EIA Open Data; allowlisted bulk files for offline/bootstrap when available. Track report date, release date, unit and geography. Spot WTI differs from CL settlement. [EIA Open Data](https://www.eia.gov/opendata/)
- **National and global macro:** BEA GDP/PCE and official release tables; ECB reference exchange rates; World Bank GDP/inflation and indicator metadata. IMF SDMX is a future option pending product access and source terms. Use ECB/World Bank before adding a second global adapter. [BEA API guide](https://apps.bea.gov/api/_pdf/bea_web_service_api_user_guide.pdf) · [ECB API](https://data.ecb.europa.eu/help/api/data) · [World Bank API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392) · [World Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets)

## Limitations and verification status

Actual releases and revisions must be verified per series. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [COT positioning](11-cot-positioning.md) · [Website integration map](17-website-integration-map.md)
