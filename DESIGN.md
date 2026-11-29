---
name: mevzuat-agent
colors:
  petrol: "#0b5563"
  brick: "#c8301f"
  plum: "#6d2c74"
  blue: "#1d4f9e"
  mustard: "#ffc43d"
  page: "#f7faf9"
  ink: "#10282d"
typography:
  display: Alfa Slab One
  text: Source Sans 3
rounded: 0
---

# Design

Turkish litho posters of the 1930s to 50s. Rights as plain and big as a street poster; not a white legal portal.

## Rules

- **Colour is the frame's, plain text is the law's.** Petrol is where the reader speaks. Each law owns one colour: brick 4857, plum 6502, blue 6698. The column under them has none, apart from the mark.
- **One giant cut numeral** in mustard per view, off the top edge, never sharing a row with the title.
- **Slab for what's asked and what it's called**, Source Sans 3 for what's read. Column at most 37rem, 18px.
- **The mark** is a tint with a solid border and a sentence. It always says it may not be the answer.
- **No radii, shadows, gradients or icons.**
- **One movement:** the numeral slides up 240ms when an article opens, not under reduced motion.
- Dark is the same poster dimmed, not black with accents. Tokens are in `web/static/style.css`.
- Touch targets 44px or more; focus rings white on petrol, ink on the page.
