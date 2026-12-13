import { getCollection } from 'astro:content';
import { slug } from '../slug';

export async function getWriting() {
  const articles = (await getCollection('blog'))
    .filter((post) => !post.data.isDraft)
    .sort(
      (a, b) =>
        new Date(b.data.pubDate).valueOf() - new Date(a.data.pubDate).valueOf()
    )
    .map(({ data }) => ({
      title: data.title,
      url: `/${slug(data.title)}/`,
      date: String(new Date(data.pubDate).getFullYear())
    }));
  return [
    ...articles,
    {
      title: 'Modernising an Enterprise Front End Stack',
      url: 'https://medium.com/singtel-digital-technology/modernising-an-enterprise-front-end-stack-fe0571f259a1',
      date: '2018'
    }
  ];
}
