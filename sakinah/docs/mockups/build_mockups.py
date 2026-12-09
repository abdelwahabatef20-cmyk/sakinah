"""
Renders the SAKINAH UI mockups for design approval.

This is a design artifact, not application code: it emits standalone HTML files
that share one stylesheet and use the real bundled Quran and hadith data, so the
screenshots show the actual typography and content the product will use.

Output: docs/mockups/{home,reader,hadith}-{ar,en}-{light,dark}.html
"""
import json
import pathlib

ROOT = pathlib.Path('/downloads/sakinah')
OUT = ROOT / 'docs' / 'mockups'


def num(value, lang):
    if lang == 'ar':
        return str(value).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))
    return f'{value:,}'


def star(value, size=30, active=False, lang='ar'):
    color = 'var(--gold)' if active else 'var(--ink-3)'
    return (
        f'<span class="star" style="width:{size}px;height:{size}px;color:{color}">'
        '<svg viewBox="0 0 44 44" aria-hidden="true"><g fill="none" stroke="currentColor" '
        'stroke-width="1.1"><rect x="8.5" y="8.5" width="27" height="27" rx="2"/>'
        '<rect x="8.5" y="8.5" width="27" height="27" rx="2" transform="rotate(45 22 22)"/>'
        f'</g></svg><b style="font-size:{max(9, round(size * 0.31))}px">{num(value, lang)}</b></span>'
    )


INDEX = json.loads((ROOT / 'public/data/quran/index.json').read_text())
SUWAR = INDEX['surahs']
MULK = json.loads((ROOT / 'public/data/quran/surahs/067.json').read_text())
VERSES = json.loads((ROOT / 'public/data/quran/verses.json').read_text())
HADITH_INDEX = json.loads((ROOT / 'public/data/hadith/index.json').read_text())
BUKHARI = json.loads((ROOT / 'public/data/hadith/bukhari.json').read_text())

DAILY = next(v for v in VERSES if v['surahNumber'] == 13 and v['ayahNumber'] == 28)

# The hadith dataset ships English section names even in the Arabic edition;
# the production pipeline needs an Arabic name map per book (noted in the doc).
SECTION_AR = {
    'Revelation': 'بدء الوحي',
    'Belief': 'الإيمان',
    'Knowledge': 'العلم',
    "Ablutions (Wudu')": 'الوضوء',
}


def tr(text):
    # the mirrored Sahih translation carries stray trailing separators
    return text.rstrip(' -').rstrip()


def sec_name(section, lang):
    if lang == 'ar':
        return SECTION_AR.get(section['nameAr'], section['nameAr'])
    return section['nameEn'] or SECTION_AR.get(section['nameAr'], section['nameAr'])

# three hadiths of moderate length, real text, from the first book
PICKS = []
for section in BUKHARI['sections']:
    for h in section['hadiths']:
        if 120 < len(h['textAr']) < 460 and len(PICKS) < 3:
            PICKS.append((section, h))

T = {
    'ar': {
        'nav': ['الرئيسية', 'القرآن الكريم', 'التلاوات', 'الأحاديث', 'الصور'],
        'signin': 'تسجيل الدخول',
        'eyebrow': 'منصة قرآنية متكاملة',
        'tagline': 'طمأنينةٌ في تلاوةٍ وتدبُّر',
        'lead': 'القرآن الكريم كاملًا بين يديك: اقرأه بالرسم العثماني، واستمع إلى تلاوات نخبة من القرّاء سورةً سورة، وتابع موضع قراءتك أينما كنت.',
        'cta1': 'ابدأ القراءة',
        'cta2': 'استمع الآن',
        'stats': [(114, 'سورة'), (6236, 'آية'), (30, 'جزءًا'), (4, 'قرّاء')],
        'cont_eyebrow': 'متابعة القراءة',
        'cont_title': 'تابع من حيث توقفت',
        'cont_body': 'آخر موضع: سورة الملك — الآية ٥',
        'cont_cta': 'متابعة',
        'verse_eyebrow': 'آية اليوم',
        'verse_ref': 'سورة الرعد · الآية ٢٨',
        'verse_cta': 'اقرأ السورة',
        'reader_surahs': 'السور',
        'search_surah': 'ابحث عن سورة',
        'search_hadith': 'ابحث في نص الحديث',
        'reader_font': 'حجم الخط',
        'reader_trans': 'الترجمة',
        'reader_play': 'تشغيل السورة',
        'reader_jump': 'انتقل إلى آية',
        'meccan': 'مكية',
        'ayahs': 'آية',
        'juz': 'الجزء',
        'player_whole': 'السورة كاملة',
        'player_reciter': 'مشاري راشد العفاسي',
        'hadith_title': 'مكتبة الأحاديث',
        'hadith_lead': 'أحاديث النبي ﷺ مرتبة بالكتاب والموضوع، مع المصدر ودرجة الصحة.',
        'hadith_search': 'ابحث في نص الحديث',
        'books': 'الكتب والأبواب',
        'all_books': 'كل الأحاديث',
        'hadith': 'حديث',
        'nbooks': 'كتب',
        'grade': 'صحيح',
        'collections': 'المصادر',
        'band_title': 'ابدأ رحلتك مع القرآن',
        'band_body': 'صفحة واحدة تفصلك عن المصحف كاملًا، بتلاوةٍ وتدبّر.',
        'band_cta': 'افتح المصحف',
        'browse': 'تصفح',
        'read': 'قراءة',
    },
    'en': {
        'nav': ['Home', 'The Quran', 'Recitations', 'Hadith', 'Gallery'],
        'signin': 'Sign in',
        'eyebrow': 'A complete Quranic platform',
        'tagline': 'Tranquility in recitation and reflection',
        'lead': 'The full Quran in one place: read it in the Uthmanic script, listen to complete recitations surah by surah, and pick up exactly where you left off.',
        'cta1': 'Start reading',
        'cta2': 'Listen now',
        'stats': [(114, 'Surahs'), (6236, 'Verses'), (30, "Juz'"), (4, 'Reciters')],
        'cont_eyebrow': 'Continue reading',
        'cont_title': 'Pick up where you left off',
        'cont_body': 'Last position: Al-Mulk, verse 5',
        'cont_cta': 'Resume',
        'verse_eyebrow': 'Verse of the day',
        'verse_ref': "Ar-Ra'd · verse 28",
        'verse_cta': 'Read the surah',
        'reader_surahs': 'Surahs',
        'search_surah': 'Search a surah',
        'search_hadith': 'Search the hadith text',
        'reader_font': 'Font size',
        'reader_trans': 'Translation',
        'reader_play': 'Play surah',
        'reader_jump': 'Go to verse',
        'meccan': 'Meccan',
        'ayahs': 'verses',
        'juz': 'Juz',
        'player_whole': 'Whole surah',
        'player_reciter': 'Mishary Rashid Alafasy',
        'hadith_title': 'Hadith library',
        'hadith_lead': 'The sayings of the Prophet ﷺ, arranged by book and topic, with source and grade.',
        'hadith_search': 'Search the hadith text',
        'books': 'Books and chapters',
        'all_books': 'All hadith',
        'hadith': 'hadith',
        'nbooks': 'books',
        'grade': 'Sahih',
        'collections': 'Collections',
        'band_title': 'Begin your journey with the Quran',
        'band_body': 'One page away from the whole mushaf, with recitation and reflection.',
        'band_cta': 'Open the Quran',
        'browse': 'Browse',
        'read': 'Read',
    },
}

LOGO = ('<svg width="34" height="34" viewBox="0 0 44 44" aria-hidden="true">'
        '<rect width="44" height="44" rx="11" fill="var(--brand)"/>'
        '<g fill="none" stroke="var(--gold-2)" stroke-width="1.2">'
        '<rect x="11.5" y="11.5" width="21" height="21" rx="1.5"/>'
        '<rect x="11.5" y="11.5" width="21" height="21" rx="1.5" transform="rotate(45 22 22)"/></g>'
        '<circle cx="22" cy="22" r="3" fill="var(--gold-2)"/></svg>')


def header(lang, active):
    t = T[lang]
    nav = ''.join(
        f'<a class="{"on" if i == active else ""}" href="#">{label}</a>'
        for i, label in enumerate(t['nav'])
    )
    word = 'سَكِينَة' if lang == 'ar' else 'Sakinah'
    sub = 'SAKINAH' if lang == 'ar' else 'سَكِينَة'
    other = 'EN' if lang == 'ar' else 'ع'
    return f'''<header class="hdr"><div class="wrap hdr-in">
  <a class="brand" href="#">{LOGO}<span><span class="word">{word}</span><span class="sub">{sub}</span></span></a>
  <nav class="nav">{nav}</nav>
  <div class="hdr-right">
    <span class="pill"><span class="on">{'ع' if lang == 'ar' else 'EN'}</span><span>{other}</span></span>
    <span class="iconbtn">◐</span>
    <span class="btn btn-p btn-sm hide-m">{t['signin']}</span>
    <span class="iconbtn menu-btn">☰</span>
  </div>
</div></header>'''


def player(lang):
    t = T[lang]
    title = 'سورة الملك' if lang == 'ar' else 'Surah Al-Mulk'
    return f'''<div class="player"><div class="player-in">
  <button class="play">▶</button>
  <div class="track"><div class="t">{title}</div><div class="s">{t['player_reciter']}</div></div>
  <span class="time">٠٤:١٢</span>
  <div class="bar"><i></i></div>
  <span class="time">١٢:٣٧</span>
  <span class="chip">{t['player_whole']}</span>
  <select class="mock hide-m"><option>{t['player_reciter']}</option></select>
  <span class="iconbtn">✕</span>
</div></div>'''


def page(lang, theme, body, extra_class=''):
    return f'''<!doctype html>
<html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}" class="{theme}">
<head><meta charset="utf-8"><title>SAKINAH mockup</title>
<link rel="stylesheet" href="mockup.css"></head>
<body class="{extra_class}">
{body}
</body></html>'''


def home(lang, theme):
    t = T[lang]
    stats = ''.join(f'<div class="stat"><b>{num(v, lang)}</b><span>{k}</span></div>' for v, k in t['stats'])
    wordmark = 'سَكِينَة' if lang == 'ar' else 'Sakinah'
    body = f'''{header(lang, 0)}
<section class="hero"><div class="glow"></div><div class="pat"></div>
  <div class="wrap hero-in">
    <span class="eyebrow-chip"><i></i>{t['eyebrow']}</span>
    <h1 class="wordmark">{wordmark}</h1>
    <p class="tagline">{t['tagline']}</p>
    <p class="lead">{t['lead']}</p>
    <div class="hero-cta">
      <span class="btn btn-p">{t['cta1']}</span>
      <span class="btn btn-s">{t['cta2']}</span>
    </div>
    <div class="stats">{stats}</div>
  </div>
</section>
<div class="wrap">
  <div class="duo">
    <div class="card card-pad">
      <span class="eyebrow">{t['cont_eyebrow']}</span>
      <div class="h3">{t['cont_title']}</div>
      <p class="muted" style="margin-top:8px">{t['cont_body']}</p>
      <div style="display:flex;gap:8px;margin-top:20px">
        <span class="btn btn-p btn-sm">{t['cont_cta']}</span>
        <span class="btn btn-s btn-sm">{t['cta1']}</span>
      </div>
    </div>
    <div class="card card-pad" style="position:relative;overflow:hidden">
      <span class="eyebrow">{t['verse_eyebrow']}</span>
      <p class="quran" style="text-align:center;font-size:26px;margin:18px 0 12px;line-height:2.2">{DAILY['text']}</p>
      <p class="meta" style="text-align:center">{t['verse_ref']}</p>
    </div>
  </div>
</div>
<div class="band"><div class="pat" style="position:absolute;inset:0;opacity:.07;background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='108' height='108'%3E%3Cg fill='none' stroke='%23c6a34a' stroke-width='1'%3E%3Crect x='27' y='27' width='54' height='54'/%3E%3Crect x='27' y='27' width='54' height='54' transform='rotate(45 54 54)'/%3E%3C/g%3E%3C/svg%3E&quot;)"></div>
  <div class="wrap in"><h2>{t['band_title']}</h2><p>{t['band_body']}</p>
  <div style="margin-top:20px"><span class="btn btn-gold">{t['band_cta']}</span></div></div>
</div>'''
    return page(lang, theme, body)


def reader(lang, theme):
    t = T[lang]
    items = []
    for i, s in enumerate(SUWAR[:12]):
        active = s['number'] == 67
        name = s['name'] if lang == 'ar' else s['englishName']
        items.append(
            f'<div class="rail-item {"on" if active else ""}">{star(s["number"], 26, active, lang)}'
            f'<span><span class="nm">{name}</span><span class="sub" style="display:block">'
            f'{num(s["numberOfAyahs"], lang)} {t["ayahs"]}</span></span></div>'
        )
    ayahs = ''
    for a in MULK['ayahs'][:4]:
        ayahs += f'''<div class="ayah-row {"active" if a["numberInSurah"] == 2 else ""}">
      {star(a["numberInSurah"], 32, a["numberInSurah"] == 2, lang)}
      <div style="flex:1;min-width:0">
        <p class="ayah-txt" style="font-size:{28 if lang == "ar" else 26}px">{a["text"]}</p>
        {f'<p class="ayah-tr">{tr(a["translation"])}</p>' if lang == 'en' else ''}
        <div class="acts"><span class="act">▶</span><span class="act">⌑</span><span class="act">⧉</span></div>
      </div>
    </div>'''
    title = 'سورة الملك' if lang == 'ar' else 'Surah Al-Mulk'
    body = f'''{header(lang, 1)}
<div class="wrap">
  <div class="reader">
    <aside class="rail">
      <div class="rail-search">⌕ {t['search_surah']}</div>
      <div class="rail-list">{''.join(items)}</div>
    </aside>
    <main>
      <div class="toolbar">
        <span class="chip hide-m">{t['reader_surahs']}</span>
        <span class="meta" style="margin-inline-start:6px">{t['reader_font']}</span>
        <span class="chip">أ−</span><span class="chip">أ+</span>
        <span class="sp"></span>
        <span class="chip">{t['reader_trans']}</span>
        <span class="btn btn-p btn-sm">{t['reader_play']}</span>
      </div>
      <div class="card surah-head">
        <div class="arch"></div>
        <span class="eyebrow" style="justify-content:center">{t['meccan']} · {num(30, lang)} {t['ayahs']} · {t['juz']} {num(29, lang)}</span>
        <h1>{title}</h1>
        <p class="meta" style="margin-top:4px">{'Al-Mulk · The Sovereignty' if lang == 'ar' else 'The Sovereignty'}</p>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:16px">
          <span class="chip">{num(30, lang)} {t['ayahs']}</span>
          <span class="chip">{t['juz']} {num(29, lang)}</span>
          <span class="chip">{t['reader_jump']}</span>
        </div>
      </div>
      <p class="bismillah">{INDEX['basmala']}</p>
      {ayahs}
    </main>
  </div>
</div>
{player(lang)}'''
    return page(lang, theme, body)


def hadith_page(lang, theme):
    t = T[lang]
    colls = ''.join(
        f'<div class="card coll"><div class="n">{c["nameAr"] if lang == "ar" else c["nameEn"]}</div>'
        f'<div class="meta" style="margin-top:6px">{num(c["sectionCount"], lang)} {t["nbooks"]} · {num(c["hadithCount"], lang)} {t["hadith"]}</div></div>'
        for c in HADITH_INDEX['collections'][:4]
    )
    books = ''.join(
        f'<div class="rail-item {"on" if i == 0 else ""}"><span><span class="nm" style="font-size:15px">'
        f'{sec_name(s, lang)}</span>'
        f'<span class="sub" style="display:block">{num(len(s["hadiths"]), lang)} {t["hadith"]}</span></span></div>'
        for i, s in enumerate(BUKHARI['sections'])
    )
    cards = ''
    for section, h in PICKS:
        text = h['textAr']
        english = tr(h['textEn'])
        cards += f'''<div class="card hadith">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="chip grade">{t['grade']}</span>
        <span class="meta">{BUKHARI['nameAr'] if lang == 'ar' else BUKHARI['nameEn']} · {sec_name(section, lang)} · {t['hadith']} {num(h['number'], lang)}</span>
      </div>
      <p class="txt">{text}</p>
      {f'<p class="en">{english}</p>' if lang == 'en' and english else ''}
      <div class="foot"><span class="act">⌑</span><span class="act">⧉</span><span class="meta">#{num(h['number'], lang)}</span></div>
    </div>'''
    body = f'''{header(lang, 3)}
<div class="wrap">
  <div style="padding-top:34px">
    <span class="eyebrow">{t['collections']}</span>
    <h1 class="page-h1" style="font-family:var(--display);font-size:40px;font-weight:400;margin:10px 0 8px">{t['hadith_title']}</h1>
    <p class="muted" style="max-width:620px">{t['hadith_lead']}</p>
    <div class="colls">{colls}</div>
  </div>
  <div class="hadith-layout">
    <aside class="rail">
      <div class="rail-search">⌕ {t['search_hadith']}</div>
      <div class="rail-list">{books}</div>
    </aside>
    <main>{cards}</main>
  </div>
</div>'''
    return page(lang, theme, body)


OUT.mkdir(parents=True, exist_ok=True)
count = 0
for lang in ('ar', 'en'):
    for theme in ('light', 'dark'):
        for name, fn in (('home', home), ('reader', reader), ('hadith', hadith_page)):
            (OUT / f'{name}-{lang}-{theme}.html').write_text(fn(lang, theme), encoding='utf-8')
            count += 1
print(f'wrote {count} mockup pages')
