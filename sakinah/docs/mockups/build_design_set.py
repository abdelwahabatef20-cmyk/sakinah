"""
Builds the SAKINAH design set: one page per product screen, in Arabic and
English, light and dark, from the same tokens as the built app.

Design artifact only. Every screen reuses the shared stylesheet and the real
bundled Quran and hadith data; screens whose content is not in the dataset are
marked "sample data" on the page itself. Output: docs/mockups/*.html plus a
render manifest for scripts/render-design-set.mjs.
"""
import glob
import json
import pathlib
import sys
import unicodedata

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_mockups as B  # noqa: E402  (importing runs the original 12 pages)

ROOT, OUT = B.ROOT, B.OUT
T, num, star, LOGO = B.T, B.num, B.star, B.LOGO
MULK, SUWAR = B.MULK, B.SUWAR
HADITH_INDEX, BUKHARI = B.HADITH_INDEX, B.BUKHARI
sec_name, tr = B.sec_name, B.tr

# ---------------------------------------------------------------- text helpers


def t(lang, ar, en):
    return ar if lang == 'ar' else en


def clip(text, n=180):
    if len(text) <= n:
        return text
    cut = text[:n]
    return cut[:cut.rfind(' ')] + ' …'


_STRIP = {c: None for c in list(range(0x064B, 0x0660)) + [0x0670, 0x0640]}
_ALEF = {0x0671: 'ا', 0x0623: 'ا', 0x0625: 'ا', 0x0622: 'ا', 0x0649: 'ي', 0x0629: 'ه'}


def norm(text):
    """Diacritic- and alef-insensitive form, the way the search index will store it."""
    return unicodedata.normalize('NFKD', text).translate(_STRIP).translate(_ALEF)


def quran_hits(term, limit=3):
    needle, hits, total = norm(term), [], 0
    for path in sorted(glob.glob(str(ROOT / 'public/data/quran/surahs/*.json'))):
        surah = json.loads(pathlib.Path(path).read_text())
        for ayah in surah['ayahs']:
            if needle in norm(ayah['text']):
                total += 1
                if len(hits) < limit:
                    hits.append((surah, ayah))
    return total, hits


def hadith_hits(term, limit=2):
    needle, hits, total = norm(term), [], 0
    for path in sorted(glob.glob(str(ROOT / 'public/data/hadith/*.json'))):
        if path.endswith('index.json'):
            continue
        book = json.loads(pathlib.Path(path).read_text())
        for section in book['sections']:
            for hadith in section['hadiths']:
                if needle in norm(hadith['textAr']):
                    total += 1
                    if len(hits) < limit:
                        hits.append((book, section, hadith))
    return total, hits


Q_TOTAL, Q_HITS = quran_hits('الرحمن', 3)
H_TOTAL, H_HITS = hadith_hits('الرحمن', 2)
SEARCH_TERM = 'الرحمن'

# ---------------------------------------------------------------- chrome


def ds_header(lang, active=None, authed=False):
    labels = T[lang]['nav'] + [t(lang, 'المزيد', 'More')]
    nav = ''.join(
        f'<a class="{"on" if active == i else ""}" href="#">{label}</a>' for i, label in enumerate(labels)
    )
    word = 'سَكِينَة' if lang == 'ar' else 'Sakinah'
    sub = 'SAKINAH' if lang == 'ar' else 'سَكِينَة'
    other = 'EN' if lang == 'ar' else 'ع'
    if authed:
        right = ('<span class="row"><span class="avatar">'
                 + t(lang, 'ع', 'A') + '</span><span class="meta">'
                 + t(lang, 'عبد الله', 'Abdullah') + '</span></span>')
    else:
        right = f'<span class="btn btn-p btn-sm hide-m">{T[lang]["signin"]}</span>'
    return f'''<header class="hdr"><div class="wrap hdr-in">
  <a class="brand" href="#">{LOGO}<span><span class="word">{word}</span><span class="sub">{sub}</span></span></a>
  <nav class="nav">{nav}</nav>
  <div class="hdr-right">
    <span class="pill"><span class="on">{'ع' if lang == 'ar' else 'EN'}</span><span>{other}</span></span>
    <span class="iconbtn">◐</span>
    {right}
    <span class="iconbtn menu-btn">☰</span>
  </div>
</div></header>'''


def head(lang, eyebrow, title, sub, sample=False, actions=''):
    tag = f'<span class="chip">{t(lang, "بيانات تجريبية", "Sample data")}</span>' if sample else ''
    return f'''<div class="page-head"><div class="spread" style="align-items:flex-start">
  <div><div class="row" style="gap:10px"><span class="eyebrow">{eyebrow}</span>{tag}</div>
  <h1 class="page-h1">{title}</h1>
  <p class="muted" style="max-width:660px">{sub}</p></div>
  <div class="row" style="padding-top:4px">{actions}</div>
</div></div>'''


def panel(inner, style=''):
    return f'<div class="card panel" style="{style}">{inner}</div>'


def table(headers, rows):
    th = ''.join(f'<th>{h}</th>' for h in headers)
    body = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in row) + '</tr>' for row in rows)
    return (f'<div class="tbl-wrap"><table class="tbl"><thead><tr>{th}</tr></thead>'
            f'<tbody>{body}</tbody></table></div>')


def ok(lang):
    return f'<span class="badge badge-ok">{t(lang, "معتمد", "Cleared")}</span>'


def warn(lang):
    return f'<span class="badge badge-warn">{t(lang, "بانتظار التحقق", "Unverified")}</span>'


def bad(lang):
    return f'<span class="badge badge-danger">{t(lang, "محظور", "Blocked")}</span>'


def ayah_html(ayah, lang, size=26, show_tr=None, active=False):
    show_tr = (lang == 'en') if show_tr is None else show_tr
    tr_html = f'<p class="ayah-tr">{tr(ayah["translation"])}</p>' if show_tr else ''
    return f'''<div class="ayah-row {"active" if active else ""}">
  {star(ayah["numberInSurah"], 32, active, lang)}
  <div style="flex:1;min-width:0">
    <p class="ayah-txt" style="font-size:{size}px">{ayah["text"]}</p>
    {tr_html}
  </div>
</div>'''


def side_nav(lang, items, active=0):
    links = ''.join(
        f'<a class="{"on" if i == active else ""}" href="#">{label}</a>' for i, label in enumerate(items)
    )
    return f'<aside class="side-nav">{links}</aside>'


USER_NAV = {
    'ar': ['نظرة عامة', 'المفضلة', 'الإشعارات', 'الإعدادات'],
    'en': ['Overview', 'Favourites', 'Notifications', 'Settings'],
}
ADMIN_NAV = {
    'ar': ['نظرة عامة', 'مراجعة المحتوى', 'المستخدمون', 'المسابقات', 'التلاوات', 'البلاغات', 'سجل التدقيق'],
    'en': ['Overview', 'Content review', 'Users', 'Competitions', 'Recitations', 'Reports', 'Audit log'],
}


# ---------------------------------------------------------------- 1. tafsir
def s_tafsir(lang):
    a1, a2 = MULK['ayahs'][0], MULK['ayahs'][1]
    editions = [
        (t(lang, 'تفسير ابن كثير', 'Tafsir Ibn Kathir'), t(lang, 'مختصر · ٥ مجلدات', 'Abridged · 5 volumes'), bad(lang)),
        (t(lang, 'تفسير السعدي', 'Tafsir as-Sa\u2019di'), t(lang, 'كامل', 'Complete'), warn(lang)),
        (t(lang, 'تفسير الجلالين', 'Al-Jalalayn'), t(lang, 'كامل', 'Complete'), warn(lang)),
    ]
    ed_rows = ''.join(
        f'''<div class="list-row"><div style="flex:1">
        <div style="font-size:13.5px">{name}</div>
        <div class="meta">{note}</div></div>{badge}</div>'''
        for name, note, badge in editions
    )
    note_body = f'''<div class="card" style="background:var(--surface-2);padding:18px;border-style:dashed">
  <div class="row" style="gap:8px">{badge_notice(lang)}</div>
  <p class="muted" style="margin-top:8px;font-size:13px">
    {t(lang, 'لا يُعرض نص التفسير في المنصة حتى يوجد صف ترخيص معتمد لهذا الإصدار. التخطيط والتنقل جاهزان، والنص يظهر فور اعتماده.',
       'Commentary text is never displayed until that edition has a cleared licence row. The layout and navigation are ready; the text appears the moment the edition is cleared.')}
  </p>
</div>'''
    mine = f'''<div class="card" style="padding:18px">
  <div class="row" style="gap:8px"><span class="chip">{t(lang, 'ملاحظتي', 'My note')}</span><span class="meta">{t(lang, 'خاصة', 'Private')}</span></div>
  <p class="muted" style="margin-top:10px;font-size:13.5px">
    {t(lang, 'تدبر: الملك بيده، والآية تبدأ بالبركة قبل الحكم — أتوقف عند هذا المعنى في ورد الليلة.',
       'Reflection: the dominion is His, and the surah opens with blessing before judgement. I want to sit with that line tonight.')}
  </p>
</div>'''
    side = panel(f'''<span class="eyebrow">{t(lang, 'إصدارات التفسير', 'Commentary editions')}</span>
    <div style="margin-top:8px">{ed_rows}</div>''') + panel(f'''<span class="eyebrow">{t(lang, 'تنقل', 'Navigate')}</span>
    <div class="row" style="margin-top:12px;gap:8px">
      <span class="chip">‹ {t(lang, 'الآية السابقة', 'Previous')}</span>
      <span class="chip">{t(lang, 'الآية التالية', 'Next')} ›</span></div>
    <div class="meta" style="margin-top:12px">{t(lang, 'سورة الملك · الجزء ٢٩ · صفحة ٥٦٢', 'Al-Mulk · Juz 29 · page 562')}</div>''')
    main = panel(f'''<div class="row" style="gap:10px">
      <span class="eyebrow">{t(lang, 'سورة الملك', 'Surah Al-Mulk')}</span>
      <span class="meta">{t(lang, 'مكية · ٣٠ آية', 'Meccan · 30 verses')}</span>
      <span class="spread" style="margin-inline-start:auto"></span>
      <span class="chip">▶ {t(lang, 'تلاوة الآية', 'Play verse')}</span>
      <span class="chip">⧉</span></div>
    <div style="margin-top:6px">{ayah_html(a1, lang, 27)}</div>
    <div class="tabs" style="margin-top:14px">
      <span class="on">{t(lang, 'التفسير', 'Tafsir')}</span>
      <span>{t(lang, 'ملاحظاتي', 'My notes')}</span>
      <span>{t(lang, 'الكلمات', 'Word by word')}</span></div>
    <div style="margin-top:16px">{note_body}</div>
    <div class="sechead"><h3>{t(lang, 'ملاحظة على الآية', 'Note on this verse')}</h3><span class="meta">{t(lang, 'تجريبي', 'Sample')}</span></div>
    {mine}
    <div style="margin-top:14px">{ayah_html(a2, lang, 25)}</div>''')
    return head(lang, t(lang, 'القرآن · التفسير', 'The Quran · Tafsir'),
                t(lang, 'الآية ١ من سورة الملك', 'Al-Mulk, verse 1'),
                t(lang, 'اقرأ الآية، وتنقّل بين إصدارات التفسير المعتمدة، ودوّن ملاحظتك عليها.',
                  'Read the verse, switch between cleared commentary editions, and keep your own note on it.')) \
        + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>'


def badge_notice(lang):
    return (f'<span class="badge badge-warn">{t(lang, "التفسير غير متاح بعد", "Commentary not available yet")}</span>'
            f'<span class="meta">{t(lang, "بوابة الترخيص", "Licence gate")}</span>')


# ---------------------------------------------------------------- 2. azkar
def s_azkar(lang):
    cats = [
        (t(lang, 'أذكار الصباح', 'Morning'), 12), (t(lang, 'أذكار المساء', 'Evening'), 12),
        (t(lang, 'بعد الصلاة', 'After prayer'), 9), (t(lang, 'النوم', 'Sleep'), 8),
        (t(lang, 'التسبيح', 'Tasbih'), 6), (t(lang, 'الاستغفار', 'Seeking forgiveness'), 5),
    ]
    cat_cards = ''.join(
        f'''<div class="card panel" style="padding:18px"><div class="spread">
        <span style="font-family:var(--display);font-size:18px">{name}</span>
        <span class="meta">{num(count, lang)}</span></div>
        <div class="meta" style="margin-top:6px">{t(lang, 'أذكار', 'adhkar')}</div></div>'''
        for name, count in cats
    )
    items = [
        (t(lang, 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'SubhanAllahi wa bihamdihi, SubhanAllahil-Adheem'), 100, 33),
        (t(lang, 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', 'I seek refuge in Allah from the accursed devil'), 3, 3),
        (t(lang, 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ', 'O Allah, by You we enter the morning and the evening, by You we live and die'), 1, 0),
    ]
    rows = ''
    for text, target, done in items:
        pct = 0 if not target else int(done * 100 / target)
        rows += f'''<div class="list-row"><div style="flex:1">
        <p class="quran" style="font-size:19px;margin:0">{text}</p>
        <div class="row" style="margin-top:10px;gap:8px">
          <span class="chip">{num(done, lang)} / {num(target, lang)}</span>
          <span class="chip">{t(lang, 'تم', 'Done')}</span>
          <span class="chip">＋</span>
          <span class="spread" style="margin-inline-start:auto"></span>
          <span class="meta">{pct}%</span></div></div></div>'''
    main = panel(f'''<div class="spread"><div>
      <span class="eyebrow">{t(lang, 'الورد الحالي', 'Current set')}</span>
      <div class="panel-h">{t(lang, 'أذكار الصباح', 'Morning adhkar')}</div></div>
      <span class="chip">{num(3, lang)} / {num(12, lang)}</span></div>
    <div style="margin-top:6px">{rows}</div>''')
    side = panel(f'''<div class="row" style="gap:14px"><div class="ring" style="--p:25%"><b>٢٥٪</b></div>
      <div><div class="panel-h">{t(lang, 'تقدّم الورد', 'Set progress')}</div>
      <div class="meta">{t(lang, '٣ من ١٢ ذكرًا', '3 of 12 adhkar')}</div></div></div>''') \
        + panel(f'''<span class="eyebrow">{t(lang, 'ملاحظة', 'Note')}</span>
    <p class="muted" style="margin-top:8px;font-size:13px">
      {t(lang, 'نصوص الأذكار تُعرض من إصدار معتمد فقط، وتُحفظ حالة العدّاد لكل مستخدم على حدة.',
         'Adhkar text is served from a cleared edition only, and each counter is stored per user.')}</p>''')
    return head(lang, t(lang, 'الذكر والدعاء', 'Remembrance'), t(lang, 'الأذكار', 'Azkar'),
                t(lang, 'أذكار مرتبة بالوقت والموضوع، بعدّاد يحفظ موضعك.',
                  'Adhkar arranged by time and topic, with a counter that remembers where you stopped.'),
                sample=True) \
        + f'<div class="grid-3" style="margin-top:20px">{cat_cards}</div>' \
        + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>'


# ---------------------------------------------------------------- 3. search
def s_search(lang):
    rows = ''
    for surah, ayah in Q_HITS:
        rows += f'''<div class="list-row">
      {star(ayah['numberInSurah'], 30, False, lang)}
      <div style="flex:1;min-width:0">
        <div class="row" style="gap:8px"><span class="chip on">{surah['name'] if lang == 'ar' else surah['englishName']}</span>
        <span class="meta">{num(ayah['numberInSurah'], lang)}</span></div>
        <p class="quran ar" style="font-size:17px;margin:8px 0 0;line-height:2">{clip(ayah['text'], 150)}</p>
      </div>
      <span class="chip">{t(lang, 'افتح', 'Open')}</span></div>'''
    hrows = ''
    for book, section, hadith in H_HITS:
        name = book.get('nameAr') if lang == 'ar' else book.get('nameEn')
        hrows += f'''<div class="list-row"><div style="flex:1;min-width:0">
      <div class="row" style="gap:8px"><span class="chip">{name}</span>
      <span class="meta">{sec_name(section, lang)} · {num(hadith['number'], lang)}</span></div>
      <p class="quran ar" style="font-size:16px;margin:8px 0 0;line-height:2">{clip(hadith['textAr'], 150)}</p></div></div>'''
    main = panel(f'''<div class="sechead" style="margin-top:0">
      <h3>{t(lang, 'القرآن الكريم', 'The Quran')}</h3>
      <span class="meta">{num(Q_TOTAL, lang)} {t(lang, 'نتيجة', 'results')}</span></div>{rows}''') \
        + panel(f'''<div class="sechead" style="margin-top:0">
      <h3>{t(lang, 'الأحاديث', 'Hadith')}</h3>
      <span class="meta">{num(H_TOTAL, lang)} {t(lang, 'نتيجة', 'results')}</span></div>{hrows}''')
    side = panel(f'''<span class="eyebrow">{t(lang, 'تصفية', 'Filter')}</span>
    <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
      <span class="chip on">{t(lang, 'الكل', 'All')}</span><span class="chip">{t(lang, 'قرآن', 'Quran')}</span>
      <span class="chip">{t(lang, 'حديث', 'Hadith')}</span><span class="chip">{t(lang, 'صور', 'Images')}</span></div>
    <div class="sechead"><h3>{t(lang, 'السورة', 'Surah')}</h3></div>
    <div class="rail-search">⌕ {t(lang, 'كل السور', 'All surahs')}</div>
    <div class="sechead"><h3>{t(lang, 'المجموعة', 'Collection')}</h3></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">
      <span class="chip on">{t(lang, 'الكل', 'All')}</span><span class="chip">صحيح البخاري</span><span class="chip">صحيح مسلم</span></div>''') \
        + panel(f'''<span class="eyebrow">{t(lang, 'بحث سابق', 'Recent searches')}</span>
    <div class="stack" style="margin-top:10px;gap:8px">
      <span class="muted" style="font-size:13px">الصبر</span>
      <span class="muted" style="font-size:13px">الوالدين</span>
      <span class="muted" style="font-size:13px">سورة الكهف</span></div>''')
    searchbar = f'''<div class="card" style="padding:10px 16px;display:flex;align-items:center;gap:12px;margin-top:18px">
      <span class="meta">⌕</span><span style="flex:1;font-size:15px">{SEARCH_TERM}</span>
      <span class="chip">✕</span><span class="btn btn-p btn-sm">{t(lang, 'بحث', 'Search')}</span></div>'''
    return head(lang, t(lang, 'البحث', 'Search'), t(lang, 'نتائج البحث', 'Search results'),
                t(lang, 'بحث واحد في نص القرآن والأحاديث، مع تطبيع التشكيل حتى تُطابق الكلمة كما تكتبها.',
                  'One query across Quran text and hadith, with diacritics normalised so a word matches the way you type it.')) \
        + searchbar \
        + f'<div class="tabs" style="margin-top:18px"><span class="on">{t(lang, "الكل", "All")} · {num(Q_TOTAL + H_TOTAL, lang)}</span>' \
        + f'<span>{t(lang, "القرآن", "Quran")} · {num(Q_TOTAL, lang)}</span><span>{t(lang, "الأحاديث", "Hadith")} · {num(H_TOTAL, lang)}</span></div>' \
        + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>'


# ---------------------------------------------------------------- auth screens
def auth_shell(lang, card, footnote=''):
    return f'''<div class="auth-wrap"><div class="center-narrow">
  <div style="text-align:center;margin-bottom:20px">{LOGO}
    <div style="font-family:var(--display);font-size:26px;margin-top:10px">{t(lang, 'سَكِينَة', 'Sakinah')}</div>
    <div class="meta">{t(lang, 'طمأنينةٌ في تلاوةٍ وتدبُّر', 'Tranquility in recitation and reflection')}</div></div>
  {card}
  <p class="hint" style="text-align:center;margin-top:16px">{footnote}</p>
</div></div>'''


def s_signin(lang):
    card = f'''<div class="card form-card">
  <h1 class="panel-h" style="font-size:26px">{t(lang, 'تسجيل الدخول', 'Sign in')}</h1>
  <p class="muted" style="margin-top:6px;font-size:13px">{t(lang, 'أكمل من حيث توقفت في القراءة.', 'Pick up your reading where you left off.')}</p>
  <div style="margin-top:22px">
    <div class="field"><label>{t(lang, 'البريد الإلكتروني', 'Email')}</label>
      <div class="input">abdullah@example.com</div></div>
    <div class="field"><label>{t(lang, 'كلمة المرور', 'Password')}</label>
      <div class="input" style="justify-content:space-between">••••••••<span class="meta">◉</span></div></div>
    <div class="spread" style="margin:4px 0 18px">
      <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'تذكرني', 'Remember me')}</span></span>
      <span class="meta" style="color:var(--gold)">{t(lang, 'نسيت كلمة المرور؟', 'Forgot password?')}</span></div>
    <span class="btn btn-p btn-full">{t(lang, 'تسجيل الدخول', 'Sign in')}</span>
    <div class="row" style="gap:10px;margin:20px 0"><span style="flex:1;height:1px;background:var(--line)"></span>
      <span class="meta">{t(lang, 'أو', 'or')}</span><span style="flex:1;height:1px;background:var(--line)"></span></div>
    <div class="spread" style="border:1px solid var(--line);border-radius:12px;padding:0 14px;height:46px">
      <span class="row" style="gap:10px"><span style="font-weight:600">G</span>
      <span style="font-size:13.5px">{t(lang, 'المتابعة بحساب Google', 'Continue with Google')}</span></span>
      <span class="badge">{t(lang, 'قريبًا', 'Soon')}</span></div>
  </div>
  <p class="hint" style="text-align:center;margin-top:20px">{t(lang, 'ليس لديك حساب؟', 'No account yet?')}
    <span style="color:var(--gold)">{t(lang, 'أنشئ حسابًا', 'Create one')}</span></p>
</div>'''
    return auth_shell(lang, card, t(lang, 'الدخول بالبريد وكلمة المرور أولًا، وGoogle لاحقًا.', 'Email and password first; Google sign-in comes later.'))


def s_register(lang):
    card = f'''<div class="card form-card">
  <h1 class="panel-h" style="font-size:26px">{t(lang, 'إنشاء حساب', 'Create account')}</h1>
  <p class="muted" style="margin-top:6px;font-size:13px">{t(lang, 'حساب واحد يحفظ موضعك ومفضلتك.', 'One account for your position and favourites.')}</p>
  <div style="margin-top:22px">
    <div class="field"><label>{t(lang, 'الاسم', 'Name')}</label><div class="input">{t(lang, 'عبد الله', 'Abdullah')}</div></div>
    <div class="field"><label>{t(lang, 'البريد الإلكتروني', 'Email')}</label><div class="input">abdullah@example.com</div></div>
    <div class="field"><label>{t(lang, 'كلمة المرور', 'Password')}</label>
      <div class="input">••••••••••</div>
      <div class="meter" style="margin-top:4px"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div>
      <span class="hint">{t(lang, '٨ أحرف على الأقل، مع رقم وحرف كبير.', 'At least 8 characters, with a number and a capital letter.')}</span></div>
    <div class="field"><label>{t(lang, 'تأكيد كلمة المرور', 'Confirm password')}</label><div class="input">••••••••••</div></div>
    <div class="row" style="gap:10px;margin:6px 0 18px;align-items:flex-start">
      <span class="chip" style="margin-top:2px">✓</span>
      <span class="hint">{t(lang, 'أوافق على شروط الاستخدام وسياسة الخصوصية، وأعلم أن المحتوى يُعرض بإسناد مصادره.',
        'I accept the terms of use and privacy policy, and understand that content is shown with attribution to its sources.')}</span></div>
    <span class="btn btn-p btn-full">{t(lang, 'إنشاء الحساب', 'Create account')}</span>
  </div>
  <p class="hint" style="text-align:center;margin-top:18px">{t(lang, 'لديك حساب؟', 'Already registered?')}
    <span style="color:var(--gold)">{t(lang, 'سجّل الدخول', 'Sign in')}</span></p>
</div>'''
    return auth_shell(lang, card, t(lang, 'بعد التسجيل نرسل رابط تحقق إلى بريدك، والحساب لا يُفعّل قبله.',
                                         'After sign-up we email a verification link; the account stays inactive until it is used.'))


def s_verify(lang):
    boxes = ''.join(f'<span>{"428"[i] if i < 3 else ""}</span>' for i in range(6))
    card = f'''<div class="card form-card" style="text-align:center">
  <span class="chip">{t(lang, 'الخطوة ٢ من ٢', 'Step 2 of 2')}</span>
  <h1 class="panel-h" style="font-size:25px;margin-top:14px">{t(lang, 'تحقق من بريدك', 'Verify your email')}</h1>
  <p class="muted" style="margin-top:8px;font-size:13px">{t(lang, 'أرسلنا رمزًا من ٦ أرقام إلى', 'We sent a 6-digit code to')}
    <br><b style="color:var(--ink)">abdullah@example.com</b></p>
  <div class="otp" style="margin:22px 0 6px">{boxes}</div>
  <p class="hint">{t(lang, 'ينتهي الرمز بعد ١٠ دقائق.', 'The code expires in 10 minutes.')}</p>
  <span class="btn btn-p btn-full" style="margin-top:16px">{t(lang, 'تأكيد', 'Confirm')}</span>
  <div class="row" style="justify-content:center;gap:8px;margin-top:16px">
    <span class="meta">{t(lang, 'إعادة الإرسال بعد', 'Resend in')}</span><span class="meta mono">00:42</span></div>
  <div class="row" style="justify-content:center;gap:14px;margin-top:14px">
    <span class="meta" style="color:var(--gold)">{t(lang, 'تغيير البريد', 'Change email')}</span>
    <span class="meta">{t(lang, 'لم يصلك الرمز؟', 'No code yet?')}</span></div>
</div>'''
    return auth_shell(lang, card, t(lang, 'الحساب غير المفعّل لا يستطيع النشر في المسابقات ولا حفظ التقدم.',
                                      'An unverified account cannot enter competitions or keep saved progress.'))


def s_reset(lang):
    card = f'''<div class="card form-card">
  <h1 class="panel-h" style="font-size:26px">{t(lang, 'استعادة كلمة المرور', 'Reset your password')}</h1>
  <p class="muted" style="margin-top:6px;font-size:13px">{t(lang, 'أدخل بريدك ونرسل لك رابطًا صالحًا لساعة واحدة.',
    'Enter your email and we send a link valid for one hour.')}</p>
  <div style="margin-top:22px">
    <div class="field"><label>{t(lang, 'البريد الإلكتروني', 'Email')}</label><div class="input">abdullah@example.com</div></div>
    <span class="btn btn-p btn-full" style="margin-top:8px">{t(lang, 'إرسال رابط الاستعادة', 'Send reset link')}</span>
  </div>
  <div class="card" style="margin-top:22px;padding:16px;background:var(--surface-2);border-style:dashed">
    <div class="row" style="gap:8px"><span class="badge badge-ok">✓ {t(lang, 'أُرسل', 'Sent')}</span>
      <span class="meta">{t(lang, 'هذه هي الحالة بعد الإرسال', 'This is the state after sending')}</span></div>
    <p class="hint" style="margin-top:8px">{t(lang, 'لو كان البريد مسجلًا فسيصلك رابط خلال دقائق. لا نكشف إن كان البريد موجودًا أم لا.',
      'If the address is registered, a link arrives within minutes. We never reveal whether an address exists.')}</p>
  </div>
</div>'''
    return auth_shell(lang, card, t(lang, 'الرابط يُستخدم مرة واحدة وينتهي بعد ساعة.', 'The link works once and expires after an hour.'))


# ---------------------------------------------------------------- dashboard
def s_dashboard(lang):
    a1 = MULK['ayahs'][4]
    kpis = [(t(lang, 'أيام متتالية', 'Day streak'), 12), (t(lang, 'آيات هذا الأسبوع', 'Verses this week'), 148),
            (t(lang, 'علامات', 'Bookmarks'), 23), (t(lang, 'تظليلات', 'Highlights'), 61)]
    kpi_html = ''.join(f'<div class="kpi"><b>{num(v, lang)}</b><span>{k}</span></div>' for k, v in kpis)
    bars = ''.join(f'<i class="{"on" if h > 60 else ""}" style="height:{h}%"></i>' for h in (40, 62, 35, 78, 55, 88, 70))
    days = ''.join(f'<span class="meta" style="text-align:center;flex:1">{d}</span>'
                   for d in t(lang, ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], ['S', 'M', 'T', 'W', 'T', 'F', 'S']))
    cont = panel(f'''<div class="row" style="gap:18px">
      <div class="ring" style="--p:42%"><b>٤٢٪</b></div>
      <div style="flex:1">
        <span class="eyebrow">{t(lang, 'متابعة القراءة', 'Continue reading')}</span>
        <div class="panel-h">{t(lang, 'سورة الملك · الآية ٥', 'Al-Mulk · verse 5')}</div>
        <p class="quran ar" style="font-size:17px;margin:8px 0 0;line-height:2">{clip(a1['text'], 120)}</p>
        <div class="row" style="gap:8px;margin-top:12px">
          <span class="btn btn-p btn-sm">{t(lang, 'متابعة', 'Resume')}</span>
          <span class="btn btn-s btn-sm">{t(lang, 'تشغيل التلاوة', 'Play recitation')}</span></div></div></div>''')
    week = panel(f'''<div class="spread"><span class="eyebrow">{t(lang, 'قراءتك هذا الأسبوع', 'Your week')}</span>
      <span class="meta">{num(148, lang)} {t(lang, 'آية', 'verses')}</span></div>
    <div class="chart">{bars}</div>
    <div class="row" style="margin-top:6px">{days}</div>''')
    recent = panel(f'''<div class="sechead" style="margin-top:0"><h3>{t(lang, 'آخر ما حفظت', 'Recently saved')}</h3>
      <span class="meta">{t(lang, 'الكل', 'All')}</span></div>
      <div class="list-row"><span class="dot"></span><div style="flex:1">
        <div style="font-size:13.5px">{t(lang, 'سورة الملك · الآية ٢', 'Al-Mulk · verse 2')}</div>
        <div class="meta">{t(lang, 'علامة مرجعية · أمس', 'Bookmark · yesterday')}</div></div></div>
      <div class="list-row"><span class="dot"></span><div style="flex:1">
        <div style="font-size:13.5px">{t(lang, 'سورة الرعد · الآية ٢٨', 'Ar-Ra&#8217;d · verse 28')}</div>
        <div class="meta">{t(lang, 'تظليل · منذ يومين', 'Highlight · 2 days ago')}</div></div></div>
      <div class="list-row"><span class="dot mut"></span><div style="flex:1">
        <div style="font-size:13.5px">{t(lang, 'صحيح البخاري · حديث ١', 'Sahih al-Bukhari · hadith 1')}</div>
        <div class="meta">{t(lang, 'نسخ · منذ ٣ أيام', 'Copied · 3 days ago')}</div></div></div>''')
    return (head(lang, t(lang, 'حسابك', 'Your account'), t(lang, 'مساء الخير، عبد الله', 'Good evening, Abdullah'),
                 t(lang, 'تقدّمك في القراءة، وما حفظته، وما ينتظرك هذا الأسبوع.',
                   'Your reading progress, what you saved, and what is waiting this week.'), sample=True)
            + f'<div class="kpis" style="margin-top:20px">{kpi_html}</div>'
            + f'<div class="two-col"><div class="stack">{cont}{week}</div><div class="stack">{recent}</div></div>')


def s_favourites(lang):
    a = MULK['ayahs']
    rows = ''
    for ayah, kind, when in ((a[0], t(lang, 'علامة', 'Bookmark'), t(lang, 'اليوم', 'today')),
                             (a[1], t(lang, 'تظليل', 'Highlight'), t(lang, 'أمس', 'yesterday')),
                             (a[2], t(lang, 'علامة', 'Bookmark'), t(lang, '٣ ديسمبر', '3 Dec'))):
        rows += f'''<div class="list-row">{star(ayah['numberInSurah'], 30, False, lang)}
      <div style="flex:1;min-width:0">
        <div class="row" style="gap:8px"><span class="chip on">{t(lang, 'الملك', 'Al-Mulk')}</span>
        <span class="meta">{kind} · {when}</span></div>
        <p class="quran ar" style="font-size:17px;margin:8px 0 0;line-height:2">{clip(ayah['text'], 140)}</p></div>
      <span class="chip">✕</span></div>'''
    main = panel(f'''<div class="tabs" style="margin:-6px 0 6px"><span class="on">{t(lang, 'العلامات', 'Bookmarks')}</span>
      <span>{t(lang, 'التظليل', 'Highlights')}</span><span>{t(lang, 'الملاحظات', 'Notes')}</span></div>{rows}''')
    side = (panel(f'''<span class="eyebrow">{t(lang, 'تصفية', 'Filter')}</span>
      <div class="rail-search" style="margin-top:10px">⌕ {t(lang, 'ابحث في المحفوظ', 'Search saved')}</div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip on">{t(lang, 'الكل', 'All')}</span>
      <span class="chip">الملك</span><span class="chip">الرعد</span></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'تصدير', 'Export')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'نزّل علاماتك وتظليلك كملف نصي أو PDF.', 'Download your bookmarks and highlights as text or PDF.')}</p>
      <span class="btn btn-s btn-sm" style="margin-top:10px">{t(lang, 'تصدير', 'Export')}</span>'''))
    return (head(lang, t(lang, 'حسابك · المفضلة', 'Your account · Favourites'), t(lang, 'المفضلة', 'Favourites'),
                 t(lang, 'كل ما حفظته في مكان واحد، مع الآية كاملة وسياقها.',
                   'Everything you saved in one place, with the full verse and its context.'), sample=True)
            + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>')


def s_notifications(lang):
    items = [
        (True, t(lang, 'اقترب موعد مسابقة التلاوة', 'A recitation competition closes soon'),
         t(lang, 'بقي ٣ أيام لتقديم مشاركتك في مسابقة «أحسن تلاوة».', 'Three days left to enter the Best Recitation competition.'),
         t(lang, 'قبل ساعة', '1 hour ago')),
        (True, t(lang, 'ردّ على ملاحظتك', 'Someone replied to your note'),
         t(lang, 'وردّ على ملاحظتك في سورة الملك.', 'There is a reply on your note for Al-Mulk.'), t(lang, 'أمس', 'yesterday')),
        (False, t(lang, 'تحديث الترخيص', 'Licence update'),
         t(lang, 'اعتُمد إصدار التفسير الجديد وأصبح متاحًا للقراءة.', 'A new commentary edition was cleared and is now readable.'),
         t(lang, 'منذ ٣ أيام', '3 days ago')),
        (False, t(lang, 'اكتمل وردك', 'Your set is complete'),
         t(lang, 'أتممت أذكار المساء ٤ أيام متتالية.', 'You completed the evening adhkar 4 days running.'), t(lang, 'منذ أسبوع', 'a week ago')),
    ]
    rows = ''
    for unread, title, body, when in items:
        weight = 'font-weight:600' if unread else ''
        rows += f'''<div class="list-row"><span class="dot {"mut" if not unread else ""}"></span>
      <div style="flex:1"><div class="spread"><div style="font-size:13.5px;{weight}">{title}</div>
      <span class="meta">{when}</span></div>
      <p class="muted" style="font-size:13px;margin-top:4px">{body}</p></div></div>'''
    main = panel(f'''<div class="spread" style="margin-bottom:6px">
      <div class="tabs" style="border:0;margin:0"><span class="on">{t(lang, 'الكل', 'All')}</span>
      <span>{t(lang, 'غير المقروءة', 'Unread')} · ٢</span></div>
      <span class="chip">{t(lang, 'تعليم الكل كمقروء', 'Mark all read')}</span></div>{rows}''')
    side = (panel(f'''<span class="eyebrow">{t(lang, 'أنواع التنبيهات', 'Notification types')}</span>
      <div class="stack" style="margin-top:10px;gap:8px">
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'المسابقات', 'Competitions')}</span></span>
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'الردود', 'Replies')}</span></span>
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'تحديثات المحتوى', 'Content updates')}</span></span></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'البريد', 'Email')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'نرسل ملخصًا أسبوعيًا فقط، ويمكن إيقافه من الإعدادات.',
        'We email a weekly summary only, and you can turn it off in settings.')}</p>'''))
    return (head(lang, t(lang, 'حسابك · الإشعارات', 'Your account · Notifications'), t(lang, 'الإشعارات', 'Notifications'),
                 t(lang, 'كل ما يخصك: مسابقاتك، وردود الآخرين، وتحديثات المحتوى.',
                   'Everything that concerns you: your competitions, replies from others, and content updates.'), sample=True)
            + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>')


# ---------------------------------------------------------------- competitions
def comp_card(lang, title, status, badge, meta, cta, closed=False):
    op = 'opacity:.72' if closed else ''
    return f'''<div class="card panel" style="{op}">
  <div class="spread"><span class="badge {badge}">{status}</span><span class="meta">{meta}</span></div>
  <div class="panel-h" style="margin-top:12px">{title}</div>
  <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">
    <span class="chip">{t(lang, 'تلاوة', 'Recitation')}</span><span class="chip">{t(lang, 'سورة الملك', 'Al-Mulk')}</span></div>
  <div class="spread" style="margin-top:16px"><span class="meta">{t(lang, '٤٨ مشاركًا', '48 entries')}</span>
    <span class="btn {"btn-s" if closed else "btn-p"} btn-sm">{cta}</span></div></div>'''


def s_competitions(lang):
    cards = ''.join([
        comp_card(lang, t(lang, 'أحسن تلاوة لسورة الملك', 'Best recitation of Al-Mulk'),
                  t(lang, 'مفتوحة', 'Open'), 'badge-ok', t(lang, 'تُغلق بعد ٣ أيام', 'closes in 3 days'),
                  t(lang, 'شارك', 'Enter')),
        comp_card(lang, t(lang, 'حفظ جزء تبارك', 'Memorise Juz Tabarak'),
                  t(lang, 'تُغلق قريبًا', 'Closing soon'), 'badge-warn', t(lang, 'تُغلق غدًا', 'closes tomorrow'),
                  t(lang, 'شارك', 'Enter')),
        comp_card(lang, t(lang, 'أجمل تدبر مكتوب', 'Best written reflection'),
                  t(lang, 'مفتوحة', 'Open'), 'badge-ok', t(lang, 'تُغلق بعد ١٢ يومًا', 'closes in 12 days'),
                  t(lang, 'شارك', 'Enter')),
        comp_card(lang, t(lang, 'تلاوة سورة الكهف', 'Recitation of Al-Kahf'),
                  t(lang, 'مغلقة', 'Closed'), '', t(lang, 'انتهت ٢٠ نوفمبر', 'closed 20 Nov'),
                  t(lang, 'النتائج', 'Results'), closed=True),
    ])
    side = (panel(f'''<span class="eyebrow">{t(lang, 'تصفية', 'Filter')}</span>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">
        <span class="chip on">{t(lang, 'الكل', 'All')}</span><span class="chip">{t(lang, 'مفتوحة', 'Open')}</span>
        <span class="chip">{t(lang, 'مغلقة', 'Closed')}</span></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'كيف تُقيَّم المشاركة', 'How entries are judged')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'التجويد ٤٠٪ · الحفظ ٣٠٪ · الصوت ٣٠٪. النتيجة تُعلن بعد اعتماد المحكّم.',
        'Tajweed 40%, memorisation 30%, voice 30%. Results publish once a judge signs off.')}</p>'''))
    return (head(lang, t(lang, 'المسابقات', 'Competitions'), t(lang, 'المسابقات', 'Competitions'),
                 t(lang, 'مسابقات تلاوة وحفظ وتدبر، بمشاركات مفتوحة ونتائج معلنة.',
                   'Recitation, memorisation and reflection competitions, with open entries and published results.'), sample=True)
            + f'<div class="two-col"><div class="grid-2">{cards}</div><div class="stack">{side}</div></div>')


def s_competition_detail(lang):
    main = panel(f'''<div class="row" style="gap:8px"><span class="badge badge-ok">{t(lang, 'مفتوحة', 'Open')}</span>
      <span class="meta">{t(lang, 'تُغلق بعد ٣ أيام · ٩ ديسمبر', 'closes in 3 days · 9 December')}</span></div>
    <h1 class="panel-h" style="font-size:28px;margin-top:12px">{t(lang, 'أحسن تلاوة لسورة الملك', 'Best recitation of Al-Mulk')}</h1>
    <p class="muted" style="margin-top:10px">{t(lang, 'سجّل تلاوتك لسورة الملك كاملة بصوتك، ولا تُقبل التلاوات المنقولة من قرّاء آخرين. تُقيَّم المشاركة على التجويد والحفظ وحسن الأداء.',
      'Record the full surah in your own voice; recordings by other reciters are rejected. Entries are judged on tajweed, memorisation and delivery.')}</p>
    <div class="sechead"><h3>{t(lang, 'الشروط', 'Rules')}</h3></div>
    <div class="stack" style="gap:8px">
      <span class="row" style="gap:8px"><span class="dot"></span><span class="muted" style="font-size:13px">{t(lang, 'سورة الملك كاملة في مقطع واحد.', 'The full surah in one recording.')}</span></span>
      <span class="row" style="gap:8px"><span class="dot"></span><span class="muted" style="font-size:13px">{t(lang, 'حساب مفعّل ومشاركة واحدة لكل متسابق.', 'A verified account, one entry per person.')}</span></span>
      <span class="row" style="gap:8px"><span class="dot"></span><span class="muted" style="font-size:13px">{t(lang, 'صيغة MP3 أو M4A، بحد أقصى ٢٠ ميجابايت.', 'MP3 or M4A, up to 20 MB.')}</span></span>
      <span class="row" style="gap:8px"><span class="dot"></span><span class="muted" style="font-size:13px">{t(lang, 'لا يُنشر أي مقطع قبل اعتماد لجنة التحكيم.', 'No entry is published before the judging panel approves it.')}</span></span></div>
    <div class="sechead"><h3>{t(lang, 'الجوائز', 'Prizes')}</h3></div>
    <div class="grid-3">
      <div class="card" style="padding:16px"><b style="font-family:var(--display);font-size:22px">{t(lang, 'الأول', 'First')}</b>
        <div class="meta">{t(lang, 'جهاز لوحي + شهادة', 'Tablet + certificate')}</div></div>
      <div class="card" style="padding:16px"><b style="font-family:var(--display);font-size:22px">{t(lang, 'الثاني', 'Second')}</b>
        <div class="meta">{t(lang, 'مصحف مطبوع', 'A printed mushaf')}</div></div>
      <div class="card" style="padding:16px"><b style="font-family:var(--display);font-size:22px">{t(lang, 'الثالث', 'Third')}</b>
        <div class="meta">{t(lang, 'شهادة تقدير', 'Certificate of merit')}</div></div></div>''')
    side = (panel(f'''<span class="eyebrow">{t(lang, 'مشاركتك', 'Your entry')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'لم تشارك بعد. آخر موعد ٩ ديسمبر ٢٣:٥٩.', 'You have not entered yet. Deadline 9 December, 23:59.')}</p>
      <span class="btn btn-p btn-full" style="margin-top:12px">{t(lang, 'ارفع تلاوتك', 'Upload your recitation')}</span>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'المواعيد', 'Timeline')}</span>
      <div class="tl-item"><span class="dot"></span><div><div style="font-size:13px">{t(lang, 'فُتحت', 'Opened')}</div>
        <div class="meta">٢٥ نوفمبر</div></div></div>
      <div class="tl-item"><span class="dot"></span><div><div style="font-size:13px">{t(lang, 'الإغلاق', 'Closes')}</div>
        <div class="meta">٩ ديسمبر</div></div></div>
      <div class="tl-item"><span class="dot mut"></span><div><div style="font-size:13px">{t(lang, 'إعلان النتائج', 'Results')}</div>
        <div class="meta">١٤ ديسمبر</div></div></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'المشاركون', 'Entries')}</span>
      <div class="row" style="gap:8px;margin-top:10px"><span class="avatar">أ</span><span class="avatar">م</span>
        <span class="avatar">س</span><span class="meta">{t(lang, '+٤٥', '+45')}</span></div>'''))
    return (head(lang, t(lang, 'المسابقات · التفاصيل', 'Competitions · detail'),
                 t(lang, 'تفاصيل المسابقة', 'Competition detail'),
                 t(lang, 'الشروط والجوائز والمواعيد، وحالة مشاركتك.', 'Rules, prizes, dates, and where your entry stands.'), sample=True)
            + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>')


def s_competition_submit(lang):
    form = panel(f'''<div class="spread"><div>
      <span class="eyebrow">{t(lang, 'مشاركة جديدة', 'New entry')}</span>
      <div class="panel-h">{t(lang, 'أحسن تلاوة لسورة الملك', 'Best recitation of Al-Mulk')}</div></div>
      <span class="badge badge-warn">{t(lang, '٣ أيام متبقية', '3 days left')}</span></div>
    <div style="margin-top:18px">
      <div class="field"><label>{t(lang, 'عنوان المشاركة', 'Entry title')}</label>
        <div class="input">{t(lang, 'تلاوة سورة الملك — عبد الله', 'Al-Mulk — Abdullah')}</div></div>
      <div class="field-row">
        <div class="field"><label>{t(lang, 'الفئة', 'Category')}</label>
          <div class="input spread"><span>{t(lang, 'تلاوة', 'Recitation')}</span><span class="meta">▾</span></div></div>
        <div class="field"><label>{t(lang, 'الرواية', 'Recitation style')}</label>
          <div class="input spread"><span>{t(lang, 'حفص عن عاصم', 'Hafs an Asim')}</span><span class="meta">▾</span></div></div></div>
      <div class="field"><label>{t(lang, 'ملف التلاوة', 'Audio file')}</label>
        <div class="upload"><b>{t(lang, 'اسحب الملف هنا أو اختر من جهازك', 'Drop the file here or choose from your device')}</b>
        {t(lang, 'MP3 أو M4A · حتى ٢٠ ميجابايت', 'MP3 or M4A · up to 20 MB')}</div></div>
      <div class="file-row"><span class="play" style="width:34px;height:34px">▶</span>
        <div style="flex:1"><div style="font-size:13px">al-mulk-abdullah.m4a</div>
          <div class="meta">٤٫٨ ميجابايت · ٠٧:٢١</div></div>
        <span class="chip">{t(lang, 'استبدال', 'Replace')}</span><span class="chip">✕</span></div>
      <div class="field" style="margin-top:16px"><label>{t(lang, 'ملاحظة للجنة', 'Note for the panel')}</label>
        <div class="input" style="height:76px;align-items:flex-start;padding-top:12px">
          {t(lang, 'تلاوة كاملة، برواية حفص.', 'Complete recitation, Hafs narration.')}</div></div>
      <div class="row" style="gap:10px;margin:6px 0 18px;align-items:flex-start">
        <span class="chip" style="margin-top:2px">✓</span>
        <span class="hint">{t(lang, 'أقرّ بأن التسجيل بصوتي، وأوافق على نشره بعد اعتماد اللجنة.', 'I confirm this recording is my own voice and agree to its publication once the panel approves it.')}</span></div>
      <div class="row" style="gap:10px"><span class="btn btn-p">{t(lang, 'إرسال المشاركة', 'Submit entry')}</span>
        <span class="btn btn-s">{t(lang, 'حفظ كمسودة', 'Save draft')}</span></div>
    </div>''')
    side = (panel(f'''<span class="eyebrow">{t(lang, 'قبل الإرسال', 'Before you submit')}</span>
      <div class="stack" style="margin-top:10px;gap:8px">
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'حسابك مفعّل', 'Account verified')}</span></span>
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'السورة كاملة', 'Full surah')}</span></span>
        <span class="row" style="gap:8px"><span class="chip">✓</span><span class="meta">{t(lang, 'الصوت واضح', 'Clear audio')}</span></span>
        <span class="row" style="gap:8px"><span class="chip">·</span><span class="meta">{t(lang, 'لا ضجيج خلفي', 'No background noise')}</span></span></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'مشاركتك الحالية', 'Your current entry')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'لا توجد مشاركة سابقة في هذه المسابقة.', 'No earlier entry in this competition.')}</p>'''))
    return (head(lang, t(lang, 'المسابقات · المشاركة', 'Competitions · submission'),
                 t(lang, 'تقديم مشاركة', 'Submit an entry'),
                 t(lang, 'ارفع تلاوتك مع العنوان والفئة، وراجع الشروط قبل الإرسال.',
                   'Upload your recitation with a title and category, and check the rules before sending.'), sample=True)
            + f'<div class="two-col"><div class="stack">{form}</div><div class="stack">{side}</div></div>')


def s_leaderboard(lang):
    rows = [
        ('١', t(lang, 'مريم ع.', 'Maryam A.'), 'م', 98.5, t(lang, 'معتمد', 'Verified')),
        ('٢', t(lang, 'يوسف ح.', 'Yousef H.'), 'ي', 97.0, t(lang, 'معتمد', 'Verified')),
        ('٣', t(lang, 'سلمى م.', 'Salma M.'), 'س', 96.2, t(lang, 'معتمد', 'Verified')),
        ('٤', t(lang, 'أحمد ك.', 'Ahmed K.'), 'أ', 94.8, t(lang, 'معتمد', 'Verified')),
        ('٥', t(lang, 'أنت', 'You'), 'ع', 93.1, t(lang, 'قيد المراجعة', 'In review')),
    ]
    body = ''
    for rank, name, initial, score, state in rows:
        me = 'background:var(--gold-soft)' if name in (t(lang, 'أنت', 'You'),) else ''
        top = 'rank top' if rank in ('١', '٢', '٣') else 'rank'
        body += f'''<tr style="{me}"><td><div class="{top}">{rank}</div></td>
      <td><span class="row" style="gap:10px"><span class="avatar">{initial}</span>{name}</span></td>
      <td class="mono">{score}</td><td><span class="badge badge-ok">{state}</span></td></tr>'''
    main = panel(f'''<div class="tabs" style="margin:-6px 0 10px"><span class="on">{t(lang, 'أحسن تلاوة', 'Best recitation')}</span>
      <span>{t(lang, 'حفظ جزء تبارك', 'Juz Tabarak')}</span><span>{t(lang, 'أجمل تدبر', 'Reflection')}</span></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr>
      <th>{t(lang, 'الترتيب', 'Rank')}</th><th>{t(lang, 'المتسابق', 'Participant')}</th>
      <th>{t(lang, 'الدرجة', 'Score')}</th><th>{t(lang, 'الحالة', 'Status')}</th></tr></thead>
      <tbody>{body}</tbody></table></div>''')
    side = (panel(f'''<span class="eyebrow">{t(lang, 'مركزك', 'Your position')}</span>
      <div class="row" style="gap:14px;margin-top:10px"><div class="ring" style="--p:93%"><b>٥</b></div>
      <div><div class="panel-h">{t(lang, 'الخامس', 'Fifth place')}</div>
      <div class="meta">{t(lang, 'الدرجة ٩٣٫١ من ١٠٠', 'Score 93.1 of 100')}</div></div></div>''')
            + panel(f'''<span class="eyebrow">{t(lang, 'كيف تُحسب', 'How scoring works')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'الدرجة النهائية متوسط درجات ثلاثة محكّمين، وتُعلن بعد اعتمادها.',
        'The final score is the average of three judges, published after approval.')}</p>'''))
    return (head(lang, t(lang, 'المسابقات · النتائج', 'Competitions · leaderboard'), t(lang, 'لوحة المتصدرين', 'Leaderboard'),
                 t(lang, 'ترتيب المشاركين بدرجات معتمدة، وموضعك بينهم.',
                   'Participants ranked by approved scores, and where you stand among them.'), sample=True)
            + f'<div class="two-col"><div class="stack">{main}</div><div class="stack">{side}</div></div>')


# ---------------------------------------------------------------- settings
def s_settings(lang):
    profile = panel(f'''<span class="eyebrow">{t(lang, 'الملف الشخصي', 'Profile')}</span>
    <div class="field-row" style="margin-top:14px">
      <div class="field"><label>{t(lang, 'الاسم', 'Name')}</label><div class="input">{t(lang, 'عبد الله', 'Abdullah')}</div></div>
      <div class="field"><label>{t(lang, 'البريد', 'Email')}</label>
        <div class="input spread"><span>abdullah@example.com</span><span class="badge badge-ok">{t(lang, 'مفعّل', 'Verified')}</span></div></div></div>''')
    prefs = panel(f'''<span class="eyebrow">{t(lang, 'التفضيلات', 'Preferences')}</span>
    <div class="kv" style="margin-top:14px">
      <dt>{t(lang, 'اللغة', 'Language')}</dt><dd><span class="row" style="gap:6px"><span class="chip on">العربية</span><span class="chip">English</span></span></dd>
      <dt>{t(lang, 'المظهر', 'Theme')}</dt><dd><span class="row" style="gap:6px"><span class="chip on">{t(lang, 'فاتح', 'Light')}</span><span class="chip">{t(lang, 'داكن', 'Dark')}</span><span class="chip">{t(lang, 'تلقائي', 'Auto')}</span></span></dd>
      <dt>{t(lang, 'حجم الخط', 'Font size')}</dt><dd><span class="row" style="gap:6px"><span class="chip">أ−</span><span class="chip on">٢٦</span><span class="chip">أ+</span></span></dd>
      <dt>{t(lang, 'القارئ الافتراضي', 'Default reciter')}</dt><dd><span class="input spread" style="height:38px;max-width:260px"><span>{t(lang, 'مشاري راشد العفاسي', 'Mishary Alafasy')}</span><span class="meta">▾</span></span></dd>
      <dt>{t(lang, 'الترجمة', 'Translation')}</dt><dd><span class="chip on">{t(lang, 'مخفية افتراضيًا', 'Hidden by default')}</span></dd></div>''')
    security = panel(f'''<span class="eyebrow">{t(lang, 'الأمان', 'Security')}</span>
    <div class="list-row" style="margin-top:10px"><div style="flex:1"><div style="font-size:13.5px">{t(lang, 'كلمة المرور', 'Password')}</div>
      <div class="meta">{t(lang, 'آخر تغيير منذ ٣ أشهر', 'Last changed 3 months ago')}</div></div>
      <span class="btn btn-s btn-sm">{t(lang, 'تغيير', 'Change')}</span></div>
    <div class="list-row"><div style="flex:1"><div style="font-size:13.5px">{t(lang, 'الجلسات النشطة', 'Active sessions')}</div>
      <div class="meta">{t(lang, 'جهاز واحد · القاهرة', 'One device · Cairo')}</div></div>
      <span class="btn btn-s btn-sm">{t(lang, 'إنهاء', 'Sign out')}</span></div>''')
    danger = panel(f'''<span class="eyebrow" style="color:#8f2f18">{t(lang, 'منطقة الخطر', 'Danger zone')}</span>
    <p class="hint" style="margin-top:8px">{t(lang, 'حذف الحساب يحذف علاماتك وتظليلك ومشاركاتك في المسابقات، ولا يمكن التراجع.',
      'Deleting the account removes your bookmarks, highlights and competition entries. It cannot be undone.')}</p>
    <span class="btn btn-s btn-sm" style="margin-top:10px;border-color:#b4432a;color:#8f2f18">{t(lang, 'حذف الحساب', 'Delete account')}</span>''', 'danger')
    main = f'<div class="stack">{profile}{prefs}{security}{danger}' \
           f'<div class="spread"><span class="meta">{t(lang, "التغييرات تُحفظ تلقائيًا", "Changes save automatically")}</span>' \
           f'<span class="btn btn-p">{t(lang, "تم الحفظ", "Saved")}</span></div></div>'
    return (head(lang, t(lang, 'حسابك · الإعدادات', 'Your account · Settings'), t(lang, 'الإعدادات', 'Settings'),
                 t(lang, 'بياناتك، وتفضيلات القراءة، وأمان الحساب.', 'Your details, reading preferences, and account security.'), sample=True)
            + f'<div class="side"><div>{side_nav(lang, USER_NAV[lang], 3)}</div>{main}</div>')


# ---------------------------------------------------------------- sources
def s_sources(lang):
    rows = [
        (t(lang, 'نص القرآن', 'Quran text'), 'quran-uthmani · King Fahd Complex',
         t(lang, 'إسناد، بلا تعديل، استخدام غير تجاري', 'Attribution, no modification, non-commercial'),
         '<span class="badge badge-ok">' + t(lang, 'معتمد بشروط', 'Cleared with conditions') + '</span>'),
        (t(lang, 'الترجمة الإنجليزية', 'English translation'), 'en.sahih · Sahih International',
         t(lang, 'حقوق ناشر — لم تُؤكَّد', 'Publisher rights — unconfirmed'), bad(lang)),
        (t(lang, 'الأحاديث', 'Hadith'), t(lang, '٨ مجموعات', '8 collections'),
         t(lang, 'إسناد مطلوب — قيد التحقق', 'Attribution — in review'), warn(lang)),
        (t(lang, 'الصور', 'Images'), t(lang, '٣٠ صورة', '30 images'),
         'CC BY-SA 2.5 / 4.0', ok(lang)),
        (t(lang, 'التلاوات', 'Recitations'), t(lang, '٤ قرّاء', '4 reciters'),
         t(lang, 'بانتظار اتفاق التوزيع', 'Awaiting distribution terms'), warn(lang)),
        (t(lang, 'الخطوط', 'Typefaces'), 'Amiri · IBM Plex · Cormorant',
         'SIL OFL 1.1', ok(lang)),
    ]
    body = [(f'<b>{a}</b>', f'<span class="meta">{b}</span>', f'<span class="meta">{c}</span>', d)
            for a, b, c, d in rows]
    gate = panel(f'''<div class="spread"><div>
      <span class="eyebrow">{t(lang, 'بوابة النشر', 'Publishing gate')}</span>
      <div class="panel-h">{t(lang, 'لا يُنشر محتوى بلا صف ترخيص معتمد', 'Nothing publishes without a cleared licence row')}</div></div>
      <span class="badge badge-warn">{t(lang, 'مفعّلة', 'Enforced')}</span></div>
    <p class="muted" style="margin-top:10px;font-size:13.5px">{t(lang, 'كل عنصر محتوى مرتبط بصف ترخيص. إن لم يكن الصف معتمدًا، لا يُعرض العنصر للزوار ولا يُصدَّر في أي حزمة.',
      'Every content item is linked to a licence row. If that row is not cleared, the item is never served to visitors and never exported in any bundle.')}</p>
    <div class="card" style="margin-top:12px;padding:14px;background:var(--surface-2)">
      <div class="code">ContentLicense.status → unverified | cleared | rejected</div>
      <div class="code" style="margin-top:6px">ContentItem.publishable = licence.status === cleared</div></div>''')
    note = panel(f'''<span class="eyebrow">{t(lang, 'إفصاح', 'Disclosure')}</span>
    <p class="hint" style="margin-top:8px">{t(lang, 'هذه الصفحة متاحة للزوار كما للمستخدمين: كل مصدر يُذكر باسمه ورخصته ورابط أصله.',
      'This page is public: every source is named with its licence and a link to its original.')}</p>''')
    return (head(lang, t(lang, 'المصادر والتراخيص', 'Sources and licensing'), t(lang, 'المصادر والتراخيص', 'Sources and licences'),
                 t(lang, 'من أين جاء كل حرف وصوت وصورة في المنصة، وبأي حق يُعرض.',
                   'Where every letter, recording and image comes from, and on what right it is shown.'))
            + gate
            + '<div class="card" style="margin-top:18px">'
            + table([t(lang, 'المصدر', 'Source'), t(lang, 'الإصدار', 'Edition'),
                     t(lang, 'الترخيص', 'Licence'), t(lang, 'الحالة', 'Status')], body)
            + '</div>'
            + f'<div class="two-col"><div class="stack">{note}</div><div class="stack"></div></div>')


# ---------------------------------------------------------------- admin
def admin_page(lang, active, inner):
    return f'<div class="side" style="margin-top:22px"><div>{side_nav(lang, ADMIN_NAV[lang], active)}' \
           f'<div class="meta" style="margin-top:16px;padding:0 13px">{t(lang, "دور: مشرف", "Role: admin")}</div></div>' \
           f'<div class="stack">{inner}</div></div>'


def s_admin_overview(lang):
    kpis = [(t(lang, 'بانتظار المراجعة', 'Awaiting review'), 14), (t(lang, 'بلاغات مفتوحة', 'Open reports'), 3),
            (t(lang, 'مستخدمون', 'Users'), 1284), (t(lang, 'مسابقات نشطة', 'Active competitions'), 2)]
    kpi_html = ''.join(f'<div class="kpi"><b>{num(v, lang)}</b><span>{k}</span></div>' for k, v in kpis)
    queue = [(t(lang, 'مشاركة مسابقة', 'Competition entry'), t(lang, 'صوت · ٠٧:٢١', 'Audio · 07:21'),
              t(lang, 'قيد المراجعة', 'In review'), warn(lang)),
             (t(lang, 'إصدار تفسير', 'Commentary edition'), t(lang, 'نص · ٥ مجلدات', 'Text · 5 volumes'),
              t(lang, 'بانتظار الترخيص', 'Awaiting licence'), bad(lang)),
             (t(lang, 'صورة جديدة', 'New image'), 'CC BY-SA 4.0', t(lang, 'جاهزة', 'Ready'), ok(lang))]
    rows = [(a, f'<span class="meta">{b}</span>', f'<span class="meta">{c}</span>', d) for a, b, c, d in queue]
    audit = panel(f'''<div class="sechead" style="margin-top:0"><h3>{t(lang, 'آخر الأحداث', 'Latest events')}</h3>
      <span class="meta">{t(lang, 'السجل الكامل', 'Full log')}</span></div>
      <div class="tl-item"><span class="dot"></span><div><div style="font-size:13px">
        {t(lang, 'اعتمد مشرف ترخيص «الخطوط»', 'Admin cleared the typefaces licence')}</div>
        <div class="meta">{t(lang, 'قبل ٢٠ دقيقة', '20 min ago')}</div></div></div>
      <div class="tl-item"><span class="dot"></span><div><div style="font-size:13px">
        {t(lang, 'رُفضت مشاركة لتجاوز المدة', 'An entry was rejected for exceeding the limit')}</div>
        <div class="meta">{t(lang, 'قبل ساعة', '1 hour ago')}</div></div></div>
      <div class="tl-item"><span class="dot mut"></span><div><div style="font-size:13px">
        {t(lang, 'أُغلق بلاغ عن صورة بلا إسناد', 'A report about an unattributed image was closed')}</div>
        <div class="meta">{t(lang, 'أمس', 'yesterday')}</div></div></div>''')
    return (head(lang, t(lang, 'الإدارة', 'Administration'), t(lang, 'نظرة عامة', 'Overview'),
                 t(lang, 'ما ينتظر المراجعة، وحالة المنصة الآن.', 'What is waiting for review, and the state of the platform now.'), sample=True)
            + admin_page(lang, 0, f'<div class="kpis">{kpi_html}</div>'
                         + panel(f'''<div class="sechead" style="margin-top:0"><h3>{t(lang, 'قائمة المراجعة', 'Review queue')}</h3>
      <span class="chip">{t(lang, 'افتح القائمة', 'Open queue')}</span></div>'''
                         + table([t(lang, 'العنصر', 'Item'), t(lang, 'النوع', 'Type'),
                                  t(lang, 'الحالة', 'Status'), t(lang, 'الترخيص', 'Licence')], rows))
                         + audit))


def s_admin_content(lang):
    rows = [
        (f'<b>{t(lang, "مشاركة #١٢٨", "Entry #128")}</b>', t(lang, 'صوت', 'Audio'),
         '<span class="meta">2026-12-08</span>', warn(lang), '<span class="chip">' + t(lang, 'مراجعة', 'Review') + '</span>'),
        (f'<b>{t(lang, "تفسير ابن كثير", "Tafsir Ibn Kathir")}</b>', t(lang, 'نص', 'Text'),
         '<span class="meta">2026-12-07</span>', bad(lang), '<span class="chip">' + t(lang, 'الترخيص', 'Licence') + '</span>'),
        (f'<b>{t(lang, "صورة مسجد-٠٧", "Image mosque-07")}</b>', t(lang, 'صورة', 'Image'),
         '<span class="meta">2026-12-06</span>', ok(lang), '<span class="chip">' + t(lang, 'نشر', 'Publish') + '</span>'),
        (f'<b>{t(lang, "حديث ٤٥٦", "Hadith 456")}</b>', t(lang, 'نص', 'Text'),
         '<span class="meta">2026-12-05</span>', warn(lang), '<span class="chip">' + t(lang, 'مراجعة', 'Review') + '</span>'),
    ]
    return (head(lang, t(lang, 'الإدارة · المحتوى', 'Administration · content'), t(lang, 'مراجعة المحتوى', 'Content review'),
                 t(lang, 'كل عنصر يمر من هنا قبل أن يراه زائر: نص، صوت، صورة.', 'Every item passes through here before a visitor sees it: text, audio, image.'), sample=True)
            + admin_page(lang, 1, panel(f'''<div class="tabs" style="margin:-6px 0 10px">
      <span class="on">{t(lang, 'بانتظار المراجعة', 'Awaiting')} · ١٤</span>
      <span>{t(lang, 'معتمد', 'Cleared')}</span><span>{t(lang, 'محظور', 'Blocked')}</span></div>'''
                + table([t(lang, 'العنصر', 'Item'), t(lang, 'النوع', 'Type'), t(lang, 'أُضيف', 'Added'),
                         t(lang, 'الحالة', 'Status'), ''], rows))
                + panel(f'''<span class="eyebrow">{t(lang, 'قاعدة ثابتة', 'Hard rule')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'لا يمكن اعتماد عنصر قبل إدخال مصدره ورخصته. الزر معطّل حتى تكتمل البيانات.',
        'An item cannot be cleared before its source and licence are recorded. The button stays disabled until they are complete.')}</p>''')))


def s_admin_users(lang):
    rows = [
        (f'<span class="row" style="gap:10px"><span class="avatar">م</span>{t(lang, "مريم ع.", "Maryam A.")}</span>',
         '<span class="meta">maryam@example.com</span>', '<span class="badge badge-ok">' + t(lang, 'مفعّل', 'Verified') + '</span>',
         t(lang, 'مشرف', 'Admin'), '<span class="chip">' + t(lang, 'إدارة', 'Manage') + '</span>'),
        (f'<span class="row" style="gap:10px"><span class="avatar">ي</span>{t(lang, "يوسف ح.", "Yousef H.")}</span>',
         '<span class="meta">yousef@example.com</span>', '<span class="badge badge-ok">' + t(lang, 'مفعّل', 'Verified') + '</span>',
         t(lang, 'مستخدم', 'User'), '<span class="chip">' + t(lang, 'إدارة', 'Manage') + '</span>'),
        (f'<span class="row" style="gap:10px"><span class="avatar">س</span>{t(lang, "سلمى م.", "Salma M.")}</span>',
         '<span class="meta">salma@example.com</span>', '<span class="badge badge-warn">' + t(lang, 'غير مفعّل', 'Unverified') + '</span>',
         t(lang, 'مستخدم', 'User'), '<span class="chip">' + t(lang, 'إدارة', 'Manage') + '</span>'),
    ]
    return (head(lang, t(lang, 'الإدارة · المستخدمون', 'Administration · users'), t(lang, 'المستخدمون', 'Users'),
                 t(lang, 'الحسابات وأدوارها وحالة التفعيل.', 'Accounts, roles and verification state.'), sample=True)
            + admin_page(lang, 2, panel(f'''<div class="spread" style="margin-bottom:10px">
      <div class="rail-search" style="margin:0;min-width:260px">⌕ {t(lang, 'ابحث بالاسم أو البريد', 'Search name or email')}</div>
      <span class="chip">{t(lang, 'كل الأدوار', 'All roles')}</span></div>'''
                + table([t(lang, 'المستخدم', 'User'), t(lang, 'البريد', 'Email'), t(lang, 'الحالة', 'Status'),
                         t(lang, 'الدور', 'Role'), ''], rows))))


def s_admin_competitions(lang):
    rows = [
        (f'<b>{t(lang, "أحسن تلاوة لسورة الملك", "Best recitation of Al-Mulk")}</b>',
         '<span class="badge badge-ok">' + t(lang, 'مفتوحة', 'Open') + '</span>',
         '<span class="meta">9 Dec</span>', '48', '<span class="chip">' + t(lang, 'إدارة', 'Manage') + '</span>'),
        (f'<b>{t(lang, "حفظ جزء تبارك", "Memorise Juz Tabarak")}</b>',
         '<span class="badge badge-warn">' + t(lang, 'تُغلق غدًا', 'Closes tomorrow') + '</span>',
         '<span class="meta">8 Dec</span>', '31', '<span class="chip">' + t(lang, 'إدارة', 'Manage') + '</span>'),
        (f'<b>{t(lang, "تلاوة سورة الكهف", "Recitation of Al-Kahf")}</b>',
         '<span class="badge">' + t(lang, 'مغلقة', 'Closed') + '</span>',
         '<span class="meta">20 Nov</span>', '64', '<span class="chip">' + t(lang, 'النتائج', 'Results') + '</span>'),
    ]
    return (head(lang, t(lang, 'الإدارة · المسابقات', 'Administration · competitions'), t(lang, 'المسابقات', 'Competitions'),
                 t(lang, 'إنشاء المسابقات وضبط مواعيدها واعتماد نتائجها.', 'Create competitions, set their dates, and approve results.'), sample=True,
                 actions=f'<span class="btn btn-p btn-sm">{t(lang, "مسابقة جديدة", "New competition")}</span>')
            + admin_page(lang, 3, panel(table([t(lang, 'المسابقة', 'Competition'), t(lang, 'الحالة', 'Status'),
                                               t(lang, 'الإغلاق', 'Closes'), t(lang, 'المشاركات', 'Entries'), ''], rows))
                         + panel(f'''<span class="eyebrow">{t(lang, 'النتائج', 'Results')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'لا تُعلن النتيجة قبل اعتماد محكّمين اثنين على الأقل لكل مشاركة.',
        'No result publishes before at least two judges approve each entry.')}</p>''')))


def s_admin_recitations(lang):
    rows = [
        (f'<b>{t(lang, "مشاري راشد العفاسي", "Mishary Alafasy")}</b>', '<span class="meta">114 surahs</span>',
         '<span class="meta">API</span>', warn(lang),
         f'<span class="badge badge-danger">{t(lang, "النشر موقوف", "Publishing blocked")}</span>'),
        (f'<b>{t(lang, "عبد الباسط عبد الصمد", "Abdul Basit")}</b>', '<span class="meta">114 surahs</span>',
         '<span class="meta">API</span>', warn(lang),
         f'<span class="badge badge-danger">{t(lang, "النشر موقوف", "Publishing blocked")}</span>'),
        (f'<b>{t(lang, "تلاوات المسابقة", "Competition entries")}</b>', '<span class="meta">48</span>',
         '<span class="meta">' + t(lang, 'رفع المستخدمين', 'User uploads') + '</span>', ok(lang),
         f'<span class="badge badge-ok">{t(lang, "منشور", "Published")}</span>'),
    ]
    return (head(lang, t(lang, 'الإدارة · التلاوات', 'Administration · recitations'), t(lang, 'القرّاء والتلاوات', 'Reciters and audio'),
                 t(lang, 'مصادر الصوت وحالة ترخيص كل مصدر قبل النشر.', 'Audio sources and the licence state of each before publishing.'), sample=True,
                 actions=f'<span class="btn btn-p btn-sm">{t(lang, "قارئ جديد", "Add reciter")}</span>')
            + admin_page(lang, 4, panel(table([t(lang, 'القارئ', 'Reciter'), t(lang, 'المحتوى', 'Content'),
                                               t(lang, 'المصدر', 'Source'), t(lang, 'الترخيص', 'Licence'),
                                               t(lang, 'النشر', 'Publishing')], rows))
                         + panel(f'''<span class="eyebrow">{t(lang, 'لماذا موقوف؟', 'Why blocked?')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'التلاوات متاحة عبر واجهة عامة، والوصول العام ليس إذن توزيع. تبقى موقوفة حتى يصل اتفاق مكتوب.',
        'The audio comes from a public API, and public availability is not a distribution right. It stays blocked until written terms arrive.')}</p>''')))


def s_admin_reports(lang):
    items = [
        (t(lang, 'صورة بلا إسناد', 'Image missing attribution'), t(lang, 'ترخيص', 'Licence'),
         '<span class="badge badge-danger">' + t(lang, 'عالي', 'High') + '</span>', t(lang, 'مفتوح', 'Open')),
        (t(lang, 'مشاركة بصوت شخص آخر', 'Entry uses someone else’s voice'), t(lang, 'مسابقات', 'Competitions'),
         '<span class="badge badge-warn">' + t(lang, 'متوسط', 'Medium') + '</span>', t(lang, 'قيد الفحص', 'Reviewing')),
        (t(lang, 'خطأ مطبعي في ترجمة آية', 'Typo in a verse translation'), t(lang, 'محتوى', 'Content'),
         '<span class="badge">' + t(lang, 'منخفض', 'Low') + '</span>', t(lang, 'جديد', 'New')),
    ]
    rows = [(f'<b>{a}</b>', f'<span class="meta">{b}</span>', c,
             f'<span class="meta">{d}</span>', '<span class="chip">' + t(lang, 'فتح', 'Open') + '</span>') for a, b, c, d in items]
    return (head(lang, t(lang, 'الإدارة · البلاغات', 'Administration · reports'), t(lang, 'البلاغات', 'Reports'),
                 t(lang, 'بلاغات المستخدمين عن المحتوى، مرتبة بالخطورة.', 'User reports about content, ordered by severity.'), sample=True)
            + admin_page(lang, 5, panel(table([t(lang, 'البلاغ', 'Report'), t(lang, 'النوع', 'Type'),
                                               t(lang, 'الخطورة', 'Severity'), t(lang, 'الحالة', 'Status'), ''], rows))
                         + panel(f'''<span class="eyebrow">{t(lang, 'بلاغ ترخيص', 'Licence report')}</span>
      <p class="hint" style="margin-top:8px">{t(lang, 'بلاغ الترخيص يوقف العنصر فورًا حتى يُراجع، بغض النظر عن حالة البلاغات الأخرى.',
        'A licence report suspends the item immediately pending review, regardless of any other report.')}</p>''')))


def s_admin_audit(lang):
    events = [
        ('٢٣:٤١', t(lang, 'اعتمد مشرف ترخيص الخطوط', 'Admin cleared the typefaces licence'), 'licence.update', 'admin@'),
        ('٢٣:١٠', t(lang, 'نُشرت صورة mosque-07', 'Image mosque-07 published'), 'content.publish', 'admin@'),
        ('٢٢:٥٦', t(lang, 'رُفضت مشاركة #١٢٧ لتجاوز المدة', 'Entry #127 rejected for length'), 'entry.reject', 'judge@'),
        ('٢١:٠٤', t(lang, 'أُنشئ حساب مشرف جديد', 'New admin account created'), 'user.role', 'admin@'),
        ('٢٠:٣٢', t(lang, 'أُوقف قارئ حتى ورود الاتفاق', 'A reciter was suspended pending terms'), 'reciter.block', 'admin@'),
    ]
    rows = [(f'<span class="meta mono">{a}</span>', b, f'<span class="mono">{c}</span>', f'<span class="meta">{d}</span>')
            for a, b, c, d in events]
    return (head(lang, t(lang, 'الإدارة · سجل التدقيق', 'Administration · audit log'), t(lang, 'سجل التدقيق', 'Audit log'),
                 t(lang, 'كل تغيير على المحتوى أو الحسابات أو التراخيص، بمن فعله ومتى.',
                   'Every change to content, accounts or licences, with who did it and when.'), sample=True)
            + admin_page(lang, 6, panel(f'''<div class="spread" style="margin-bottom:10px">
      <div class="row" style="gap:6px"><span class="chip on">{t(lang, 'الكل', 'All')}</span>
      <span class="chip">{t(lang, 'المحتوى', 'Content')}</span><span class="chip">{t(lang, 'التراخيص', 'Licences')}</span>
      <span class="chip">{t(lang, 'الحسابات', 'Accounts')}</span></div>
      <span class="chip">{t(lang, 'تصدير CSV', 'Export CSV')}</span></div>'''
                + table([t(lang, 'الوقت', 'Time'), t(lang, 'الحدث', 'Event'), t(lang, 'النوع', 'Type'),
                         t(lang, 'المنفّذ', 'Actor')], rows))))


# ---------------------------------------------------------------- states
def s_states(lang):
    empty = f'''<div class="state-card">
      <div style="font-size:26px;color:var(--ink-3)">⌕</div>
      <div class="panel-h" style="margin-top:10px">{t(lang, 'لا نتائج لهذا البحث', 'No results for this search')}</div>
      <p class="hint" style="margin-top:6px">{t(lang, 'جرّب كلمة أقصر، أو ابحث في الأحاديث وحدها.', 'Try a shorter word, or search hadith only.')}</p>
      <div class="row" style="justify-content:center;gap:8px;margin-top:14px">
        <span class="btn btn-s btn-sm">{t(lang, 'مسح التصفية', 'Clear filters')}</span></div></div>'''
    loading = f'''<div class="state-card">
      <div class="stack" style="gap:10px;max-width:320px;margin:0 auto">
        <div class="skel" style="width:70%"></div><div class="skel" style="width:100%"></div>
        <div class="skel" style="width:88%"></div><div class="skel" style="width:52%"></div></div>
      <p class="hint" style="margin-top:16px">{t(lang, 'جارٍ تحميل السورة…', 'Loading the surah…')}</p></div>'''
    error = f'''<div class="state-card">
      <div style="font-size:26px;color:#8f2f18">!</div>
      <div class="panel-h" style="margin-top:10px">{t(lang, 'تعذّر تحميل المحتوى', 'The content did not load')}</div>
      <p class="hint" style="margin-top:6px">{t(lang, 'تحقق من اتصالك ثم أعد المحاولة.', 'Check your connection, then try again.')}</p>
      <div class="row" style="justify-content:center;gap:8px;margin-top:14px">
        <span class="btn btn-p btn-sm">{t(lang, 'إعادة المحاولة', 'Try again')}</span></div></div>'''
    return (head(lang, t(lang, 'الحالات', 'States'), t(lang, 'الفارغ والتحميل والخطأ', 'Empty, loading and error'),
                 t(lang, 'ثلاث حالات لكل صفحة، بنفس المكوّنات والمسافات، لا نص عام ولا زر بلا وظيفة.',
                   'Three states on every page, built from the same components and spacing. No filler copy, no button that does nothing.'))
            + f'<div class="grid-3" style="margin-top:22px">{empty}{loading}{error}</div>'
            + panel(f'''<div class="sechead" style="margin-top:0"><h3>{t(lang, 'حالة التحميل داخل جدول', 'Loading inside a table')}</h3>
      <span class="meta">{t(lang, 'هيكل بنفس أبعاد الصف', 'Skeleton matches row height')}</span></div>
      <div class="stack" style="gap:12px">
        <div class="skel" style="width:100%"></div><div class="skel" style="width:96%"></div>
        <div class="skel" style="width:99%"></div><div class="skel" style="width:64%"></div></div>'''))


# ---------------------------------------------------------------- registry
SCREENS = [
    ('tafsir', s_tafsir, 1, False, 'Tafsir and verse notes', '/quran/67?ayah=1&view=tafsir',
     'Verse context, commentary edition picker, and the licence gate that keeps unlicensed commentary off the page.'),
    ('azkar', s_azkar, -1, False, 'Azkar', '/azkar',
     'Categories, a counted set, and per-user progress.'),
    ('search', s_search, -1, False, 'Search results', '/search?q=الرحمن',
     'Real hits from the bundled Quran and hadith data, with diacritics normalised.'),
    ('auth-signin', s_signin, -1, False, 'Sign in', '/auth/sign-in', 'Email and password, with Google marked as later work.'),
    ('auth-register', s_register, -1, False, 'Create account', '/auth/register', 'Account creation with the terms the user actually accepts.'),
    ('auth-verify', s_verify, -1, False, 'Verify email', '/auth/verify', 'Six-digit code, resend timer, and why verification matters.'),
    ('auth-reset', s_reset, -1, False, 'Reset password', '/auth/reset', 'Request form plus the state after sending.'),
    ('dashboard', s_dashboard, -1, True, 'Dashboard overview', '/account',
     'Streak, weekly reading, saved items, and a resume card.'),
    ('favourites', s_favourites, -1, True, 'Favourites', '/account/favourites', 'Bookmarks, highlights and notes with the full verse.'),
    ('notifications', s_notifications, -1, True, 'Notifications', '/account/notifications',
     'Competition deadlines, replies, and content updates.'),
    ('settings', s_settings, -1, True, 'Account settings', '/account/settings',
     'Profile, reading preferences, security, and the delete-account zone.'),
    ('competitions', s_competitions, -1, False, 'Competitions list', '/competitions', 'Open and closed competitions with deadlines.'),
    ('competition-detail', s_competition_detail, -1, False, 'Competition detail', '/competitions/al-mulk',
     'Rules, prizes, timeline, and the entry state for this user.'),
    ('competition-submit', s_competition_submit, -1, True, 'Submit an entry', '/competitions/al-mulk/submit',
     'Upload, preview, and the checklist before sending.'),
    ('leaderboard', s_leaderboard, -1, False, 'Leaderboard', '/competitions/al-mulk/leaderboard',
     'Ranked scores with the user highlighted.'),
    ('sources', s_sources, -1, False, 'Sources and licences', '/sources',
     'Every source with its licence state, and the publishing gate in plain words.'),
    ('admin-overview', s_admin_overview, -1, True, 'Admin overview', '/admin', 'Review queue, counts, and the latest events.'),
    ('admin-content', s_admin_content, -1, True, 'Admin content review', '/admin/content',
     'Items awaiting review, with licence state beside each one.'),
    ('admin-users', s_admin_users, -1, True, 'Admin users', '/admin/users', 'Accounts, roles and verification.'),
    ('admin-competitions', s_admin_competitions, -1, True, 'Admin competitions', '/admin/competitions',
     'Competition management and result approval.'),
    ('admin-recitations', s_admin_recitations, -1, True, 'Admin reciters and audio', '/admin/recitations',
     'Audio sources and the publishing state of each.'),
    ('admin-reports', s_admin_reports, -1, True, 'Admin reports', '/admin/reports', 'User reports ordered by severity.'),
    ('admin-audit', s_admin_audit, -1, True, 'Admin audit log', '/admin/audit', 'Every change with its actor and time.'),
    ('states', s_states, -1, False, 'Empty, loading and error states', 'every page',
     'The three states each screen must handle, built from the same components.'),
]


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    shots = ROOT / 'docs' / 'design-set'
    shots.mkdir(parents=True, exist_ok=True)
    jobs = []
    for name, fn, active, authed, caption, route, note in SCREENS:
        for lang in ('ar', 'en'):
            for theme in ('light', 'dark'):
                body = fn(lang)
                html = B.page(lang, theme, ds_header(lang, active, authed)
                               + '<div class="wrap pad-bottom">' + body + '</div>')
                (OUT / f'{name}-{lang}-{theme}.html').write_text(html, encoding='utf-8')
                jobs.append({'src': str(OUT / f'{name}-{lang}-{theme}.html'),
                             'out': str(shots / f'{name}-{lang}-{theme}.png'),
                             'w': 1440, 'h': 900, 'dsf': 1.5, 'fullPage': True})
        jobs.append({'src': str(OUT / f'{name}-ar-light.html'),
                     'out': str(shots / f'{name}-ar-light-mobile.png'),
                     'w': 430, 'h': 900, 'dsf': 2, 'fullPage': True})
    (ROOT / 'docs' / 'design-set-jobs.json').write_text(json.dumps(jobs, indent=1), encoding='utf-8')
    manifest = [{'name': n, 'caption': c, 'route': r, 'note': k} for n, _, _, _, c, r, k in SCREENS]
    (ROOT / 'docs' / 'design-set-manifest.json').write_text(json.dumps(manifest, indent=1), encoding='utf-8')
    print(f'wrote {len(SCREENS) * 4} pages, {len(jobs)} render jobs')


if __name__ == '__main__':
    build()
