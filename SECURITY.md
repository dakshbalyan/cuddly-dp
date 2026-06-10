# Security & Privacy Standards

This document outlines the security architecture and mandatory checks for the WhatsApp Memory PWA. Adherence to these standards ensures the privacy of personal chat data and maintains a high security posture (9.5/10) against modern web threats.

## 1. Network & Transport Security

*   **HTTPS Only:** The application must be served over HTTPS.
*   **HSTS (HTTP Strict Transport Security):** Enforced via headers with a 1-year max-age and subdomains inclusion.
    *   *Check:* `Strict-Transport-Security: max-age=31536000; includeSubDomains`
*   **No HTTP Redirection:** All HTTP traffic must be automatically upgraded or redirected to HTTPS by the host.

## 2. Content Security Policy (CSP)

A strict CSP is enforced via HTTP headers to prevent XSS and unauthorized data exfiltration.

*   **Strict Source Control:** Only `'self'` is allowed for scripts, styles, and fonts.
*   **No Inline Scripts:** Inline `<script>` tags and inline event handlers (e.g., `onclick`) are strictly forbidden.
*   **Network Lockdown:** `connect-src 'self'` allows only same-origin requests (for service worker updates). All third-party calls are blocked.
*   **Object/Frame Restrictions:** `object-src 'none'`, `frame-ancestors 'none'`, and `base-uri 'none'` are mandatory.
*   **Upgrade Insecure Requests:** `upgrade-insecure-requests;` is used to prevent mixed content.

## 3. Security Headers

The following headers must be served by the static host (configured in `web/_headers`):

*   **X-Frame-Options: DENY:** Prevents clickjacking.
*   **X-Content-Type-Options: nosniff:** Prevents MIME-type sniffing.
*   **Referrer-Policy: no-referrer:** Maximum privacy for navigation.
*   **Permissions-Policy:** All powerful browser features (camera, microphone, geolocation) are disabled: `camera=(), microphone=(), geolocation=()`.
*   **Browser Isolation:** `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` are enforced.

## 4. Data Privacy & Encryption

*   **Client-Side Only:** No chat data, passphrases, or encryption keys ever leave the device.
*   **In-Memory Decryption:** Plaintext chat data must exist only in JavaScript memory.
*   **No Persistence of Plaintext:** Never write decrypted messages to `LocalStorage`, `IndexedDB`, or the `Cache API`.
*   **Authenticated Encryption:** Use AES-GCM with PBKDF2 (high iteration count) for archive decryption.
*   **Clear on Lock:** The `lock()` function must purge decrypted data from memory and reset the UI state.

## 5. PWA & Service Worker

*   **Static Asset Caching:** The service worker (`sw.js`) should only cache the App Shell (HTML, CSS, JS, Icons).
*   **Cache Rotation:** Every update must bump `CACHE_NAME` and ensure the `activate` event deletes old caches.
*   **No Dynamic Fetching:** The fetch handler should prioritize `caches.match()` to ensure offline reliability and security.

## 6. Supply Chain & Dependencies

*   **Zero Dependencies:** Where possible, use vanilla JS and native Web APIs to minimize the attack surface.
*   **Audit Checks:** Run `npm audit --omit=dev` before every production deployment.
*   **No CDNs:** Self-host all assets, including fonts and icons.

## 7. iOS Optimization

*   **Manifest Metadata:** Ensure `display: standalone` and `background_color` match the app's theme.
*   **Icon Suite:** Maintain PNG icons in sizes `152x152`, `167x167`, and `180x180` for pixel-perfect Safari "Add to Home Screen" support.

---

*Last Updated: June 10, 2026*
