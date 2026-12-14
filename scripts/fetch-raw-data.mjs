import fs from 'node:fs';
import path from 'node:path';

const rawDir = path.resolve('scripts/raw');
fs.mkdirSync(rawDir, { recursive: true });

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'kanji-adversarial-akinator-builder' }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return await res.text();
}

async function downloadFile(url, filename) {
  console.log(`Downloading ${filename} from ${url}...`);
  const text = await fetchText(url);
  fs.writeFileSync(path.join(rawDir, filename), text, 'utf8');
  console.log(`  Saved ${filename} (${text.length} chars)`);
}

async function main() {
  // 1. Kanji alive: ka_data.csv & japanese-radicals.csv
  await downloadFile(
    'https://raw.githubusercontent.com/kanjialive/kanji-data-media/master/language-data/ka_data.csv',
    'ka_data.csv'
  );
  await downloadFile(
    'https://raw.githubusercontent.com/kanjialive/kanji-data-media/master/language-data/japanese-radicals.csv',
    'japanese-radicals.csv'
  );

  // 2. st-man-hori/kyoiku-kanji-api: kyoiku-kanji.csv
  try {
    await downloadFile(
      'https://raw.githubusercontent.com/st-man-hori/kyoiku-kanji-api/main/data/kyoiku-kanji.csv',
      'kyoiku-kanji-api.csv'
    );
  } catch (e) {
    console.warn('kyoiku-kanji-api failed:', e.message);
  }

  // 3. Inspect mimneko/kanji-data file list via GitHub API
  try {
    const treeText = await fetchText('https://api.github.com/repos/mimneko/kanji-data/git/trees/main?recursive=1');
    fs.writeFileSync(path.join(rawDir, 'mimneko-tree.json'), treeText, 'utf8');
    const tree = JSON.parse(treeText);
    const paths = (tree.tree || []).filter(item => item.type === 'blob').map(item => item.path);
    console.log('mimneko/kanji-data files:', paths);
    for (const p of paths) {
      if (
        p.endsWith('.json') ||
        p.endsWith('.csv')
      ) {
        const safeName = 'mimneko_' + p.replace(/[\/\\]/g, '__');
        const url = `https://raw.githubusercontent.com/mimneko/kanji-data/main/${p.split('/').map(encodeURIComponent).join('/')}`;
        await downloadFile(url, safeName);
      }
    }
  } catch (e) {
    console.warn('mimneko/kanji-data failed:', e.message);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
