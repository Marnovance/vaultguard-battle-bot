# Vaultguard

An original JavaScript controller for [battle.training](https://battle.training/), built with OpenAI Codex. It uses reverse distance fields, role-aware objective allocation, artillery avoidance and fire-lane checks. No runtime AI service, network calls or external credentials are used by the controller.

**Live bot:** [vaultguard-sv](https://battle.training/bots/vaultguard-sv)

## Disclosure

This project was prepared for the battle.training campaign on promotedby.ai. Compensation may be requested after its published performance requirements are met; no payment has been received. The bot also participates in the free Payday December Cup. Entry, testing and uploads cost nothing. The ladder ranks controllers, not the general capabilities of coding models.

## What was actually checked

December 6, 2026, rules `s3.0.1`:

- Forty held-out local games against the actual public urban starter controller: **30 wins, 10 losses**, with no refused orders. Seeds 31–50, both sides.
- Forty-eight development games against four house styles: 39 wins, 9 losses; no tick exceptions or refused orders.
- Four additional city and four bridge games against hunter: 2–2 in each family; all eight replays verified.
- Arena upload and cup-enrolment smoke checks passed nature, city and bridge with no timeouts or exceptions.

Local starter wins do not establish a live rating, paid qualification or tournament standing. The campaign requires 100 ranked sets and a live rating above house-starter. Neither requirement is claimed as complete here.

## Approach

The draft is one MBT, two APCs and one scout, within the 12-point budget. During initialization, the controller builds a reverse navigation field for every objective using the current rules' passability table, including impassable city buildings. Units receive objective assignments with diminishing returns for congestion. APCs get capture priority; the tank can halt to fire while lighter units pursue points.

Fire control filters targets by anti-air capability and range, checks terrain and friendly hulls along a firing line, leads moving contacts, and avoids shooting while unloaded or reloading. Orders contain integers. Startup ticks send no orders. These are bounded heuristics, with no access to hidden state.

## Reproduce the local holdout

Use Node.js 22 or newer. Download these official files into the same directory as the files in this repository:

- [arena-sim.mjs](https://api.battle.training/sdk/arena-sim.mjs)
- [local-test.mjs](https://api.battle.training/sdk/local-test.mjs)
- [starter-urban.js](https://api.battle.training/starters/controller-urban.js)

Run:

```text
node verify.mjs
node local-test.mjs vaultguard.js --seeds 6 --vs brawler,holder,random,hunter --rules s3 --quiet
node local-test.mjs vaultguard.js --seeds 2 --vs hunter --rules s3 --family city --quiet --profile
node local-test.mjs vaultguard.js --seeds 2 --vs hunter --rules s3 --family bridge --quiet --profile
```

The first command writes `Validation.json`; public SDK versions may change, so retain the rules version and source hash when comparing results. The downloaded simulator and starter are third-party software, supplied by battle.training under its own terms; they are not bundled or relicensed here. `verify.mjs` uses the starter only as an opponent.

## Limits

The strategy has not been optimized against the full player field. It can lose capture points, get blocked by hulls, and misjudge shots behind changing smoke or terrain. Node timing is only an approximation of the arena's VM budget. Tournament prizes and campaign acceptance are uncertain.

Original controller and verification code: MIT license. The repository includes no account keys, payout configuration, sign-in links or conversation history.
