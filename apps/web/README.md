# Reflex web

The landing page for Reflex. Next.js (App Router) and TypeScript, with no UI or animation libraries.

Reflex itself is pre-implementation. The demo on this page is scripted: it uses no microphone, calls no model and touches nothing on your Mac.

![Landing page in light theme](docs/landing-light.jpg)

| Lamp-lit dark theme | Voice demo asking for approval |
| --- | --- |
| ![Dark theme](docs/landing-dark.jpg) | ![Demo](docs/demo-approval.jpg) |

## Run it

```bash
cd apps/web
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # fetches the two Google Fonts at build time
```

## How it fits together

```mermaid
flowchart LR
  subgraph page["app/page.tsx"]
    Nav
    Hero
    Demo
    Footer
  end
  Demo --> hook["useVoiceDemo"] --> tasks["tasks.ts"]
  Hero --> view["LandscapeView"] --> sky["lib/sky.ts"]
  Hero --> heroLamp["HeroLamp"]
  Nav --> miniLamp["MiniLamp"]
  Footer --> footLamp["FootLamp"]
  heroLamp & miniLamp & footLamp --> stage["lib/lamp-stage.ts"] --> theme["lib/theme.ts"]
  hook -. reactions .-> stage
```

| Path | What lives there |
| --- | --- |
| `components/demo/` | Hold to talk, the plan, approvals and Stop |
| `components/lamp/` | The three lamp switches |
| `lib/lamp.ts` | Flex, the desk lamp: springs, hop timelines, pull chain |
| `lib/sky.ts` | The landscape and paper grain, painted on canvas |
| `styles/` | Plain CSS per section. Theme colours are variables in `base.css` |

React owns what the page says. The lamp and the landscape are imperative classes driven through refs, because they redraw every frame or paint pixels.

## Behaviour worth keeping

- **Voice first.** Hold the mic, release to run, hold again to say stop. Tapping a phrase and keyboard hold both work.
- **Approve is a click or a key, never voice.** Stopping by voice is fine; a stray voice should not be able to approve a change.
- **Reduced motion** stops the lamp, the clouds and the transitions. The demo still completes.
- **Light is the default**, whatever the system theme says.

## Decisions

- On Free, model requests go straight from the Mac to the provider with the user's key. Pro uses managed models.
- Billing is monthly only. Prices are placeholders, and there is no checkout.
- The early access form validates an address and sends nothing.
