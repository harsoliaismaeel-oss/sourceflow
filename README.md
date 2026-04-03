# SourceFlow — AI Supplier Sourcing Tool

Find real manufacturers, pull their contact emails, and generate personalized outreach — all in one tool.

## How It Works

1. **Describe your product** — specs, category, quantity
2. **AI searches the web** — Claude + web search finds real manufacturers with pricing, MOQs, and lead times
3. **Hunter.io pulls emails** — automatically finds contact emails for each supplier's domain
4. **AI writes outreach** — personalized cold emails drafted for each contact, ready to copy or open in your mail client

## Tech Stack

- **Next.js 15** — Frontend + API routes
- **Claude API** (Anthropic) — Supplier discovery via web search + outreach generation
- **Hunter.io API** — Email contact discovery from company domains

---

## Setup (5 minutes)

### 1. Get your API keys

- **Anthropic API key** → [console.anthropic.com](https://console.anthropic.com/) — sign up, add credits ($5 minimum)
- **Hunter.io API key** → [hunter.io/api-keys](https://hunter.io/api-keys) — free tier gives 25 domain searches/month

### 2. Clone and install

```bash
cd sourceflow
npm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
```

Open `.env.local` and paste in your keys:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
HUNTER_API_KEY=your-hunter-key-here
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploy to Vercel (2 minutes)

### Option A: CLI

```bash
npm i -g vercel
vercel
```

When prompted, add your environment variables (or add them after in the Vercel dashboard under Settings → Environment Variables).

### Option B: GitHub

1. Push this project to a GitHub repo
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repo
4. Add `ANTHROPIC_API_KEY` and `HUNTER_API_KEY` as environment variables
5. Deploy

Your app will be live at `your-project.vercel.app`.

---

## API Routes

| Route | Method | What it does |
|-------|--------|-------------|
| `/api/search-suppliers` | POST | Uses Claude + web search to find real manufacturers |
| `/api/find-contacts` | POST | Uses Hunter.io to find email contacts for a domain |
| `/api/generate-outreach` | POST | Uses Claude to draft personalized outreach emails |

---

## Cost Estimates

| Service | Free Tier | Paid |
|---------|-----------|------|
| **Anthropic** | — | ~$0.05-0.15 per supplier search |
| **Hunter.io** | 25 searches/mo | $49/mo for 500 searches |
| **Vercel** | Free tier (hobby) | $20/mo for Pro |

At MVP scale (testing with 5-10 brands doing a few searches each), you're looking at ~$10-20/month total.

---

## Next Steps

- [ ] Add Resend integration for sending emails directly from the app
- [ ] Build a supplier database to cache results and avoid repeat searches
- [ ] Add Apollo.io as a secondary contact enrichment source
- [ ] Add an inbox/CRM to track supplier responses
- [ ] Quote comparison dashboard when responses come in
- [ ] User auth (Clerk or Supabase Auth)
- [ ] Stripe for monetization
