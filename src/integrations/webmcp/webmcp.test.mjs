import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import integration from './index.mjs';
import { registerBlogTools } from './client.mjs';
import { publishedPosts, metadata, postDocument, MAX_TEXT } from './data.mjs';

// Load the actual route helper without relying on native TypeScript support.
const slugUrl = new URL('../../slug.ts', import.meta.url);
const { outputText } = ts.transpileModule(readFileSync(slugUrl, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    esModuleInterop: true
  }
});
const slugModule = { exports: {} };
runInNewContext(outputText, {
  exports: slugModule.exports,
  module: slugModule,
  require: createRequire(slugUrl)
});
const { slug } = slugModule.exports;

const entries = Array.from({ length: 15 }, (_, i) => ({
  data: {
    title: `Hello World ${i}`,
    description: 'Astro keyword',
    pubDate: new Date('2026-01-01'),
    isDraft: i === 14
  },
  body: '# Hello\n\nSome **readable** [text](https://example.com).\n\n<Component />\n\nimport Thing from "thing";'
}));
const posts = publishedPosts(entries, slug);
const index = posts.map(metadata);
function browser({ fail = false, text = 'Post text' } = {}) {
  const tools = new Map();
  const calls = [];
  return {
    tools,
    calls,
    document: {
      modelContext: {
        async registerTool(tool) {
          tools.set(tool.name, tool);
        }
      }
    },
    async fetch(path, options) {
      calls.push({ path, options });
      if (fail) throw new Error('Offline');
      return {
        ok: true,
        json: async () => (path.endsWith('/index.json') ? index : { text })
      };
    }
  };
}
const decode = (response) => JSON.parse(response.content[0].text);

test('Astro integration injects a page module', () => {
  let stage, script;
  integration().hooks['astro:config:setup']({
    injectScript: (s, c) => {
      stage = s;
      script = c;
    }
  });
  assert.equal(stage, 'page');
  assert.match(script, /registerBlogTools/);
});
test('published data excludes drafts and uses actual route slugging', () => {
  assert.equal(posts.length, 14);
  assert.equal(posts[0].url, `/${slug(entries[0].data.title)}/`);
  assert.ok(!('body' in index[0]));
  const doc = postDocument(posts[0]);
  assert.match(doc.text, /Some readable text/);
  assert.doesNotMatch(doc.text, /Component|import Thing|\*\*|https:/);
  const long = postDocument({ ...posts[0], body: 'a'.repeat(30000) });
  assert.equal(long.text.length, MAX_TEXT);
  assert.equal(long.truncated, true);
});
test('unsupported browsers do not fetch', async () => {
  await registerBlogTools({
    fetch() {
      assert.fail('must not fetch');
    }
  });
});
test('navigator fallback registers and executes tools without eager fetching', async () => {
  const env = browser();
  env.navigator = { modelContext: env.document.modelContext };
  delete env.document;
  await registerBlogTools(env);
  assert.equal(env.tools.size, 2);
  assert.equal(env.calls.length, 0);
  const result = await env.tools
    .get('search_posts')
    .execute({ query: 'hello', limit: 1 });
  assert.equal(decode(result).length, 1);
  assert.equal(env.calls.length, 1);
});
test('registers async read-only tools without eager fetching; search caps and validates', async () => {
  const env = browser();
  await registerBlogTools(env);
  assert.equal(env.calls.length, 0);
  assert.equal(env.tools.size, 2);
  for (const tool of env.tools.values())
    assert.equal(tool.annotations.readOnlyHint, true);
  const search = env.tools.get('search_posts').execute;
  for (const args of [
    null,
    {},
    { query: '' },
    { query: 'a'.repeat(201) },
    { query: 'hello', limit: 11 },
    { query: 'hello', limit: 1.5 },
    { query: 'hello', extra: true }
  ])
    assert.equal((await search(args)).isError, true);
  assert.equal(env.calls.length, 0);
  assert.equal(decode(await search({ query: 'HELLO keyword' })).length, 5);
  assert.equal(decode(await search({ query: 'hello', limit: 10 })).length, 10);
  assert.equal(decode(await search({ query: 'missing' })).length, 0);
  assert.equal(env.calls.length, 1);
});
test('post lookup is on demand, allowlisted, abort-aware and bounded', async () => {
  const env = browser({ text: 'x'.repeat(30000) });
  await registerBlogTools(env);
  const get = env.tools.get('get_post').execute;
  for (const args of [
    null,
    {},
    { slug: '../secret' },
    { slug: '%2e' },
    { slug: 'x'.repeat(201) },
    { slug: 'hello', extra: 1 }
  ])
    assert.equal((await get(args)).isError, true);
  assert.equal(env.calls.length, 0);
  assert.equal((await get({ slug: 'missing' })).isError, true);
  assert.equal(
    (await get({ slug: slug(entries[14].data.title) })).isError,
    true
  );
  assert.equal(env.calls.length, 1);
  const signal = new AbortController().signal;
  const result = decode(await get({ slug: posts[0].slug }, { signal }));
  assert.equal(result.text.length, MAX_TEXT);
  assert.equal(result.truncated, true);
  assert.equal(env.calls[1].path, `/webmcp/posts/${posts[0].slug}.json`);
  assert.equal(env.calls[1].options.signal, signal);
});
test('network and registration failures are contained', async () => {
  const env = browser({ fail: true });
  await registerBlogTools(env);
  assert.equal(
    (await env.tools.get('search_posts').execute({ query: 'hello' })).isError,
    true
  );
  assert.equal(
    (await env.tools.get('get_post').execute({ slug: posts[0].slug })).isError,
    true
  );
  await registerBlogTools({
    document: {
      modelContext: {
        registerTool() {
          throw new Error('Disabled');
        }
      }
    }
  });
  const postFailure = browser();
  await registerBlogTools(postFailure);
  await postFailure.tools.get('search_posts').execute({ query: 'hello' });
  postFailure.fetch = async () => ({ ok: false });
  assert.equal(
    (await postFailure.tools.get('get_post').execute({ slug: posts[0].slug }))
      .isError,
    true
  );
});
