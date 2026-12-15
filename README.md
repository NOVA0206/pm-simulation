# Product Wars 2026 — 7 Industries. 1 Championship.

An AI-evaluated, blind Product Management championship where teams choose one of **7 real-world industries** and compete across **5 identical-difficulty rounds**.

## The 7 Industries
1. 🍔 **Food & Quick Commerce** (*SwiftBite*)
2. 💳 **FinTech & Personal Finance** (*PocketPulse*)
3. 🎓 **Education & Learning** (*SkillForge*)
4. ✈️ **Travel & Mobility** (*RoamSync*)
5. 🏥 **Healthcare & Wellness** (*CareLoop*)
6. 🛍️ **E-commerce & Marketplaces** (*TrustSwap*)
7. 🎟️ **Entertainment & Social Experiences** (*VibePass*)

Each industry pack includes a fictional company brief, 4 business metrics, 3 personas, 10 customer problems, 12 reviews, 5 stakeholder notes, 3 competitors, 8 features (100-coin budget), and a hidden Round 4 surprise crisis.

## Setup
1. **Fresh Supabase project:** run in order in the SQL Editor:
   `supabase/migrations/001_schema.sql`, `002_functions.sql`, `003_security.sql`, then `supabase/seed.sql`.
   *(Upgrading an existing database? Run `supabase/migrations/004_topics.sql`.)*
2. **Environment:** copy `.env.example` to `.env.local` and fill it in. Create the password hash with `npm run hash-password`.
3. **Run:** `npm install`, then `npm run dev`.
4. **Vercel:** import the project, add the same variables, deploy.

Students use `/`. Instructors use `/admin`.

## Running the day
1. Open registration — teams choose their industry (locked on registration).
2. Start competition and run Rounds 1–5.
3. In Round 4, click **Reveal industry-specific crises** so each team receives the crisis for their chosen industry.
4. Check "Needs review" and "Failed" evaluations.
5. Finish, then open **Finale** (`/admin/finale`) to reveal the Overall Top 3 and Industry Winners.

## Scoring & Winners
- Rounds are worth **20 / 15 / 20 / 20 / 25 = 100 points** using the same core PM rubrics across all 7 industries (`src/lib/server/eval/rubrics.ts`).
- Presentation points (0–5) top up Round 5 (capped at 25).
- Ties: Round 5, then Rounds 1+2, then Round 4, then earlier final submission.
- **Overall Top 3** (Champion, Runner-Up, Second Runner-Up) + **Industry Winners** (highest-scoring team in each industry).

## Tests
- `npm test`: unit tests.
- `npm run typecheck`: TypeScript check.
- `npm run build`: production build check.
