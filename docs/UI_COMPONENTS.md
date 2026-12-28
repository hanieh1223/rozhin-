# UI Component Catalog

This document describes the shared UI primitives currently used by the React storefront.

## Source of truth

- Design tokens: `src/styles/tokens.css`
- Shared layout and page patterns: `src/styles/components.css` and `src/app.css`
- Buttons: `src/components/ui/Button.jsx` + `button.css`
- Icon-only actions: `src/components/ui/IconButton.jsx` + `icon-button.css`
- Inputs: `src/components/ui/Input.jsx` + `input.css`
- Select controls: `src/components/ui/Select.jsx` + `select.css`
- Form labels and helper/error text: `src/components/ui/FormField.jsx` + `form-field.css`
- Shared product presentation: `src/components/product/ProductCard.jsx` and `ProductSection.jsx`
- Shared site shell: `src/components/SiteHeader.jsx` and `SiteFooter.jsx`

## Rules

1. Use `Button` for standard actions. Raw `<button>` markup is allowed only inside the shared `Button` primitive; specialized controls must wrap `Button` or use a documented shared component.
2. Use `IconButton` for icon-only actions such as menu, search, carousel arrows, and favorites.
3. Use `Input` for text, email, password, search, and numeric inputs. Raw `<input>` markup is allowed only inside the shared `Input` primitive.
4. Use `Select` for dropdown controls so height, border, focus, and typography remain consistent.
5. Pair form controls with `FormField` so label, required indicator, hint, and error placement stay consistent.
6. Keep component variants and visual tokens centralized. A page may add layout-specific classes, but should not redefine the base appearance of a shared control.
7. Keep truly specialized controls (for example, a slider thumb or a tiny carousel pagination dot) as a shared component or a documented Button variant, not as one-off markup.
8. Do not duplicate header, footer, product-card, or section-heading implementations across pages.
9. Add new shared components only when a pattern is repeated or has a clear reusable role; avoid abstractions for one-off decorative markup.

## Current usage

- Home page: shared site header/footer, section heading, product card, button, icon button, and shared design tokens.
- About page: shared site header/footer, button, input, and form-field components.
- Shop page: shared product card/section, button, input, and select components.
- Product detail and cart pages: shared buttons, product data, and site shell.
- Error state: shared button component.

## Important implementation boundary

The current cart, favorites, product data, and registration form are still front-end/demo behavior. Shared UI components do not imply that checkout, account creation, inventory, or payments are connected to a PHP/MySQL backend.
