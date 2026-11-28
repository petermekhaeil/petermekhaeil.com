const INDEX = '/webmcp/index.json';
const MAX_TEXT = 24000;
const failure = (message) => ({
  content: [{ type: 'text', text: message }],
  isError: true
});
const result = (value) => ({
  content: [{ type: 'text', text: JSON.stringify(value) }]
});
const object = (value) =>
  value && typeof value === 'object' && !Array.isArray(value);

export async function registerBlogTools(environment = globalThis) {
  const context =
    environment.document?.modelContext ?? environment.navigator?.modelContext;
  if (typeof context?.registerTool !== 'function') return;
  let index;
  const load = async (path, signal) => {
    const response = await environment.fetch(path, {
      signal,
      credentials: 'same-origin'
    });
    if (!response.ok) throw new Error('Unavailable');
    return response.json();
  };
  const getIndex = async (signal) => {
    if (!index) {
      const data = await load(INDEX, signal);
      if (!Array.isArray(data)) throw new Error('Invalid index');
      index = data;
    }
    return index;
  };
  const tools = [
    {
      name: 'search_posts',
      description:
        'Search published blog titles and descriptions by keyword. Returns metadata and site-relative URLs.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', minLength: 1, maxLength: 200 },
          limit: { type: 'integer', minimum: 1, maximum: 10 }
        },
        required: ['query'],
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async (args, { signal } = {}) => {
        if (
          !object(args) ||
          Object.keys(args).some((key) => !['query', 'limit'].includes(key)) ||
          typeof args.query !== 'string' ||
          !args.query.trim() ||
          args.query.length > 200 ||
          (args.limit !== undefined &&
            (!Number.isInteger(args.limit) ||
              args.limit < 1 ||
              args.limit > 10))
        )
          return failure('Invalid search arguments.');
        try {
          const words = args.query.trim().toLowerCase().split(/\s+/);
          const posts = await getIndex(signal);
          return result(
            posts
              .filter((post) =>
                words.every((word) =>
                  `${post.title} ${post.description}`
                    .toLowerCase()
                    .includes(word)
                )
              )
              .slice(0, args.limit ?? 5)
          );
        } catch {
          return failure('Blog search is temporarily unavailable.');
        }
      }
    },
    {
      name: 'get_post',
      description:
        'Read a published blog post by the exact slug returned by search_posts. Text is limited to 24000 characters.',
      inputSchema: {
        type: 'object',
        properties: { slug: { type: 'string', minLength: 1, maxLength: 200 } },
        required: ['slug'],
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async (args, { signal } = {}) => {
        if (
          !object(args) ||
          Object.keys(args).some((key) => key !== 'slug') ||
          typeof args.slug !== 'string' ||
          !args.slug ||
          args.slug.length > 200 ||
          /[\/\\?#%\u0000-\u001f]/.test(args.slug) ||
          args.slug === '.' ||
          args.slug === '..'
        )
          return failure('Invalid post slug.');
        try {
          const posts = await getIndex(signal);
          const meta = posts.find((post) => post.slug === args.slug);
          if (!meta) return failure('Post not found.');
          const post = await load(
            `/webmcp/posts/${encodeURIComponent(meta.slug)}.json`,
            signal
          );
          if (typeof post.text !== 'string') throw new Error('Invalid post');
          return result({
            ...meta,
            text: post.text.slice(0, MAX_TEXT),
            truncated: Boolean(post.truncated) || post.text.length > MAX_TEXT
          });
        } catch {
          return failure('Post is temporarily unavailable.');
        }
      }
    }
  ];
  // Registration can be asynchronous; unsupported/disabled implementations stay silent.
  for (const tool of tools) {
    try {
      await context.registerTool(tool);
    } catch {
      /* Optional browser capability. */
    }
  }
}
