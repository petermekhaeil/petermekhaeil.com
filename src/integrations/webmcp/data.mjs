import MarkdownIt from 'markdown-it';

export const MAX_TEXT = 24000;
const markdown = new MarkdownIt({ html: true });

// Extract Markdown tokens rather than exposing HTML, imports, or MDX components.
export function readableText(body, limit = MAX_TEXT) {
  const source = body.replace(/^(?:import|export)\s.*$/gm, '');
  const tokens = markdown.parse(source, {});
  const text = tokens
    .map((token) => {
      if (token.type === 'inline') {
        return (token.children || [])
          .map((child) => {
            if (['text', 'code_inline'].includes(child.type))
              return child.content;
            if (['softbreak', 'hardbreak'].includes(child.type)) return '\n';
            if (child.type === 'image') return child.content;
            return '';
          })
          .join('');
      }
      if (['fence', 'code_block'].includes(token.type)) return token.content;
      return '';
    })
    .filter(Boolean)
    .join('\n\n');
  return text.trim().slice(0, limit);
}

export function publishedPosts(entries, slug) {
  return entries
    .filter(({ data }) => !data.isDraft)
    .map((entry) => ({
      slug: slug(entry.data.title),
      title: entry.data.title,
      description: entry.data.description,
      pubDate: entry.data.pubDate.toISOString(),
      url: `/${slug(entry.data.title)}/`,
      body: entry.body
    }));
}

export function metadata({ body, ...post }) {
  return post;
}

export function postDocument(post) {
  const text = readableText(post.body, MAX_TEXT + 1);
  return {
    ...metadata(post),
    text: text.slice(0, MAX_TEXT),
    truncated: text.length > MAX_TEXT
  };
}
