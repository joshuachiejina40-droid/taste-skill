# Invisible Expert sales page

This is a static site. Run it locally with `python3 -m http.server 4173` from this directory.

Before publishing:

- In `app.js`, replace the two values in `CHECKOUT_LINKS` with the actual Gumroad and Nestuge product URLs. Until then, the buy buttons display a setup message.
- Connect `NEWSLETTER_ENDPOINT` in `app.js` to a newsletter service endpoint that accepts a JSON POST with an `email` field and returns a successful HTTP status. The endpoint must allow requests from the site's domain. Until configured, the form does not collect or submit email addresses.
- Replace `assets/book-cover.jpg` with the actual cover if desired. The current image is an illustrative generated mockup, not the supplied cover.
- Verify the companion platform's current capabilities and the product delivery details before publishing.

The sample 90-day tracker saves progress only in the visitor's browser; it is not linked to the companion platform and does not send reminders.
