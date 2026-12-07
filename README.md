<div align="center">

<img src="docs/images/sports-companion-hero.png" width="1000" alt="Decathlon clone: a sports shopping companion with running and badminton gear" />

# 🏸 Decathlon Clone · RAG Shopping Companion

### A sports shopping app that helps you **decide**, not just browse.

<a href="https://decath-clone-rag.vercel.app"><img src="https://img.shields.io/badge/%F0%9F%9A%80_LIVE_DEMO-Open_the_app-3643BA?style=for-the-badge" alt="Live demo: open the app" height="46" /></a>
&nbsp;
<a href="https://youtu.be/sGDddZ8F5bQ"><img src="https://img.shields.io/badge/%E2%96%B6%EF%B8%8F_VIDEO-Watch_on_YouTube-FF0000?style=for-the-badge" alt="Watch the video on YouTube" height="46" /></a>

### 👉 **Live demo: [decath-clone-rag.vercel.app](https://decath-clone-rag.vercel.app)**

[😕 Problem](#-the-problem) · [💡 Solution](#-what-we-built) · [🛠️ Tech](#️-how-we-built-it)

*Personal portfolio project. Not affiliated with or endorsed by Decathlon.*

</div>

## 📱 See it in action

<div align="center">

<a href="https://decath-clone-rag.vercel.app/m"><img src="docs/demo/app-demo.webp" width="360" alt="Phone walkthrough of the app: home screen, the assistant answering with sources, the buying plan and the fitting room" /></a>

**Home → Ask the assistant → Plan your purchases → Fitting room**

</div>

## 🚀 Try it now

| Page | Link |
|---|---|
| 🏠 Store | [Home](https://decath-clone-rag.vercel.app) |
| 🤖 Assistant | [Chat](https://decath-clone-rag.vercel.app/chat) |
| 👕 Fitting room | [Try-on](https://decath-clone-rag.vercel.app/try-on) |
| 🗓️ Buying plan | [Plan](https://decath-clone-rag.vercel.app/plan) |
| 🧪 Gear Lab | [Lab](https://decath-clone-rag.vercel.app/lab) |

## 🎬 Watch the demo

<div align="center">

[![Watch the demo on YouTube](docs/demo/youtube-thumbnail.jpg)](https://youtu.be/sGDddZ8F5bQ)

**[▶️ Play on YouTube](https://youtu.be/sGDddZ8F5bQ)** · about 3 minutes

</div>

> ℹ️ The colour-changing try-on in the video is a **concept visual**, not a feature of the app yet.

---

## 😕 The problem

You want to start badminton. Now what?

| | Shopper's question | What usually happens |
|:---:|---|---|
| 🤯 | *"Which one should I buy?"* | A search box and a long grid of products |
| 📏 | *"Will it suit me and fit me?"* | Guesswork |
| 💸 | *"What can I get within my budget?"* | Adding up prices by hand |
| 🎒 | *"What do I already have?"* | Buying the same thing twice |
| 🔍 | *"Can I trust this answer?"* | Advice with no source |

## 📉 How big is this for businesses?

| Number | What it means |
|:---:|---|
| 🛒 **70%** | Average documented online cart abandonment, across 50 studies ([Baymard Institute](https://baymard.com/blog/cart-abandonment-rate)) |
| 📦 **19.3%** | Share of online sales US retailers expected to be returned in 2025 ([NRF](https://nrf.com/research/2025-retail-returns-landscape)) |
| 💰 **$849.9B** | Expected value of all US retail returns in 2025, online and in store ([NRF](https://nrf.com/media-center/press-releases/consumers-expected-to-return-nearly-850-billion-in-merchandise-in-2025)) |

These are industry-wide figures, not sports-only. Carts are abandoned for many reasons, including simply browsing, extra costs and slow delivery. This project focuses on one part of the problem: **helping a shopper make a confident choice**. Its effect on these numbers has not been measured.

---

## 💡 What we built

| | Feature | What it solves |
|:---:|---|---|
| 🤖 | **RAG assistant** | Answers questions and shows numbered sources |
| ⚖️ | **Compare** | Puts two products side by side with a recommendation |
| 🎯 | **Budget kit builder** | Builds a sport kit within your budget and skips what you own |
| 🗓️ | **Buying plan** | Spreads your purchases over a few weeks |
| 👕 | **Fitting room** | Try 10 tops on camera or a photo, then add to cart |
| 🧪 | **Gear Lab** | Test scenarios, check conditions and manage your gear |
| 🧭 | **Explore** | Plan an adventure or first session, and remember how things fit |
| 🛒 | **Shopping** | Search, wishlist, size help, coupons and a demo checkout |

### 📱 Mobile and 💻 desktop

| Home | Assistant | Buying plan | Fitting room |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/phone-home.webp" width="200" alt="Mobile home screen" /> | <img src="docs/screenshots/phone-assistant.webp" width="200" alt="Assistant answering with sources" /> | <img src="docs/screenshots/phone-plan.webp" width="200" alt="Week by week buying plan" /> | <img src="docs/screenshots/phone-fitting.webp" width="200" alt="Fitting room with size selection" /> |

<a href="https://decath-clone-rag.vercel.app"><img src="docs/demo/desktop-demo.webp" width="1000" alt="Desktop walkthrough in a browser window: home page, badminton listing, assistant and buying plan" /></a>

---

## 🛠️ How we built it

### 🧱 Tech stack

| Layer | Tools |
|---|---|
| 🎨 Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| 🧠 Assistant | Custom RAG; optional Gemini or Claude for wording |
| 🔎 Search | BM25, fuzzy matching, query expansion, rank fusion; optional local embeddings (Ollama) |
| 📷 Try-on | MediaPipe pose tracking and segmentation, canvas rendering |
| 💾 Storage | Browser storage; optional Redis for community fit votes |
| ✅ Quality | Automated checks for retrieval, advisor rules, try-on and saved data |
| ☁️ Hosting | Vercel |

### 🔄 How the RAG assistant works

```mermaid
flowchart LR
    Q[❓ Your question] --> R[✏️ Understand and rewrite]
    R --> S[🔎 Search catalogue and guides]
    S --> K[📊 Rank the evidence]
    K --> A[📎 Answer with sources]
    A --> C{🤖 AI wording enabled?}
    C -->|passes checks| U[✨ Show AI wording]
    C -->|no or fails| E[📄 Show evidence answer]
```

1. ✏️ **Understand:** split the question, find the topic and rewrite it.
2. 🔎 **Retrieve:** search in several ways.
3. 📊 **Rank:** merge results and remove duplicates.
4. 📎 **Answer:** cite the sources used.
5. 🛡️ **Check:** if AI wording does not match the evidence, show the evidence answer instead.

**🔒 Design choices**
- **Rules decide, AI explains.** Budgets, sizes, stock and cart actions are ordinary code.
- **Private by default.** In the free try-on modes, camera frames stay on your device.
- **Works without a key.** Answers come straight from the catalogue and guides.

---

## 🚀 Run it locally

You need Node.js 20+.

```bash
git clone https://github.com/shashwatbuild/decath-clone-rag.git
cd decath-clone-rag/decath-mobile
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Useful pages: `/chat`, `/try-on`, `/plan`, `/lab`, `/adventures`, `/d` (desktop), `/m` (phone preview).

<details>
<summary>⚙️ Optional extras (API keys)</summary>

Copy `.env.example` to `.env.local` and add only what you want. Never commit `.env.local`.

| Extra | Setting | Note |
|---|---|---|
| AI-written answers | `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` | Optional |
| AI try-on photo | `FASHN_API_KEY` | Paid. Sends the photo to FASHN after the shopper agrees. Not yet tested with a real key. |
| AI live try-on | `DECART_API_KEY` | Paid. Sends video to Decart after the shopper agrees. Not yet tested; signups were closed. |

Paid modes stay hidden without a key, and off in production unless you opt in.

</details>

```bash
npm test
npm run lint
npm run build
```

## 🧾 Honest limits

- 👕 The free try-on places a flat garment photo on your body. It does not simulate fabric or confirm your size.
- 💳 Payments and delivery are simulated. Trial plans do not book venues.
- 📦 Catalogue prices and stock are bundled demo data.
- ™️ Brand names and product photos belong to their owners and are used for non-commercial demonstration.

📚 More: [Features](docs/FEATURES.md) · [Architecture](docs/ARCHITECTURE.md) · [Advanced RAG](docs/ADVANCED_RAG.md) · [All docs](docs/README.md)
