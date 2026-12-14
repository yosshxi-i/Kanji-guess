import fs from 'node:fs';
import path from 'node:path';

function parseCSV(text) {
  const rows = [];
  let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
  }
  if (cur || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  const headers = rows[0].map(h => h.replace(/^\uFEFF/, ''));
  return rows.slice(1).filter(r => r.length > 1 && r[0]).map(r => Object.fromEntries(headers.map((h, idx) => [h, r[idx] ?? ''])));
}

// Convert Kangxi Radicals block (U+2F00..U+2FD5) to standard CJK Unified Ideographs
const KANGXI_TO_STD = {
  '⼀':'一','⼁':'丨','⼂':'丶','⼃':'丿','⼄':'乙','⼅':'亅','⼆':'二','⼇':'亠','⼈':'人','⼉':'儿',
  '⼊':'入','⼋':'八','⼌':'冂','⼍':'冖','⼎':'冫','⼏':'几','⼐':'凵','⼑':'刀','⼒':'力','⼓':'勹',
  '⼔':'匕','⼕':'匚','⼖':'匸','⼗':'十','⼘':'卜','⼙':'卩','⼚':'厂','⼛':'厶','⼜':'又','⼝':'口',
  '⼞':'囗','⼟':'土','⼠':'士','⼡':'夂','⼢':'夊','⼣':'夕','⼤':'大','⼥':'女','⼦':'子','⼧':'宀',
  '⼨':'寸','⼩':'小','⼪':'尢','⼫':'尸','⼬':'屮','⼭':'山','⼮':'巛','⼯':'工','⼰':'己','⼱':'巾',
  '⼲':'干','⼳':'幺','⼴':'广','⼵':'廴','⼶':'廾','⼷':'弋','⼸':'弓','⼹':'彐','⼺':'彡','⼻':'彳',
  '⼼':'心','⼽':'戈','⼾':'戸','⼿':'手','⽀':'支','⽁':'攴','⽂':'文','⽃':'斗','⽄':'斤','⽅':'方',
  '⽆':'无','⽇':'日','⽈':'曰','⽉':'月','⽊':'木','⽋':'欠','⽌':'止','⽍':'歹','⽎':'殳','⽏':'毋',
  '⽐':'比','⽑':'毛','⽒':'氏','⽓':'气','⽔':'水','⽕':'火','⽖':'爪','⽗':'父','⽘':'爻','⽙':'爿',
  '⽚':'片','⽛':'牙','⽜':'牛','⽝':'犬','⽞':'玄','⽟':'玉','⽠':'瓜','⽡':'瓦','⽢':'甘','⽣':'生',
  '⽤':'用','⽥':'田','⽦':'疋','⽧':'疒','⽨':'癶','⽩':'白','⽪':'皮','⽫':'皿','⽬':'目','⽭':'矛',
  '⽮':'矢','⽯':'石','⽰':'示','⽱':'禸','⽲':'禾','⽳':'穴','⽴':'立','⽵':'竹','⽶':'米','⽷':'糸',
  '⽸':'缶','⽹':'网','⽺':'羊','⽻':'羽','⽼':'老','⽽':'而','⽾':'耒','⽿':'耳','⾀':'聿','⾁':'肉',
  '⾂':'臣','⾃':'自','⾄':'至','⾅':'臼','⾆':'舌','⾇':'舛','⾈':'舟','⾉':'艮','⾊':'色','⾋':'艸',
  '⾌':'虍','⾍':'虫','⾎':'血','⾏':'行','⾐':'衣','⾑':'襾','⾒':'見','⾓':'角','⾔':'言','⾕':'谷',
  '⾖':'豆','⾗':'豕','⾘':'豸','⾙':'貝','⾚':'赤','⾛':'走','⾜':'足','⾝':'身','⾞':'車','⾟':'辛',
  '⾠':'辰','⾡':'辵','⾢':'邑','⾣':'酉','⾤':'釆','⾥':'里','⾦':'金','⾧':'長','⾨':'門','⾩':'阜',
  '⾪':'隶','⾫':'隹','⾬':'雨','⾭':'青','⾮':'非','⾯':'面','⾰':'革','⾱':'韋','⾲':'韭','⾳':'音',
  '⾴':'頁','⾵':'風','⾶':'飛','⾷':'食','⾸':'首','⾹':'香','⾺':'馬','⾻':'骨','⾼':'高','⾽':'髟',
  '⾾':'鬥','⾿':'鬯','⿀':'鬲','⿁':'鬼','⿂':'魚','⿃':'鳥','⿄':'鹵','⿅':'鹿','⿆':'麦','⿇':'麻',
  '⿈':'黄','⿉':'黍','⿊':'黒','⿋':'黹','⿌':'黽','⿍':'鼎','⿎':'鼓','⿏':'鼠','⿐':'鼻','⿑':'斉',
  '⿒':'歯','⿓':'龍','⿔':'龜','⿕':'龠'
};

// Map compatibility/variant codepoints not directly in bushu list -> standard baseChar
const EXTRA_BASE_TO_STD_CHAR = {
  '羽': '羽',
  '⼢': '夂', // 漢検漢字辞典では夊を夂（ふゆがしら）に統合
  '⻑': '長',
  '⺐': '尢',
  '⺓': '幺',
};

// Keyed by standard baseChar (never brittle numeric IDs!)
const RADICAL_DISPLAY_EXTRA = {
  '人': { glyph: '人・亻', names: ['ひと', 'にんべん', 'ひとやね'] },
  '冫': { glyph: '冫', names: ['にすい'] },
  '刀': { glyph: '刀・刂', names: ['かたな', 'りっとう'] },
  '口': { glyph: '口', names: ['くち', 'くちへん'] },
  '土': { glyph: '土', names: ['つち', 'つちへん'] },
  '女': { glyph: '女', names: ['おんな', 'おんなへん'] },
  '子': { glyph: '子', names: ['こ', 'こへん'] },
  '小': { glyph: '小・⺌', names: ['しょう', 'しょうかんむり'] },
  '山': { glyph: '山', names: ['やま', 'やまへん', 'やまかんむり'] },
  '巛': { glyph: '川・巛', names: ['かわ', 'さんぼんがわ'] },
  '心': { glyph: '心・忄', names: ['こころ', 'りっしんべん'] },
  '手': { glyph: '手・扌', names: ['て', 'てへん'] },
  '攴': { glyph: '攴・攵', names: ['ぼくづくり', 'のぶん'] },
  '日': { glyph: '日', names: ['ひ', 'にちへん', 'ひへん'] },
  '月': { glyph: '月', names: ['つき', 'つきへん'] },
  '木': { glyph: '木', names: ['き', 'きへん'] },
  '水': { glyph: '水・氵', names: ['みず', 'さんずい', 'したみず'] },
  '火': { glyph: '火・灬', names: ['ひ', 'ひへん', 'れっか', 'れんが'] },
  '犬': { glyph: '犬・犭', names: ['いぬ', 'けものへん'] },
  '玉': { glyph: '玉・王', names: ['たま', 'たまへん', 'おうへん'] },
  '示': { glyph: '示・礻', names: ['しめす', 'しめすへん'] },
  '竹': { glyph: '竹・⺮', names: ['たけ', 'たけかんむり'] },
  '糸': { glyph: '糸', names: ['いと', 'いとへん'] },
  '网': { glyph: '网・罒', names: ['あみがしら', 'よこめ'] },
  '肉': { glyph: '肉・月', names: ['にく', 'にくづき'] },
  '艸': { glyph: '艸・艹', names: ['くさ', 'くさかんむり'] },
  '衣': { glyph: '衣・衤', names: ['ころも', 'ころもへん'] },
  '言': { glyph: '言', names: ['げん', 'ことば', 'ごんべん'] },
  '貝': { glyph: '貝', names: ['かい', 'かいへん'] },
  '足': { glyph: '足・⻊', names: ['あし', 'あしへん'] },
  '車': { glyph: '車', names: ['くるま', 'くるまへん'] },
  '辵': { glyph: '辵・辶', names: ['しんにょう', 'しんにゅう'] },
  '邑': { glyph: '邑・阝(右)', names: ['おおざと'] },
  '酉': { glyph: '酉', names: ['ひよみのとり', 'とり', 'とりへん'] },
  '金': { glyph: '金', names: ['かね', 'かねへん'] },
  '阜': { glyph: '阜・阝(左)', names: ['おか', 'こざと', 'こざとへん'] },
  '雨': { glyph: '雨・⻗', names: ['あめ', 'あめかんむり'] },
  '食': { glyph: '食・飠', names: ['しょく', 'しょくへん'] },
};

// 18 newly-added 2020 Grade-4 prefecture kanji not in ka_data.csv (keyed by standard radical baseChar!)
const PREFECTURE_18 = {
  '茨': { radicalChar: '艸', radicalStrokes: 3, radicalPosition: 'かんむり' },
  '媛': { radicalChar: '女', radicalStrokes: 3, radicalPosition: 'へん' },
  '岡': { radicalChar: '山', radicalStrokes: 3, radicalPosition: 'あし' },
  '潟': { radicalChar: '水', radicalStrokes: 3, radicalPosition: 'へん' },
  '岐': { radicalChar: '山', radicalStrokes: 3, radicalPosition: 'へん' },
  '熊': { radicalChar: '火', radicalStrokes: 4, radicalPosition: 'あし' },
  '佐': { radicalChar: '人', radicalStrokes: 2, radicalPosition: 'へん' },
  '埼': { radicalChar: '土', radicalStrokes: 3, radicalPosition: 'へん' },
  '崎': { radicalChar: '山', radicalStrokes: 3, radicalPosition: 'へん' },
  '滋': { radicalChar: '水', radicalStrokes: 3, radicalPosition: 'へん' },
  '縄': { radicalChar: '糸', radicalStrokes: 6, radicalPosition: 'へん' },
  '井': { radicalChar: '二', radicalStrokes: 2, radicalPosition: '独体・その他' },
  '沖': { radicalChar: '水', radicalStrokes: 3, radicalPosition: 'へん' },
  '栃': { radicalChar: '木', radicalStrokes: 4, radicalPosition: 'へん' },
  '奈': { radicalChar: '大', radicalStrokes: 3, radicalPosition: 'かんむり' },
  '梨': { radicalChar: '木', radicalStrokes: 4, radicalPosition: 'あし' },
  '阪': { radicalChar: '阜', radicalStrokes: 3, radicalPosition: 'へん' },
  '阜': { radicalChar: '阜', radicalStrokes: 8, radicalPosition: '独体・その他' },
};

const POSITION_OVERRIDES = {};
function assignPos(pos, chars) {
  for (const ch of chars) POSITION_OVERRIDES[ch] = pos;
}

assignPos('へん', '肥脈胸臓腸脳肺腹能協博外静臨幼死報');
assignPos('つくり', '和助勝動勉加功効務勤畑帰師親観規視朝期朗切初取収歌次欲群雑難戦状以鳴乳乱酒辞');
assignPos('かんむり', '員早星暑景最易暴男界異南奏奮県公歩立章童美義皇習翌集聖要衆');
assignPos('あし', '古合台君号各喜句告善否右名思悪意感急想息悲愛念応志態恩憲忠忘買負貨賀賛資質賞責貸費貧貿貴賃楽業案栄果査条染努勇労勢春書昼昔暮育胃背番留圧基型堂墓市希席帯常布幕卒覚覧真着省看有望具共典兵寺導将専尊表製装学季孝歴夜夢幸分券受委妻姿泉祭票禁益盛盟炭災左差素系挙百毒量島軍産蚕警養去豊巻農変疑冬');
assignPos('にょう', '処');
assignPos('独体・その他', '才門尺行求立');

const RAD_STROKE_OVERRIDES = {
  '王': 4,
  '黒': 11,
  '老': 6,
};

function normalizePosition(rawPos, ch) {
  if (POSITION_OVERRIDES[ch]) return POSITION_OVERRIDES[ch];
  if (!rawPos) return '独体・その他';
  if (rawPos.startsWith('かまえ')) return 'かまえ';
  if (['へん', 'つくり', 'かんむり', 'あし', 'たれ', 'にょう', 'かまえ'].includes(rawPos)) {
    return rawPos;
  }
  return '独体・その他';
}

function kataToHira(str) {
  return str.replace(/[\u30A1-\u30F6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

function main() {
  const edu = parseCSV(fs.readFileSync('scripts/raw/mimneko_教育漢字.csv', 'utf8'));
  const ka = parseCSV(fs.readFileSync('scripts/raw/ka_data.csv', 'utf8'));
  const jr = parseCSV(fs.readFileSync('scripts/raw/japanese-radicals.csv', 'utf8'));
  const api = parseCSV(fs.readFileSync('scripts/raw/kyoiku-kanji-api.csv', 'utf8'));
  const bushu = parseCSV(fs.readFileSync('scripts/raw/mimneko_部首一覧.csv', 'utf8'));

  const kaMap = new Map(ka.map(r => [r.kanji, r]));
  const jrByRad = new Map(jr.map(r => [r.Radical, r]));
  const apiMap = new Map(api.map(r => [r.kanji, r]));

  const bushuByRawChar = new Map();
  const bushuByStdChar = new Map();
  const bushuById = new Map();
  for (const b of bushu) {
    const id = Number(b['漢検漢字辞典掲載順']);
    const rawCh = b['部首'];
    const stdCh = KANGXI_TO_STD[rawCh] || rawCh;
    const rec = { ...b, id, stdCh };
    bushuByRawChar.set(rawCh, rec);
    bushuByStdChar.set(stdCh, rec);
    bushuById.set(id, rec);
  }

  const usedRadicalIds = new Set();
  const radicalVariantNames = new Map(); // id -> Set<string>
  const radicalObservedStrokes = new Map(); // id -> Set<number>

  const entries = [];

  for (const row of edu) {
    const kanji = row['漢字'];
    const grade = Number(row['学年']);
    const apiRow = apiMap.get(kanji);
    if (!apiRow) throw new Error(`Missing api row for ${kanji}`);

    const strokes = Number(apiRow.kstroke);

    let radicalId;
    let radicalStrokes;
    let radicalPosition;
    let variantName = '';

    if (PREFECTURE_18[kanji]) {
      const p = PREFECTURE_18[kanji];
      const b = bushuByStdChar.get(p.radicalChar);
      if (!b) throw new Error(`Unmapped prefecture radical for ${kanji}: ${p.radicalChar}`);
      radicalId = b.id;
      radicalStrokes = p.radicalStrokes;
      radicalPosition = p.radicalPosition;
    } else {
      const kRow = kaMap.get(kanji);
      if (!kRow) throw new Error(`Missing ka_data row for ${kanji}`);
      const jrRow = jrByRad.get(kRow.radical);
      const baseChar = jrRow['Variant-of'] || jrRow.Radical;
      let b = bushuByRawChar.get(baseChar);
      if (!b && EXTRA_BASE_TO_STD_CHAR[baseChar]) {
        b = bushuByStdChar.get(EXTRA_BASE_TO_STD_CHAR[baseChar]);
      }
      if (!b) {
        const std = KANGXI_TO_STD[baseChar] || baseChar;
        b = bushuByStdChar.get(std);
      }
      if (!b) {
        throw new Error(`Unmapped radical for ${kanji}: ${baseChar}`);
      }
      radicalId = b.id;
      radicalStrokes = RAD_STROKE_OVERRIDES[kanji] ?? Number(kRow.rad_stroke);
      radicalPosition = normalizePosition(kRow.rad_position_ja, kanji);
      variantName = kRow.rad_name_ja || '';
    }

    if (kanji === '老') {
      radicalPosition = '独体・その他';
    }

    const remainingStrokes = strokes - radicalStrokes;
    if (remainingStrokes < 0 || radicalStrokes <= 0) {
      throw new Error(`Invalid strokes for ${kanji}: total=${strokes}, rad=${radicalStrokes}`);
    }

    usedRadicalIds.add(radicalId);
    if (!radicalVariantNames.has(radicalId)) radicalVariantNames.set(radicalId, new Set());
    if (variantName) radicalVariantNames.get(radicalId).add(variantName);
    if (!radicalObservedStrokes.has(radicalId)) radicalObservedStrokes.set(radicalId, new Set());
    radicalObservedStrokes.get(radicalId).add(radicalStrokes);

    const onyomi = apiRow.onyomi_ja
      ? apiRow.onyomi_ja.split('、').map(s => s.trim()).filter(Boolean)
      : [];
    const kunyomiDisplay = apiRow.kunyomi_ja
      ? apiRow.kunyomi_ja.split('、').map(s => s.trim()).filter(Boolean)
      : [];
    const kunyomiStems = [...new Set(
      kunyomiDisplay
        .map(k => k.replace(/\(.*?\)/g, '').trim())
        .filter(Boolean)
    )];

    entries.push({
      kanji,
      grade,
      strokes,
      radicalId,
      radicalStrokes,
      remainingStrokes,
      radicalPosition,
      onyomi,
      onyomiHira: onyomi.map(kataToHira),
      kunyomi: kunyomiStems,
      kunyomiDisplay,
    });
  }

  // Build radical catalog with ALL possible stroke counts (baseStrokes + every observed variant stroke count)
  const radicals = [...usedRadicalIds]
    .sort((a, b) => a - b)
    .map(id => {
      const b = bushuById.get(id);
      const stdGlyph = b.stdCh;
      const extra = RADICAL_DISPLAY_EXTRA[stdGlyph];
      const namesSet = new Set([b['名称']]);
      if (extra) extra.names.forEach(n => namesSet.add(n));
      (radicalVariantNames.get(id) || []).forEach(n => namesSet.add(n));

      const baseStrokes = Number(b['画数']);
      const strokeSet = new Set([baseStrokes, ...(radicalObservedStrokes.get(id) || [])]);
      const strokeCounts = [...strokeSet].sort((a, b) => a - b);

      const names = [...namesSet];
      return {
        id,
        baseChar: stdGlyph,
        displayGlyph: extra ? extra.glyph : stdGlyph,
        primaryName: names[0],
        names,
        baseStrokes,
        strokeCounts,
        count: entries.filter(e => e.radicalId === id).length,
      };
    });

  entries.sort((a, b) => a.grade - b.grade || a.strokes - b.strokes || a.kanji.localeCompare(b.kanji, 'ja'));

  const output = {
    version: '2020-kyoiku-1026-v2',
    totalCount: entries.length,
    radicals,
    kanji: entries,
  };

  fs.mkdirSync(path.resolve('src/data'), { recursive: true });
  fs.writeFileSync(path.resolve('src/data/kyoiku-kanji.json'), JSON.stringify(output, null, 2), 'utf8');
  console.log(`Generated src/data/kyoiku-kanji.json (${entries.length} kanji, ${radicals.length} radicals)`);

  // Audit multi-stroke radicals
  const multiStroke = radicals.filter(r => r.strokeCounts.length > 1);
  console.log(`Radicals with multiple stroke counts (${multiStroke.length}):`);
  for (const r of multiStroke) {
    console.log(`  ${r.displayGlyph}(${r.primaryName}): [${r.strokeCounts.join(', ')}]`);
  }

  // Audit key fixed radicals
  for (const ch of ['女', '子', '山', '巛', '大', '小', '尢', '幺', '夂']) {
    const r = radicals.find(x => x.baseChar === ch);
    console.log('Verified radical:', ch, '->', r ? `${r.id} ${r.displayGlyph} (${r.primaryName}) strokes=[${r.strokeCounts}] count=${r.count}` : 'NOT FOUND');
  }

  // Check distinguishability
  const sigMap = new Map();
  for (const e of entries) {
    const sig = JSON.stringify([
      e.grade,
      e.strokes,
      e.radicalId,
      e.radicalStrokes,
      e.remainingStrokes,
      e.radicalPosition,
      [...e.onyomiHira].sort(),
      [...e.kunyomi].sort(),
    ]);
    if (!sigMap.has(sig)) sigMap.set(sig, []);
    sigMap.get(sig).push(e.kanji);
  }
  const collisions = [...sigMap.values()].filter(v => v.length > 1);
  console.log('Attribute collisions:', collisions);
}

main();
