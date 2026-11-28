import { getCollection } from 'astro:content';
import { slug } from '../../slug';
import { metadata, publishedPosts } from '../../integrations/webmcp/data.mjs';

export const prerender = true;
export async function GET() {
  const posts = publishedPosts(await getCollection('blog'), slug);
  return Response.json(posts.map(metadata));
}
