// Run after php build.php. Exercise the JavaScript actually shipped in analytics.php.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const vm = require('node:vm');

const script = execFileSync('php', ['-r', String.raw`
    define('MM_TESTING', true);
    require 'analytics.php';
    $GLOBALS['_mm_test_db'] = new SQLite3(':memory:');
    MintyMetrics\db_init_with($GLOBALS['_mm_test_db']);
    echo MintyMetrics\get_tracker_js('https://stats.example/analytics.php', 'site.example');
`], { encoding: 'utf8' });

function runTracker(navigator = {}) {
    const calls = [];
    const location = new URL('https://site.example/start?token=private&user%5Bemail%5D=private&x-api-key=private&fbclid=1&id=7&q=a%20b&utm_campaign=0');
    const listeners = {};
    let now = 0;
    const context = {
        URL, URLSearchParams, FormData, Request, navigator, location,
        document: {
            visibilityState: 'visible',
            referrer: 'https://news.example/story?code=private',
            addEventListener(name, fn) { listeners[name] = fn; }
        },
        screen: { width: 800, height: 600 },
        Date: { now: () => now },
        Image: class {
            set src(url) { calls.push({ url: new URL(url), policy: this.referrerPolicy }); }
        },
        async fetch(url, options) {
            calls.push({ url: new URL(url), policy: options.referrerPolicy, body: options.body });
        },
        history: { pushState() {}, replaceState() {} },
        addEventListener(name, fn) { listeners[name] = fn; }
    };
    context.window = context;
    vm.runInNewContext(script, context);
    now = 5000;
    return { context, calls, listeners };
}

test('filter pageviews, events and time beacons before transmission', () => {
    const { context, calls, listeners } = runTracker();
    context.mm('track', 'signup', 'pro');
    context.document.visibilityState = 'hidden';
    listeners.visibilitychange();
    listeners.pagehide();
    assert.equal(calls.length, 3);
    const [hit, event, beacon] = calls;
    for (const call of calls) {
        assert.equal(call.policy, 'no-referrer');
        assert.equal(call.url.href.includes('private'), false);
        const fields = call.body || call.url.searchParams;
        assert.equal(fields.get('page'), '/start?id=7&q=a%20b');
        assert.equal(fields.get('pv'), hit.url.searchParams.get('pv'));
    }
    assert.equal(hit.url.searchParams.get('ref'), 'https://news.example');
    assert.equal(hit.url.searchParams.get('utm_campaign'), '0');
    assert.equal(event.url.searchParams.get('name'), 'signup');
    assert.equal(beacon.body.get('time'), '5');
});

test('SPA navigation tracks a new page without sending the previous URL', () => {
    const { context, calls } = runTracker();
    context.location.href = 'https://site.example/next?reset_token=private&lang=fr';
    context.history.pushState();
    context.history.replaceState();
    assert.equal(calls.length, 3);
    assert.equal(calls[2].url.searchParams.get('page'), '/next?lang=fr');
    assert.equal(calls[2].url.searchParams.get('ref'), '');
});

test('privacy signals stop the tracker', () => {
    assert.deepEqual(runTracker({ doNotTrack: '1' }).calls, []);
    assert.deepEqual(runTracker({ globalPrivacyControl: true }).calls, []);
});
