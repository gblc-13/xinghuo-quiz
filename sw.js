/* 星火刷题 · Service Worker
 * 版本化缓存；同源 GET 请求缓存优先；离线时导航回退到应用外壳。
 * 应用在没有 Service Worker 的环境（例如局域网 http）也能完整使用。 */
'use strict';

const CACHE_PREFIX = 'xinghuo-quiz-';
const CACHE_VERSION = 'v2';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './bank.js',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {
        /* 预缓存失败不应阻塞安装；运行时会按需补缓存。 */
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
      .catch(() => {})
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    let cache = null;
    try {
      cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(request);
      if (hit) return hit;
    } catch (error) {
      cache = null;
    }

    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic' && cache) {
        try {
          cache.put(request, response.clone());
        } catch (error) {
          /* 忽略缓存写入失败（例如存储空间不足）。 */
        }
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        try {
          const cacheForFallback = cache || await caches.open(CACHE_NAME);
          const shell = await cacheForFallback.match('./index.html') || await cacheForFallback.match('./');
          if (shell) return shell;
        } catch (fallbackError) {
          /* 继续返回离线提示。 */
        }
      }
      if (url.pathname.endsWith('.js')) {
        return new Response('/* offline */', { status: 503, headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
      }
      return new Response('当前处于离线状态，请联网后再试。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
