import { getCollection } from 'astro:content';
import { slug } from '../../../slug';
import {
  postDocument,
  publishedPosts
} from '../../../integrations/webmcp/data.mjs';

export const prerender = true;
export async function getStaticPaths() {
  return publishedPosts(await getCollection('blog'), slug).map((post) => ({
    params: { slug: post.slug },
    props: { post }
  }));
}
export function GET({ props }) {
  return Response.json(postDocument(props.post));
}
