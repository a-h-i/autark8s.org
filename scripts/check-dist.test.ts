import { expect, test } from 'bun:test';
import { externalRequests } from './check-dist';

test('flags an external stylesheet', () => {
  expect(externalRequests('<link rel="stylesheet" href="https://fonts.example/x.css">', [])).toEqual([
    'https://fonts.example/x.css',
  ]);
});

test('ignores navigation links', () => {
  expect(externalRequests('<a href="https://github.com/a-h-i/autark8s">repo</a>', [])).toEqual([]);
  expect(externalRequests('<link rel="canonical" href="https://elsewhere.example/">', [])).toEqual([]);
  expect(externalRequests('<link rel="alternate" href="https://elsewhere.example/">', [])).toEqual([]);
});

test('allows relative, data and own-origin URLs', () => {
  const html =
    '<script src="/a.js"></script><img src="data:image/png;base64,AA">' +
    '<link rel="icon" href="https://autark8s.org/favicon.svg"><img src="x.png">';
  expect(externalRequests(html, [])).toEqual([]);
});

test('flags script, img, iframe and protocol-relative sources', () => {
  const html =
    '<script src="https://cdn.example/a.js"></script><img src="http://img.example/a.png">' +
    "<iframe src='//frame.example/'></iframe>";
  expect(externalRequests(html, [])).toEqual([
    'https://cdn.example/a.js',
    'http://img.example/a.png',
    '//frame.example/',
  ]);
});

test('flags modulepreload, preload and icon links with any attribute order', () => {
  const html =
    '<link href="https://a.example/m.js" rel="modulepreload">' +
    '<link rel="preload" as="font" href="https://a.example/f.woff2">' +
    '<link rel="icon" href="https://a.example/i.svg">';
  expect(externalRequests(html, [])).toHaveLength(3);
});

test('flags source, srcset, video and audio', () => {
  const html =
    '<picture><source srcset="https://a.example/1.webp 1x, /2.webp 2x"></picture>' +
    '<img srcset="/a.png 1x, https://b.example/b.png 2x" src="/a.png">' +
    '<video src="https://c.example/v.mp4"></video><audio src="https://d.example/a.mp3"></audio>';
  expect(externalRequests(html, [])).toEqual([
    'https://a.example/1.webp',
    'https://b.example/b.png',
    'https://c.example/v.mp4',
    'https://d.example/a.mp3',
  ]);
});

test('flags CSS url() and @import', () => {
  const css = [
    '@import "https://a.example/x.css"; @font-face{src:url(https://b.example/f.woff2)}',
    'a{background:url("//c.example/i.png")} b{background:url(/local.png)} c{background:url(data:image/png;base64,AA)}',
  ];
  expect(externalRequests('', css).sort()).toEqual([
    '//c.example/i.png',
    'https://a.example/x.css',
    'https://b.example/f.woff2',
  ]);
});

test('scans inline style and style blocks in the HTML', () => {
  expect(externalRequests('<style>a{background:url(https://a.example/i.png)}</style>', [])).toEqual([
    'https://a.example/i.png',
  ]);
});

test('flags preconnect and manifest links, not canonical', () => {
  expect(externalRequests('<link rel="preconnect" href="https://a.example">', [])).toEqual(['https://a.example']);
  expect(externalRequests('<link rel="manifest" href="https://a.example/m.json">', [])).toEqual([
    'https://a.example/m.json',
  ]);
  expect(externalRequests('<link rel="canonical" href="https://a.example/p/">', [])).toEqual([]);
});
