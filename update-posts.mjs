// Update POSTS.json with the real X post addresses for this entry.
// Usage: node update-posts.mjs <url1> [url2] [url3] [url4]
import { writeFileSync } from 'node:fs';
const urls = process.argv.slice(2);
if (urls.length < 1 || urls.length > 4) {
  console.error('usage: node update-posts.mjs <url1> [url2] [url3] [url4]');
  process.exit(1);
}
writeFileSync('POSTS.json', JSON.stringify({ posts: urls }, null, 2) + '\n', 'utf8');
console.log(`wrote POSTS.json with ${urls.length} post(s):`);
for (const u of urls) console.log(` - ${u}`);
