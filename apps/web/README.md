# Reflex web

The landing page, design system and Mac app screens for Reflex. Next.js (App Router) and TypeScript, with no UI or animation libraries.

Reflex itself is pre-implementation. The demo on this page is scripted: it uses no microphone, calls no model and touches nothing on your Mac.

![Landing page in light theme](docs/landing-light.jpg)

| Lamp-lit dark theme                  | Voice demo asking for approval  |
| ------------------------------------ | ------------------------------- |
| ![Dark theme](docs/landing-dark.jpg) | ![Demo](docs/demo-approval.jpg) |

## Run it

This app is a workspace of the repo root, which holds the only lockfile. Run these from the root:

```bash
npm install              # all workspaces, and the git pre-commit hook
npm run dev              # http://localhost:3000
npm run check            # typecheck, lint, format, tests and contrast
npm test
npm run typecheck
npm run lint
npm run format
npm run check:contrast   # colour pairs against WCAG AA, both themes
npm run build            # fetches the two Google Fonts at build time
```

Commits run Prettier and ESLint on staged files, then the typecheck. If you had installed inside `apps/web` before, delete its `node_modules` and run `npm install` at the root. `npm run format` writes the whole repo, not only this app. Stylesheets are left as written.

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

| Path                | What lives there                                                  |
| ------------------- | ----------------------------------------------------------------- |
| `components/demo/`  | Hold to talk, the plan, approvals and Stop                        |
| `components/lamp/`  | The three lamp switches                                           |
| `lib/lamp.ts`       | Flex, the desk lamp: springs, hop timelines, pull chain           |
| `lib/sky.ts`        | The landscape and paper grain, painted on canvas                  |
| `components/ui/`    | Shared components, used by the page and the gallery               |
| `styles/tokens.css` | Colour, type, space and shape, for both themes                    |
| `styles/`           | Plain CSS. `ui.css` holds the components, the rest is per section |

React owns what the page says. The lamp and the landscape are imperative classes driven through refs, because they redraw every frame or paint pixels.

## Design system

`/system` shows every token and component in both themes. Swatch values are read from the live stylesheet, so the page cannot drift from the code.

![Design system gallery](docs/system.jpg)

```mermaid
flowchart LR
  tokens["tokens.css"] --> css["ui.css"] --> ui["components/ui"]
  ui --> landing["Landing page"]
  ui --> gallery["/system"]
```

Status names follow the outcome states in [the action contract](../../docs/ARCHITECTURE.md): verified, failed, cancelled and unknown.

## Mac app screens

`/mac` is a clickable prototype of the planned macOS app: setup, the menu bar, talking, a running task, approvals, Stop, history, skills, settings and failures. It is a design reference drawn in the web app. The real app is planned in SwiftUI, and nothing here touches your Mac.

![Four Mac screens: permissions, talk, approval and history](docs/mac.jpg)

```mermaid
stateDiagram-v2
  [*] --> Talk
  Talk --> Planning: let go
  Planning --> Approve
  Approve --> Working: approve (click or key)
  Approve --> NothingChanged: not now
  Planning --> NothingChanged: stop
  Working --> Done: verified
  Working --> StoppedPartWay: stop
```

Screens have their own links, such as `/mac#approve`. There is no paywall screen: payments are parked.

## Account pages

`/signin` and `/account` are prototypes with sample data: sign in by email link, usage, connected Macs, data export and account deletion, plus empty, error and not-found states. Billing, invoices and cancellation are not designed yet.

![Account page in light and dark](docs/account.jpg)

```mermaid
flowchart LR
  signin["/signin"] -->|email link| account["/account"]
  signin -->|link expired| signin
  account --> usage[Usage] & macs[Your Macs] & data[Export or delete]
```

## Behaviour worth keeping

- **Voice first.** Hold the mic, release to run, hold again to say stop. Tapping a phrase and keyboard hold both work.
- **Approve is a click or a key, never voice.** Stopping by voice is fine; a stray voice should not be able to approve a change.
- **Reduced motion** stops the lamp, the clouds and the transitions. The demo still completes.
- **Light is the default**, whatever the system theme says.

## Decisions

- On Free, model requests go straight from the Mac to the provider with the user's key. Pro uses managed models.
- Billing is monthly only. Prices are placeholders, and there is no checkout.
- The early access form validates an address and sends nothing.
