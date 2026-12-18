# Blockers

Things that cannot be done without the client or a third party (licensed data, real samples,
domain-rule validation, legal/security sign-off).

| Blocker | Why it matters | Owner | Status |
|---------|----------------|-------|--------|
| Brand guidelines (logo, colors, fonts) | Our palette and type are a proposal; S9 depends on brand fit | Client | Open |
| Guide character concept, name, voice | Mabel the blue crab is a placeholder; final art needs client and motion-designer sign-off | Client + motion designer | Open |
| Rive (or Lottie) guide animation files | Placeholder SVG states stand in until the motion designer delivers art | Motion designer | Open |
| Client's own neighborhood and must-see list, tips and copy | Seed is our placeholder text; client must supply or approve the real list | Client | Open |
| Names of the 3 coming-soon cities | Placeholder names until confirmed | Client | Open |
| Licensed or client-owned photography | Seed images are royalty-free or our illustrations only; licence recorded in `data/seed/CREDITS.md` | Client / design | Open |
| Real mid-range Android phone | S3 needs a real device, not only 4x CPU throttle | Team | Open |
| 5 first-time testers outside the team | S1 and S2 are human measures, never simulated | Team / client | Open |
| Client demo session with recorded ratings | S9 is a trust gate recorded by hand | Client | Open |
| Postgres credentials for `.env` | Needed for `make db-create` and local run; never invented or committed | Mahir | Open |
| Security sign-off | Auth is POC-grade (no rate limiting, no email verification); hardening is deferred | Security | Deferred |
