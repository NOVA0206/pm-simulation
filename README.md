# CampusMate: AI-Powered Product Management Championship

A blind competition. Students never see scores or rankings; the instructor sees everything.

## Setup
1. **Supabase:** create a **new** project. In the SQL Editor run, in order:
   `supabase/migrations/001_schema.sql`, `002_functions.sql`, `003_security.sql`, then `supabase/seed.sql`.
2. **Environment:** copy `.env.example` to `.env.local` and fill it in. Create the password hash with `npm run hash-password`.
3. **Run:** `npm install`, then `npm run dev`.
4. **Vercel:** import the project, add the same variables, deploy. Redeploy after changing any `NEXT_PUBLIC_` value.

Students use `/`. You use `/admin`.

## Groq limits (check before the event)
70 teams x 5 rounds is about 350 evaluations, roughly 1M tokens (estimate). Groq's free tier is reported at about
8,000 tokens a minute and 200,000 a day, which is not enough. Use a paid tier and confirm your limits in the Groq console.
Set `EVAL_REQUESTS_PER_MINUTE` so that (requests x about 3,500 tokens) stays under your tokens-per-minute limit.

## Running the day
1. Open registration. 2. Start competition. 3. Start each round. 4. In Round 4, reveal a challenge.
5. Check "Needs review" and "Failed" evaluations. 6. Finish, then open **Finale** and reveal.

Project only the Finale screen. The control room and leaderboard are private.
Use **Start a new workshop** after a rehearsal.

## Scoring
Rounds are worth 20 / 15 / 20 / 20 / 25. Presentation points (0-5) are added to Round 5, which stays capped at 25.
Ties: Round 5, then Rounds 1+2, then Round 4, then earlier final submission.
A failed evaluation never becomes a zero. Overrides need a reason and are logged.
Rubrics are in `src/lib/server/eval/rubrics.ts`.

## Security
The browser's anon key can read and write nothing (RLS on, no policies, privileges revoked). All access goes through server routes.
Anyone with a team's access code can join that team.

## Tests
- `npm test`: unit tests.
- `npm run test:e2e`: 70-team competition on local Postgres and PostgREST with a **stand-in** Groq (needs Docker).
- `node tests/e2e/serve.mjs`: local rehearsal with the stand-in evaluator.

Not covered by tests: the real Groq API, hosted Supabase Realtime, and Vercel. Rehearse on the deployed site first.
