export default function webmcp() {
  return {
    name: 'local-webmcp',
    hooks: {
      'astro:config:setup': ({ injectScript }) => {
        injectScript(
          'page',
          `import { registerBlogTools } from ${JSON.stringify(new URL('./client.mjs', import.meta.url).pathname)}; registerBlogTools();`
        );
      }
    }
  };
}
