# Academy integration with Strategy Lab and Risk

Complete any synthetic scenario at `/academy/practice/scenarios/` and save a learning outcome. The scenario review links to Risk and Strategy Lab with its stable scenario reference and the opaque attempt ID. Each tool verifies the active browser owner and loads the example after **Review scenario inputs**. Forms remain editable for study assumptions. Linked contract identity stays paired with the synthetic fixture.

Risk preloads an example USD account, a stop distance drawn from the last visible decision candle, a hypothetical target, and illustrative costs. The original sizing engine applies the contract profile, tick value, and remaining-loss caps. Lab 15 and Risk produce the same sizing outputs from equivalent inputs. Invalid inputs replace any prior quantity with an error.

Strategy Lab generates 40 synthetic bars from four repetitions of the case chart. A bar-close range-break rule supplies signals for the next bar. The fixture is suitable for exploring the existing outputs, including expectancy, drawdown, costs, slippage, sample size, and chronological holdout. Repeated synthetic bars cannot establish performance or provide an independent market holdout. The run requires explicit permission for local research. Learners can record rule adherence and notes on the device, tied to the scenario version, attempt and run fingerprint.

Canonical lessons and playbooks link to the existing backtest form for external signals. Real-data uploads still require contract identity, source, rights and cost provenance. The examples and review notes use the existing device adapter and add no database migration. Roll back by reverting the scoped application commit while retaining device records.
