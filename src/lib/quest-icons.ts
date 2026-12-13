// The 5×5 sprite sheet is ordered left to right, then top to bottom.
const topics = [
  /coding agent/i,
  /personal ai/i,
  /documentation/i,
  /habit/i,
  /accelerate/i,
  /npx/i,
  /typescript tips/i,
  /json.stringify/i,
  /proxying/i,
  /interviews/i,
  /mclaren/i,
  /remix/i,
  /first job/i,
  /jamstack/i,
  /improving site performance/i,
  /singapore commerce/i,
  /data fetching/i,
  /shopify/i,
  /handbook/i,
  /formula 1/i,
  /faunadb/i,
  /dark mode/i,
  /engineering manager/i,
  /be strong/i,
  /enterprise front end/i
];

export function questIconIndex(title: string, index: number) {
  const match = topics.findIndex((pattern) => pattern.test(title));
  // Change the step on each pass through the sheet for longer note archives.
  const step = [7, 13, 9, 17, 11][Math.floor(index / 25) % 5] ?? 7;
  const icon = match >= 0 ? match : (index * step + 6) % 25;
  return icon;
}

export function questIcon(title: string, index: number) {
  const icon = questIconIndex(title, index);
  return `${(icon % 5) * 25}% ${Math.floor(icon / 5) * 25}%`;
}
