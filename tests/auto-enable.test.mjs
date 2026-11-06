import assert from 'node:assert/strict';
import test from 'node:test';
import {AutoEnableUtils} from '../chrome/player/utils/AutoEnableUtils.mjs';

function isAuto(urls, url) {
  return AutoEnableUtils.isAutoEnabled(AutoEnableUtils.parseEntries(urls), url);
}

test('URL prefixes, regexes and exclusions', () => {
  assert.equal(isAuto([], 'https://example.com/'), false);
  assert.equal(isAuto(['https://example.com/'], 'https://example.com/watch/1'), true);
  assert.equal(isAuto(['https://example.com/'], 'https://www.example.com/'), false);
  assert.equal(isAuto(['~^https://(www\\.)?example\\.com/'], 'https://www.example.com/a'), true);
  assert.equal(isAuto(['!https://example.com/'], 'https://example.com/a'), false);
  assert.equal(isAuto(['~[invalid', '', '-example.com'], 'https://example.com/'), false);
});

test('the last matching entry takes precedence', () => {
  assert.equal(isAuto(['https://example.com/', '!https://example.com/'], 'https://example.com/a'), false);
  assert.equal(isAuto(['!https://example.com/', 'https://example.com/'], 'https://example.com/a'), true);
  assert.equal(AutoEnableUtils.findMatch(AutoEnableUtils.parseEntries(['!https://example.com/']), 'https://other.com/'), undefined);
});

test('a site set to Auto on first click, listed first, keeps the user\'s entries for parts of it', () => {
  const urls = ['!https://example.com/live/'];
  urls.unshift(AutoEnableUtils.getSiteEntry('https://example.com/watch/1?t=3'));
  assert.deepEqual(urls, ['https://example.com/', '!https://example.com/live/']);
  assert.equal(isAuto(urls, 'https://example.com/watch/2'), true);
  assert.equal(isAuto(urls, 'https://example.com/live/1'), false);
});

test('site entries are only made for http(s) pages', () => {
  assert.equal(AutoEnableUtils.getSiteEntry('http://localhost:8080/a/b'), 'http://localhost:8080/');
  assert.equal(AutoEnableUtils.getSiteEntry('file:///tmp/video.mp4'), null);
  assert.equal(AutoEnableUtils.getSiteEntry('chrome-extension://abc/player/index.html'), null);
  assert.equal(AutoEnableUtils.getSiteEntry('not a url'), null);
});

test('auto-download sites match the whole website and nothing else', () => {
  const sites = [AutoEnableUtils.getSiteEntry('https://example.com/watch/1')];
  assert.equal(AutoEnableUtils.isSiteListed(sites, 'https://example.com/other?x=1'), true);
  assert.equal(AutoEnableUtils.isSiteListed(sites, 'https://www.example.com/'), false);
  assert.equal(AutoEnableUtils.isSiteListed(sites, 'http://example.com/'), false);
  assert.equal(AutoEnableUtils.isSiteListed(sites, 'chrome-extension://abc/player/index.html'), false);
  assert.equal(AutoEnableUtils.isSiteListed(undefined, 'https://example.com/'), false);
});
