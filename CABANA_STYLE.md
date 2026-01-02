# Cabana Design System: The Style Bible

> **Core Philosophy:** "Productivity meets Tranquility."
> The application should feel like opening a crisp journal on a teak desk overlooking the ocean. It reduces the anxiety of time-tracking by wrapping it in a restorative, breezy visual language.

## 1. The Palette: "Coastline & Driftwood"

We rely on warm neutrals, deep aquatic tones for contrast, and organic accents. Avoid "Start-up Blue" or "Alert Red" unless critical.

### Base Tones (The Canvas)
*   **Sand (App Background):** `#FDFCF8` (A very pale, warm off-white, like sun-bleached paper).
*   **Linen (Card/Surface):** `#FFFFFF` (Pure white, but always used with soft shadows or borders).
*   **Driftwood (Borders/Dividers):** `#E5E0D8` (Warm grey-beige).
*   **Wet Sand (Subtext):** `#9CA3AF` (Muted neutral for placeholders).

### The Ocean (Primary & Text)
*   **Deep Ocean (Headings/Text):** `#1E293B` (Slate 800 - dark enough for accessibilty, blue enough to not be harsh black).
*   **Sea Glass (Primary Interactive):** `#2A9D8F` (A muted teal).
*   **Lagoon (Hover/Active):** `#264653` (Darker, richer cyan-blue).

### The Cocktail (Accents)
*   **Margarita (Success/Active State):** `#D4E09B` (Pale lime green - use for "running timers").
*   **Sunset (Warning/Accent):** `#F4A261` (Soft coral orange).
*   **Berry (Error/Destructive):** `#E76F51` (Warm terra-cotta red, not "digital red").

---

## 2. Typography: "The Travel Log"

We mix a clean, rounded sans-serif for UI utility with a breezy serif for dates and major headers to evoke a "Captain's Log" or menu feel.

*   **Headings (Serif):** *Libre Baskerville* or *Playfair Display*. Used for "January 2026", "Weekly Summary".
    *   *Utility Class:* `font-serif tracking-tight text-deep-ocean`
*   **UI Body (Sans):** *Nunito*, *DM Sans*, or *Inter* (if softened). High legibility.
    *   *Utility Class:* `font-sans text-slate-600`

---

## 3. Surface & Depth: "Washed & Weathered"

Things shouldn't feel "floating in void" (Material Design) nor "flat and dead" (Metro). They should feel tactile, like objects on a table.

*   **Cards:** Pure white (`bg-white`) with extremely subtle borders (`border-driftwood`) and heavy, diffuse shadows.
    *   *Shadow:* `shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]` (Soft, ambient light).
*   **Glassmorphism:** Used for sticky headers or floating action buttons (FABs).
    *   *Effect:* `bg-white/70 backdrop-blur-md border-white/20`.
*   **Radius:** "Sea stone" rounding. Avoid sharp corners.
    *   *Value:* `rounded-2xl` (1rem) or `rounded-3xl` for buttons.

---

## 4. Components & Interactions

### Buttons
*   **Primary:** Solid **Sea Glass**. rounded-full. No sharp edges.
*   **Secondary:** Ghost button, text only, or **Driftwood** outline.
*   **Interaction:** `active:scale-95 transition-transform duration-200 ease-out`. Buttons should feel "squishy" and responsive, not rigid.

### Inputs & Forms
*   **Style:** "Underlined" or "Filled" styles preferred over boxed borders.
*   **Appearance:** `bg-stone-50 border-b-2 border-driftwood focus:border-sea-glass`.
*   **Focus:** No blue rings. Use a soft teal glow or bottom border transition.

### The "Breeze" (Animation)
*   Transitions should be slow and ease-out.
*   **Sidebar/Modals:** Slide in from right like a curtain blowing in wind (`duration-500 ease-out`).
*   **Hover:** Slow fade (`duration-300`).

---

## 5. Iconography
*   Use thin-stroke icons (Lucide `stroke-width={1.5}`).
*   Rounded line endings.
*   Color: Muted teal or warm grey.

---

## 6. Implementation Notes (Tailwind v4)

```css
@theme {
  --color-sand: #FDFCF8;
  --color-driftwood: #E5E0D8;
  --color-sea-glass: #2A9D8F;
  --color-lagoon: #264653;
  --color-sunset: #F4A261;
  --color-margarita: #D4E09B;
  
  --font-display: "Libre Baskerville", serif;
  --font-body: "DM Sans", sans-serif;
  
  --radius-stone: 1.5rem;
}
```
