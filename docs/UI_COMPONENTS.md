# UI Component Catalog

This document describes the shared UI primitives currently used by the React storefront.

## Source of truth

- Design tokens: `src/styles/tokens.css`
- Shared layout and page patterns: `src/styles/components.css` and `src/app.css`
- Buttons: `src/components/ui/Button.jsx` + `button.css`
- Icon-only actions: `src/components/ui/IconButton.jsx` + `icon-button.css`
- Inputs: `src/components/ui/Input.jsx` + `input.css`
- Textareas: `src/components/ui/Textarea.jsx` + `textarea.css`
- Checkboxes: `src/components/ui/Checkbox.jsx` + `checkbox.css`
- Select controls: `src/components/ui/Select.jsx` + `select.css`
- Form labels and helper/error text: `src/components/ui/FormField.jsx` + `form-field.css`
- Shared product presentation: `src/components/product/ProductCard.jsx` and `ProductSection.jsx`
- Shared site shell: `src/components/SiteHeader.jsx` and `SiteFooter.jsx`

## Rules

1. Use `Button` for standard actions. Raw `<button>` markup is allowed only inside the shared `Button` primitive; specialized controls must wrap `Button` or use a documented shared component.
2. Use `IconButton` for icon-only actions such as menu, search, carousel arrows, and favorites.
3. Use `Input` for text, email, password, search, numeric, and file inputs. Use `Checkbox` for checkbox controls.
4. Use `Select` for dropdown controls so height, border, focus, and typography remain consistent.
5. Use `Textarea` for multiline text entry.
6. Use `FormField` when a field needs a reusable label, required indicator, hint, or error wrapper. A native `<label>` wrapping its control is also valid when no extra field metadata is needed.
7. Keep component variants and visual tokens centralized. A page may add layout-specific classes, but should not redefine the base appearance of a shared control.
8. Keep truly specialized controls (for example, a slider thumb or a tiny carousel pagination dot) as a shared component or a documented Button variant, not as one-off markup.
9. Do not duplicate header, footer, product-card, or section-heading implementations across pages.
10. Add new shared components only when a pattern is repeated or has a clear reusable role; avoid abstractions for one-off decorative markup.

## Current usage

- Home page: shared site header/footer, section heading, product card, button, icon button, and shared design tokens.
- About page: shared site header/footer, button, input, and form-field components.
- Account and checkout: shared Button, Input, and Textarea primitives.
- Admin product/category/order/customer screens: shared Button, Input, Select, Textarea, and Checkbox primitives.
- Shop page: shared product card/section, button, input, and select components.
- Checkout: shared `Select` control is used for delivery-method selection.
- Product detail and cart pages: shared buttons, product data, and site shell.
- Error state: shared button component.

## Important implementation boundary

The cart is persisted in browser localStorage but is not synchronized to a customer account or database. Favorites are shared between the home and shop pages and persist in the current browser's localStorage. Product and category data use PHP APIs when `VITE_API_BASE_URL` is configured, with a local demo catalog fallback when it is empty. Customer registration, login, order creation, and order history use PHP APIs when configured. Checkout creates an unpaid order and reserves stock; it does not collect payment. Shared UI components do not imply that an external payment gateway or shipping provider is connected.
