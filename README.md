<p align="center">
  <img src="assets/logo.png" alt="MintyMetrics" width="300">
</p>

<p align="center">
  <a href="https://github.com/dobromirdikov/mintymetrics/actions/workflows/test.yml"><img src="https://github.com/dobromirdikov/mintymetrics/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="https://www.php.net/"><img src="https://img.shields.io/badge/PHP-8.1%2B-777BB4?logo=php&logoColor=white" alt="PHP 8.1+"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License: MIT"></a>
</p>

<p align="center"><strong>Single-file, cookie-free, privacy-first web analytics for PHP.</strong></p>

Drop one file. Know your audience. No cookies, no config, no complexity.

---

## Highlights

- **One file** — upload `analytics.php` to any PHP server, done
- **Cookie-free tracking** — the visitor tracker uses no cookies or local storage
- **No package installation** — runs on PHP 8.1+ with SQLite3 and mbstring
- **SQLite storage** — auto-created, zero configuration
- **Privacy-first** — IPs hashed with a daily-rotating salt, never stored raw
- **Self-hosted** — your data stays on your server

## Features

- Pageviews, unique visitors, bounce rate, average time-on-page
- **Custom event tracking** — `mm('track', 'name', value, props)` JS API with name → value drilldown in the dashboard
- Live visitor count
- Top pages, top events, referrers, UTM campaign tracking
- Device type, browser, OS, screen resolution, language breakdown
- Country-level geolocation (optional, via free IP2Location LITE database)
- Interactive world map
- Date range picker (today, 7d, 30d, 90d, custom)
- CSV export (pageviews, events, aggregates, and daily totals)
- Light and dark dashboard (follows your system setting)
- Bot filtering (User-Agent patterns + JS verification)
- DNT / Global Privacy Control support
- Automatic data retention and daily summarization
- Rate limiting and brute-force login protection

Daily totals cover the full selected period. Page, referrer and country reports and exports combine recent hits with the top entries saved for each archived day. Raw pageview, event and combined UTM exports cover the raw retention window only.

## Quick Start

You can rename `analytics.php` to anything you like (e.g., `stats.php`, `s.php`). All internal routing is self-referencing.

### Drop-in Mode

For a single site — analytics and dashboard served from the same domain.

1. Upload `analytics.php` to your web root
2. Visit `https://yoursite.com/analytics.php` in your browser
3. Enter the setup token, set an admin password and configure your domain. The token is in `.mm_setup_token.php`, created next to `analytics.php` on your first visit — open it via FTP or your host's file manager and copy the code from its last line. This stops anyone else from claiming a freshly uploaded install.
4. Add this to your pages:
   ```php
   <?php
   // At the very top of the file, before any output:
   include_once 'analytics.php';
   ?>
   ...
   <head>
       <?php \MintyMetrics\head(); ?>
   </head>
   ```

The `include_once` loads MintyMetrics (a second plain `include` in the same request would fail with "cannot redeclare"). The `head()` call outputs the tracking JavaScript.

### Hub Mode

Track multiple sites from one central dashboard.

1. Host `analytics.php` on a central domain (e.g., `stats.yourdomain.com`)
2. Visit the dashboard, enter the setup token (see Drop-in Mode), and configure your allowed domains
3. Add to each site's `<head>`:
   ```html
   <script defer src="https://stats.yourdomain.com/analytics.php?js&site=myproject.com"></script>
   ```
4. All sites appear in one dashboard with a site switcher

### Custom Events

Once pageview tracking is wired up (drop-in or hub mode), record any user action and see it in the **Top Events** card on the dashboard.

Add this stub once on each tracked page, **before** the tracker script. It queues calls until the tracker loads:

```html
<script>window.mm=window.mm||function(){(window.mm.q=window.mm.q||[]).push(arguments)};</script>
```

Then call `mm('track', name, value?, props?)` from anywhere in your JavaScript:

```js
mm('track', 'signup');                            // name only
mm('track', 'signup', 'pro');                     // + value
mm('track', 'export', 'stl', { scope: 'scene' }); // + props (object)
```

**Validation rules:**

| Field | Allowed | Limit |
|---|---|---|
| `name` | `a-z`, `A-Z`, `0-9`, `_` | 1–64 chars, required |
| `value` | any string | 256 chars, optional |
| `props` | JSON object | 1 KB encoded, optional |

The same DNT/GPC, bot, and rate-limit gates that protect `?hit` apply to events. Events use a **separate** rate-limit bucket (`evt:` prefix), so a quick burst of events does not throttle pageview tracking.

#### From a server / curl / non-browser caller

For server-side or non-browser callers, call the endpoint directly. `_v=1` is required (the JS-verify gate).

```bash
curl -A "Mozilla/5.0 (Linux x86_64)" \
  "https://stats.example.com/analytics.php?event&site=myproject.com&name=signup&value=pro&_v=1"
```

> **Important:** the bot User-Agent regex blocks the literal substring `curl`, `wget`, `python-requests`, `go-http-client`, `java/`, and similar. Always pass an explicit `User-Agent` header (e.g., `MyApp/1.0`) when firing events from a server, CI job, or HTTP client. Without one, the request is silently dropped at the bot filter.

For structured props, URL-encode the JSON and pass as `&p=...`:

```bash
curl -A "MyApp/1.0" \
  "https://stats.example.com/analytics.php?event&site=myproject.com&name=export&value=stl&p=%7B%22scope%22%3A%22scene%22%7D&_v=1"
```

## Requirements

- PHP 8.1+
- SQLite3 and mbstring extensions
- A writable directory for setup and the database

## Configuration

Settings are managed through the dashboard UI (**Settings** page). Key options:

| Setting | Default | Description |
|---|---|---|
| Data retention | 90 days | How long raw hit data is kept before summarization |
| Max DB size | 100 MB | Warning threshold for database size |
| Respect DNT | On | Honor Do Not Track / Global Privacy Control headers |
| Geolocation | On | Enable country tracking (requires IP2Location LITE download) |
| Allowed domains | — | Domain whitelist for hub mode |
| Allow subdomains | Off | Also accept subdomains of each allowed domain (e.g. `blog.example.com`) |
| Timezone | Detected during setup | Days in charts, summaries and retention start at midnight here |

> **Rate limiting:** exact repeats of the same pageview or event within a second are dropped, and each IP may send at most 300 hits per minute.
>
> **Rate limiting behind a reverse proxy:** Rate limiting uses `REMOTE_ADDR`. Behind a reverse proxy, all visitors share the proxy's IP. This is the safe default (`X-Forwarded-For` is spoofable). If your proxy sets a trusted header, configure rate limiting at the proxy level instead.

### Geolocation

Country tracking uses the free [IP2Location LITE](https://lite.ip2location.com/) database. It's not bundled to keep the file small. In Settings, you can either auto-download it with a free IP2Location token or manually upload the DB1 LITE ZIP or the BIN file inside it. The IPv6 edition (`IP2LOCATION-LITE-DB1.IPV6.BIN`) is used by default since it also covers IPv4; the IPv4-only edition works too.

## Building from Source

The distributable `analytics.php` is compiled from modular source files in `/src`.

```bash
# Build with version from VERSION file
php build.php

# Build with a specific version
php build.php --version 1.2.1
```

The build script:
- Inlines all PHP modules, CSS, JS, and SVG assets into a single file
- Validates all markers are replaced
- Runs `php -l` syntax check
- Verifies key function definitions exist

## Running Tests

```bash
composer install
composer test
```

Run a specific test suite or filter:

```bash
composer test:unit            # Unit tests only
composer test:integration     # Integration tests only
composer test -- --filter=UserAgent   # Single test class
```

The PHP tests use temporary SQLite files. To test the compiled browser tracker, run `php build.php` then `node --test tests/tracker.test.cjs` with Node.js 18+.

## Security

- **No cookies** — session-based dashboard auth only; visitors are never cookied
- **Password hashing** — bcrypt via `password_hash()`
- **CSRF protection** — all state-changing POST endpoints require a valid token
- **Rate limiting** — after 5 failed logins a client is locked out for 15 minutes (other clients are unaffected), plus a global limit against distributed guessing; changing the password signs out all other sessions
- **CSP headers** — nonce-based Content Security Policy on all dashboard pages
- **Database protection** — randomized SQLite filename; `.htaccess` auto-generated to block direct access
- **Input validation** — all user input truncated and sanitized; prepared statements throughout
- **Privacy** — raw IPs never stored; visitor hashes rotate daily and cannot be correlated across days

## Database Protection

MintyMetrics creates the SQLite database with a randomized filename and attempts to store it **outside your web root** automatically. When that's not possible (e.g., shared hosting restrictions), it falls back to the same directory and relies on server-level rules.

The **Health** panel in the dashboard shows whether your database is outside the web root or protected by server rules.

"One directory above" is only used when that directory is outside `DOCUMENT_ROOT`. Once created, the database location is recorded in `.mm_db_marker.php` and never changes, even if folder permissions change later.

**Apache / LiteSpeed** — `.htaccess` rules are auto-generated next to `analytics.php` to block direct access to the database and its `-wal`, `-shm` and `-journal` files, `.mm_db_marker.php` and `.mm_setup_token.php`. If you upgraded from an older version, the Health panel offers to update the rules.

**Nginx** — add this rule to your server block:
```nginx
location ~* (mintymetrics-[0-9a-f]+\.sqlite(-wal|-shm|-journal)?|\.mm_db_marker(\.php)?|\.mm_setup_token\.php)$ {
    deny all;
}
```

**Caddy** — add a respond matcher:
```
@blocked path_regexp (mintymetrics-[0-9a-f]+\.sqlite(-wal|-shm|-journal)?|\.mm_db_marker(\.php)?|\.mm_setup_token\.php)$
respond @blocked 403
```

## Files Created

Before setup, the only file written is `.mm_setup_token.php` (next to `analytics.php`), which holds the one-time setup token and is deleted when setup completes. After setup, MintyMetrics creates:

| File | Location | Purpose |
|---|---|---|
| `.mm_db_marker.php` | Same directory as `analytics.php` | Records the database location |
| `mintymetrics-{hex}.sqlite` | One directory above `analytics.php` if that is outside the web root, otherwise the same directory | SQLite database |
| `mintymetrics-{hex}.sqlite-wal`, `-shm` | Next to the `.sqlite` file | SQLite WAL journal files (normal operation) |
| `mm_sessions/` | Next to the `.sqlite` file | Dashboard login sessions (protected by its own `.htaccess`) |
| `.htaccess` | Same directory as `analytics.php` | Apache rules to block direct access to the DB and marker files |

Optional: If you enable geolocation and upload the IP2Location database, an `.BIN` file is also stored alongside `analytics.php`.

## Project Structure

```
/src
  config.php          # Constants, config functions, DB path, salt rotation, timezone
  http.php            # HTTPS detection, sessions, redirects, CLI commands
  database.php        # SQLite connection and schema
  auth.php            # Login, session, password management
  useragent.php       # User-Agent parsing (device, browser, OS)
  geo.php             # IP2Location integration
  tracker.php         # Hit recording, beacon handling, JS snippet
  cleanup.php         # Data retention, summarization, pruning
  export.php          # CSV export
  api.php             # Dashboard data queries
  setup.php           # First-run setup wizard
  settings.php        # Settings management UI
  dashboard.php       # Dashboard rendering (HTML, inline CSS/JS)
  bootstrap.php       # Entry point and routing
  /assets             # CSS, JS, SVG (inlined at build time)
/tests                # PHPUnit test suite
build.php             # Build script
```

## Privacy & Data Handling

The dashboard explains data collection at `?compliance`.

The tracker records the page path, ordinary query parameters, referring domain, device, browser, OS, screen resolution, language, optional country and UTM parameters. It filters common sensitive query names before transmission and again on the server. Older trackers may still send full URLs. Previously saved referrer URLs expire with their raw pageviews.

Keep personal information and secrets out of URLs, campaign tags and custom event names, values and properties. The filters cannot recognize every sensitive value. Web server access logs are separate from the analytics database.

The tracker uses no cookies or local storage. Visitor hashes use the site, IP address, User-Agent and a daily salt. The dashboard uses a session cookie for administrators.

**DNT / GPC:** when Do Not Track or Global Privacy Control signals are detected, no data is collected for that visitor (enabled by default).

Cleanup runs on dashboard visits. It summarizes and deletes old pageviews and deletes expired events. Daily summaries keep top entries without visitor hashes. The raw retention period defaults to 90 days in the configured timezone and can shorten when the database exceeds its size limit.

## AI Attribution

This project was built with significant assistance from [Claude](https://claude.ai) by Anthropic. Claude contributed to architecture design, code implementation, testing, and documentation.

## License

MIT License. See [LICENSE](LICENSE) for details.

Copyright (c) 2026 [Minty Analyst](https://mintyanalyst.com)
