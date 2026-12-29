import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* 29.12, marketing: Claude-User, Perplexity-User and other assistants got the app with the home page's title on every address. */
const conf = readFileSync(new URL('../../frontend/nginx.conf', import.meta.url), 'utf8');
const map = /map \$http_user_agent \$grom_crawler \{([\s\S]*?)\n\}/.exec(conf)[1];
const rules = [...map.matchAll(/^\s*"~\*(.*)" ([01]);$/gm)].map((m) => [new RegExp(m[1], 'i'), m[2] === '1']);
const isBot = (ua) => { for (const [re, v] of rules) if (re.test(ua)) return v; return false; };

const BOTS = [
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
  'Claude-User/1.0', 'Claude-SearchBot/1.0', 'ClaudeBot/1.0', 'PerplexityBot/1.0',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)',
  'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', 'meta-externalfetcher/1.1', 'meta-webindexer/1.1',
  'DuckAssistBot/1.2', 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)', 'TelegramBot (like TwitterBot)', 'WhatsApp/2.23.20.0',
  'SomeUnknownBot/1.0', 'Mozilla/5.0 (compatible; NewThing-Crawler/0.3)', 'python-requests/2.32', 'curl/8.5.0', '',
];
const PEOPLE = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Linux; Android 14; SM-S918B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 TrustWallet/8.1',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MetaMaskMobile',
  'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36 Phantom/android TokenPocket_Android',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 330.0 [FBAN/FBIOS;FBAV/450.0]',
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 Telegram-Android/11.4',
  'Mozilla/5.0 (Linux; Android 10; CUBOT X20 PRO) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 11; CUBOT_NOTE_20) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36',
  'TrustWallet/8.1 (iPhone; iOS 18.0)',
];

test('bots, assistants and unknown bots get the page of the address', () => {
  assert.ok(rules.length >= 4);
  for (const ua of BOTS) assert.equal(isBot(ua), true, ua || '(empty)');
});

test('people get the app, wallet browsers and CUBOT phones too', () => {
  for (const ua of PEOPLE) assert.equal(isBot(ua), false, ua);
});

test('one list for every section', () => {
  assert.equal(conf.match(/map \$http_user_agent/g).length, 1);
  for (const part of ['token/', '(?:swap|bridge|alternatives)/', '(?:stocks|futures|predict)/', 'gacha', '(?:swap|futures|predict|stocks|markets)/?$']) {
    const at = conf.split('\n').findIndex((l) => l.trim().startsWith('location ~ ') && l.includes(part));
    assert.ok(at > 0, part);
    assert.match(conf.split('\n').slice(at, at + 5).join('\n'), /if \(\$grom_crawler = 1\) \{ return 418; \}/, part);
  }
});

test('a page made for a bot never enters the shared cache', () => {
  for (const name of ['@crawler_token', '@crawler_seo_route', '@crawler_og']) {
    const b = conf.slice(conf.indexOf('location ' + name + ' {')).split('\n    }')[0];
    assert.match(b, /add_header Cache-Control "private, no-cache" always;/, name);
    assert.doesNotMatch(b, /s-maxage|rewrite/, name);
  }
});
