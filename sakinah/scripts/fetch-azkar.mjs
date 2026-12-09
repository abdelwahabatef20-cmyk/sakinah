/**
 * Downloads the adhkar dataset and writes it under public/data/azkar.
 *
 * The text is Hisn al-Muslim (حصن المسلم) by Sa'id b. Ali b. Wahf al-Qahtani,
 * taken from a GitHub JSON mirror that carries no licence file (rn0x/Adhkar-json).
 * The dataset ships its own audio narration; this script ignores it, because the
 * recitation is a separate work with its own rights and nothing here would let
 * us publish it.
 *
 * The mirror has Arabic category names only. The English names below are this
 * project's own short titles for the sections, so the English interface does not
 * fall back to Arabic headings; the dhikr text itself stays Arabic, untranslated,
 * because the dataset has no translation and none should be invented.
 *
 *   node scripts/fetch-azkar.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SOURCE = 'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json';
const REPO = 'https://github.com/rn0x/Adhkar-json';
const OUT = path.join('public', 'data', 'azkar');

const EN = {
  'أذكار الصباح والمساء': 'Morning and evening remembrances',
  'أذكار النوم': 'Before sleep',
  'أذكار الاستيقاظ من النوم': 'On waking',
  'دعاء دخول الخلاء': 'Entering the lavatory',
  'دعاء الخروج من الخلاء': 'Leaving the lavatory',
  'الذكر قبل الوضوء': 'Before ablution',
  'الذكر بعد الفراغ من الوضوء': 'After ablution',
  'الذكر عند الخروج من المنزل': 'Leaving the house',
  'الذكر عند دخول المنزل': 'Entering the house',
  'دعاء الذهاب إلى المسجد': 'Walking to the mosque',
  'دعاء دخول المسجد': 'Entering the mosque',
  'دعاء الخروج من المسجد': 'Leaving the mosque',
  'أذكار الآذان': 'The call to prayer',
  'دعاء ُلبْس الثوب': 'Putting on a garment',
  'دعاء ُلبْس الثوب الجديد': 'Putting on a new garment',
  'الدعاء لمن لبس ثوبا جديدا': 'For someone wearing a new garment',
  'ما يقول إذا وضع ثوبه': 'When taking off a garment',
  'دعاء الاستفتاح': 'Opening the prayer',
  'دعاء الركوع': 'Bowing',
  'دعاء الرفع من الركوع': 'Rising from bowing',
  'دعاء السجود': 'Prostration',
  'دعاء الجلسة بين السجدتين': 'Sitting between prostrations',
  'دعاء سجود التلاوة': 'Prostration of recitation',
  التشهد: 'The tashahhud',
  'الصلاة على النبي بعد التشهد': 'Blessings on the Prophet after the tashahhud',
  'الدعاء بعد التشهد الأخير قبل السلام': 'After the last tashahhud, before the salutation',
  'الأذكار بعد السلام من الصلاة': 'After the prayer',
  'دعاء صلاة الاستخارة': 'The prayer of seeking guidance',
  'الدعاء إذا تقلب ليلا': 'Turning over at night',
  'دعاء الفزع في النوم و من بُلِيَ بالوحشة': 'Fear in sleep and loneliness',
  'ما يفعل من رأى الرؤيا أو الحلم': 'On seeing a dream',
  'دعاء قنوت الوتر': 'The witr supplication',
  'الذكر عقب السلام من الوتر': 'After the witr prayer',
  'دعاء الهم والحزن': 'Anxiety and sorrow',
  'دعاء الكرب': 'Distress',
  'دعاء لقاء العدو و ذي السلطان': 'Meeting an enemy or a ruler',
  'دعاء من خاف ظلم السلطان': 'Fearing a ruler’s injustice',
  'الدعاء على العدو': 'Against an enemy',
  'ما يقول من خاف قوما': 'Fearing a people',
  'دعاء من أصابه وسوسة في الإيمان': 'Doubts in faith',
  'دعاء قضاء الدين': 'Paying off debt',
  'دعاء الوسوسة في الصلاة و القراءة': 'Whispers during prayer and recitation',
  'دعاء من استصعب عليه أمر': 'When a matter is hard',
  'ما يقول ويفعل من أذنب ذنبا': 'After committing a sin',
  'دعاء طرد الشيطان و وساوسه': 'Repelling Satan and his whispers',
  'الدعاء حينما يقع ما لا يرضاه أو ُ غلب على أمره': 'When something disliked happens',
  'ﺗﻬنئة المولود له وجوابه': 'Congratulating a new parent',
  'ما يعوذ به الأولاد': 'Seeking protection for children',
  'الدعاء للمريض في عيادته': 'For a sick person being visited',
  'فضل عيادة المريض': 'The virtue of visiting the sick',
  'دعاء المريض الذي يئس من حياته': 'A sick person who has lost hope',
  'تلقين المحتضر': 'Prompting the dying',
  'دعاء من أصيب بمصيبة': 'At a calamity',
  'الدعاء عند إغماض الميت': 'Closing the eyes of the dead',
  'الدعاء للميت في الصلاة عليه': 'The funeral prayer',
  'الدعاء للفرط في الصلاة عليه': 'A child who died before the parents',
  'دعاء التعزية': 'Condolence',
  'الدعاء عند إدخال الميت القبر': 'Lowering the dead into the grave',
  'الدعاء بعد دفن الميت': 'After the burial',
  'دعاء زيارة القبور': 'Visiting the graves',
  'دعاء الريح': 'The wind',
  'دعاء الرعد': 'Thunder',
  'من أدعية الاستسقاء': 'Praying for rain',
  'الدعاء إذا نزل المطر': 'When the rain falls',
  'الذكر بعد نزول المطر': 'After the rain',
  'من أدعية الاستصحاء': 'When the rain stops',
  'دعاء رؤية الهلال': 'Seeing the new moon',
  'الدعاء عند إفطار الصائم': 'When a fasting person breaks the fast',
  'الدعاء قبل الطعام': 'Before food',
  'الدعاء عند الفراغ من الطعام': 'After food',
  'دعاء الضيف لصاحب الطعام': 'A guest for the host',
  'التعريض بالدعاء لطلب الطعام أو الشراب': 'Asking for food or drink',
  'الدعاء إذا أفطر عند أهل بيت': 'Breaking the fast as a guest',
  'دعاء الصائم إذا حضر الطعام ولم يفطر': 'Food placed before a fasting person',
  'ما يقول الصائم إذا سابه أحد': 'When someone insults a fasting person',
  'الدعاء عند رؤية باكورة الثمر': 'The first of the fruit',
  'دعاء العطاس': 'Sneezing',
  'ما يقال للكافر إذا عطس فحمد الله': 'When a non-Muslim sneezes and praises God',
  'الدعاء للمتزوج': 'For the newly married',
  'دعاء المتزوج و شراء الدابة': 'The newly married and buying a mount',
  'الدعاء قبل إتيان الزوجة': 'Before intimacy',
  'دعاء الغضب': 'Anger',
  'دعاء من رأى مبتلى': 'Seeing someone afflicted',
  'ما يقال في اﻟﻤﺠلس': 'In a gathering',
  'كفارة اﻟﻤﺠلس': 'Atonement for a gathering',
  'الدعاء لمن قال غفر الله لك': 'For one who says “may God forgive you”',
  'الدعاء لمن صنع إليك معروفا': 'For one who does you a favour',
  'ما يعصم الله به من الدجال': 'Protection from the false messiah',
  'الدعاء لمن قال إني أحبك في الله': 'For one who says “I love you for God’s sake”',
  'الدعاء لمن عرض عليك ماله': 'For one who offers you his wealth',
  'الدعاء لمن أقرض عند القضاء': 'For a lender when repaying',
  'دعاء الخوف من الشرك': 'Fearing disbelief',
  'الدعاء لمن قال بارك الله فيك': 'For one who says “may God bless you”',
  'دعاء كراهية الطيرة': 'Disliking an ill omen',
  'دعاء الركوب': 'Mounting a ride',
  'دعاء السفر': 'Travelling',
  'دعاء دخول القرية أو البلدة': 'Entering a town',
  'دعاء دخول السوق': 'Entering the market',
  'الدعاء إذا تعس المركوب': 'When the mount stumbles',
  'دعاء المسافر للمقيم': 'A traveller for those who stay',
  'دعاء المقيم للمسافر': 'Those who stay for a traveller',
  'التكبير و التسبيح في سير السفر': 'Glorifying God on the road',
  'دعاء المسافر إذا أسحر': 'A traveller at daybreak',
  'الدعاء إذا نزل مترلا في سفر أو غيره': 'Alighting at a place',
  'ذكر الرجوع من السفر': 'Returning from a journey',
  'ما يقول من أتاه أمر يسره أو يكرهه': 'News that pleases or displeases',
  'فضل الصلاة على النبي صلى الله عليه و سلم': 'The virtue of blessings on the Prophet',
  'إفشاء السلام': 'Spreading the greeting',
  'كيف يرد السلام على الكافر إذا سلم': 'Answering a non-Muslim’s greeting',
  'الدُّعاءُ عِنْدَ سَمَاعِ صِياحِ الدِّيكِ ونَهِيقِ الْحِمَارِ': 'On hearing a rooster or a donkey',
  'دعاء نباح الكلاب بالليل': 'Dogs barking at night',
  'الدعاء لمن سببته': 'For one you have reviled',
  'ما يقول المسلم إذا مدح المسلم': 'Praising another Muslim',
  'ما يقول المسلم إذا زكي': 'When praised',
  'كيف يلبي المحرم في الحج أو العمرة ؟': 'The talbiyah in Hajj and Umrah',
  'التكبير إذا أتى الركن الأسود': 'At the black stone',
  'الدعاء بين الركن اليماني والحجر الأسود': 'Between the Yemeni corner and the black stone',
  'دعاء الوقوف على الصفا والمروة': 'Standing on Safa and Marwa',
  'الدعاء يوم عرفة': 'The day of Arafah',
  'الذكر عند المشعر الحرام': 'At the sacred monument',
  'التكبير عند رمي الجمار مع كل حصاة': 'Stoning the pillars',
  'دعاء التعجب والأمر السار': 'Wonder and good news',
  'ما يفعل من أتاه أمر يسره': 'On receiving good news',
  'ما يقول من أحس وجعا في جسده': 'Pain in the body',
  'دعاء من خشي أن يصيب شيئا بعينه': 'Fearing the evil eye',
  'ما يقال عند الفزع': 'At a fright',
  'ما يقول عند الذبح أو النحر': 'At a sacrifice',
  'ما يقول لرد كيد مردة الشياطين': 'Repelling the stubborn devils',
  'الاستغفار و التوبة': 'Seeking forgiveness and repenting',
  'فضل التسبيح و التحميد، و التهليل، و التكبير': 'Glorification, praise, and takbir',
  'كيف كان النبي يسبح؟': 'How the Prophet glorified God',
  'من أنواع الخير والآداب الجامعة': 'Kinds of good and comprehensive manners',
};

/** Arabic diacritics, tatweel and presentation forms differ between copies of the same heading. */
const stripMarks = (text) =>
  text
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const EN_BY_NORMALISED = new Map(Object.entries(EN).map(([key, value]) => [stripMarks(key), value]));

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const response = await fetch(SOURCE, { headers: { accept: 'application/json' } });
if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);
const sections = await response.json();
if (!Array.isArray(sections)) throw new Error('expected an array of sections');

await mkdir(OUT, { recursive: true });

const used = new Set();
const categories = [];
let zikrCount = 0;
const missingEnglish = [];

for (const [index, section] of sections.entries()) {
  const nameAr = String(section.category ?? '').trim();
  if (!nameAr) throw new Error(`section ${index + 1}: no category name`);
  const nameEn = EN[nameAr] ?? EN_BY_NORMALISED.get(stripMarks(nameAr));
  if (!nameEn) missingEnglish.push(nameAr);

  let slug = slugify(nameEn ?? `azkar-${index + 1}`) || `azkar-${index + 1}`;
  if (used.has(slug)) slug = `${slug}-${index + 1}`;
  used.add(slug);

  const rows = (section.array ?? []).map((entry) => {
    const text = String(entry.text ?? '').trim();
    if (!text) throw new Error(`${nameAr}: an entry has no text`);
    const repeat = Number.parseInt(String(entry.count ?? '1'), 10);
    return {
      textAr: text,
      repeatCount: Number.isFinite(repeat) && repeat > 0 ? repeat : 1,
      sourceRef: `hisn:${index + 1}:${entry.id}`,
    };
  });
  if (!rows.length) throw new Error(`${nameAr}: no entries`);

  await writeFile(path.join(OUT, `${slug}.json`), JSON.stringify(rows));
  categories.push({ slug, nameAr, nameEn: nameEn ?? nameAr, count: rows.length });
  zikrCount += rows.length;
}

const indexFile = {
  source: {
    name: 'Hisn al-Muslim (حصن المسلم) — Saʿīd b. ʿAlī b. Wahf al-Qaḥṭānī',
    dataset: 'rn0x/Adhkar-json',
    datasetUrl: REPO,
    retrieved: new Date().toISOString().slice(0, 10),
    note: 'Text only. The dataset’s audio narration was not imported: the recitation is a separate work with its own rights.',
  },
  categories,
};

await writeFile(path.join(OUT, 'index.json'), JSON.stringify(indexFile, null, 2));

if (missingEnglish.length) {
  console.log(`${missingEnglish.length} categories had no English title and fall back to Arabic:`);
  for (const name of missingEnglish) console.log('  -', name);
}
console.log(`wrote ${categories.length} categories, ${zikrCount} adhkar, and index.json`);
