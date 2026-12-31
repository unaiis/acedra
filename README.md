# Acedra · Mentor Workspace

A workspace for mentors at NEET and JEE coaching institutes. It shows which students need the mentor today, why, and what was promised.

This is a portfolio project. **All students, parents and results are made up.**

**Live:** https://acedra-theta.vercel.app

## Status

The design is finished in Figma. Sign-in, account pages and the three onboarding screens are built and read real records. The dashboard comes next.

## Rules built into the database

- A mentor can read only the students assigned to them.
- A pending or missed result has no number, so it can never appear as 0.
- Closing a follow-up needs a note.
- Mentors cannot change marks or attendance. They can ask for a correction.

## Built with

Next.js, Supabase (database and sign-in) and Vercel. Colours, type and spacing from Figma are in `styles/tokens.css`. The database is in `supabase/migrations`.

## Run it

1. Copy `.env.example` to `.env.local` and add your Supabase project address and publishable key.
2. Run `npm install`, then `npm run dev`.
3. Open http://localhost:3000.
