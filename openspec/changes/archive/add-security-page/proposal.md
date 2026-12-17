# Security page and stronger headers

## Why

People hand over contracts and IDs. They need to see, at the moment of choosing the file,
why that is safe here, in words they understand and can check.

## What changes

- Page at `/seguranca/`, with a test that runs in the browser of the visitor.
- Links where the doubt appears: header, under every tool, home page, footer.
- Tighter Content-Security-Policy and new security headers.
- The verified libraries are locked by hash.

## Decisions

- **No Cloudflare badge.** It delivers the pages; it does not audit the site. Only what can
  be verified is claimed: TLS and DDoS protection.
- **Limits are shown.** Viruses, extensions and shared computers are outside our reach.
- **WebRTC:** browsers offer no policy to block it. It would need hostile code running in
  the page, which the policy on scripts prevents.

## Impact

- `Strict-Transport-Security` makes browsers refuse plain HTTP for one year.
- Specs: security.
