// tests/golden/audit-v19.22.golden.js -- pinned outputs for the 32 audit fixtures (RC1, F3c).
// Inputs: tests/fixtures/audit-v19.22 (SHA-256 per file below), each plan's own path count
// (5,000; case 17: 10,000), the adapter's fixed seed SEED_BASE = 0x5f3759df, and each file's own
// return, volatility and inflation assumptions. Outputs from tests/golden/golden-lib.js.
// RULE: an expected value changes ONLY with a dated entry in `changes` explaining why. Never
// regenerate this file just to make the test pass.
module.exports = {
  seedBase: 0x5f3759df,
  baseline: 'v20.0 bd342235 (2026-12-11)',
  plans: {
 "01-staggered.json": {
  "sha256": "829c516c049ca39d04cefd07cda610653aa2e457d0c9897f0a9fd007271a27ec",
  "n": 5000,
  "success": 0,
  "funded": 0,
  "depleted": 0,
  "shortfall": 5000,
  "score": 0,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "02-windfall.json": {
  "sha256": "1bab07c9ea9602b3a357189ed82989e78593bd05ec568912462e79170d990fee",
  "n": 5000,
  "success": 0,
  "funded": 0,
  "depleted": 5000,
  "shortfall": 5000,
  "score": 0,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "03-end-age.json": {
  "sha256": "3dda78f9854e733c5f00a87d528f8a4ee4969d71fc66731e1df9c19ca7c4901b",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "04-legacy-delay.json": {
  "sha256": "cb56bb3f898a8b10b64e8252898372f4dff079baf3dfe8929e426fed8e5520d5",
  "n": 5000,
  "success": 19,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 1,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "05-retire-55.json": {
  "sha256": "351dc202b848ad67c99dc3319b5506d5842d87b19c91a66f736da06212fe9eb1",
  "n": 5000,
  "success": 4994,
  "funded": 4994,
  "depleted": 6,
  "shortfall": 6,
  "score": 99,
  "verdictExact": "On Track",
  "cutPaths": 4230
 },
 "06-no-cuts.json": {
  "sha256": "e761eef26eb76bb2f3fd3ff2f9699193c97cf6216e98985c531352dbd896e795",
  "n": 5000,
  "success": 2807,
  "funded": 2807,
  "depleted": 2193,
  "shortfall": 2193,
  "score": 56,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "07-slowdown-only.json": {
  "sha256": "428c49fe7255c2eb6e38b3190f17e9c25ed142feedc86f0dee0e95876178bf55",
  "n": 5000,
  "success": 4734,
  "funded": 4734,
  "depleted": 266,
  "shortfall": 266,
  "score": 95,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "08-guardrails-only.json": {
  "sha256": "2ec052f01fd8470dfd2fa78aeabea80c91a9f9d7f4d3fffaf8170993574d4228",
  "n": 5000,
  "success": 4877,
  "funded": 4877,
  "depleted": 123,
  "shortfall": 123,
  "score": 98,
  "verdictExact": "On Track",
  "cutPaths": 4327
 },
 "09-floor-90.json": {
  "sha256": "413b6ae2c101804acd17a150b81da0f2a217367b794921878195af58e05721bd",
  "n": 5000,
  "success": 4940,
  "funded": 4940,
  "depleted": 60,
  "shortfall": 60,
  "score": 99,
  "verdictExact": "On Track",
  "cutPaths": 4230
 },
 "10-lower-returns.json": {
  "sha256": "ffc921ffb5cbd9c3dd515c6980cf8cb6b19b252087dd94273f866be804d30beb",
  "n": 5000,
  "success": 4988,
  "funded": 4988,
  "depleted": 12,
  "shortfall": 12,
  "score": 99,
  "verdictExact": "On Track",
  "cutPaths": 4566
 },
 "11-safe-estimate.json": {
  "sha256": "d021f32f8021ad7d4c7ceea9599d63ce63b0e5b5e40a24d49883a9a36c01953d",
  "n": 5000,
  "success": 4477,
  "funded": 4477,
  "depleted": 523,
  "shortfall": 523,
  "score": 90,
  "verdictExact": "Tight",
  "cutPaths": 4993
 },
 "12-partner-first.json": {
  "sha256": "c590ab6deba6a1e5477eb20be63bdf0c4156ddf68261e9052a58ee46a0ef6f32",
  "n": 5000,
  "success": 1632,
  "funded": 1632,
  "depleted": 3368,
  "shortfall": 3368,
  "score": 33,
  "verdictExact": "At Risk",
  "cutPaths": 5000
 },
 "13-primary-first.json": {
  "sha256": "d731594d97a1b72a8bc341ba7481c628e35e894a3a266f2c95c0143d022de821",
  "n": 5000,
  "success": 1632,
  "funded": 1632,
  "depleted": 3368,
  "shortfall": 3368,
  "score": 33,
  "verdictExact": "At Risk",
  "cutPaths": 5000
 },
 "14-partner-no-cuts.json": {
  "sha256": "3e1f5a59d15195d3507bf787f948965e21110bb5df5dab4983f260b77d210a8c",
  "n": 5000,
  "success": 84,
  "funded": 84,
  "depleted": 4916,
  "shortfall": 4916,
  "score": 2,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "15-primary-no-cuts.json": {
  "sha256": "de41113772440cd849a461dbbb0205e7c04ab90b1b8749289cf6f4dd8ff2f2a0",
  "n": 5000,
  "success": 84,
  "funded": 84,
  "depleted": 4916,
  "shortfall": 4916,
  "score": 2,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "16-default.json": {
  "sha256": "18a51f7d138fa10d385e3e94ea3fbfef1c828cb8abaeb742288ef975074bb699",
  "n": 5000,
  "success": 2517,
  "funded": 2517,
  "depleted": 2483,
  "shortfall": 2483,
  "score": 50,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "17-default-10k.json": {
  "sha256": "9bbb384404c56bdc7634eecf2bee90c90a47e7826aa92eb35b1bfc5165c5ccc0",
  "n": 10000,
  "success": 6413,
  "funded": 6413,
  "depleted": 3587,
  "shortfall": 3587,
  "score": 64,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "18-health-2435.json": {
  "sha256": "e49e2e52ed1b295600664584a01b4da0de4e0584f3bb6f40c930852fe7e52c42",
  "n": 5000,
  "success": 2517,
  "funded": 2517,
  "depleted": 2483,
  "shortfall": 2483,
  "score": 50,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "19-health-6000.json": {
  "sha256": "e44cba6b0556a7be74e10c2e1a16ff4e20e41295e7c14624fc00c821c56b164b",
  "n": 5000,
  "success": 1653,
  "funded": 1653,
  "depleted": 3347,
  "shortfall": 3347,
  "score": 33,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "20-default-at-99k.json": {
  "sha256": "9d2f02021ba2f52dbed5bec7caebf19dbc5a6fac759b2410f0ecdd15a5b9a1f7",
  "n": 5000,
  "success": 4490,
  "funded": 4490,
  "depleted": 510,
  "shortfall": 510,
  "score": 90,
  "verdictExact": "Tight",
  "cutPaths": 0
 },
 "21-health-at-99k.json": {
  "sha256": "4ad30620eb5265f55bfa423d6c0db23f98f25137d0f2c8349765acedf4658855",
  "n": 5000,
  "success": 3864,
  "funded": 3864,
  "depleted": 1136,
  "shortfall": 1136,
  "score": 77,
  "verdictExact": "Shaky",
  "cutPaths": 0
 },
 "22-default-guardrails.json": {
  "sha256": "936ef56f84336628ac5eb0f21dae31736081a9577de44d3c724dcdcb5556569d",
  "n": 5000,
  "success": 4908,
  "funded": 4908,
  "depleted": 92,
  "shortfall": 92,
  "score": 98,
  "verdictExact": "On Track",
  "cutPaths": 3929
 },
 "23-guardrails-at-127k.json": {
  "sha256": "54166dd8f866c5473726b31b38d9e0356705c9894fc342e7bf41fa851ac9693b",
  "n": 5000,
  "success": 4547,
  "funded": 4547,
  "depleted": 453,
  "shortfall": 453,
  "score": 91,
  "verdictExact": "On Track",
  "cutPaths": 4534
 },
 "24-fixed-at-127k.json": {
  "sha256": "0b4973bcc168f9af8542ab091c0d829a3eef045820a946aadf61ea6cc4d30fba",
  "n": 5000,
  "success": 2186,
  "funded": 2186,
  "depleted": 2814,
  "shortfall": 2814,
  "score": 44,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "25-floor-100.json": {
  "sha256": "263b2780b206a78c9b52cd731d0ec439024b113769acf46e6183f8bc22c20c28",
  "n": 5000,
  "success": 3184,
  "funded": 3184,
  "depleted": 1816,
  "shortfall": 1816,
  "score": 64,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "26-working-claimant.json": {
  "sha256": "3fe8f50acdc57cf2ab5e7edd7576a95a5ddea16db08ca5f9039006028087ae96",
  "n": 5000,
  "success": 2776,
  "funded": 2776,
  "depleted": 2225,
  "shortfall": 2224,
  "score": 56,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "27-income-type.json": {
  "sha256": "2793744337d1c703431b0465934f896184f5162fdb6a4d0696f58edeec0ca611",
  "n": 5000,
  "success": 1990,
  "funded": 1990,
  "depleted": 3010,
  "shortfall": 3010,
  "score": 40,
  "verdictExact": "At Risk",
  "cutPaths": 0
 },
 "28-dual-benefits.json": {
  "sha256": "3f08c2704de06450648f1209e4ce7ac0fc1663dbbf5cc3808a3fe4f1f76faea7",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "29-pension-start.json": {
  "sha256": "a0b9128191aa9da52b69beaeeb82abe14cd76815f19a5028161713739472a2d1",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "30-rmd-base.json": {
  "sha256": "1898d46a9186f36b83e568113bc87b10dc0b5627bbdf055fddd3580c538fac89",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "31-older-filer.json": {
  "sha256": "f4b480bac1051602a9298094f7cb4c3717700ae655c1718517cdc4af173a1fff",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 },
 "32-early-access.json": {
  "sha256": "490e71f4ad15590488bc16c843ae586bd747e14c451f88d30df1bbd4d3994dd9",
  "n": 5000,
  "success": 5000,
  "funded": 5000,
  "depleted": 0,
  "shortfall": 0,
  "score": 100,
  "verdictExact": "On Track",
  "cutPaths": 0
 }
},
  changes: [
    { date: '2026-12-11', stage: 'RC1 Stage 1 (F1)', plan: '26-working-claimant.json', field: 'success', from: 2775, to: 2776,
      reason: 'Path 3284 pays every bill and its balance reaches exactly $0 at the final birthday (age 70). Under Success Option A a $0 balance alone is not a failure, so it now counts as funded.' },
    { date: '2026-12-11', stage: 'RC1 Stage 1 (F1)', plan: '26-working-claimant.json', field: 'funded', from: 2775, to: 2776,
      reason: 'Same path as above: no year had an unpaid obligation, so it is funded. Score stays 56 (55.50% -> 55.52%).' }
  ]
};
