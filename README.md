<div align="center">

<img src="docs/images/sports-companion-hero.png" width="1000" alt="Decathlon clone: a sports shopping companion with running and badminton gear" />

# Decathlon clone · sports shopping companion

**A shopping app that helps you decide, not just browse.**

Ask a question, compare products, stay within budget, try tops on camera and plan what to buy.

[Live app](https://decath-clone-rag.vercel.app) · [Video](docs/demo/product-demo.mp4) · [Features](docs/FEATURES.md) · [How it works](docs/ARCHITECTURE.md) · [All docs](docs/README.md)

*Personal portfolio project. Not affiliated with or endorsed by Decathlon.*

</div>

## Watch the demo

[![Watch the 3 minute product demo](docs/demo/product-demo-thumbnail.jpg)](docs/demo/product-demo.mp4)

3 minutes, English narration ([captions](docs/demo/product-demo.srt)). The colour-changing try-on in the video is a **concept visual**, not a feature of the app yet.

## What you can do

| | |
|---|---|
| **Ask the assistant** | Get answers with numbered sources, compare two products, or build a kit within your budget. |
| **Try tops on** | Use your camera or a photo with 10 T-shirts and tank tops, then pick a size and add to cart. |
| **Plan purchases** | Spread gear over a few weeks and skip what you already own. |
| **Explore Gear Lab** | Compare kit stages, check conditions, manage your gear and plan for a team. |
| **Try a new sport** | Plan an adventure or a first session, and remember how things fitted. |
| **Shop** | Search, wishlist, size help, coupons and a simulated checkout with a demo wallet. |

## Screens

| Home | Assistant | Buying plan | Fitting room |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/app-home.jpg" width="200" alt="Mobile home screen" /> | <img src="docs/screenshots/app-assistant.jpg" width="200" alt="Assistant answering with sources" /> | <img src="docs/screenshots/app-buying-plan.jpg" width="200" alt="Week by week buying plan" /> | <img src="docs/screenshots/app-fitting-room.jpg" width="200" alt="Fitting room with size selection" /> |

<img src="docs/screenshots/app-desktop.jpg" width="1000" alt="Desktop home page" />

## Run it

You need Node.js 20+. No API key is needed.

```bash
git clone https://github.com/shashwatbuild/decath-clone-rag.git
cd decath-clone-rag/decath-mobile
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Useful pages: `/chat`, `/try-on`, `/plan`, `/lab`, `/adventures`, `/d` (desktop) and `/m` (phone preview).

### Optional extras

Copy `.env.example` to `.env.local` and add only what you want. Never commit `.env.local`.

| Extra | Setting | Note |
|---|---|---|
| AI-written answers | `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` | Without it, answers come straight from the catalogue and guides. |
| AI try-on photo | `FASHN_API_KEY` | Paid. Sends the photo to FASHN after the shopper agrees. Not yet tested with a real key. |
| AI live try-on | `DECART_API_KEY` | Paid. Sends video to Decart after the shopper agrees. Not yet tested; Decart signups were closed. |

Both paid try-on modes stay hidden without a key, and stay off in production unless you opt in.

## How it works

```mermaid
flowchart LR
    Q[Your question] --> R[Understand and rewrite]
    R --> S[Search catalogue and guides]
    S --> K[Rank the evidence]
    K --> A[Answer with sources]
    A --> C{AI wording enabled?}
    C -->|passes checks| U[Show AI wording]
    C -->|no or fails| E[Show evidence answer]
```

- **Rules decide, AI explains.** Budgets, sizes, stock and cart actions are ordinary code.
- **Try-on runs on your device.** MediaPipe tracks your body in the browser; camera frames are not uploaded in the free modes.
- **Built with** Next.js 15, React 19, TypeScript and Tailwind CSS 4.

## Checks

```bash
npm test
npm run lint
npm run build
```

## Honest limits

- The free try-on places a flat photo of the garment on your body. It does not simulate fabric or tell you whether a size fits.
- Payments and delivery are simulated. Trial plans do not book venues.
- Catalogue prices and stock are bundled demo data. Saved plans and chats stay in your browser.
- Brand names, product photos and descriptions belong to their owners and are used for non-commercial demonstration.
