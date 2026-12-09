"""
Builds the SAKINAH design direction sheet (docs/design-direction.html).

Static design artifact only: no application code. It reads real Quran text from
the bundled dataset so the specimens are typographically honest, then inlines
everything into one HTML file that is printed to PDF and screenshotted.
"""
import json
import pathlib

ROOT = pathlib.Path('/downloads/sakinah')
DOCS = ROOT / 'docs'


def ayah(surah, number):
    data = json.loads((ROOT / 'public/data/quran/surahs' / f'{surah:03d}.json').read_text())
    for a in data['ayahs']:
        if a['numberInSurah'] == number:
            return a
    raise SystemExit(f'missing {surah}:{number}')


def star(n, size=34, active=False):
    color = '#9a7326' if active else '#8a938d'
    return f'''<span class="star" style="width:{size}px;height:{size}px;color:{color}">
<svg viewBox="0 0 44 44"><g fill="none" stroke="currentColor" stroke-width="1.1"><rect x="8.5" y="8.5" width="27" height="27" rx="2"/><rect x="8.5" y="8.5" width="27" height="27" rx="2" transform="rotate(45 22 22)"/></g></svg>
<span style="font-size:{max(9, round(size*0.3))}px">{n}</span></span>'''


hero = ayah(13, 28)
fatiha = [ayah(1, n) for n in (1, 2, 3)]
ease = ayah(94, 5)

hero_arabic = hero['text']
hero_en = hero['translation']

fatiha_html = ''.join(
    f'<p class="q q-read">{a["text"]} {star(a["numberInSurah"], 22)}</p>' for a in fatiha
)

HTML = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>SAKINAH design direction</title>
<style>
@font-face {{ font-family:'Amiri Quran'; src:url('../public/fonts/amiri-quran-400-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Amiri'; src:url('../public/fonts/amiri-400-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Amiri'; font-weight:700; src:url('../public/fonts/amiri-700-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Plex'; src:url('../public/fonts/ibm-plex-sans-arabic-400-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Plex'; font-weight:500; src:url('../public/fonts/ibm-plex-sans-arabic-500-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Plex'; font-weight:600; src:url('../public/fonts/ibm-plex-sans-arabic-600-arabic.woff2') format('woff2'); font-display:swap; }}
@font-face {{ font-family:'Plex'; src:url('../public/fonts/ibm-plex-sans-arabic-400-latin.woff2') format('woff2'); unicode-range:U+0000-00FF; font-display:swap; }}
@font-face {{ font-family:'Plex'; font-weight:600; src:url('../public/fonts/ibm-plex-sans-arabic-600-latin.woff2') format('woff2'); unicode-range:U+0000-00FF; font-display:swap; }}
@font-face {{ font-family:'Cormorant'; font-weight:600; src:url('../public/fonts/cormorant-garamond-600-latin.woff2') format('woff2'); font-display:swap; }}

:root {{
  --bg:#f6f1e6; --bg-soft:#efe8d9; --surface:#fffcf5; --surface-2:#f2ebdc;
  --line:#e3d8c1; --line-strong:#cdbe9f;
  --ink:#14231e; --ink-2:#3c4c45; --ink-3:#6e7c74;
  --brand:#0e3b31; --brand-2:#17564a; --brand-ink:#fbf7ec;
  --gold:#9a7326; --gold-2:#c6a34a; --gold-soft:#f0e5cb;
  --dbg:#07100e; --dsurface:#0d1a17; --dsurface-2:#12221e; --dline:#1e302b;
  --dink:#f0eadc; --dink-2:#bcb9ac; --dink-3:#86938c; --dbrand:#1b5e4f; --dgold:#d8b877; --dgold-soft:#172722;
}}
* {{ box-sizing:border-box; }}
p, td, th, li, .btn, .chip2, .q, .note, .sub {{ unicode-bidi: plaintext; }}
body {{ margin:0; background:#fff; color:var(--ink); font-family:'Plex',Arial,sans-serif; font-size:10pt; line-height:1.6; }}
.page {{ padding:16mm 15mm; page-break-after:always; }}
.page:last-child {{ page-break-after:auto; }}
h1 {{ font-size:30pt; margin:0; color:var(--brand); letter-spacing:.01em; }}
h2 {{ font-size:14pt; color:var(--brand); margin:0 0 4mm; padding-bottom:2mm; border-bottom:.8pt solid var(--gold-2); }}
h3 {{ font-size:9pt; text-transform:uppercase; letter-spacing:.16em; color:var(--gold); margin:5.5mm 0 2.5mm; }}
p {{ margin:0 0 3mm; color:var(--ink-2); }}
.kicker {{ font-size:7.5pt; letter-spacing:.24em; text-transform:uppercase; color:var(--gold); font-weight:600; }}
.sub {{ font-size:13pt; color:var(--ink-2); margin:2mm 0 0; }}
.rule {{ height:2pt; width:40mm; background:var(--gold-2); margin:6mm 0; }}
.cols {{ display:flex; gap:6mm; }}
.col {{ flex:1; }}
.card {{ border:.6pt solid var(--line); border-radius:4mm; background:var(--surface); padding:5mm; }}
.swatches {{ display:grid; grid-template-columns:repeat(4,1fr); gap:3mm; }}
.sw {{ border-radius:2.5mm; overflow:hidden; border:.5pt solid var(--line); }}
.sw .chip {{ height:16mm; }}
.sw .meta {{ padding:2mm 2.5mm; font-size:7pt; background:#fff; }}
.sw .meta b {{ display:block; font-size:7.4pt; color:var(--ink); }}
.sw .meta span {{ color:var(--ink-3); font-variant-numeric:tabular-nums; }}
.dark {{ background:var(--dbg); border-radius:3mm; padding:5mm; border:.5pt solid var(--dline); }}
.dark h3 {{ color:var(--dgold); }}
.dark .sw {{ border-color:var(--dline); }}
.dark .sw .meta {{ background:var(--dsurface); }}
.dark .sw .meta b {{ color:var(--dink); }}
.dark .sw .meta span {{ color:var(--dink-3); }}
.dark h2 {{ color:var(--dink); border-color:var(--dgold); }}
.dark p {{ color:var(--dink-2); }}
.q {{ font-family:'Amiri Quran',serif; line-height:2.3; color:var(--ink); }}
.q-hero {{ font-size:27pt; text-align:center; margin:4mm 0 3mm; }}
.q-read {{ font-size:13.5pt; margin:0 0 1.6mm; }}
.star {{ position:relative; display:inline-grid; place-items:center; vertical-align:middle; }}
.star svg {{ position:absolute; inset:0; width:100%; height:100%; }}
.star span {{ position:relative; font-family:'Plex'; color:inherit; }}
.arabic-ui {{ font-family:'Plex'; direction:rtl; }}
.en-display {{ font-family:'Cormorant',serif; font-size:26pt; color:var(--brand); line-height:1.1; }}
.muted {{ color:var(--ink-3); font-size:8pt; }}
table {{ width:100%; border-collapse:collapse; font-size:8pt; margin:2mm 0 3mm; }}
th {{ text-align:left !important; color:var(--ink-3); font-weight:600; text-transform:uppercase; letter-spacing:.1em; font-size:6.8pt; border-bottom:.5pt solid var(--line); padding:1.6mm 2mm; }}
td {{ text-align:left !important; padding:1.3mm 2mm; border-bottom:.4pt solid var(--line); color:var(--ink-2); vertical-align:middle; }}
.btn {{ display:inline-flex; align-items:center; gap:2mm; height:9mm; padding:0 5mm; border-radius:99px; font-size:8.4pt; font-weight:500; }}
.btn-primary {{ background:var(--brand); color:var(--brand-ink); box-shadow:0 1mm 2mm rgba(20,35,30,.18); }}
.btn-secondary {{ background:var(--surface); color:var(--ink); border:.6pt solid var(--line-strong); }}
.btn-ghost {{ color:var(--ink-2); }}
.btn-gold {{ background:var(--gold); color:var(--brand-ink); }}
.chipset {{ display:flex; gap:2mm; flex-wrap:wrap; }}
.chip2 {{ border:.5pt solid var(--line); border-radius:99px; padding:1.2mm 3mm; font-size:7.6pt; color:var(--ink-2); background:var(--surface); }}
.chip2.on {{ border-color:var(--gold-2); background:var(--gold-soft); color:var(--gold); }}
.ayah {{ direction:rtl; display:flex; gap:3mm; padding:4mm; border-radius:3mm; border:.6pt solid var(--gold-2); background:var(--gold-soft); align-items:flex-start; }}
.ayah .body {{ flex:1; }}
.ayah .acts {{ display:flex; gap:1.5mm; margin-top:2mm; }}
.act {{ width:6.5mm; height:6.5mm; border-radius:99px; border:.5pt solid var(--line-strong); display:grid; place-items:center; font-size:6pt; color:var(--ink-3); background:var(--surface); }}
.player {{ direction:rtl; border:.6pt solid var(--line-strong); border-radius:3.5mm; background:var(--surface); padding:3.5mm 4mm; display:flex; align-items:center; gap:4mm; box-shadow:0 2mm 6mm rgba(20,35,30,.12); }}
.play {{ width:9mm; height:9mm; border-radius:99px; background:var(--brand); color:var(--brand-ink); display:grid; place-items:center; font-size:7pt; }}
.bar {{ height:1.2mm; border-radius:99px; background:var(--surface-2); position:relative; flex:1; }}
.bar i {{ position:absolute; inset-inline-start:0; top:0; bottom:0; width:38%; border-radius:99px; background:var(--gold-2); }}
.surah {{ direction:rtl; border:.6pt solid var(--line); border-radius:3mm; background:var(--surface); padding:3mm 3.5mm; display:flex; align-items:center; gap:3mm; }}
.grid2 {{ display:grid; grid-template-columns:1fr 1fr; gap:4mm; }}
.note {{ font-size:8pt; color:var(--ink-3); }}
.pattern {{ background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='54' height='54'%3E%3Cg fill='none' stroke='%23c6a34a' stroke-width='.8'%3E%3Crect x='13' y='13' width='28' height='28'/%3E%3Crect x='13' y='13' width='28' height='28' transform='rotate(45 27 27)'/%3E%3C/g%3E%3C/svg%3E"); }}
@page {{ size:A4; margin:0; }}
</style>
</head>
<body>

<!-- 1. Concept -->
<section class="page">
  <p class="kicker">SAKINAH · design direction</p>
  <h1 style="font-size:40pt;margin-top:3mm">Sakinah</h1>
  <p class="sub">A manuscript, not a mosque decoration</p>
  <div class="rule"></div>
  <p style="max-width:150mm">The interface borrows its discipline from a printed mushaf: warm paper, deep ink, a single gold accent, thin rules instead of heavy boxes, and type that is allowed to breathe. Decoration is limited to two devices, an eight-point star used as a numeral marker and a fine geometric field at very low opacity. Everything else is typography and space.</p>
  <p style="max-width:150mm">Arabic is the primary direction. Layouts are designed right-to-left first and mirrored for English, never the reverse. Quranic text gets its own typeface, its own line height and its own quiet, while interface text stays plain and legible.</p>

  <div class="card" style="margin-top:8mm;text-align:center;position:relative;overflow:hidden">
    <div class="pattern" style="position:absolute;inset:0;opacity:.07"></div>
    <div style="position:relative">
      <p class="muted" style="margin:0 0 3mm">Quran text · Amiri Quran · 27pt</p>
      <p class="q q-hero">{hero_arabic}</p>
      <p style="font-size:8.4pt;color:var(--ink-3);margin:0">{hero_en}</p>
      <p class="muted" style="margin-top:3mm">Ar-Ra'd 13:28</p>
    </div>
  </div>

  <h3>Five principles</h3>
  <table>
    <tr><td style="width:38mm"><b>Arabic first</b></td><td>RTL is the default layout, LTR is the mirror. Logical CSS properties only, so a direction bug is impossible by construction.</td></tr>
    <tr><td><b>Type carries the design</b></td><td>No gradients on scripture, no shadows on text, no letter-spacing on Arabic joins. Size, leading and colour do the work.</td></tr>
    <tr><td><b>Gold is punctuation</b></td><td>One accent, used for the active state, the numeral marker and a hairline. If everything is gold, nothing is.</td></tr>
    <tr><td><b>Quiet motion</b></td><td>150 to 250 ms, ease-out, nothing that moves while the user reads. Reduced motion respected.</td></tr>
    <tr><td><b>Legible before pretty</b></td><td>Both themes meet AA contrast for body text, and the reader honours the user's font size choice up to 54 px.</td></tr>
  </table>
</section>

<!-- 2. Colour -->
<section class="page">
  <h2>Colour</h2>
  <p>Two themes from one set of semantic names. Components never reference a hex value, only a role, which is what makes the dark theme a variable swap rather than a second design.</p>

  <h3>Light · parchment</h3>
  <div class="swatches">
    <div class="sw"><div class="chip" style="background:#f6f1e6"></div><div class="meta"><b>bg</b><span>#F6F1E6</span></div></div>
    <div class="sw"><div class="chip" style="background:#fffcf5"></div><div class="meta"><b>surface</b><span>#FFFCF5</span></div></div>
    <div class="sw"><div class="chip" style="background:#f2ebdc"></div><div class="meta"><b>surface-2</b><span>#F2EBDC</span></div></div>
    <div class="sw"><div class="chip" style="background:#e3d8c1"></div><div class="meta"><b>line</b><span>#E3D8C1</span></div></div>
    <div class="sw"><div class="chip" style="background:#14231e"></div><div class="meta"><b>ink</b><span>#14231E</span></div></div>
    <div class="sw"><div class="chip" style="background:#3c4c45"></div><div class="meta"><b>ink-2</b><span>#3C4C45</span></div></div>
    <div class="sw"><div class="chip" style="background:#0e3b31"></div><div class="meta"><b>brand</b><span>#0E3B31</span></div></div>
    <div class="sw"><div class="chip" style="background:#9a7326"></div><div class="meta"><b>gold</b><span>#9A7326</span></div></div>
  </div>

  <div class="dark" style="margin-top:7mm">
    <h2 style="border:0;padding:0;margin-bottom:2mm;font-size:11pt">Dark · night</h2>
    <p style="margin-bottom:4mm">Deep green-black rather than grey, so the gold accent stays warm and the Quran text keeps its contrast.</p>
    <div class="swatches">
      <div class="sw"><div class="chip" style="background:#07100e"></div><div class="meta"><b>bg</b><span>#07100E</span></div></div>
      <div class="sw"><div class="chip" style="background:#0d1a17"></div><div class="meta"><b>surface</b><span>#0D1A17</span></div></div>
      <div class="sw"><div class="chip" style="background:#12221e"></div><div class="meta"><b>surface-2</b><span>#12221E</span></div></div>
      <div class="sw"><div class="chip" style="background:#1e302b"></div><div class="meta"><b>line</b><span>#1E302B</span></div></div>
      <div class="sw"><div class="chip" style="background:#f0eadc"></div><div class="meta"><b>ink</b><span>#F0EADC</span></div></div>
      <div class="sw"><div class="chip" style="background:#bcb9ac"></div><div class="meta"><b>ink-2</b><span>#BCB9AC</span></div></div>
      <div class="sw"><div class="chip" style="background:#1b5e4f"></div><div class="meta"><b>brand</b><span>#1B5E4F</span></div></div>
      <div class="sw"><div class="chip" style="background:#d8b877"></div><div class="meta"><b>gold</b><span>#D8B877</span></div></div>
    </div>
  </div>

  <h3>Rules of use</h3>
  <table>
    <tr><td style="width:34mm"><b>Gold</b></td><td>Active navigation, the numeral star, one hairline per card, focus rings. Never a background for large areas.</td></tr>
    <tr><td><b>Brand emerald</b></td><td>Primary buttons, the closing band, the player's play control. It is the only filled surface colour.</td></tr>
    <tr><td><b>Lines over shadows</b></td><td>Structure comes from 0.6 to 1 pt borders. Two shadows exist in total: a card lift and the floating player.</td></tr>
    <tr><td><b>Contrast</b></td><td>Body text at least 7:1, secondary text at least 4.5:1, in both themes. Gold text only on surfaces where it passes.</td></tr>
  </table>
</section>

<!-- 3. Typography -->
<section class="page">
  <h2>Typography</h2>
  <p>Three roles, three faces. All self-hosted and subset, so the first paint never waits on a font network request.</p>

  <div class="grid2">
    <div class="card">
      <p class="muted" style="margin:0 0 2mm">Quran text · Amiri Quran</p>
      <p class="q" style="font-size:19pt;margin:0">{ease['text']}</p>
      <p class="note" style="margin-top:2mm">Line height 2.35. Never letter-spaced. Tashkeel needs the room.</p>
    </div>
    <div class="card">
      <p class="muted" style="margin:0 0 2mm">Arabic interface · IBM Plex Sans Arabic</p>
      <p class="arabic-ui" style="font-size:14pt;margin:0 0 1mm">القرآن الكريم</p>
      <p class="arabic-ui" style="font-size:9pt;color:var(--ink-2);margin:0 0 2mm">اقرأ، استمع، وتدبّر. تلاوة كاملة لكل سورة من سور القرآن الكريم.</p>
      <p class="note">Interface text runs at 1.75 line height. Arabic never receives tracking.</p>
    </div>
  </div>

  <h3>Reading specimen · the reader at 24 pt</h3>
  <div class="card" style="background:var(--surface)">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3mm">
      <span class="muted">سورة الفاتحة · مكية · ٧ آيات</span>
      <span class="chipset"><span class="chip2 on">أ</span><span class="chip2">الترجمة</span><span class="chip2">تشغيل السورة</span></span>
    </div>
    <p class="q" style="font-size:14pt;text-align:center;color:var(--gold);margin:1mm 0 3mm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
    {fatiha_html}
  </div>

  <p style="margin:4mm 0 0"><span class="muted">Latin display · Cormorant Garamond</span> &nbsp; <span class="en-display" style="font-size:20pt">Tranquility in recitation</span></p>

  <h3>Scale</h3>
  <table>
    <tr><th>Token</th><th>Size</th><th>Use</th><th>Specimen</th></tr>
    <tr><td>hero</td><td>3.6 to 7.5 rem</td><td>Home wordmark</td><td><span style="font-family:'Amiri';font-size:15pt">سَكِينَة</span></td></tr>
    <tr><td>display</td><td>2.1 to 3.25 rem</td><td>Page and section titles</td><td><span style="font-family:'Amiri';font-size:11pt">القرآن الكريم</span></td></tr>
    <tr><td>title</td><td>1.45 to 1.9 rem</td><td>Card headings</td><td><span style="font-family:'Amiri';font-size:9pt">متابعة القراءة</span></td></tr>
    <tr><td>body</td><td>1 rem / 1.75</td><td>Interface text</td><td><span style="font-size:8.4pt">Interface text at body size</span></td></tr>
    <tr><td>meta</td><td>0.78 rem</td><td>Counts, captions</td><td><span style="font-size:7.4pt;color:var(--ink-3)">١١٤ سورة · ٦٢٣٦ آية</span></td></tr>
    <tr><td>eyebrow</td><td>0.75 rem, 0.18 em</td><td>Section labels</td><td><span style="font-size:6.6pt;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)">EXPLORE</span></td></tr>
  </table>
</section>

<!-- 4. Components -->
<section class="page">
  <h2>Components</h2>
  <p>The primitives every screen is built from. Each one exists in both themes, both directions, and with a focus, hover, active and disabled state.</p>

  <h3>Buttons</h3>
  <div style="display:flex;gap:3mm;align-items:center;flex-wrap:wrap">
    <span class="btn btn-primary">ابدأ القراءة</span>
    <span class="btn btn-secondary">استمع الآن</span>
    <span class="btn btn-ghost">تسجيل الدخول</span>
    <span class="btn btn-gold">افتح المصحف</span>
    <span class="btn btn-primary" style="opacity:.45">معطّل</span>
  </div>

  <h3>Chips and filters</h3>
  <div class="chipset">
    <span class="chip2 on">كل السور</span><span class="chip2">مكية</span><span class="chip2">مدنية</span>
    <span class="chip2">قريبًا</span><span class="chip2">مرتل</span>
  </div>

  <h3>Numeral marker · the eight-point star</h3>
  <div style="display:flex;gap:5mm;align-items:center">
    {star(1, 30)} {star(18, 34, True)} {star(114, 40)} {star(286, 44)}
    <span class="note">Used for surah numbers in the index, verse numbers in the reader, and nothing else.</span>
  </div>

  <h3>Verse block, resting and active</h3>
  <div style="display:grid;gap:3mm">
    <div class="ayah" style="border-color:var(--line);background:var(--surface)">
      <div style="color:var(--ink-3)">{star(5, 28)}</div>
      <div class="body">
        <p class="q" style="font-size:13pt;margin:0">{ease['text']}</p>
        <p class="note" style="margin:1.5mm 0 0">Translation appears here when the reader turns it on.</p>
        <div class="acts"><span class="act">▶</span><span class="act">⌑</span><span class="act">⧉</span><span class="note" style="align-self:center">٢:٥ · صفحة ٥٩٦</span></div>
      </div>
    </div>
    <div class="ayah">
      <div>{star(6, 28, True)}</div>
      <div class="body">
        <p class="q" style="font-size:13pt;margin:0">{ease['text']}</p>
        <p class="note" style="margin:1.5mm 0 0;color:var(--gold)">الآية قيد التلاوة</p>
        <div class="acts"><span class="act">❚❚</span><span class="act">⌑</span><span class="act">⧉</span></div>
      </div>
    </div>
  </div>

  <h3>Surah row and player bar</h3>
  <div class="surah" style="margin-bottom:3mm">
    {star(2, 30)}
    <div style="flex:1">
      <div style="font-family:'Amiri';font-size:11pt">البَقَرَة</div>
      <div class="note">٢٨٦ آية · مدنية</div>
    </div>
    <span class="chip2">الجزء ١</span>
  </div>
  <div class="player">
    <span class="play">▶</span>
    <div style="min-width:42mm">
      <div style="font-size:8.4pt;font-weight:500">سورة البقرة</div>
      <div class="note">مشاري راشد العفاسي</div>
    </div>
    <span class="note">٠:٤٢</span>
    <span class="bar"><i></i></span>
    <span class="note">١٢:٣٧</span>
    <span class="chip2">السورة كاملة</span>
    <span class="act">✕</span>
  </div>
</section>

<!-- 5. In context -->
<section class="page">
  <h2>In context</h2>
  <p>A home page and a reader, sketched in the same tokens. These are layout studies for the design system phase, not final screens.</p>

  <div class="card" style="padding:0;overflow:hidden;margin-bottom:5mm">
    <div style="background:var(--bg);padding:3mm 5mm;border-bottom:.6pt solid var(--line);display:flex;align-items:center;gap:4mm">
      <span style="font-family:'Amiri';font-size:12pt;color:var(--brand)">سَكِينَة</span>
      <span class="note" style="margin-inline-start:auto">الرئيسية · القرآن · التلاوات · الأحاديث · الصور</span>
      <span class="chip2">ع / EN</span>
    </div>
    <div style="background:var(--bg);padding:10mm 6mm;text-align:center;position:relative;overflow:hidden">
      <div class="pattern" style="position:absolute;inset:0;opacity:.06"></div>
      <div style="position:relative">
        <span class="chip2" style="border-color:var(--gold-2);color:var(--gold)">منصة قرآنية متكاملة</span>
        <p style="font-family:'Amiri';font-size:34pt;color:var(--ink);margin:4mm 0 1mm">سَكِينَة</p>
        <p style="font-family:'Amiri';font-size:12pt;color:var(--gold);margin:0 0 3mm">طمأنينةٌ في تلاوةٍ وتدبُّر</p>
        <p style="max-width:110mm;margin:0 auto 5mm;font-size:8.6pt;color:var(--ink-2)">القرآن الكريم كاملًا بين يديك: اقرأه بالرسم العثماني، واستمع إلى تلاوات نخبة من القرّاء سورةً سورة.</p>
        <span class="btn btn-primary">ابدأ القراءة</span> &nbsp; <span class="btn btn-secondary">استمع الآن</span>
      </div>
    </div>
  </div>

  <div class="card" style="padding:0;overflow:hidden">
    <div style="display:flex">
      <div style="width:42mm;border-inline-end:.6pt solid var(--line);padding:3mm;background:var(--surface)">
        <div class="note" style="border:.5pt solid var(--line);border-radius:99px;padding:1mm 2.5mm;margin-bottom:3mm">بحث…</div>
        <div style="display:grid;gap:1.6mm">
          <div style="display:flex;align-items:center;gap:2mm">{star(1, 20)}<span class="note">الفاتحة</span></div>
          <div style="display:flex;align-items:center;gap:2mm;background:var(--gold-soft);border-radius:2mm;padding:1mm">{star(2, 20, True)}<span class="note" style="color:var(--gold)">البقرة</span></div>
          <div style="display:flex;align-items:center;gap:2mm">{star(3, 20)}<span class="note">آل عمران</span></div>
          <div style="display:flex;align-items:center;gap:2mm">{star(4, 20)}<span class="note">النساء</span></div>
        </div>
      </div>
      <div style="flex:1;padding:4mm 5mm">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:.5pt solid var(--line);padding-bottom:2mm;margin-bottom:3mm">
          <span class="note">البقرة · مدنية · ٢٨٦ آية</span>
          <span class="chipset"><span class="chip2">أ−</span><span class="chip2">أ+</span><span class="chip2 on">تشغيل السورة</span></span>
        </div>
        <p class="q" style="font-size:13pt;margin:0 0 3mm">الٓمٓ {star(1, 20)}</p>
        <p class="q" style="font-size:13pt;margin:0 0 3mm">ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ {star(2, 20)}</p>
        <p class="q" style="font-size:13pt;margin:0">ٱلَّذِينَ يُؤْمِنُونَ بِٱلْغَيْبِ وَيُقِيمُونَ ٱلصَّلَوٰةَ {star(3, 20)}</p>
      </div>
    </div>
  </div>

  <h3>What Phase 1 would deliver</h3>
  <p class="note">Tokens, both themes, both directions, the component library in code, and these two screens built for real: home and reader. Reviewed as screenshots on phone, tablet and desktop before any other feature is started.</p>
</section>

</body>
</html>
'''

(DOCS / 'design-direction.html').write_text(HTML, encoding='utf-8')
print('wrote design-direction.html', len(HTML), 'bytes')
