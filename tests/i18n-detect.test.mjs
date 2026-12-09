import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

const runtimeRequire = createRequire(import.meta.url);

function loadTs(filePath) {
  const code = ts.transpileModule(fs.readFileSync(filePath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code)(runtimeRequire, mod, mod.exports);
  return mod.exports;
}

const detect = loadTs('src/lib/i18n-detect.ts');

test('maps x-vercel-ip-country geolocation to PT (PT/BR/AO/MZ), ES, FR, DE, IT, NL, and EN', () => {
  for (const c of ['PT', 'BR', 'AO', 'MZ', 'pt', 'br']) {
    assert.equal(detect.detectLanguage({ country: c }), 'pt');
  }
  assert.equal(detect.detectLanguage({ country: 'ES' }), 'es');
  assert.equal(detect.detectLanguage({ country: 'FR' }), 'fr');
  assert.equal(detect.detectLanguage({ country: 'DE' }), 'de');
  assert.equal(detect.detectLanguage({ country: 'AT' }), 'de');
  assert.equal(detect.detectLanguage({ country: 'IT' }), 'it');
  assert.equal(detect.detectLanguage({ country: 'NL' }), 'nl');
  assert.equal(detect.detectLanguage({ country: 'GB' }), 'en');
});

test('falls back to quality-weighted Accept-Language when country is absent or multilingual', () => {
  assert.equal(
    detect.detectLanguage({ country: null, acceptLanguage: 'pt-BR,pt;q=0.9,en-US;q=0.8' }),
    'pt',
  );
  assert.equal(
    detect.detectLanguage({ country: 'BE', acceptLanguage: 'nl-BE;q=0.9,fr-BE;q=0.8' }),
    'nl',
  );
  assert.equal(
    detect.detectLanguage({ country: 'CH', acceptLanguage: 'ja;q=1.0,fr-CH;q=0.7,de;q=0.5' }),
    'fr',
  );
  assert.equal(
    detect.detectLanguage({ country: null, acceptLanguage: 'ja-JP,ko;q=0.8' }),
    'en',
  );
});

test('existing e-com-casa-lang cookie overrides geolocation and browser language', () => {
  assert.equal(
    detect.detectLanguage({
      cookieLang: 'de',
      country: 'PT',
      acceptLanguage: 'pt-PT,pt;q=0.9',
    }),
    'de',
  );
  assert.equal(
    detect.detectLanguage({
      cookieLang: 'invalid-lang',
      country: 'ES',
      acceptLanguage: 'fr-FR',
    }),
    'es',
  );
});

test('parses e-com-casa-lang cookie cleanly from Cookie header or document.cookie', () => {
  assert.equal(detect.readCookieLang('foo=bar; e-com-casa-lang=pt; baz=1'), 'pt');
  assert.equal(detect.readCookieLang('e-com-casa-lang=es'), 'es');
  assert.equal(detect.readCookieLang('other=1'), null);
});
