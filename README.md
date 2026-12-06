# Vaultguard

An original JavaScript controller for [battle.training](https://battle.training), built with OpenAI Codex. It uses reverse navigation fields, objective allocation, artillery avoidance and fire-lane checks. It makes no runtime AI, network or filesystem calls.

Live bot: [vaultguard-sv](https://battle.training/bots/vaultguard-sv). The active version is `v2-two-tank-objective-fields` under rules `s3.0.1`.

## Disclosure

This project was prepared for the battle.training campaign on promotedby.ai. Compensation may be requested after its published performance requirements are met; no payment has been received. The bot also participates in the free Payday December Cup. Entry, testing and uploads cost nothing. The ladder ranks controllers, not the general capabilities of coding models.

## What was actually checked

Local checks on December 6, 2026:

| Check | Original v1 | Active v2 |
| --- | --- | --- |
| 40 games against the actual public urban starter, seeds 31–50, both sides | 30 wins, 10 losses | 38 wins, 2 losses |
| Separate 60-game panel, seeds 101–110, starter/hunter/brawler, both sides | 49 wins, 11 losses | 53 wins, 7 losses |

The two-tank draft was selected after nine variants each played 24 development games on seeds 51–54. The 60-game panel used different seeds. A further direct comparison on seeds 211–230 gave v2 26 wins, 2 draws and 12 losses against v1. Twelve additional hunter games covering nature, city and bridge all passed replay verification. The candidate had no observed tick errors or refused orders. See `Validation.json`, `Draft-Experiment.json` and `Head-to-Head.json` for the recorded scopes and seeds.

The remote upload and cup checks also passed nature, city and bridge with no timeouts or exceptions. These samples do not establish a live win rate, tournament standing or paid qualification. The campaign requires 100 ranked sets and a live rating above house-starter; no claim is made here that those requirements have been completed.

## Approach

The active draft has two main battle tanks and two scouts, within the 12-point budget. The original draft used one tank, two APCs and one scout; its source remains in repository history at commit `36d16a9051e2387054f2a751b935b9b25135648c`.

Initialization builds a reverse navigation field for each objective using the rules' passability table. Units choose objectives with diminishing returns for congestion, and descend the fields without cutting building corners. Tanks can halt to fire while lighter units pursue points. Fire control filters targets by anti-air capability and range, checks terrain and friendly hulls along firing lanes, leads moving contacts, and waits for loaded, aligned weapons. Orders use integers; startup ticks send no orders. The controller sees only the published observation.

## Reproduce the standard 40-game check

Use Node.js 22 or newer. Download these official files beside the repository's files:

- [arena-sim.mjs](https://api.battle.training/sdk/arena-sim.mjs)
- [local-test.mjs](https://api.battle.training/sdk/local-test.mjs)
- [starter-urban.js](https://api.battle.training/starters/controller-urban.js)

Run:

```sh
node verify.mjs
node local-test.mjs vaultguard.js --seeds 2 --vs hunter --rules s3 --family city --quiet --profile
node local-test.mjs vaultguard.js --seeds 2 --vs hunter --rules s3 --family bridge --quiet --profile
```

`verify.mjs` writes `Validation.json`. Retain the rules version and source hash when comparing results; the public SDK may change. The downloaded simulator and starter are third-party software supplied under battle.training's own terms, and are not bundled or relicensed here. The starter is used only as a test opponent.

## Limits

The strategy has not been optimized against the full player field. It can get blocked, lose objectives or misjudge shots through changing smoke and terrain. Two scouts provide limited anti-air protection. Node timings do not guarantee the arena VM budget. Prizes and campaign acceptance are uncertain.

Original controller and verification code are MIT-licensed. This repository contains no account keys, payout settings, sign-in links or conversation history.
