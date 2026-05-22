# Design System Inspired by itemku

## 1. Visual Theme & Atmosphere

itemku's design system embodies a vibrant, gaming-centric marketplace aesthetic with a bold primary blue that conveys trust and professionalism against a clean, light background. The visual language balances playful, colorful gaming content with a streamlined, frictionless transaction interface. Bright accent colors—particularly the energetic orange for calls-to-action—create urgency and guide users through the purchasing journey. The overall atmosphere is modern, accessible, and gamified, designed to resonate with a global audience of gamers while maintaining clarity and security in financial interactions.

**Key Characteristics**
- Bold, gaming-aligned color palette with vibrant blues and action-oriented oranges
- Clean, minimal white and neutral backgrounds emphasizing content cards and product imagery
- Rounded and modern button treatments with subtle depth and smooth interactions
- Clear visual hierarchy supporting both product discovery and transaction confidence
- Light-touch shadows and smooth typography creating refined, contemporary feel
- Playful icon-based category navigation balancing enterprise-grade functionality with gaming appeal

## 2. Color Palette & Roles

### Primary
- **Primary Blue** (`#307FE2`): Main interactive elements, button CTAs, and key UI actions
- **Primary Blue Shade** (`#2C77D2`): Secondary interactive states and brand accent reinforcement
- **Primary Dark Blue** (`#215EA9`): Deep brand blue for contrast and emphasis

### Accent Colors
- **Action Orange** (`#F46200`): High-priority calls-to-action, pricing highlights, and promotional badges
- **Light Blue** (`#CBDFF8`): Hover states, background tints, and secondary emphasis
- **Sky Blue** (`#D9E2FC`): Subtle backgrounds and card hover states
- **Pale Blue** (`#CFE5FF`): Lightest interactive backgrounds and disabled states
- **Off-white Blue** (`#EAF2FC`): Page section backgrounds and layout separation

### Interactive
- **CTA Primary** (`#307FE2`): Active button and link states
- **CTA Hover** (`#2C77D2`): Hover state for primary interactions
- **Ghost Button** (`#FFFFFF`): Secondary button background with `#000000` text

### Neutral Scale
- **Black** (`#000000`): Primary text, headings, and highest contrast content
- **Dark Gray** (`#1B1B1B`): Deep text and strong UI elements
- **Medium Gray** (`#474747`): Secondary text and supporting content
- **Light Gray** (`#909090`): Tertiary text and disabled states
- **Very Light Gray** (`#E2E2E2`): Subtle dividers and minimal borders
- **Lightest Gray** (`#E5E7EB`): Background fills, card backgrounds, and neutral separators

### Surface & Borders
- **White** (`#FFFFFF`): Primary surface and card backgrounds
- **Neutral Border** (`#E5E7EB`): Default borders and subtle dividers
- **Gray Stroke** (`#E2E2E2`): Secondary borders and UI outlines

### Semantic & Status
- **Error Red** (`#E42B2B`): Error messages, validation failures, and danger states
- **Discount Red** (`#E42B2B`): Discount badges and urgent pricing indicators

## 3. Typography Rules

### Font Family
- **Primary: Exo 2** (`'Exo 2', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) — Headlines and prominent content
- **Secondary: Exo** (`'Exo', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) — Body text, inputs, and UI labels
- **Tertiary: Helvetica** (`'Helvetica', 'Arial', sans-serif`) — Buttons and compact labels

### Hierarchy

| Role | Font | Size | Weight | Line Height | Letter Spacing | Notes |
|------|------|------|--------|-------------|----------------|-------|
| Display H1 | Exo 2 | `18px` | 700 | `22.5px` | `0px` | Main headings and hero titles |
| Heading H2 | Exo | `24px` | 700 | `36px` | `0px` | Section headers and major divisions |
| Heading H3 | Exo | `20px` | 700 | `30px` | `0px` | Subsection titles and card titles |
| Body | Exo 2 | `16px` | 400 | `24px` | `0px` | Primary content and descriptions |
| Body Small | Exo | `16px` | 400 | `24px` | `0px` | Standard body and form inputs |
| Link | Exo | `12px` | 400 | `18px` | `0px` | Hyperlinks and navigation items |
| Button | Helvetica | `12px` | 700 | `18px` | `0px` | All button labels and compact CTAs |
| Caption | Helvetica | `12px` | 400 | `21px` | `0px` | Fine print, metadata, and labels |

### Principles
- **Hierarchy through weight and size:** Use bold (700) weights exclusively for headings and buttons to create clear focal points
- **Readability at scale:** Body text at `16px` ensures comfortable reading on gaming marketplaces across devices
- **Compact efficiency:** Small labels and links at `12px` reduce visual clutter while maintaining scannability
- **Consistent line spacing:** Generous line heights (1.4–1.5 ratio) improve readability in dense product listings
- **Font pairing strategy:** Exo family provides modern gaming aesthetic; Helvetica buttons add precision and actionability

## 4. Component Stylings

### Buttons

#### Primary Button (Large)
- **Background:** `#307FE2`
- **Text Color:** `#FFFFFF`
- **Font:** Exo, `16px`, weight 700
- **Padding:** `8px 16px`
- **Border Radius:** `8px`
- **Border:** `0px solid #E5E7EB`
- **Box Shadow:** `none`
- **Line Height:** `24px`
- **Height:** `37px`
- **Hover State:** Background `#2C77D2`, shadow `rgba(34, 34, 34, 0.14) 0px 4px 12px 0px`

#### Primary Button (Compact)
- **Background:** `#307FE2`
- **Text Color:** `#FFFFFF`
- **Font:** Helvetica, `12px`, weight 700
- **Padding:** `0px 0px 0px 0px`
- **Border Radius:** `3px`
- **Border:** `1px solid #307FE2`
- **Box Shadow:** `none`
- **Line Height:** `18px`
- **Height:** `28px`
- **Width:** `99px`

#### Secondary Button (Pill Shape)
- **Background:** `#FFFFFF`
- **Text Color:** `#000000`
- **Font:** Exo, `12px`, weight 400
- **Padding:** `8px 8px`
- **Border Radius:** `9999px`
- **Border:** `0px solid #E5E7EB`
- **Box Shadow:** `rgba(34, 34, 34, 0.04) 0px 3px 3px -2px, rgba(34, 34, 34, 0.14) 0px 4px 12px 0px, rgba(34, 34, 34, 0.04) 0px 4px 8px 2px`
- **Line Height:** `18px`
- **Height:** `45px`
- **Width:** `40px`
- **Hover State:** Background `#CBDFF8`

#### Ghost Button
- **Background:** `transparent`
- **Text Color:** `#FFFFFF`
- **Font:** Exo, `12px`, weight 400
- **Padding:** `8px 8px`
- **Border Radius:** `9999px`
- **Border:** `1px solid #FFFFFF`
- **Box Shadow:** `none`
- **Line Height:** `18px`
- **Hover State:** Background `rgba(255, 255, 255, 0.15)`

### Cards & Containers

#### Product Card (Container)
- **Background:** `transparent` or `rgba(0, 0, 0, 0)`
- **Border Radius:** `8px`
- **Box Shadow:** `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px, rgba(0, 0, 0, 0.05) 0px 6px 16px 0px`
- **Height:** `364px`
- **Width:** `160px`
- **Overflow:** `hidden`

#### Product Card (Image Section)
- **Background:** `rgba(0, 0, 0, 0)` (transparent to show image)
- **Border Radius:** `4px 4px 0px 0px`
- **Height:** `212px`
- **Width:** `160px`

#### Product Card (Content Section)
- **Background:** `#FFFFFF`
- **Padding:** `8px 8px`
- **Border Radius:** `0px 0px 4px 4px`
- **Height:** `152px`
- **Width:** `160px`
- **Text Color:** `#000000`
- **Font:** Exo, `12px`, weight 400
- **Line Height:** `18px`

#### Feature Card (Banner)
- **Background:** Linear gradient or dark overlay with game imagery
- **Padding:** `20px 20px`
- **Border Radius:** `8px`
- **Box Shadow:** `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px, rgba(0, 0, 0, 0.05) 0px 6px 16px 0px`
- **Text Color:** `#FFFFFF`
- **Label Background:** `#F46200`
- **Label Padding:** `4px 8px`
- **Label Border Radius:** `3px`

### Inputs & Forms

#### Text Input (Standard)
- **Background:** `#FFFFFF`
- **Text Color:** `#000000`
- **Font:** Exo, `16px`, weight 400
- **Padding:** `0px 0px` (inherits container padding)
- **Border Radius:** `0px`
- **Border:** `0px solid #E5E7EB`
- **Box Shadow:** `none`
- **Line Height:** `24px`
- **Placeholder Color:** `#909090`
- **Focus State:** Border `1px solid #307FE2`, box shadow `0px 0px 0px 2px rgba(48, 127, 226, 0.1)`

#### Search Input
- **Background:** `#FFFFFF`
- **Text Color:** `#000000`
- **Font:** Exo, `12px`–`16px`, weight 400
- **Padding:** `8px 12px`
- **Border Radius:** `4px`
- **Border:** `1px solid #E5E7EB`
- **Box Shadow:** `none`
- **Placeholder:** `Cari Game, Diamond, Hero...` in `#909090`

#### Form Label
- **Font:** Exo, `12px`, weight 400
- **Text Color:** `#474747`
- **Margin Bottom:** `4px`
- **Line Height:** `18px`

#### Form Error State
- **Border Color:** `#E42B2B`
- **Text Color:** `#E42B2B`
- **Icon Color:** `#E42B2B`

### Navigation

#### Top Navigation Bar
- **Background:** `#307FE2`
- **Height:** `60px` (inferred)
- **Padding:** `12px 20px`
- **Box Shadow:** `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px`

#### Navigation Link (Active)
- **Text Color:** `#FFFFFF`
- **Font:** Exo, `12px`–`14px`, weight 400
- **Border Bottom:** `2px solid #F46200`
- **Padding Bottom:** `4px`

#### Navigation Link (Inactive)
- **Text Color:** `rgba(255, 255, 255, 0.7)`
- **Font:** Exo, `12px`–`14px`, weight 400
- **Hover State:** Text color `#FFFFFF`

#### Breadcrumb
- **Font:** Exo, `12px`, weight 400
- **Text Color:** `#474747`
- **Separator:** `/` in `#E5E7EB`
- **Active Item Color:** `#307FE2`

### Badges & Labels

#### Category Badge
- **Background:** Pastel color (e.g., `#EAF2FC`, `#CFE5FF`, `#CBDFF8`)
- **Text Color:** `#000000`
- **Font:** Exo, `12px`, weight 400
- **Padding:** `4px 8px`
- **Border Radius:** `4px`

#### Discount Badge
- **Background:** `#E42B2B`
- **Text Color:** `#FFFFFF`
- **Font:** Helvetica, `12px`, weight 700
- **Padding:** `2px 6px`
- **Border Radius:** `3px`

#### "New" Badge
- **Background:** `#F46200`
- **Text Color:** `#FFFFFF`
- **Font:** Helvetica, `10px`, weight 700
- **Padding:** `4px 6px`
- **Border Radius:** `3px`

### Tabs

#### Tab (Inactive)
- **Background:** `transparent`
- **Text Color:** `#474747`
- **Font:** Exo, `12px`, weight 400
- **Padding:** `8px 12px`
- **Border Bottom:** `2px solid transparent`

#### Tab (Active)
- **Background:** `transparent`
- **Text Color:** `#307FE2`
- **Font:** Exo, `12px`, weight 700
- **Padding:** `8px 12px`
- **Border Bottom:** `2px solid #307FE2`

## 5. Layout Principles

### Spacing System

**Base Unit:** `4px`

**Scale with Context:**
- **Micro:** `4px` — Tight spacing between inline elements, button icon-text gaps
- **Extra Small:** `8px` — Card padding, button internal spacing, small component gaps
- **Small:** `12px` — Input field padding, category icon gaps, button groups
- **Medium:** `16px` — Section padding, card margins, form group spacing
- **Large:** `20px` — Component section padding, container padding
- **Extra Large:** `24px` — Major section margins, feature block spacing
- **XXL:** `48px` — Content padding, full-width section padding
- **Hero:** `80px` — Page section top/bottom margins
- **Mega:** `84px`–`128px` — Hero section vertical spacing, major layout breaks

**Application:**
- Micro (`4px`) for inline, nested elements
- Small (`12px`) for form inputs and dense component grouping
- Medium (`16px`) for standard spacing between UI sections
- Large (`20px`) for content padding in cards and containers
- XXL (`48px`) for full-width section horizontal padding

### Grid & Container

- **Max Container Width:** `1280px` (inferred from full-width product grids)
- **Column Strategy:** 
  - Mobile (< 640px): 1 column, `16px` gutters
  - Tablet (640px–1024px): 2–3 columns, `12px` gutters
  - Desktop (> 1024px): 4–6 columns, `16px` gutters
- **Product Grid:** 4 columns on desktop with `16px` gap between cards
- **Section Padding:** Horizontal `48px` on desktop, `20px` on mobile

### Whitespace Philosophy

The design employs generous whitespace around major sections to reduce cognitive load and highlight key content. Card-based layouts isolate products and transactions, with subtle shadows providing depth without clutter. Navigation and CTAs float distinctly from content, ensuring clear visual separation and interaction pathways. Breathing room around headings and between text blocks improves scanability, critical for a marketplace requiring quick decision-making. Overall, whitespace reinforces trust and clarity.

### Border Radius Scale

- **Sharp:** `0px` — Input fields, minimal accent borders
- **Minimal:** `3px` — Compact buttons and tight UI elements
- **Small:** `4px` — Card image edges, badge corners, form containers
- **Medium:** `8px` — Primary buttons, standard cards, modal dialogs
- **Pill/Full:** `9999px` — Rounded icon buttons, floating action elements

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| **Flat (0)** | No shadow, `box-shadow: none` | Inputs, text layers, backgrounds |
| **Raised (1)** | `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px, rgba(0, 0, 0, 0.05) 0px 6px 16px 0px` | Product cards, standard cards |
| **Elevated (2)** | `rgba(34, 34, 34, 0.04) 0px 3px 3px -2px, rgba(34, 34, 34, 0.14) 0px 4px 12px 0px, rgba(34, 34, 34, 0.04) 0px 4px 8px 2px` | Button hover, pill buttons, interactive elements |
| **Floating (3)** | `0px 12px 24px rgba(0, 0, 0, 0.15)` (inferred) | Modals, dropdowns, overlay panels |

**Shadow Philosophy:** Subtle, multi-layered shadows create perceived depth without overwhelming the interface. Lower levels (product cards) use soft, distant shadows that suggest containment and hierarchy. Elevated interactive states receive slightly pronounced shadows to communicate affordance and responsiveness. Shadows consistently use black with low opacity (`0.04`–`0.15`) to maintain a light, clean aesthetic. This approach balances visual interest with the marketplace's need for clarity and accessibility.

## 7. Do's and Don'ts

### Do

- **Use Primary Blue (`#307FE2`) for all primary CTAs** — Apply consistently to main action buttons, active navigation, and form focus states
- **Highlight pricing and promotional elements in Action Orange (`#F46200`)** — Reserve for discount badges, "Buy Now" labels, and limited-time offers
- **Apply generous padding and spacing around interactive elements** — Ensure minimum `40px` height for touch targets and `12px` margins between grouped components
- **Use Exo 2 for all display and heading hierarchy** — Maintain visual weight and gaming aesthetic in titles, H1/H2/H3 elements
- **Implement subtle card shadows (Level 1) on product cards** — Create hierarchy and depth without harsh visual breaks
- **Test all buttons at `37px` minimum height on mobile** — Accommodate thumb-friendly touch targets on gaming devices
- **Use Error Red (`#E42B2B`) exclusively for validation failures and discount indicators** — Do not use for non-critical UI
- **Maintain color contrast ratios above 4.5:1 for WCAG AA** — Primary text on primary blue, white on orange backgrounds

### Don't

- **Don't override Primary Blue with other blues** — Stick to the defined palette (`#2C77D2`, `#215EA9`) for controlled depth
- **Don't use Action Orange outside of promotional/pricing contexts** — Reserve its urgency for high-priority actions only
- **Don't apply excessive shadows (Levels 3+) to standard UI** — Keep shadows subtle; use only on hover/elevated states
- **Don't reduce button padding below `8px 16px` on desktop or `8px 12px` on mobile** — Maintain ergonomic, touch-friendly sizing
- **Don't mix font families within a component** — Button text always Helvetica; headings always Exo 2; body always Exo
- **Don't create buttons with radius < `3px` or > `8px` without explicit design justification** — Maintain visual consistency
- **Don't use light backgrounds (Pale Blue `#CFE5FF`) for text** — Reserve light blues for button states and hover backgrounds
- **Don't layer more than 2 font sizes within a card** — Keep typography hierarchy simple and scannable
- **Don't disable interactive elements without a clear visual indicator** — Use `#909090` text and `#E5E7EB` background
- **Don't apply borders to cards with shadows** — Let shadow alone define card boundaries

## 8. Responsive Behavior

### Breakpoints

| Breakpoint | Width | Key Changes |
|------------|-------|------------|
| **Mobile** | `< 640px` | Single-column layout, full-width cards, `20px` padding, single-row navigation with hamburger menu, button full width or stacked |
| **Tablet** | `640px–1024px` | 2–3 column grid, `12px` gaps, sticky nav, `24px` section padding, dual-column forms |
| **Desktop** | `> 1024px` | 4–6 column product grid, `16px` gaps, horizontal navigation, `48px` section padding, optimized form layouts |

### Touch Targets

- **Minimum Interactive Size:** `44px × 44px` on all touch devices (buttons, links, icons)
- **Comfortable Spacing:** `48px × 48px` for frequently tapped elements (primary CTAs, category filters)
- **Padding Around Touch Targets:** Minimum `8px` margin between adjacent interactive elements
- **Small Elements (< 44px):** Increase padding context or group into larger hit zones
- **Icon Buttons:** Minimum `40px × 40px` with icon centered inside

### Collapsing Strategy

- **Navigation:** Horizontal nav bar on desktop collapses to hamburger menu at `< 768px`; keep search bar visible at all widths
- **Product Grid:** Reduce from 4 columns (desktop) → 3 (tablet) → 2 (mobile < 640px) → 1 (mobile < 480px)
- **Card Content:** On mobile, increase card height slightly to accommodate wrapped text; reduce font size from `12px` to `11px` if needed
- **Forms:** Stack form fields vertically on mobile (100% width); use 2-column layout on tablet; 3-column on desktop if applicable
- **Spacing Scale:** Reduce all spacing by 25% on mobile: `48px` → `36px`, `24px` → `20px`, `16px` → `12px`
- **Button Width:** Full-width buttons (100% container width) on mobile; fixed or flex-width on desktop
- **Modals & Overlays:** Full-screen modals on mobile (padding `16px`); centered overlay on desktop (max-width `500px`)

## 9. Agent Prompt Guide

### Quick Color Reference

- **Primary CTA:** Primary Blue (`#307FE2`)
- **Secondary CTA:** Action Orange (`#F46200`)
- **Background Surface:** White (`#FFFFFF`) and Lightest Gray (`#E5E7EB`)
- **Heading Text:** Black (`#000000`)
- **Body Text:** Black (`#000000`)
- **Secondary Text:** Medium Gray (`#474747`)
- **Tertiary Text:** Light Gray (`#909090`)
- **Borders & Dividers:** Lightest Gray (`#E5E7EB`)
- **Error/Alert:** Error Red (`#E42B2B`)
- **Hover State:** Primary Blue Shade (`#2C77D2`)
- **Disabled State:** Light Gray (`#909090`) text on Very Light Gray (`#E2E2E2`) background
- **Navigation Active:** White text (`#FFFFFF`) on Primary Blue background with Action Orange underline
- **Card Shadow:** `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px, rgba(0, 0, 0, 0.05) 0px 6px 16px 0px`

### Iteration Guide

1. **All primary action buttons must be `#307FE2` with `#FFFFFF` text, `16px` Exo weight 700, `8px 16px` padding, `8px` border radius, and `37px` minimum height.** Non-compliant buttons break the design system and must be corrected.

2. **Pricing, discounts, and limited-time badges use Action Orange (`#F46200`) exclusively.** Do not apply this color to neutral UI elements; it signals urgency and must be reserved.

3. **Typography hierarchy is rigid: H1 Exo 2 18px/700, H2 Exo 24px/700, H3 Exo 20px/700, body Exo 16px/400, labels Helvetica 12px/700.** Deviations fragment the visual language and reduce scannability on gaming marketplaces.

4. **Card containers use Level 1 shadows only: `rgba(0, 0, 0, 0.1) 0px 2px 4px 0px, rgba(0, 0, 0, 0.05) 0px 6px 16px 0px`.** Borders are forbidden on shadowed cards; let shadow define containment.

5. **Spacing follows the base `4px` scale: 8px (micro), 12px (small), 16px (medium), 20px (large), 24px (XL), 48px (XXL).** Arbitrary spacing breaks alignment and rhythm; always snap to scale.

6. **Touch targets must be minimum `44px × 44px` with `8px` padding between elements.** Mobile affordance is critical for marketplace conversion; never reduce below this threshold without design approval.

7. **Form inputs are `#FFFFFF` background, `16px` Exo/400 text, `0px` border radius by default, with `1px solid #307FE2` and glow on focus.** Placeholder text is `#909090`; validation errors turn border and text `#E42B2B`.

8. **Navigation bar is `#307FE2` background with white text and full-height search input integrated.** Active nav items show white text with Action Orange bottom border; inactive items are semi-transparent white with hover transition.

9. **Product cards are 4-column grid on desktop (160px width) with transparent container shadow, image section top, white content section bottom.** Card image radius is `4px 4px 0px 0px`; content section is `4px` at bottom. Reduce to 2 columns on tablet, 1 on mobile.

10. **Error states, validation, and discounts use Error Red (`#E42B2B`) consistently.** This color signals risk and must never be used for neutral, informational, or positive messaging to maintain semantic clarity.