# Changelog

## [2.26.0](https://github.com/BLSQ/snt-malaria/compare/2.25.2...2.26.0) (2026-12-16)


### Features

* **Budget:** support impact metrics as cost drivers ([8e6d827](https://github.com/BLSQ/snt-malaria/commit/8e6d827032b6a7f09a5985efbeb7327f7c7cde48))

## [2.25.2](https://github.com/BLSQ/snt-malaria/compare/2.25.1...2.25.2) (2026-12-14)


### Bug Fixes

* **tests:** detect frontend bundle loader with a try/except import ([1aa85ae](https://github.com/BLSQ/snt-malaria/commit/1aa85ae74901a3a903ef91217849590fd6851c48))

## [2.25.1](https://github.com/BLSQ/snt-malaria/compare/2.25.0...2.25.1) (2026-12-14)


### Bug Fixes

* **tests:** mock whichever frontend bundle loader IASO provides ([4ffc8f6](https://github.com/BLSQ/snt-malaria/commit/4ffc8f68911396bc8a62f5b75c67087d168e7eb5))
* **tests:** mock whichever frontend bundle loader IASO provides ([106efd5](https://github.com/BLSQ/snt-malaria/commit/106efd5b3d7aa91dc4ddff2fac4748f72e000ce8))

## [2.25.0](https://github.com/BLSQ/snt-malaria/compare/2.24.0...2.25.0) (2026-12-14)


### Features

* **Branding:** Add SNT Malaria logo to home page, drawer and favicon ([97c78cc](https://github.com/BLSQ/snt-malaria/commit/97c78ccbf023aee0680a392d308d4e65b78ff392))
* **Compare:** group intervention dropdown by category with scenario dots ([d10e0fa](https://github.com/BLSQ/snt-malaria/commit/d10e0fa2ca912de39bd2de220ddf40bf75e551ae))
* **Compare:** keep year range handles at least one year apart ([#471](https://github.com/BLSQ/snt-malaria/issues/471)) ([c7b3268](https://github.com/BLSQ/snt-malaria/commit/c7b326825b4877fec7f64f400a82a8b7f6c15df5))
* **Comparison:** add cases/incidence toggle ([97ac911](https://github.com/BLSQ/snt-malaria/commit/97ac91100d67e708f3d804f9cecafa0d6e4f2fbd))
* **Comparison:** remove shared scale option ([1f34c27](https://github.com/BLSQ/snt-malaria/commit/1f34c27e0350631f08e8020cfb0adbbb8f1b5acb))
* **Comparison:** remove target labels from metric cards ([663929c](https://github.com/BLSQ/snt-malaria/commit/663929ca4738ea1af5aa76244e892f09a15537f8))
* **Contributors:** update the Swiss TPH logo ([f75d85d](https://github.com/BLSQ/snt-malaria/commit/f75d85d5629edea9e7689bc386b3475d1c3656d6))
* enabe and fix ruff SIM rules ([#464](https://github.com/BLSQ/snt-malaria/issues/464)) ([fbc2b44](https://github.com/BLSQ/snt-malaria/commit/fbc2b44d3b31abf219619a7eac77617c79f9502f))
* enable and fix DJ rules ([#463](https://github.com/BLSQ/snt-malaria/issues/463)) ([b5a7022](https://github.com/BLSQ/snt-malaria/commit/b5a7022fa480e0fcd0e65520a531354be9d0f397))
* fix all eslint rules ([#454](https://github.com/BLSQ/snt-malaria/issues/454)) ([1818122](https://github.com/BLSQ/snt-malaria/commit/1818122d6f3fc085e503e6ffc34e184b9345f6d2))
* fix all eslint rules ([#460](https://github.com/BLSQ/snt-malaria/issues/460)) ([469efb8](https://github.com/BLSQ/snt-malaria/commit/469efb829810d10a3e706cd20237b63423e92f65))
* fix all eslint rules ([#462](https://github.com/BLSQ/snt-malaria/issues/462)) ([6e515f9](https://github.com/BLSQ/snt-malaria/commit/6e515f968c8da26afe67c585caa7e36940097bbe))
* **Impact:** Add Swiss TPH impact emulator ([2f5b785](https://github.com/BLSQ/snt-malaria/commit/2f5b78522070af03492cd14e92e522073d8973ed))
* **Impact:** Refresh impact cache on org unit mapping change ([#449](https://github.com/BLSQ/snt-malaria/issues/449)) ([821af3d](https://github.com/BLSQ/snt-malaria/commit/821af3df62e4bf5d76e7e7c2350d8ef39deff96d))
* **Impact:** use cmr-emulator 1.2.0 prev_incid_cases bundle ([0c550fc](https://github.com/BLSQ/snt-malaria/commit/0c550fc608337535a7be8ee3d574f5c1689f234e))
* **Imports:** Group imported scenario rules by intervention footprint ([ba56904](https://github.com/BLSQ/snt-malaria/commit/ba569045558a08ab74686e6129ee27a5ad5eb4a6))
* **Maps:** click actions on the map hover card ([2ca5f1a](https://github.com/BLSQ/snt-malaria/commit/2ca5f1ade269d061fe03095c3943e99ba749e9d5))
* **Maps:** shared hover card for all maps ([bb9ed77](https://github.com/BLSQ/snt-malaria/commit/bb9ed775434440b8e7391119e920d3b4d1253409))
* **Maps:** shared hover card for map tooltips ([bb9ed77](https://github.com/BLSQ/snt-malaria/commit/bb9ed775434440b8e7391119e920d3b4d1253409))
* **Planning:** New criterion selection highlight ([7383e98](https://github.com/BLSQ/snt-malaria/commit/7383e98a2cf6ad2e48e9325e53058f5c0605ceb1))
* **Planning:** select criterion card while interacting with it ([9b3a998](https://github.com/BLSQ/snt-malaria/commit/9b3a9985ef3abf63d429c38da91d67f1f6d500a2))


### Bug Fixes

* **Comparison:** limit costs to the selected years ([4898f3d](https://github.com/BLSQ/snt-malaria/commit/4898f3d96062e3536b902d458604f5b1aedfabf1))
* **Impact:** weight aggregated prevalence by population ([33a7438](https://github.com/BLSQ/snt-malaria/commit/33a7438ad83757457d4b762aed26f9a7c43b5958))
* import useTheme as a value instead of a type ([e6f1985](https://github.com/BLSQ/snt-malaria/commit/e6f1985b470f31f082a4e1489d6f812366dca16c))
* **OHDataLayer:** Don't update data layer metadata on data refresh ([#459](https://github.com/BLSQ/snt-malaria/issues/459)) ([5b05721](https://github.com/BLSQ/snt-malaria/commit/5b05721dcae69f11f6343ba7b80d95917d42f1d5))
* **Planning:** match ordinal criteria against values stored as numbers ([99ef797](https://github.com/BLSQ/snt-malaria/commit/99ef797df08b01d0fb36232487f616fc57c38c13))
* **Vite:** remove STATIC_URL prefix from asset paths and update test mock ([#466](https://github.com/BLSQ/snt-malaria/issues/466)) ([f8d9c56](https://github.com/BLSQ/snt-malaria/commit/f8d9c565d36fa3eab6b181dfcecfe42a922e04e4))

## [2.24.0](https://github.com/BLSQ/snt-malaria/compare/2.23.0...2.24.0) (2026-11-13)


### Features

* **Impact:** add admin action to invalidate an account's impact cache ([dc2fa8a](https://github.com/BLSQ/snt-malaria/commit/dc2fa8aecd37996c574f5fd89a363894135921a7))
* **Impact:** Comparison page polish ([5ce39c7](https://github.com/BLSQ/snt-malaria/commit/5ce39c77df3833a3df704f44c2fa0896dcb37fe3))
* **Impact:** configurable SwissTPH case counts with metric annotations ([0dac309](https://github.com/BLSQ/snt-malaria/commit/0dac309222873dac2fb7e11f374fd25695ff9590))
* **Impact:** Count cases as (uncomp + severe) for SwissTPH ([0dac309](https://github.com/BLSQ/snt-malaria/commit/0dac309222873dac2fb7e11f374fd25695ff9590))
* **Impact:** range / single-year toggle on the comparison page ([4623d7e](https://github.com/BLSQ/snt-malaria/commit/4623d7e5b8651c89350757128a07a889c3ace429))
* **Impact:** Select metric for line plot in comparison page ([a40ef7c](https://github.com/BLSQ/snt-malaria/commit/a40ef7cdb4729b85ec6a33047827bf6847966185))
* **interventions:** Allow deleting interventions still linked to rules ([d511e5c](https://github.com/BLSQ/snt-malaria/commit/d511e5c45b9ead5a53bf83d439a6ce814f136eff))

## [2.23.0](https://github.com/BLSQ/snt-malaria/compare/2.22.0...2.23.0) (2026-11-09)


### Features

* **Impact:** Geographic scoping for comparison page ([573fc17](https://github.com/BLSQ/snt-malaria/commit/573fc1784bebce07ce88a926ddcaa459d8b3aad0))
* **ScenarioRule:** support for rule duplication ([#430](https://github.com/BLSQ/snt-malaria/issues/430)) ([0cd3daf](https://github.com/BLSQ/snt-malaria/commit/0cd3daf712d188a7e331330db00d32042ebee22b))


### Bug Fixes

* use timezone-aware datetimes for ruff DTZ rules ([b75a45b](https://github.com/BLSQ/snt-malaria/commit/b75a45b068ea6cdb9a33ec169f0532f1e5a0e59d))

## [2.22.0](https://github.com/BLSQ/snt-malaria/compare/2.21.0...2.22.0) (2026-11-06)


### Features

* Update contributors ([#432](https://github.com/BLSQ/snt-malaria/issues/432)) ([bf95f8e](https://github.com/BLSQ/snt-malaria/commit/bf95f8e7c88a837c45d6f23376d3f8121c12a21d))

## [2.21.0](https://github.com/BLSQ/snt-malaria/compare/2.20.2...2.21.0) (2026-11-05)


### Features

* **BudgetCalculation:** revamp budget calculation triggers ([#428](https://github.com/BLSQ/snt-malaria/issues/428)) ([49d3707](https://github.com/BLSQ/snt-malaria/commit/49d3707cfe0d622144419b994c773745d8ad9426))
* **CostManagement:** Add in-table editing for target population and … ([#424](https://github.com/BLSQ/snt-malaria/issues/424)) ([af9a4ba](https://github.com/BLSQ/snt-malaria/commit/af9a4ba532c1ac70af7ff6cc809203eafc645d7d))
* **DataLayers:** Show descriptions and allow editing values/years on DataLayers ([#421](https://github.com/BLSQ/snt-malaria/issues/421)) ([bb37d88](https://github.com/BLSQ/snt-malaria/commit/bb37d8842fd8a32b91fdf2a10b6c402174816d2e))
* **Home:** Add Home and Contributors pages ([#396](https://github.com/BLSQ/snt-malaria/issues/396)) ([dddcb70](https://github.com/BLSQ/snt-malaria/commit/dddcb706ad3a2511af835d1b73d5715173df64b4))
* **Impact:** Improve user-friendliness of comparison page, more robustness for impact matching ([129e1e1](https://github.com/BLSQ/snt-malaria/commit/129e1e11820b0f5d6c4d4ded590122ffd45fb8be))
* **Legend:** Support up to 12 items for ordinal legends ([#418](https://github.com/BLSQ/snt-malaria/issues/418)) ([ca79d4b](https://github.com/BLSQ/snt-malaria/commit/ca79d4b61b5cfa7e1837066472008cd4e7144103))
* **Planning:** Intervention table view ([ac79834](https://github.com/BLSQ/snt-malaria/commit/ac798349b595af9881c812f5c8509c56f67a4b9f))
* Reorganise cost settings into manage cost module ([#403](https://github.com/BLSQ/snt-malaria/issues/403)) ([fcab1ee](https://github.com/BLSQ/snt-malaria/commit/fcab1ee5e0fc03005ac3ddea2a6f027b8418f50f))
* **RuleBuilder:** additional tweaks ([d81bbbc](https://github.com/BLSQ/snt-malaria/commit/d81bbbcf281c3e9b8bd1931ff15f5b8b8288a87d))
* **RuleBuilder:** Improve clarity of rule editor panel ([c27ad5f](https://github.com/BLSQ/snt-malaria/commit/c27ad5fcd8f9c4a8283a346c63f33eb1d4b81838))
* **RuleBuilder:** Per-scenario cost overrides ([08ec817](https://github.com/BLSQ/snt-malaria/commit/08ec81776b3ddb53f3cc73a80fb43e6e4d7066a8))
* **RuleBuilder:** Support new rule builder with overrides in chat ai ([#419](https://github.com/BLSQ/snt-malaria/issues/419)) ([e469b20](https://github.com/BLSQ/snt-malaria/commit/e469b200f71039c2db3e001c1885b2344852e84b))
* **ScenarioBudget:** Replace coverage in budget with per year costs ([#417](https://github.com/BLSQ/snt-malaria/issues/417)) ([c171f60](https://github.com/BLSQ/snt-malaria/commit/c171f6044ac722c318a056bf5af06d911b74b5ba))
* **ScenarioRule:** Alter scenariorule color ([#427](https://github.com/BLSQ/snt-malaria/issues/427)) ([bf1f240](https://github.com/BLSQ/snt-malaria/commit/bf1f240bc5c60cce96e50dabef6600e81716dade))
* set theme primary color ([#426](https://github.com/BLSQ/snt-malaria/issues/426)) ([255b2cd](https://github.com/BLSQ/snt-malaria/commit/255b2cd70417954d0c682979ce6030148bc3c7ce))


### Bug Fixes

* **lint:** issues after stricter ruff rules in IASO ([f6a771b](https://github.com/BLSQ/snt-malaria/commit/f6a771be780cb09eee078b55020ff58f538b60fb))
* **RuleBuilder:** flaky enable submit logic ([f2265d5](https://github.com/BLSQ/snt-malaria/commit/f2265d54fb76e79f014e342cf61ac67c0e0ff52c))

## [2.20.2](https://github.com/BLSQ/snt-malaria/compare/2.20.1...2.20.2) (2026-10-13)


### Bug Fixes

* **DataLayer:** Allow year in the future when importing data layers ([#415](https://github.com/BLSQ/snt-malaria/issues/415)) ([57130cd](https://github.com/BLSQ/snt-malaria/commit/57130cd873cb3454139d91ecb9a6411c88f54652))

## [2.20.1](https://github.com/BLSQ/snt-malaria/compare/2.20.0...2.20.1) (2026-10-13)


### Bug Fixes

* **DemoAccount:** Remove donor and grant when recreating demo account ([#413](https://github.com/BLSQ/snt-malaria/issues/413)) ([c531be0](https://github.com/BLSQ/snt-malaria/commit/c531be0368ac7b3b7766fb3a97e44c560e9f42cd))

## [2.20.0](https://github.com/BLSQ/snt-malaria/compare/2.19.0...2.20.0) (2026-10-07)


### Features

* **comparison:** Add "All years" option to scenario comparison slots ([#390](https://github.com/BLSQ/snt-malaria/issues/390)) ([0043eb0](https://github.com/BLSQ/snt-malaria/commit/0043eb03dffd167543c248e4bb2f340c6d7a03e2))
* **DataLayer:** data layer UI finetuning ([8318dbf](https://github.com/BLSQ/snt-malaria/commit/8318dbfa10c3ffb7e5f1d09018c1feb65fe14d39))
* **DataLayer:** Import OpenHexa DataLayer in a task ([eb4869c](https://github.com/BLSQ/snt-malaria/commit/eb4869c790370c476ac1a75aaad629bf496f77b8))
* **DataLayers:** Manually create OpenHexa DataLayer ([7272d55](https://github.com/BLSQ/snt-malaria/commit/7272d554de0c99476794ce69b4324ce0432ede59))
* **DataLayerWizard:** Data layers UI improvements ([#394](https://github.com/BLSQ/snt-malaria/issues/394)) ([d79edd1](https://github.com/BLSQ/snt-malaria/commit/d79edd1902a6b5e5af1ac27311bd1b8d9c3b79cf))
* **impact data:** update SwissTPH pipeline and models ([8ca9744](https://github.com/BLSQ/snt-malaria/commit/8ca97446cb2234a06dd6ace8368d54b6e87e81ea))
* **Logging:** Replace print statements with logging module ([#379](https://github.com/BLSQ/snt-malaria/issues/379)) ([712795d](https://github.com/BLSQ/snt-malaria/commit/712795d12dfed017dacb6af0314c8d4793a096ef))
* **OH Import:** Allow custom OH metadata source ([#398](https://github.com/BLSQ/snt-malaria/issues/398)) ([db0e672](https://github.com/BLSQ/snt-malaria/commit/db0e672ea7daf5b7c85dc6866b552f9679e9624b))
* **rule builder:** improve preview loading ([#405](https://github.com/BLSQ/snt-malaria/issues/405)) ([831659a](https://github.com/BLSQ/snt-malaria/commit/831659ab295d8fa0218155d3bc43a6bffad4102d))
* **Scenario:** Display scenario creator and description ([#395](https://github.com/BLSQ/snt-malaria/issues/395)) ([0321ead](https://github.com/BLSQ/snt-malaria/commit/0321ead484412a4b4817a967295bc985291c2de7))
* **ScenarioRules:** Define rule exceptions at higher level than district ([#397](https://github.com/BLSQ/snt-malaria/issues/397)) ([89505d0](https://github.com/BLSQ/snt-malaria/commit/89505d0b23f246edc27a6af4d44184b9d117387a))
* **SidePanel:** Introduce generic, reusable side panel component (SNT-620) ([#399](https://github.com/BLSQ/snt-malaria/issues/399)) ([617695a](https://github.com/BLSQ/snt-malaria/commit/617695a7a45f5ab0c3b3282df4fbf5f7eb3c49e7))
* SNT-622 new rule builder design ([#404](https://github.com/BLSQ/snt-malaria/issues/404)) ([fff83df](https://github.com/BLSQ/snt-malaria/commit/fff83df5305c60c0ac9e580116149327f2e93a3e))


### Bug Fixes

* **migration:** merge duplicate leaf 0062 ([#402](https://github.com/BLSQ/snt-malaria/issues/402)) ([2212dc7](https://github.com/BLSQ/snt-malaria/commit/2212dc789bf8813d6e327a369c2a3f6eed50ac6b))

## [2.19.0](https://github.com/BLSQ/snt-malaria/compare/2.18.0...2.19.0) (2026-09-08)


### Features

* **accountSettings:** Allow initial saving of account settings via POST upsert ([#385](https://github.com/BLSQ/snt-malaria/issues/385)) ([4f2bf78](https://github.com/BLSQ/snt-malaria/commit/4f2bf7879f1fff778ab482088df270ef36824c58))
* **AI Chat:** Revert to previous message in ai chat ([#384](https://github.com/BLSQ/snt-malaria/issues/384)) ([975c33f](https://github.com/BLSQ/snt-malaria/commit/975c33f76249ff156b013afd10bd4faef6c36f14))
* **comparison:** budget comparison fine tuning ([#382](https://github.com/BLSQ/snt-malaria/issues/382)) ([4e75038](https://github.com/BLSQ/snt-malaria/commit/4e7503856df98e064f94b92ce584e2ea641c4be5))
* **dataLayers:** Make data layer list categories collapsible (#SNT-543) ([#388](https://github.com/BLSQ/snt-malaria/issues/388)) ([4d9c815](https://github.com/BLSQ/snt-malaria/commit/4d9c815be09f66123e37b6f89f186c2fc13084eb))
* **Intervention:** Duplicate intervention with cost lines ([#381](https://github.com/BLSQ/snt-malaria/issues/381)) ([a32f954](https://github.com/BLSQ/snt-malaria/commit/a32f954fa108bc8d3d416a9b49df1794b3ebdf9f))

## [2.18.0](https://github.com/BLSQ/snt-malaria/compare/2.17.0...2.18.0) (2026-09-01)


### Features

* **AI Chat:** Integrate document upload ([ac84d9c](https://github.com/BLSQ/snt-malaria/commit/ac84d9c0cd86906789e8c3ff314decac6ee72679))
* **ai:** reduce unnecessary prompt size context ([#377](https://github.com/BLSQ/snt-malaria/issues/377)) ([9528a47](https://github.com/BLSQ/snt-malaria/commit/9528a47aef1f01cfda962ab7b219a5ce6fb2d5df))
* **budgetComparison:** compare scenarios ([#373](https://github.com/BLSQ/snt-malaria/issues/373)) ([684b4fa](https://github.com/BLSQ/snt-malaria/commit/684b4fa552acf3c977716385846d1e14f8adf7cd))
* **Impact features:** Gate impact-related UI behind IMPACT flag ([#380](https://github.com/BLSQ/snt-malaria/issues/380)) ([d992f8e](https://github.com/BLSQ/snt-malaria/commit/d992f8e2eef5ef3f6a016f730b16202f1e4174c6))
* **Planning:** Add Cost vs. Population Covered summary chart ([#363](https://github.com/BLSQ/snt-malaria/issues/363)) ([85573a6](https://github.com/BLSQ/snt-malaria/commit/85573a6eb4cc25a4e9be87433f97c822d158e842))
* **rule builder:** AI chat integration in scenario builder ([#372](https://github.com/BLSQ/snt-malaria/issues/372)) ([2fd9351](https://github.com/BLSQ/snt-malaria/commit/2fd9351e8dc50ac50e65e993ab10d25246e4c868))


### Bug Fixes

* **compare:** Fix regression of missing budget data in comparison ([#375](https://github.com/BLSQ/snt-malaria/issues/375)) ([fc706ae](https://github.com/BLSQ/snt-malaria/commit/fc706aef4c05e9c1e4ccec9fa12a401a7dac37e5))
* **CompositeLayer:** Exclude selected layer from node library ([#376](https://github.com/BLSQ/snt-malaria/issues/376)) ([f3c6821](https://github.com/BLSQ/snt-malaria/commit/f3c682131558b8c177ceeab398c3f76b78495b6b))
* **Map:** Replace CARTO tile layer with OSM ([#378](https://github.com/BLSQ/snt-malaria/issues/378)) ([aa58b5a](https://github.com/BLSQ/snt-malaria/commit/aa58b5a6af62662916af2e097dc6b0a3ecb4a401))
* **Planning:** Handle non-numeric threshold legend labels ([#374](https://github.com/BLSQ/snt-malaria/issues/374)) ([e17de3f](https://github.com/BLSQ/snt-malaria/commit/e17de3fe5bc18a4b0c67b095e3be61d786a07231))

## [2.17.0](https://github.com/BLSQ/snt-malaria/compare/2.16.0...2.17.0) (2026-08-18)


### Features

* **Budgeting:** consistent currency handling across the app ([#358](https://github.com/BLSQ/snt-malaria/issues/358)) ([b8e0d85](https://github.com/BLSQ/snt-malaria/commit/b8e0d8536af20a7d73b11006ad4059e8ce47ed62))
* **composite layers:** Add new org unit filter node and stack operation ([68ce0f1](https://github.com/BLSQ/snt-malaria/commit/68ce0f1aa023728fcfd6d6e536a9f2ed531532da))
* **composite layers:** Consolidate chat, layers and node library ([16dbd24](https://github.com/BLSQ/snt-malaria/commit/16dbd242e2f5f4e0b03fb5b78cd784b1504efbdc))
* **composite layers:** Year pinning for data layer nodes ([aeb41f5](https://github.com/BLSQ/snt-malaria/commit/aeb41f53f3acdb3378a2c7a1800b75988c871d2e))
* **Scenario:** Scenario reference year should be per data layer ([#353](https://github.com/BLSQ/snt-malaria/issues/353)) ([7945b05](https://github.com/BLSQ/snt-malaria/commit/7945b050143d24f080b7b42e95fcc081afefa27e))


### Bug Fixes

* **composite layers:** Inconsistent panel header in no-tabs case ([991af6f](https://github.com/BLSQ/snt-malaria/commit/991af6f555dd9582d57b8957d8f6e47603f308e1))
* **data layers:** fix inconsistent timeless data layers ([2fbdf81](https://github.com/BLSQ/snt-malaria/commit/2fbdf8143f84b04fa952dafdb2cb14b5706555ac))
* **frontend:** formatBigNumber regression ([6cd4e34](https://github.com/BLSQ/snt-malaria/commit/6cd4e34c7b6fe041094e9b021142c90617527586))
* **frontend:** Resolve linting and formatting inconsistencies ([#359](https://github.com/BLSQ/snt-malaria/issues/359)) ([f259014](https://github.com/BLSQ/snt-malaria/commit/f2590144ee948471919770a9e832bb2e0cb21897))
* **frontend:** scrollbar styling for firefox ([eba0f02](https://github.com/BLSQ/snt-malaria/commit/eba0f025691cf0a99166718d32961ebf110a5d5e))

## [2.16.0](https://github.com/BLSQ/snt-malaria/compare/2.15.0...2.16.0) (2026-08-05)


### Features

* **composite layers:** consolidate create/edit flow for data layers ([c4b7a54](https://github.com/BLSQ/snt-malaria/commit/c4b7a54f65e144e75ca4e6a041fe1429f9ded774))
* **CompositeLayer:** Add percentile normalization operator ([#348](https://github.com/BLSQ/snt-malaria/issues/348)) ([08a0fe8](https://github.com/BLSQ/snt-malaria/commit/08a0fe8e11be1c85c72b6704cc7fddd4714b4fc1))
* **CompositeLayer:** generate flume by claude ([#338](https://github.com/BLSQ/snt-malaria/issues/338)) ([9c9dced](https://github.com/BLSQ/snt-malaria/commit/9c9dced49860db329566051e8a13cbd89d1b387e))
* **compositeLayers:** Flume chat improvements ([f0b1012](https://github.com/BLSQ/snt-malaria/commit/f0b1012f272dc0008cf6d4ab166c8f6d42972d79))
* **DataLayers:** Add CSV export button for metric values ([#352](https://github.com/BLSQ/snt-malaria/issues/352)) ([72c4599](https://github.com/BLSQ/snt-malaria/commit/72c45996a3464696e9f8c8efc8b89984e3dcc8ae))
* **Interventions:** Manage interventions ([#347](https://github.com/BLSQ/snt-malaria/issues/347)) ([b698720](https://github.com/BLSQ/snt-malaria/commit/b698720907f11c37b988c4c453176be377779b12))


### Bug Fixes

* **composite layers:** Node looses connector on click ([45fa0dd](https://github.com/BLSQ/snt-malaria/commit/45fa0dd08393784112d56e9c5703e91316bc83bf))
* **MetricValuesImport:** Enable data import for years starting 2000 ([#349](https://github.com/BLSQ/snt-malaria/issues/349)) ([9104b36](https://github.com/BLSQ/snt-malaria/commit/9104b36ef43092a5ab9e928a92118b3a4ec8a93c))
* SNT cron ([#343](https://github.com/BLSQ/snt-malaria/issues/343)) ([74f3219](https://github.com/BLSQ/snt-malaria/commit/74f3219d0a40ce388d68dd5c475f658ee77e5e87))

## [2.15.0](https://github.com/BLSQ/snt-malaria/compare/2.14.0...2.15.0) (2026-07-17)


### Features

* **budget:** Move conversion to cost items ([9d64f65](https://github.com/BLSQ/snt-malaria/commit/9d64f65d0fb2251fa1bb1eafadd0fa836c0f91b0))
* **budget:** Unit-based commodity tracking ([3e3493b](https://github.com/BLSQ/snt-malaria/commit/3e3493bd6cef540468d64f65c01f383ae9ff5263))
* **CompositeLayers:** node based composite editor ([ced3e4f](https://github.com/BLSQ/snt-malaria/commit/ced3e4f96f932bb5df29242fd256d32a00405a15))
* **CompositeLayers:** node editor improvements ([fc383f7](https://github.com/BLSQ/snt-malaria/commit/fc383f7f454c472aa33180eb6b8cd736139d85bc))
* **dataLayer:** Multi map support ([#329](https://github.com/BLSQ/snt-malaria/issues/329)) ([14e41c6](https://github.com/BLSQ/snt-malaria/commit/14e41c64f64199563939b9b87eb12c445c62508f))
* **DataLayers:** Support years for all data layers ([#334](https://github.com/BLSQ/snt-malaria/issues/334)) ([e04409d](https://github.com/BLSQ/snt-malaria/commit/e04409d595c3d01350c21ce5609c8204bacdbe45))
* **settings:** make cost unit driver explicit ([5d9dec0](https://github.com/BLSQ/snt-malaria/commit/5d9dec09eeb77930ee385f53da55bd8c2cfdff68))


### Bug Fixes

* **scenario:** Add missing deepcopy import on scenario utils ([#335](https://github.com/BLSQ/snt-malaria/issues/335)) ([5ca2c9d](https://github.com/BLSQ/snt-malaria/commit/5ca2c9dfcee05213c841a3a5264dfcb4f595305e))

## [2.14.0](https://github.com/BLSQ/snt-malaria/compare/2.13.0...2.14.0) (2026-07-01)


### Features

* **accountSettings:** Introduce default population setting ([#328](https://github.com/BLSQ/snt-malaria/issues/328)) ([b821870](https://github.com/BLSQ/snt-malaria/commit/b82187071ee37265d04c31ff7548922b3385deca))
* Add internal budget calculation ([#297](https://github.com/BLSQ/snt-malaria/issues/297)) ([8366e82](https://github.com/BLSQ/snt-malaria/commit/8366e82433cbdad09b63e83594201bcefbf30206))
* auto refresh budget ([#303](https://github.com/BLSQ/snt-malaria/issues/303)) ([afe2335](https://github.com/BLSQ/snt-malaria/commit/afe23354c6c9eade9e280d26b62a50304f55697e))
* budget create and migrate models ([#291](https://github.com/BLSQ/snt-malaria/issues/291)) ([3089b0a](https://github.com/BLSQ/snt-malaria/commit/3089b0ae16d12323242e04d3ec35e80ad298189c))
* **budget:** add grant and donor data models and FK to interventions ([1d21641](https://github.com/BLSQ/snt-malaria/commit/1d21641ae3c2af72d7c4a7d0b07b15884ecf030a))
* **budget:** Add line item calculation hint ([#322](https://github.com/BLSQ/snt-malaria/issues/322)) ([8921a02](https://github.com/BLSQ/snt-malaria/commit/8921a022289c2ddd4561d1f36dad0cb66060802a))
* **budget:** Grant and Donor APIs, budget grant aggregation endpoint ([6f37bf4](https://github.com/BLSQ/snt-malaria/commit/6f37bf4b96da7cfddb08a1125e7c058377d1e0c7))
* Clean up budget assumptions models and old budget utils ([#308](https://github.com/BLSQ/snt-malaria/issues/308)) ([d1b80e6](https://github.com/BLSQ/snt-malaria/commit/d1b80e6adb8c685bfbd8924e0d2f2d5ad518d052))
* cleanup models ([#315](https://github.com/BLSQ/snt-malaria/issues/315)) ([0eb6148](https://github.com/BLSQ/snt-malaria/commit/0eb6148a61fbf759c3a9fc4bd15a095130ed2e6a))
* **demoAccount:** Update demo account configuration with new budget entities ([#319](https://github.com/BLSQ/snt-malaria/issues/319)) ([d5989da](https://github.com/BLSQ/snt-malaria/commit/d5989da309b2a01e669feaf3a888bfb308bc21bd))
* Duplicate yearly costs and calculate budget on scenario duplicate ([#311](https://github.com/BLSQ/snt-malaria/issues/311)) ([5dacd5e](https://github.com/BLSQ/snt-malaria/commit/5dacd5e79248167805b93c01b445aa57108061a0))
* Fine tune new budget view ([#312](https://github.com/BLSQ/snt-malaria/issues/312)) ([4ccc24e](https://github.com/BLSQ/snt-malaria/commit/4ccc24edd821db9a46906ac05e8413e3068cc0fe))
* **generalSettings:** Add buffer to general settings ([#327](https://github.com/BLSQ/snt-malaria/issues/327)) ([baa302a](https://github.com/BLSQ/snt-malaria/commit/baa302a6263239490ba736c8a82e2543ad589fb8))
* handle fix costs ([#304](https://github.com/BLSQ/snt-malaria/issues/304)) ([e79d20f](https://github.com/BLSQ/snt-malaria/commit/e79d20f5cebef2192303775e2c376351e765edda))
* **planning:** add Scenario Summary ([ef30f91](https://github.com/BLSQ/snt-malaria/commit/ef30f915604318a9c48c6173b33a03b024393625))
* **planning:** Add support to toggle rules ([092e6a0](https://github.com/BLSQ/snt-malaria/commit/092e6a0e848579c89b0d37d499987a736d538fd2))
* **ruleList:** Only show trash icon on hover and remove edit button ([#325](https://github.com/BLSQ/snt-malaria/issues/325)) ([d9a47df](https://github.com/BLSQ/snt-malaria/commit/d9a47df7c7e99b4f1dee1ff905d78885ec2ddb71))
* **rules:** Add rule coverage summary and other tweaks ([bce797b](https://github.com/BLSQ/snt-malaria/commit/bce797bad4b6dedb4bca92ff8a9d43241e661b34))
* Scenario Yearly Cost Assignment API ([af2e023](https://github.com/BLSQ/snt-malaria/commit/af2e02372318da10b875f12aa57d56df68cfa9e1))
* **scripts:** cost unit type seeding ([0b9620a](https://github.com/BLSQ/snt-malaria/commit/0b9620a90a4f0f4e0451a62efe325c12885551da))
* **settings:** add budget settings through "General" tab ([d72ed09](https://github.com/BLSQ/snt-malaria/commit/d72ed09530153bc71e2290e373a002c80e0a892a))
* **settings:** add grant settings, add grant field to intervention settings ([5597464](https://github.com/BLSQ/snt-malaria/commit/559746402f683d573b24d1b8bd372aab0f02d446))
* **settings:** manage cost unit types ([85eb182](https://github.com/BLSQ/snt-malaria/commit/85eb18251d48afac088387f95b0880fc36705180))
* **settings:** mv intervention settings under new settings module ([1a41f6d](https://github.com/BLSQ/snt-malaria/commit/1a41f6d1e2d13ee67d245cc5fd60526bcb24f95c))
* **settings:** new layout with max width, cancel adding, cost line fix ([#316](https://github.com/BLSQ/snt-malaria/issues/316)) ([be03337](https://github.com/BLSQ/snt-malaria/commit/be033370d6985ffd51dd2e4c8b84da4ab5155e5d))
* SNT-478 modify budget view ([#300](https://github.com/BLSQ/snt-malaria/issues/300)) ([6cb9c86](https://github.com/BLSQ/snt-malaria/commit/6cb9c8680243fcf576a1f82dd1ac87d799c6b672))


### Bug Fixes

* Move quantity and population to costbreakdown ([#306](https://github.com/BLSQ/snt-malaria/issues/306)) ([a50a63e](https://github.com/BLSQ/snt-malaria/commit/a50a63eac606857a9fa3a7bc65f1537ce69f49a3))
* **oh_import:** Do not delete existing metrics types on OH import ([#323](https://github.com/BLSQ/snt-malaria/issues/323)) ([8ec3a0f](https://github.com/BLSQ/snt-malaria/commit/8ec3a0f38fa1cf007f262755b796158a04d0e54b))
* **planning:** Don't allow tab deselection ([#326](https://github.com/BLSQ/snt-malaria/issues/326)) ([06cbed4](https://github.com/BLSQ/snt-malaria/commit/06cbed44b4fd9c58b4770b6512ab402d2d2835f0))

## [2.13.0](https://github.com/BLSQ/snt-malaria/compare/2.12.1...2.13.0) (2026-06-03)


### Features

* **impact:** change PfPR widget from reduction -&gt; evolution ([03bcd23](https://github.com/BLSQ/snt-malaria/commit/03bcd23ddf1b77fc74addda2a013695dc66b9921))


### Bug Fixes

* Add metrics permission when creating demo account ([#298](https://github.com/BLSQ/snt-malaria/issues/298)) ([f8edf18](https://github.com/BLSQ/snt-malaria/commit/f8edf184f4476f9f2f0616b14e14befcb3d56f7c))

## [2.12.1](https://github.com/BLSQ/snt-malaria/compare/2.12.0...2.12.1) (2026-05-29)


### Bug Fixes

* Add metrics permission when creating demo account ([#298](https://github.com/BLSQ/snt-malaria/issues/298)) ([612697e](https://github.com/BLSQ/snt-malaria/commit/612697e30474d3f20e3543a32c9dd06c5f13b500))

## [2.12.0](https://github.com/BLSQ/snt-malaria/compare/2.11.0...2.12.0) (2026-05-20)


### Features

* Allow to edit openhexa metrics ([#286](https://github.com/BLSQ/snt-malaria/issues/286)) ([68d602f](https://github.com/BLSQ/snt-malaria/commit/68d602fabffe9c02bc5dd97f5c85ff7ed71e0981))
* Auto-complete data layer category ([#289](https://github.com/BLSQ/snt-malaria/issues/289)) ([ce7f486](https://github.com/BLSQ/snt-malaria/commit/ce7f4863f969c0539abaf929e3633887bf9c84c8))
* custom population layers ([#287](https://github.com/BLSQ/snt-malaria/issues/287)) ([e713e48](https://github.com/BLSQ/snt-malaria/commit/e713e483a7cbcb9e2038245409be5ade3a677813))
* Filter cost units based on intervention ([#280](https://github.com/BLSQ/snt-malaria/issues/280)) ([a3f1daa](https://github.com/BLSQ/snt-malaria/commit/a3f1daa546b5d00d59a252ea6305e20fc5c2f7dd))
* Set coverage per year ([#279](https://github.com/BLSQ/snt-malaria/issues/279)) ([123321c](https://github.com/BLSQ/snt-malaria/commit/123321c299012490e6472ec070787a72a2f2b097))
* SNT-374 public account creation and onboarding ([#288](https://github.com/BLSQ/snt-malaria/issues/288)) ([f548766](https://github.com/BLSQ/snt-malaria/commit/f5487662ab34815f513f10ed5967253e30ca1160))
* SNT-451 add captcha to public account creation endpoint ([#283](https://github.com/BLSQ/snt-malaria/issues/283)) ([d3b7d82](https://github.com/BLSQ/snt-malaria/commit/d3b7d82151610ce0740f6d983d981abe27608b01))
* SNT-452 add throttling on public account creation ([#284](https://github.com/BLSQ/snt-malaria/issues/284)) ([e4f8015](https://github.com/BLSQ/snt-malaria/commit/e4f8015f9140934ee931491b03fca84bba8acf44))


### Bug Fixes

* Add missing useMemo import ([#290](https://github.com/BLSQ/snt-malaria/issues/290)) ([91c69c1](https://github.com/BLSQ/snt-malaria/commit/91c69c1210bee425bfa93573040828019da92bcb))

## [2.11.0](https://github.com/BLSQ/snt-malaria/compare/2.10.0...2.11.0) (2026-05-06)


### Features

* Add basic smoke tests on demo ([#278](https://github.com/BLSQ/snt-malaria/issues/278)) ([d5f1721](https://github.com/BLSQ/snt-malaria/commit/d5f1721c6337e09425c0c8e18688ae057effce47))
* Apply inflation on costs ([#274](https://github.com/BLSQ/snt-malaria/issues/274)) ([f854104](https://github.com/BLSQ/snt-malaria/commit/f854104273e2c238ae0d0b83098572d1c785990b))
* Cleanup nav permissions ([#281](https://github.com/BLSQ/snt-malaria/issues/281)) ([76658c5](https://github.com/BLSQ/snt-malaria/commit/76658c524de915bf767d96bab247af48b740c0e4))
* Correctly handle the years in the budgeting population dataframe ([#277](https://github.com/BLSQ/snt-malaria/issues/277)) ([e70bf20](https://github.com/BLSQ/snt-malaria/commit/e70bf2042493548d2ea7deeba26a75e36f0892da))
* **rules:** SNT-438 auto rule names and colour ([cbc47b2](https://github.com/BLSQ/snt-malaria/commit/cbc47b27797d44f3798e1010b30215822828b88e))
* **setup:** SNT-440 expose load_impact_org_unit_mappings in django admin ([916c49a](https://github.com/BLSQ/snt-malaria/commit/916c49a348e639af3c94bc72bbfd22e83a3b59a1))
* SNT-298 SNT account setup - backend ([#256](https://github.com/BLSQ/snt-malaria/issues/256)) ([7fb9daa](https://github.com/BLSQ/snt-malaria/commit/7fb9daa68952e7cae508d085534b3d6130686766))
* SNT-437 scenario form year range slider ([#271](https://github.com/BLSQ/snt-malaria/issues/271)) ([4fe7354](https://github.com/BLSQ/snt-malaria/commit/4fe735424649a903b25a85affd2a25fda4e809ec))


### Bug Fixes

* **frontend:** SNT-439 flaky input field height ([b0d6540](https://github.com/BLSQ/snt-malaria/commit/b0d6540705f3c99cf94731962ecae60ed2bb4f54))
* **impact:** SNT-385 IDM age group under5 ([b957626](https://github.com/BLSQ/snt-malaria/commit/b957626eb5278403b9e9edd864deaee73f69ba49))
* **rules:** SNT-441 consistent matching pipeline for match-all and criteria ([cd8b24f](https://github.com/BLSQ/snt-malaria/commit/cd8b24f4d95c38742e60f53effcaf5aab7e95c8b))

## [2.10.0](https://github.com/BLSQ/snt-malaria/compare/2.9.0...2.10.0) (2026-04-22)


### Features

* add region dropdown to data layers ([#264](https://github.com/BLSQ/snt-malaria/issues/264)) ([d4a48a7](https://github.com/BLSQ/snt-malaria/commit/d4a48a73b0770e03e2911e817314cd3ec30e0cb6))
* SNT Navigation: Use SCENARIO_BASIC_WRITE permissions ([#268](https://github.com/BLSQ/snt-malaria/issues/268)) ([ef90941](https://github.com/BLSQ/snt-malaria/commit/ef90941ceda485a5ab60906a5042770977acdd7b))
* SNT-196 correctly handle the years in the budgeting cost dataframe ([#265](https://github.com/BLSQ/snt-malaria/issues/265)) ([c7827a9](https://github.com/BLSQ/snt-malaria/commit/c7827a94f97b10ab26e61a013fd749b2e3354818))
* SNT-351 Cleanup planning V1 ([#253](https://github.com/BLSQ/snt-malaria/issues/253)) ([622194f](https://github.com/BLSQ/snt-malaria/commit/622194f59cb0136699cac3499cf4ea767c39efca))
* SNT-359: Handle unknown intervention when calculating budget ([#255](https://github.com/BLSQ/snt-malaria/issues/255)) ([4ca79cc](https://github.com/BLSQ/snt-malaria/commit/4ca79ccfd4723041421dc1350bea93a57d50dbe1))
* SNT-418 turn the cost settings page into a proper interventions management screen ([#258](https://github.com/BLSQ/snt-malaria/issues/258)) ([47b35b1](https://github.com/BLSQ/snt-malaria/commit/47b35b1eb0ba994e226822de1cd4100bad6b39d7))
* SNT-431: Add rules to the demo account ([#266](https://github.com/BLSQ/snt-malaria/issues/266)) ([e977a0a](https://github.com/BLSQ/snt-malaria/commit/e977a0a7d29a81fd69335251b7cd1a50ff375be3))


### Bug Fixes

* fix org unit filtering for interventions ([#251](https://github.com/BLSQ/snt-malaria/issues/251)) ([17ce770](https://github.com/BLSQ/snt-malaria/commit/17ce7700f34960bc232fab84351ef2a1e577eae7))
* SNT-396: Added an isScenarioEditable which check on lock and user perms ([#260](https://github.com/BLSQ/snt-malaria/issues/260)) ([95e63a8](https://github.com/BLSQ/snt-malaria/commit/95e63a8f5f11dc6eb07ac2341c8176b8301802aa))
* SNT-413: Fix message used for scenario CSV ([a6a8cc6](https://github.com/BLSQ/snt-malaria/commit/a6a8cc6ffe32431d48df30d99cc6d40c794d0974))
* SNT-417: Fix TopBar index on data layer view ([#262](https://github.com/BLSQ/snt-malaria/issues/262)) ([b38f5aa](https://github.com/BLSQ/snt-malaria/commit/b38f5aa0b8bd1c38701804756406c9d9645eabfb))
* use full type in dependency array ([#247](https://github.com/BLSQ/snt-malaria/issues/247)) ([c4297ae](https://github.com/BLSQ/snt-malaria/commit/c4297ae0b5c2d6d98dcca235571cc73e2afe74a6))

## [2.9.0](https://github.com/BLSQ/snt-malaria/compare/2.8.0...2.9.0) (2026-04-01)


### Features

* **compare/optimize:** lift feature toggle ([#248](https://github.com/BLSQ/snt-malaria/issues/248)) ([8a19153](https://github.com/BLSQ/snt-malaria/commit/8a19153edb0612c82c538e9bb2b296dd075274d4))
* SNT-347 add a navigation entry for manage data leading to a new page displaying the layers list ([#228](https://github.com/BLSQ/snt-malaria/issues/228)) ([c57fec4](https://github.com/BLSQ/snt-malaria/commit/c57fec42b0c881c2cdd4f3372bd0ea59f8e93cb9))
* SNT-350 bring filter by province into a single drodown and cleanup actions UI ([#225](https://github.com/BLSQ/snt-malaria/issues/225)) ([54d980e](https://github.com/BLSQ/snt-malaria/commit/54d980e36da9a1ed9ffc839f32e69ecead8ff973))
* SNT-352 bring rule editor inside main view ([#218](https://github.com/BLSQ/snt-malaria/issues/218)) ([74b9746](https://github.com/BLSQ/snt-malaria/commit/74b9746c92004c47ed72bc15a838e381d7d6546a))
* SNT-352 Bring the budget UI inside the main panel as per prototype ([6a2adf1](https://github.com/BLSQ/snt-malaria/commit/6a2adf1a9f2dca6aa67af15711e527e7f1488bae))
* SNT-357 frontend permissions on `Scenario` details ([#220](https://github.com/BLSQ/snt-malaria/issues/220)) ([20da40d](https://github.com/BLSQ/snt-malaria/commit/20da40d5fc9ef95568bb9c3e24f3519f7f57c144))
* SNT-378 Automatically refresh assignments on rule change ([#229](https://github.com/BLSQ/snt-malaria/issues/229)) ([d8128d7](https://github.com/BLSQ/snt-malaria/commit/d8128d7b26e06e81a42f8e18cc3ec1ce195c8ec6))
* SNT-379 preview rules matching org units ([#232](https://github.com/BLSQ/snt-malaria/issues/232)) ([cfe3f26](https://github.com/BLSQ/snt-malaria/commit/cfe3f26a9d5bf1508cc3eb4b21dfb1f0d7cfb39c))


### Bug Fixes

* Fix folder casing ([#236](https://github.com/BLSQ/snt-malaria/issues/236)) ([a5a3501](https://github.com/BLSQ/snt-malaria/commit/a5a350177decd02809715515c607b852a08b8772))
* **impact:** scroll warning section, consistent styling ([#249](https://github.com/BLSQ/snt-malaria/issues/249)) ([7a4df76](https://github.com/BLSQ/snt-malaria/commit/7a4df76a49f885c30a583ced412700e8943784b1))
* **impact:** SNT-392 use django's connections.databases for dynamic impact connections ([#241](https://github.com/BLSQ/snt-malaria/issues/241)) ([9fd6936](https://github.com/BLSQ/snt-malaria/commit/9fd693617f3e7c026eba3eff2d8da45162e21700))
* **scripts:** remove select_related and add logging ([#240](https://github.com/BLSQ/snt-malaria/issues/240)) ([6f74f36](https://github.com/BLSQ/snt-malaria/commit/6f74f36cd171746bf5a0006659a0bdca2d2e6b70))
* SNT-335 remove duplicate queries ([#231](https://github.com/BLSQ/snt-malaria/issues/231)) ([d976722](https://github.com/BLSQ/snt-malaria/commit/d976722f37da9f5a1c54e217003b68494b8e3242))
* SNT-369 fix cost assumptions and assignment with no rules ([#222](https://github.com/BLSQ/snt-malaria/issues/222)) ([89c2942](https://github.com/BLSQ/snt-malaria/commit/89c2942089b160508969763c50fc0afd8b03923d))
* SNT-375: Order org units by depth ([#223](https://github.com/BLSQ/snt-malaria/issues/223)) ([8a72e9d](https://github.com/BLSQ/snt-malaria/commit/8a72e9d865c400a1ddc091348d031327f4f69269))
* SNT-376 Fix-org-unit-scope-selection ([#227](https://github.com/BLSQ/snt-malaria/issues/227)) ([a4a6a29](https://github.com/BLSQ/snt-malaria/commit/a4a6a295bcb10f40926ab38f99e4bd990ba09d1a))

## [2.8.0](https://github.com/BLSQ/snt-malaria/compare/2.7.1...2.8.0) (2026-03-11)


### Features

* [SNT-305] add `ScenarioRule` PATCH API endpoint ([#199](https://github.com/BLSQ/snt-malaria/issues/199)) ([deea605](https://github.com/BLSQ/snt-malaria/commit/deea605911847c0453b8cc5ebcbb46c5e17063a2))
* `ScenarioRule` endpoint for GET ([#193](https://github.com/BLSQ/snt-malaria/issues/193)) ([904c640](https://github.com/BLSQ/snt-malaria/commit/904c640fbc67e4f81feeea7d66f39bf90f504070))
* add `ScenarioRule` to admin + fix serializers ([#196](https://github.com/BLSQ/snt-malaria/issues/196)) ([d54db04](https://github.com/BLSQ/snt-malaria/commit/d54db04de5654379a99226e974c84938b68e7ffb))
* add models for rule-based scenarios ([#190](https://github.com/BLSQ/snt-malaria/issues/190)) ([c2f7548](https://github.com/BLSQ/snt-malaria/commit/c2f7548d28bfb330076f2f74553e6783acb923d3))
* add SNT permissions - backend ([#179](https://github.com/BLSQ/snt-malaria/issues/179)) ([5a544cc](https://github.com/BLSQ/snt-malaria/commit/5a544cc990f2f5d6aef3a5c1249fac93542d765a))
* SNT-269 when creating a scenario we should force users to give the scenario a name ([#182](https://github.com/BLSQ/snt-malaria/issues/182)) ([17bfe6d](https://github.com/BLSQ/snt-malaria/commit/17bfe6d9cd4384b5ef9ffa689b3715ad39484e5c))
* SNT-275 Don't display N/A if value is 0 ([#183](https://github.com/BLSQ/snt-malaria/issues/183)) ([c65a726](https://github.com/BLSQ/snt-malaria/commit/c65a726a1968b3309710cbb3f538f2a1b05321f5))
* SNT-285 i can create a assignment rule ([#191](https://github.com/BLSQ/snt-malaria/issues/191)) ([ec959f0](https://github.com/BLSQ/snt-malaria/commit/ec959f0b17d2d53521e72914ae47f4bf60a9a40a))
* SNT-286 - add `ScenarioRules` DELETE API endpoint ([#200](https://github.com/BLSQ/snt-malaria/issues/200)) ([94257c0](https://github.com/BLSQ/snt-malaria/commit/94257c0075f1ee2fac5611022fc49329a63cd034))
* SNT-286 i can delete a rule ([#203](https://github.com/BLSQ/snt-malaria/issues/203)) ([477bf79](https://github.com/BLSQ/snt-malaria/commit/477bf793b21adc988036495aa3bc14f73c4d9e17))
* SNT-288 i see persisted rules ([#198](https://github.com/BLSQ/snt-malaria/issues/198)) ([86bbe2c](https://github.com/BLSQ/snt-malaria/commit/86bbe2cb7d807564a308d6437b13cb2bf6a8138e))
* SNT-291 i can define exceptions for a rule ([#206](https://github.com/BLSQ/snt-malaria/issues/206)) ([5957169](https://github.com/BLSQ/snt-malaria/commit/5957169e2b95f8b249113b3c66b17939eec92223))
* SNT-293 impact data integration ([aa4b889](https://github.com/BLSQ/snt-malaria/commit/aa4b8895beeb986146f9cb1cec8f3ab386fd833a))
* SNT-294 users can define scales with a UI in which they can select range and colors ([#194](https://github.com/BLSQ/snt-malaria/issues/194)) ([f4a04b8](https://github.com/BLSQ/snt-malaria/commit/f4a04b8d9847805df03b18d646d5552b8d301b50))
* SNT-301: Add population data to budget ([#189](https://github.com/BLSQ/snt-malaria/issues/189)) ([b52598b](https://github.com/BLSQ/snt-malaria/commit/b52598b68878593c120a56679a3f4fd0158c56b2))
* SNT-304 create ScenarioRules ([#197](https://github.com/BLSQ/snt-malaria/issues/197)) ([f393cb7](https://github.com/BLSQ/snt-malaria/commit/f393cb78b34c4bed6e02e8e4de977a4dacf4322b))
* SNT-307 add `ScenarioRules` reorder endpoint ([#205](https://github.com/BLSQ/snt-malaria/issues/205)) ([449b492](https://github.com/BLSQ/snt-malaria/commit/449b492e6069d927c3bf51d7fe58c79a5e1460bd))
* SNT-307 I can reorder rules inside a scenario ([d7f6d2a](https://github.com/BLSQ/snt-malaria/commit/d7f6d2ab26ff3921126f6771c382013e33217d5f))
* SNT-316 Update interventions ([#202](https://github.com/BLSQ/snt-malaria/issues/202)) ([134434a](https://github.com/BLSQ/snt-malaria/commit/134434abbd7c31f1cb5b6ec890df18514d51f88f))
* SNT-317 update CI for develop ([#207](https://github.com/BLSQ/snt-malaria/issues/207)) ([28aa761](https://github.com/BLSQ/snt-malaria/commit/28aa761ca45af501901d862881352f26e513cdab))
* SNT-318 show intervention assignment map ([#204](https://github.com/BLSQ/snt-malaria/issues/204)) ([e8a6a4b](https://github.com/BLSQ/snt-malaria/commit/e8a6a4b52b7138115d8b42c1197d5a0ecbfbce0c))
* SNT-328 duplicate `ScenarioRules` ([#210](https://github.com/BLSQ/snt-malaria/issues/210)) ([b0bf931](https://github.com/BLSQ/snt-malaria/commit/b0bf9311328f35f8a47472b2216f70095e4f2ee8))
* SNT-349 use the rule color to tint district assignments ([#215](https://github.com/BLSQ/snt-malaria/issues/215)) ([dcb6bde](https://github.com/BLSQ/snt-malaria/commit/dcb6bde8f59add50e4345828a006be75799c4a75))
* SNT-355 permissions on settings page ([#216](https://github.com/BLSQ/snt-malaria/issues/216)) ([e2ff0bd](https://github.com/BLSQ/snt-malaria/commit/e2ff0bd52efed2f24af7580f8da608352eb7801e))
* SNT-356 permissions scenario list page ([#214](https://github.com/BLSQ/snt-malaria/issues/214)) ([08913ed](https://github.com/BLSQ/snt-malaria/commit/08913ed01e0ba82594b478941d871b8e28eeb0d9))


### Bug Fixes

* Demo account recreate script ([3ab68c9](https://github.com/BLSQ/snt-malaria/commit/3ab68c993a29ec18592ab074d2d1dd9f1a43572a))
* Handle soft deletable models in demo creation script ([#195](https://github.com/BLSQ/snt-malaria/issues/195)) ([80435a4](https://github.com/BLSQ/snt-malaria/commit/80435a4da369f90dcf4758954a89ccd0b455f6b4))
* SNT-332 update Scenario unicity constraint to handle soft deletion ([#208](https://github.com/BLSQ/snt-malaria/issues/208)) ([1913e50](https://github.com/BLSQ/snt-malaria/commit/1913e506637efe07d386a61c9c7e3450a8ff11c0))

## [2.7.1](https://github.com/BLSQ/snt-malaria/compare/2.7.0...2.7.1) (2026-02-11)


### Bug Fixes

* **core:** Fix release pipeline ([#184](https://github.com/BLSQ/snt-malaria/issues/184)) ([2a09a38](https://github.com/BLSQ/snt-malaria/commit/2a09a380db40d73a13f53d2a13a6f50c9bc49627))

## [2.7.0](https://github.com/BLSQ/snt-malaria/compare/2.6.0...2.7.0) (2026-02-05)


### Features

* SNT-261 i can create a new metric layer ([#176](https://github.com/BLSQ/snt-malaria/issues/176)) ([26ea6c5](https://github.com/BLSQ/snt-malaria/commit/26ea6c51f2a73d910ffacb7c100d4f949ac95f82))

## [2.6.0](https://github.com/BLSQ/snt-malaria/compare/2.5.0...2.6.0) (2026-01-27)


### Features

* Add dummy population for DRC ([#138](https://github.com/BLSQ/snt-malaria/issues/138)) ([baf7766](https://github.com/BLSQ/snt-malaria/commit/baf7766195055de732afe9b66acc5cfb15af9018))
* Allow to override interventions for an account ([#137](https://github.com/BLSQ/snt-malaria/issues/137)) ([dcbec33](https://github.com/BLSQ/snt-malaria/commit/dcbec339f673b87aef8da11f8e2541461d5b6ed9))
* **data:** SNT-268 Update demo dummy data for BFA ([#171](https://github.com/BLSQ/snt-malaria/issues/171)) ([a774321](https://github.com/BLSQ/snt-malaria/commit/a774321cd76f546307821cfadacb84f75d7d5578))
* **frontend:** SNT-230 use short name for intervention map tooltip ([#161](https://github.com/BLSQ/snt-malaria/issues/161)) ([5d0e292](https://github.com/BLSQ/snt-malaria/commit/5d0e29277efa624db97b185de60a42aeb4a104ce))
* Snt 203 apply cost overrides ([#142](https://github.com/BLSQ/snt-malaria/issues/142)) ([1f0f04d](https://github.com/BLSQ/snt-malaria/commit/1f0f04d4cd504d151e6e55f8d18d12c1510ff4b5))
* SNT-170: Import population metadata ([#144](https://github.com/BLSQ/snt-malaria/issues/144)) ([c5c6aca](https://github.com/BLSQ/snt-malaria/commit/c5c6acaeb8d9a4a839c985db22b64363425b805a))
* SNT-179 lock a scenario ([#158](https://github.com/BLSQ/snt-malaria/issues/158)) ([235326e](https://github.com/BLSQ/snt-malaria/commit/235326e909f48d088e336b251434ec329e392a56))
* SNT-198 import nsp fine tunnings ([#132](https://github.com/BLSQ/snt-malaria/issues/132)) ([ec32e18](https://github.com/BLSQ/snt-malaria/commit/ec32e18e36ed4bb89e866fe781d54d5414214d31))
* SNT-201 show cost override settings panel ([#134](https://github.com/BLSQ/snt-malaria/issues/134)) ([a596fe7](https://github.com/BLSQ/snt-malaria/commit/a596fe7112a38b24565d2a6f52bd9da78a3a30c2))
* SNT-210 Add a cron job to recreate "demo" account every night ([#140](https://github.com/BLSQ/snt-malaria/issues/140)) ([7384d34](https://github.com/BLSQ/snt-malaria/commit/7384d34494d3d40beb5633c54f749fabe5357c59))
* SNT-211 improve data for burkina faso demo account ([#135](https://github.com/BLSQ/snt-malaria/issues/135)) ([5fca75a](https://github.com/BLSQ/snt-malaria/commit/5fca75add2bcea23f30d6f32823d461819495897))
* SNT-218: UI overflow improvement ([#141](https://github.com/BLSQ/snt-malaria/issues/141)) ([0d78ac3](https://github.com/BLSQ/snt-malaria/commit/0d78ac3106873d83d13bb23a21fa4fdfa696ff7f))
* SNT-220 improve charts legend display ([#143](https://github.com/BLSQ/snt-malaria/issues/143)) ([5a5ffb5](https://github.com/BLSQ/snt-malaria/commit/5a5ffb534fa306c174b50e9c77ba1d3bb6989d64))
* SNT-224: User can view the cost configuration on the cost settings page ([#154](https://github.com/BLSQ/snt-malaria/issues/154)) ([b405c83](https://github.com/BLSQ/snt-malaria/commit/b405c837ecc508d0a42c9cc6ab0d66e1e9836acf))
* SNT-234 intervention plan editable map per category ([#165](https://github.com/BLSQ/snt-malaria/issues/165)) ([2ff13f0](https://github.com/BLSQ/snt-malaria/commit/2ff13f0446db958ce2ab5cba3edb03a5ba4468f3))
* SNT-236: Set intervention id when saving intervention costs ([#159](https://github.com/BLSQ/snt-malaria/issues/159)) ([e723981](https://github.com/BLSQ/snt-malaria/commit/e723981ae0a6276963adf65264fd7d0bbf0ea9bf))
* SNT-238 Add utility to dummy metadata and handle when importing ([#160](https://github.com/BLSQ/snt-malaria/issues/160)) ([04768f3](https://github.com/BLSQ/snt-malaria/commit/04768f38b5cae1f027cd7bd524291ffac87a80ed))
* SNT-241: update BFA dummy scenario plan ([#162](https://github.com/BLSQ/snt-malaria/issues/162)) ([8d185ec](https://github.com/BLSQ/snt-malaria/commit/8d185eca7b5d668b713cbd9d02de52cd371fbdc2))
* SNT-260 As a user i can access a list of available layers ([#167](https://github.com/BLSQ/snt-malaria/issues/167)) ([2ed36c2](https://github.com/BLSQ/snt-malaria/commit/2ed36c2e8c13284411cd00c7b91dcfbff561ab9f))
* SNT-267: Use roboto font ([#166](https://github.com/BLSQ/snt-malaria/issues/166)) ([f25944c](https://github.com/BLSQ/snt-malaria/commit/f25944cd3945f0be3aec89254ca228b39750d7d7))
* SNT-279 Hide metric type settings behind dev feature flag ([#177](https://github.com/BLSQ/snt-malaria/issues/177)) ([651cebe](https://github.com/BLSQ/snt-malaria/commit/651cebe1a46f91c1a6bcc9685b2ef4bb656a85f1))
* SNT-64: Import metric type update, add or create instead of destructive ([#174](https://github.com/BLSQ/snt-malaria/issues/174)) ([04533f5](https://github.com/BLSQ/snt-malaria/commit/04533f59ae0b27813b63b3265180ef58f15c392b))


### Bug Fixes

* **deploy:** Update deployment python deploy version ([#172](https://github.com/BLSQ/snt-malaria/issues/172)) ([b2b4259](https://github.com/BLSQ/snt-malaria/commit/b2b42590e241b7231f686ea2469d67b6d3e944b6))
* SNT-121 Improve NSP Import ([#136](https://github.com/BLSQ/snt-malaria/issues/136)) ([f3b7473](https://github.com/BLSQ/snt-malaria/commit/f3b7473183c7ce21be0510319604a443fc65adf9))
* SNT-217 Setup scripts fine tuning ([#139](https://github.com/BLSQ/snt-malaria/issues/139)) ([cf87b1c](https://github.com/BLSQ/snt-malaria/commit/cf87b1cd3b323643a36ba750d55f5e036ec52aa9))
* SNT-246 Round numbers on hover to 2 decimales ([#169](https://github.com/BLSQ/snt-malaria/issues/169)) ([a737302](https://github.com/BLSQ/snt-malaria/commit/a7373025f1003373a86260503d3c0b877135a335))
* SNT-248: Accept strictly greater and smaller than ([#170](https://github.com/BLSQ/snt-malaria/issues/170)) ([4ccd756](https://github.com/BLSQ/snt-malaria/commit/4ccd75674cbf345decf6237f0e98fe7980d947c6))
* SNT-255: Use short name in legend and tooltip of intervention plan map ([#168](https://github.com/BLSQ/snt-malaria/issues/168)) ([a261e17](https://github.com/BLSQ/snt-malaria/commit/a261e17a9de5124af9ddb6449bebc2491e0140f7))
* SNT-273: Update message when adding assignment to plan ([#173](https://github.com/BLSQ/snt-malaria/issues/173)) ([2c9eba0](https://github.com/BLSQ/snt-malaria/commit/2c9eba08bb88e89d221549cf07965f96ef1a3711))
* Some typos, store cost input on the budget ([#148](https://github.com/BLSQ/snt-malaria/issues/148)) ([0b0c693](https://github.com/BLSQ/snt-malaria/commit/0b0c69333cc1a0530d861e595c95d9012eecb850))

## [2.5.0](https://github.com/BLSQ/snt-malaria/compare/2.4.0...2.5.0) (2025-12-02)


### Features

* Remove cache duration and only keep staleTime when it makes sense ([#117](https://github.com/BLSQ/snt-malaria/issues/117)) ([549f373](https://github.com/BLSQ/snt-malaria/commit/549f373b178fd7f13b94ff3c346a1ef093419c86))
* SNT-178: Add customize button on intervention plan map ([#116](https://github.com/BLSQ/snt-malaria/issues/116)) ([3c14d38](https://github.com/BLSQ/snt-malaria/commit/3c14d381f31fbf69adb820b7833a87520af14b28))
* SNT-184 display the total budget on the scenario details page ([#128](https://github.com/BLSQ/snt-malaria/issues/128)) ([6191900](https://github.com/BLSQ/snt-malaria/commit/619190059d5add0d0c5272eb78d967151d4f01b0))
* SNT-185 Update snt_malaria_budgeting package version ([#121](https://github.com/BLSQ/snt-malaria/issues/121)) ([9b06945](https://github.com/BLSQ/snt-malaria/commit/9b0694543faea4b3c79f0fe89b4e5f32d54f9d30))
* SNT-186 endpoint for nsp csv intervention assignments ([#122](https://github.com/BLSQ/snt-malaria/issues/122)) ([25b04b4](https://github.com/BLSQ/snt-malaria/commit/25b04b41615af585d6cd1e41801ecc4dc79e41e9))
* SNT-187 users can download a csv template to manually set up an intervention plan ([c2f187a](https://github.com/BLSQ/snt-malaria/commit/c2f187a4f8c1a749a5a95d63da6a482e71641d87))
* SNT-188 users can import a csv intervention plan ([#124](https://github.com/BLSQ/snt-malaria/issues/124)) ([56c242b](https://github.com/BLSQ/snt-malaria/commit/56c242bfa6cd0d3735be3ee4ece5771800d0166a))
* SNT-189 users can see the cost breakdown per org unit ([#127](https://github.com/BLSQ/snt-malaria/issues/127)) ([330bb09](https://github.com/BLSQ/snt-malaria/commit/330bb09426ccedf5db424c08b79df5d3377779bf))


### Bug Fixes

* Add all population metrics to BurkinaFaso dummies ([#130](https://github.com/BLSQ/snt-malaria/issues/130)) ([7714570](https://github.com/BLSQ/snt-malaria/commit/7714570144b51798f7a510662d3afb451a146af1))
* Don´t break the scenario page if there are no metrics ([#119](https://github.com/BLSQ/snt-malaria/issues/119)) ([c7b80c7](https://github.com/BLSQ/snt-malaria/commit/c7b80c7f779f7587638ae049ac5bf2c68f06ab85))
* import NSP, target org units from project ([#131](https://github.com/BLSQ/snt-malaria/issues/131)) ([a5258fd](https://github.com/BLSQ/snt-malaria/commit/a5258fde15a585a10bfff2935d8b7c0cef26d847))
* Prevent infinite loop in scenario side map ([#120](https://github.com/BLSQ/snt-malaria/issues/120)) ([fee336c](https://github.com/BLSQ/snt-malaria/commit/fee336c3e432e71e075dc272307fcb596aeb01dc))

## [2.4.0](https://github.com/BLSQ/snt-malaria/compare/2.3.0...2.4.0) (2025-11-03)


### Features

* Add API endpoint to calculate budget ([#103](https://github.com/BLSQ/snt-malaria/issues/103)) ([69607f3](https://github.com/BLSQ/snt-malaria/commit/69607f39a1a0111e91ff9a3a7eed993e5abd3e57))
* create budgeting models ([#107](https://github.com/BLSQ/snt-malaria/issues/107)) (SNT-160) ([65a3b4f](https://github.com/BLSQ/snt-malaria/commit/65a3b4f2e8cd3abf24fe0edafe2f68fe870a64ca))
* SNT-121 Add run budget button no action yet ([#75](https://github.com/BLSQ/snt-malaria/issues/75)) ([98323f3](https://github.com/BLSQ/snt-malaria/commit/98323f3ef5be9eba585ac29354f05ee388b68292))
* SNT-122, SNT-123, SNT-124 metric selection per intervention ([#104](https://github.com/BLSQ/snt-malaria/issues/104)) ([82f4828](https://github.com/BLSQ/snt-malaria/commit/82f4828e48714677aa238c8b999a45136913ac73))
* SNT-127 Edit detailed cost per intervention ([#92](https://github.com/BLSQ/snt-malaria/issues/92)) ([26ce277](https://github.com/BLSQ/snt-malaria/commit/26ce2778f9a58f35de012d47e19a62a9f7faab36))
* SNT-147 Validate name and show error ([#98](https://github.com/BLSQ/snt-malaria/issues/98)) ([5cc1654](https://github.com/BLSQ/snt-malaria/commit/5cc1654d0d1122e7677509bed3935257e040792a))
* SNT-152 manage year for costing ([#110](https://github.com/BLSQ/snt-malaria/issues/110)) ([6661f8e](https://github.com/BLSQ/snt-malaria/commit/6661f8ea17a625f9c1e2b5f3bd2814c55f809250))
* SNT-154 increase map sizes ([#101](https://github.com/BLSQ/snt-malaria/issues/101)) ([9b9c3b9](https://github.com/BLSQ/snt-malaria/commit/9b9c3b94b39fc214a944b50c1d569350519761ac))
* SNT-156 Use the budget function package in the backend ([#108](https://github.com/BLSQ/snt-malaria/issues/108)) ([7ece984](https://github.com/BLSQ/snt-malaria/commit/7ece984ad76bed8d112d743ad7b6effa12626b34))
* SNT-157 define a period for a scenario ([#106](https://github.com/BLSQ/snt-malaria/issues/106)) ([6bc3140](https://github.com/BLSQ/snt-malaria/commit/6bc3140b9c348fac3d8b6c67f427de577061ce69))
* SNT-159 Replace open field for unit by a select ([#105](https://github.com/BLSQ/snt-malaria/issues/105)) ([77969f3](https://github.com/BLSQ/snt-malaria/commit/77969f35636e122187e8092ebe262f00497ad1a6))
* SNT-171 update fe response and request for budgeting ([#112](https://github.com/BLSQ/snt-malaria/issues/112)) ([51a03ce](https://github.com/BLSQ/snt-malaria/commit/51a03ce6d5b7ea5b86fb95d84f3f3b5e26daaa36))
* SNT-172 select unselect org units from intervention plan map ([#113](https://github.com/BLSQ/snt-malaria/issues/113)) ([892c8c1](https://github.com/BLSQ/snt-malaria/commit/892c8c1b50891e20c2250b3eb6c50ed7ebb8fdbb))
* SNT-173 refinements on budgets ([#115](https://github.com/BLSQ/snt-malaria/issues/115)) ([3317105](https://github.com/BLSQ/snt-malaria/commit/3317105a830e4fba1ff994f8fe7e06d355731b93))


### Bug Fixes

* Fix migration ([#114](https://github.com/BLSQ/snt-malaria/issues/114)) ([9e055fa](https://github.com/BLSQ/snt-malaria/commit/9e055fad076fc4bf2e24a841d1776fb479ba2233))

## [2.3.0](https://github.com/BLSQ/snt-malaria/compare/2.2.0...2.3.0) (2025-09-23)


### Features

* SNT-125 setting page for costs ([b7a3182](https://github.com/BLSQ/snt-malaria/commit/b7a3182fe3e58eb388a38ff06647b7b3105dd276))
* SNT-126 Edit cost per intervention covers only total cost for now ([3a9e657](https://github.com/BLSQ/snt-malaria/commit/3a9e657d2c900bcf32b8784437ed8426e2105f5d))
* SNT-134 Show intervention plan map by default & SNT-136: Improve tooltip on main map when data is missing ([b2a18bc](https://github.com/BLSQ/snt-malaria/commit/b2a18bccdc5c3b89a0653548b786f2199dbd2dcb))
* SNT-145: Share state between map and list ([#91](https://github.com/BLSQ/snt-malaria/issues/91)) ([9aafe16](https://github.com/BLSQ/snt-malaria/commit/9aafe161402213c3b10bc47109709540e1aea720))
* SNT-146: Display amount of districts added to plan ([#93](https://github.com/BLSQ/snt-malaria/issues/93)) ([529cd37](https://github.com/BLSQ/snt-malaria/commit/529cd378e3158f8862b14c3573059e06d37933f3))
* SNT-149 refine map zoom step size ([#94](https://github.com/BLSQ/snt-malaria/issues/94)) ([c16f49a](https://github.com/BLSQ/snt-malaria/commit/c16f49aeb00332d1c4626aecfd73fee8fda9588e))
* SNT-150: Allow query less or equal ([#95](https://github.com/BLSQ/snt-malaria/issues/95)) ([3ecfd35](https://github.com/BLSQ/snt-malaria/commit/3ecfd35d81959e1c37b149046081d17011d11871))
* SNT-151 Empty selection when filter doesn't return anything ([#96](https://github.com/BLSQ/snt-malaria/issues/96)) ([b621fd2](https://github.com/BLSQ/snt-malaria/commit/b621fd24461a9cbde6bfa6643154d8e987f1355d))


### Bug Fixes

* SNT-133 Clean up setuper script ([ea93448](https://github.com/BLSQ/snt-malaria/commit/ea934484fa2f8989e71597875f86ce31d36d66ff))
* SNT-138: Improve logs when importing metrics ([ed5e776](https://github.com/BLSQ/snt-malaria/commit/ed5e7760f966836e416a4a7ab0aff2d70f59e256))
* SNT-141 fix ordinal string legend map color ([5e9d66b](https://github.com/BLSQ/snt-malaria/commit/5e9d66bfc3c4dae8c1c6e187249a0d7b9f6e6fc1))
* SNT-142: re-fetch scenario on title change ([#97](https://github.com/BLSQ/snt-malaria/issues/97)) ([c6e5f3c](https://github.com/BLSQ/snt-malaria/commit/c6e5f3ca19544eea4350c3475b8f664f8bc3498b))
* Update dummy datasets to correctly display data ([#88](https://github.com/BLSQ/snt-malaria/issues/88)) ([7c1ddc9](https://github.com/BLSQ/snt-malaria/commit/7c1ddc9217711abc5ffd553e9073e5a33ebedf3e))

## [2.2.0](https://github.com/BLSQ/snt-malaria/compare/2.1.0...2.2.0) (2025-08-29)


### Features

* [Front] As a user I can see the details of an org unit when clicking it's shape ([6829311](https://github.com/BLSQ/snt-malaria/commit/68293111763ad14cb93f49efefc6bd3e21e5fed3))
* [Front] Improve the design of the Intervention Mix + Plan + Budget sections ([6dca537](https://github.com/BLSQ/snt-malaria/commit/6dca537cdcbc034a4cb4d6799a5808b010c10e90))
* Add a admin page to manually launch metrics... ([ebf1810](https://github.com/BLSQ/snt-malaria/commit/ebf1810c096d014d0bfb688bf0cf7b886d9a4f0f))
* Add API endpoint for Scenarios ([b5f840f](https://github.com/BLSQ/snt-malaria/commit/b5f840fa11d1701f556313935a5ea7e46380bfa9))
* Add API endpoints for Intervention and InterventionCategory ([9874612](https://github.com/BLSQ/snt-malaria/commit/987461258b93ab35ec391eab75036edacdb4f057))
* Add coloring and legends for all metrics ([28c7c5a](https://github.com/BLSQ/snt-malaria/commit/28c7c5a6baf587616659a4798222584d7ad5b97b))
* Add scale and legend type when importing metrics ([8bafb3c](https://github.com/BLSQ/snt-malaria/commit/8bafb3cf12041abde726cad6cc472e769f9f06dd))
* Add side maps ([aa51986](https://github.com/BLSQ/snt-malaria/commit/aa5198663488e6536e5d9a31aff727a7411e0b0f))
* Add the budget part ([ada2dbc](https://github.com/BLSQ/snt-malaria/commit/ada2dbc8c4f9bf465cd849951b1f6ce8667832bc))
* As a user I can select multiple interventions from the same category ([add0796](https://github.com/BLSQ/snt-malaria/commit/add079674e93ce29594d396d3b21bb04a3ea8d11))
* Create a "default" scenario for Burkina Faso ([fe63ef6](https://github.com/BLSQ/snt-malaria/commit/fe63ef6dc0922ae653d66f4fa2fa5af013705d22))
* custom drawer style ([ce3c622](https://github.com/BLSQ/snt-malaria/commit/ce3c622b3c6ab31a684379ee763c334a12869373))
* Fetch datasets from OpenHEXA v1 ([d40b06a](https://github.com/BLSQ/snt-malaria/commit/d40b06a5bc49d3bc3cb287cd8096b203951928d3))
* Implement the "Apply intervention mix" button with the API that goes with it ([b696854](https://github.com/BLSQ/snt-malaria/commit/b696854c9fcd237bf65a2be52982d0c23f189b04))
* Implement the "Intervention plan" section ([ee1e411](https://github.com/BLSQ/snt-malaria/commit/ee1e411b51a3dc4be3df28fd4bb652a88edbf8f5))
* Import all other metrics for BFA + SNT-31 Allow filtering of OUs on multiple filter rules ([2db7b96](https://github.com/BLSQ/snt-malaria/commit/2db7b96ceaa99ebfa831fda6a30e6cc96975221c))
* Import metrics form OpenHEXA ([f21cfc9](https://github.com/BLSQ/snt-malaria/commit/f21cfc9fbfc4be3dfe004db26688f50d51da7953))
* Improve map legends (align with designs) ([614257c](https://github.com/BLSQ/snt-malaria/commit/614257c7f7d6504e07677c88801d23a3e613cea7))
* Improvement of LayersDrawer + allow selection of OUs based on rule ([7f43723](https://github.com/BLSQ/snt-malaria/commit/7f43723c3a83efed710bed48e57a394a283dcfe7))
* Override interventions mix for a selected orgUnit when mix applied ([cc0dfea](https://github.com/BLSQ/snt-malaria/commit/cc0dfeae7f0b9ac8f674b9b584ec661abc3af013))
* Skeleton of the planning page ([f72ab4e](https://github.com/BLSQ/snt-malaria/commit/f72ab4e2bf868cb147e58e632b570a50331358c3))
* Snt 106 merge branch snt malario to iaso codebase ([78020f6](https://github.com/BLSQ/snt-malaria/commit/78020f669e6801a76b56b6f6b6c2c22c94d90795))
* update colors for covariants and layouts on map ([a0fd460](https://github.com/BLSQ/snt-malaria/commit/a0fd4607feaef7df52dc90cc384ed0fe5632a92f))
* Update the intervention seed script with correct data ([a86d578](https://github.com/BLSQ/snt-malaria/commit/a86d57831b01e9052bda163bb9675f59965724b2))


### Bug Fixes

* [Front] As a user I can manage scenarios ([b9dfabd](https://github.com/BLSQ/snt-malaria/commit/b9dfabd506a3835193cf432d9dd9e6bbc3e0af2a))
* [Front] As a user I can see the list of possible interventions ([2cc6169](https://github.com/BLSQ/snt-malaria/commit/2cc61699466971a2df528acde3be260726279a8c))
* Add trailing / to avoid redirects ([6c1caab](https://github.com/BLSQ/snt-malaria/commit/6c1caabc7a14546ae4f66078dc59bdfe69c63486))
* Black ([0b9839a](https://github.com/BLSQ/snt-malaria/commit/0b9839affcd5c1ebad6968d37fe437755341fa77))
* Black formatting ([a7df4e6](https://github.com/BLSQ/snt-malaria/commit/a7df4e63c90675135b8e30a44066003b445833ff))
* Change SNT web app layout ([cc9e226](https://github.com/BLSQ/snt-malaria/commit/cc9e22634c6f68fa49344476af5f421fbe7eb0a9))
* Correctly use Django Rest Framework's destroy action ([ea66a3f](https://github.com/BLSQ/snt-malaria/commit/ea66a3fad0a0ca63f5bc7793d37b73d8ea5e2092))
* Deploy script ([0a4adde](https://github.com/BLSQ/snt-malaria/commit/0a4addee64e40d4584156caa8860ba36c3a6aa1b))
* Display a list of selected districts and be able to remove one or clear the selection ([fac9265](https://github.com/BLSQ/snt-malaria/commit/fac9265cdac4d6b7d51d852d1c7d0704627978b3))
* Don't round anything in the script ([8444d78](https://github.com/BLSQ/snt-malaria/commit/8444d78c8a1863e2e650911e6d579d164dcedaee))
* Fix PR reviews ([f651fdd](https://github.com/BLSQ/snt-malaria/commit/f651fdd8a40daff0beb154134e630355ecca7d04))
* import_openhexa_metrics Django command ([cbf1326](https://github.com/BLSQ/snt-malaria/commit/cbf1326af2fcd3a2648713af1683bbe44d1aa324))
* LayersDrawer maxHeight ([336a61d](https://github.com/BLSQ/snt-malaria/commit/336a61db377a6b75677ee68282ab3ef7cc17ed65))
* Move release-please.yml to correct location ([#78](https://github.com/BLSQ/snt-malaria/issues/78)) ([3c980bf](https://github.com/BLSQ/snt-malaria/commit/3c980bfa74732ff975b4fe7e6e2b3d99215b26ed))
* typo ([6f825d1](https://github.com/BLSQ/snt-malaria/commit/6f825d1a471860c5a2d381f8f1e6188f6ae817d4))
* typo ([04a5255](https://github.com/BLSQ/snt-malaria/commit/04a5255261deb6d6e495d5c2601c98e395e94e2e))
