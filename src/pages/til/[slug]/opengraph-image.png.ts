import type { APIRoute } from 'astro';
import { card } from '../../../lib/astro-opengraph-image';
import { getGitHubTilRepo } from '../../../_data/github_til_repo';

export const prerender = true;

export async function getStaticPaths() {
  const til = await getGitHubTilRepo();

  return til.map((post, index) => ({
    params: { slug: post.path },
    props: { title: post.title, date: post.date, index }
  }));
}

export const GET: APIRoute<{
  title: string;
  date: string | Date;
  index: number;
}> = ({ props }) => card('tip', props);
