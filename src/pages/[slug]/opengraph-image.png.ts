import { getCollection } from 'astro:content';
import { slug } from '../../slug';
import type { APIRoute } from 'astro';
import { card } from '../../lib/astro-opengraph-image';

export const prerender = true;

export async function getStaticPaths() {
  const blogEntries = await getCollection('blog');

  return blogEntries.map((post, index) => ({
    params: { slug: slug(post.data.title) },
    props: { title: post.data.title, date: post.data.pubDate, index }
  }));
}

export const GET: APIRoute<{
  title: string;
  date: string | Date;
  index: number;
}> = ({ props }) => card('article', props);
