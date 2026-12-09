"""
Assembles the SAKINAH design set PDF from the rendered screenshots.

Layout: A4 landscape. One spread per screen: the Arabic light theme full width,
then English light, Arabic dark and English dark side by side. Phone layouts
follow in a contact sheet. Text is English so the document reads as a spec;
the Arabic lives in the screenshots themselves.
"""
import json
import pathlib
import tempfile

from PIL import Image
from reportlab.lib.colors import HexColor, Color
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas

ROOT = pathlib.Path('/downloads/sakinah')
SHOTS = ROOT / 'docs' / 'design-set'
MANIFEST = json.loads((ROOT / 'docs' / 'design-set-manifest.json').read_text())
OUT = ROOT / 'docs' / 'SAKINAH-Design-Set.pdf'

W, H = landscape(A4)
BG = HexColor('#F6F1E6')
BRAND = HexColor('#0E3B31')
GOLD = HexColor('#9A7326')
GOLD_2 = HexColor('#C6A34A')
INK = HexColor('#14231E')
INK_2 = HexColor('#3C4C45')
INK_3 = HexColor('#6E7C74')
LINE = HexColor('#E3D8C1')

MARGIN = 30
TMP = pathlib.Path(tempfile.mkdtemp(prefix='ds-jpg-'))


def jpeg(path, width):
    """Downscale a PNG to a JPEG of the given pixel width and return its path."""
    out = TMP / (pathlib.Path(path).stem + f'-{width}.jpg')
    if not out.exists():
        img = Image.open(path).convert('RGB')
        ratio = width / img.width
        img = img.resize((width, max(1, round(img.height * ratio))), Image.LANCZOS)
        img.save(out, 'JPEG', quality=84, optimize=True)
    return str(out)


def fit(iw, ih, bw, bh):
    scale = min(bw / iw, bh / ih)
    return iw * scale, ih * scale


def page_bg(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, stroke=0, fill=1)


def footer(c, label):
    c.setFont('Helvetica', 7.5)
    c.setFillColor(INK_3)
    c.drawString(MARGIN, 18, 'SAKINAH · design set')
    c.drawRightString(W - MARGIN, 18, label)


def spread_primary(c, number, screen):
    page_bg(c)
    c.setFillColor(GOLD)
    c.setFont('Helvetica-Bold', 7.5)
    c.drawString(MARGIN, H - 34, f'{number:02d}  ·  SCREEN')
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 19)
    c.drawString(MARGIN, H - 58, screen['caption'])
    c.setFont('Courier', 8)
    c.setFillColor(INK_3)
    c.drawString(MARGIN, H - 71, screen['route'])
    c.setFont('Helvetica', 8)
    c.drawRightString(W - MARGIN, H - 58, 'Arabic · light theme')
    c.drawRightString(W - MARGIN, H - 71, 'full page, 1440 px wide')
    c.setFont('Helvetica', 8.5)
    c.setFillColor(INK_2)
    c.drawString(MARGIN, H - 84, screen['note'])
    c.setStrokeColor(LINE)
    c.setLineWidth(0.6)
    c.line(MARGIN, H - 92, W - MARGIN, H - 92)
    path = SHOTS / f"{screen['name']}-ar-light.png"
    iw, ih = Image.open(path).size
    top = H - 104
    dw, dh = fit(iw, ih, W - 2 * MARGIN, top - 34)
    c.drawImage(jpeg(path, 2000), MARGIN, top - dh, dw, dh, mask=None)
    footer(c, f'{number:02d} · Arabic light')


def spread_variants(c, number, screen):
    page_bg(c)
    c.setFillColor(GOLD)
    c.setFont('Helvetica-Bold', 7.5)
    c.drawString(MARGIN, H - 34, f'{number:02d}  ·  SAME SCREEN, OTHER DIRECTIONS AND THEMES')
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 13)
    c.drawString(MARGIN, H - 52, screen['caption'])
    c.setStrokeColor(LINE)
    c.setLineWidth(0.6)
    c.line(MARGIN, H - 60, W - MARGIN, H - 60)

    cols = [('en-light', 'English · light'), ('ar-dark', 'Arabic · dark'), ('en-dark', 'English · dark')]
    gap_x, gap_y = 16, 24
    cellw = (W - 2 * MARGIN - gap_x) / 2
    cellh = 206
    top = H - 78
    for i, (suffix, label) in enumerate(cols):
        row, col = divmod(i, 2)
        x = MARGIN + col * (cellw + gap_x)
        y = top - row * (cellh + gap_y)
        c.setFont('Helvetica-Bold', 7.5)
        c.setFillColor(INK_3)
        c.drawString(x, y - 10, label.upper())
        path = SHOTS / f"{screen['name']}-{suffix}.png"
        iw, ih = Image.open(path).size
        dw, dh = fit(iw, ih, cellw, cellh - 18)
        c.drawImage(jpeg(path, 1200), x, y - 18 - dh, dw, dh, mask=None)
        c.setStrokeColor(LINE)
        c.rect(x, y - 18 - dh, dw, dh, stroke=1, fill=0)

    # fourth cell: what stayed the same
    x = MARGIN + (cellw + gap_x)
    y = top - (cellh + gap_y)
    c.setFont('Helvetica-Bold', 7.5)
    c.setFillColor(INK_3)
    c.drawString(x, y - 10, 'WHAT DID NOT CHANGE')
    c.setFillColor(INK_2)
    c.setFont('Helvetica', 8.5)
    notes = [
        'One set of tokens. Dark is a variable swap, not a second design.',
        'Logical properties only, so the mirror is free and a direction',
        'bug is impossible by construction.',
        'Type, spacing and components are identical across all four.',
        'Gold stays punctuation: active state, numeral star, one hairline.',
    ]
    ty = y - 30
    for line in notes:
        c.drawString(x, ty, line)
        ty -= 13
    footer(c, f'{number:02d} · variants')


def text_page(c, title, kicker, blocks, label):
    page_bg(c)
    c.setFillColor(GOLD)
    c.setFont('Helvetica-Bold', 7.5)
    c.drawString(MARGIN, H - 40, kicker)
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 26)
    c.drawString(MARGIN, H - 70, title)
    c.setStrokeColor(GOLD_2)
    c.setLineWidth(1.4)
    c.line(MARGIN, H - 82, MARGIN + 70, H - 82)
    y = H - 106
    for kind, text in blocks:
        if kind == 'h':
            y -= 6
            c.setFillColor(GOLD)
            c.setFont('Helvetica-Bold', 8)
            c.drawString(MARGIN, y, text.upper())
            y -= 15
        elif kind == 'p':
            c.setFillColor(INK_2)
            c.setFont('Helvetica', 9.5)
            c.drawString(MARGIN, y, text)
            y -= 15
        elif kind == 'row':
            c.setFillColor(INK)
            c.setFont('Courier', 8)
            c.drawString(MARGIN, y, text[0])
            c.setFillColor(INK_3)
            c.setFont('Helvetica', 8.5)
            c.drawString(MARGIN + 200, y, text[1])
            y -= 13
    footer(c, label)


def cover(c):
    c.setFillColor(BRAND)
    c.rect(0, 0, W, H, stroke=0, fill=1)
    c.setStrokeColor(GOLD_2)
    c.setLineWidth(0.8)
    c.rect(MARGIN, MARGIN, W - 2 * MARGIN, H - 2 * MARGIN, stroke=1, fill=0)
    c.setFillColor(GOLD_2)
    c.setFont('Helvetica-Bold', 9)
    c.drawString(MARGIN + 26, H - 76, 'SAKINAH')
    c.setFillColor(HexColor('#FBF7EC'))
    c.setFont('Helvetica-Bold', 44)
    c.drawString(MARGIN + 26, H - 136, 'Design set')
    c.setFont('Helvetica', 15)
    c.setFillColor(GOLD_2)
    c.drawString(MARGIN + 26, H - 166, 'Every screen of the product, in both languages and both themes')
    c.setStrokeColor(Color(0.776, 0.639, 0.29, alpha=0.5))
    c.line(MARGIN + 26, H - 186, MARGIN + 420, H - 186)
    c.setFillColor(HexColor('#DCD6C6'))
    c.setFont('Helvetica', 10.5)
    lines = [
        '24 screens · Arabic and English · light and dark · desktop and phone',
        'Built from the same tokens, components and typefaces as the application.',
        'Arabic is the primary direction; every screen is designed right to left first.',
        'Screens marked "sample data" show content the platform does not hold yet.',
    ]
    y = H - 214
    for line in lines:
        c.drawString(MARGIN + 26, y, line)
        y -= 17
    c.setFillColor(HexColor('#86938C'))
    c.setFont('Helvetica', 9)
    c.drawString(MARGIN + 26, MARGIN + 44, 'December 2026 · prepared for review')
    c.drawString(MARGIN + 26, MARGIN + 30, 'Screenshots rendered from the live stylesheet at 1440 px and 430 px.')

    previews = ['dashboard-ar-light', 'competitions-ar-light', 'sources-ar-light']
    pw, gap = 232, 14
    x = MARGIN + 26
    y = MARGIN + 76
    for name in previews:
        path = SHOTS / f'{name}.png'
        iw, ih = Image.open(path).size
        dw, dh = fit(iw, ih, pw, 150)
        c.drawImage(jpeg(path, 700), x, y, dw, dh, mask=None)
        c.setStrokeColor(Color(0.776, 0.639, 0.29, alpha=0.35))
        c.rect(x, y, dw, dh, stroke=1, fill=0)
        x += dw + gap


def main():
    c = canvas.Canvas(str(OUT), pagesize=(W, H))
    c.setTitle('SAKINAH design set')
    cover(c)
    c.showPage()

    text_page(c, 'How to read this set', 'Legend', [
        ('p', 'Each screen gets two pages: the Arabic light theme at full width, then English light,'),
        ('p', 'Arabic dark and English dark side by side. Phone layouts follow at the end.'),
        ('h', 'Marks on the screens'),
        ('row', ('Sample data', 'Content the platform does not hold yet: competitions, users, admin tables.')),
        ('row', ('Licence gate', 'Text and audio that stay hidden until a licence row is cleared.')),
        ('row', ('Soon', 'A control that exists in the design but is not built yet, such as Google sign-in.')),
        ('h', 'What is real in these screens'),
        ('row', ('Quran text', 'The bundled Uthmanic text, verse by verse, with the Sahih translation.')),
        ('row', ('Hadith', 'The bundled collections, with real numbers and Arabic text.')),
        ('row', ('Search results', 'Computed from that data, with diacritics normalised.')),
        ('row', ('Everything else', 'Layout, components and states, drawn against the same tokens.')),
    ], 'legend')
    c.showPage()

    routes = [(s['route'], s['caption']) for s in MANIFEST]
    text_page(c, 'Screens in this set', 'Index', [('row', r) for r in routes[:14]], 'index 1')
    c.showPage()
    text_page(c, 'Screens in this set', 'Index', [('row', r) for r in routes[14:]], 'index 2')
    c.showPage()

    text_page(c, 'Built, and designed only', 'Status', [
        ('p', 'Honest state at the time of this document. Nothing here is claimed as working unless it runs.'),
        ('h', 'Built and tested in the application'),
        ('row', ('/', 'Home, with continue-reading and verse of the day')),
        ('row', ('/quran', 'Surah index with search and Meccan/Medinan filter')),
        ('row', ('/quran/:surah', 'Reader: font size, translation, per-verse play, bookmarks, highlights')),
        ('row', ('/listen', 'Four reciters, 114 surahs, real playback')),
        ('row', ('/hadith', 'Library and collection pages, search across Arabic and English')),
        ('row', ('/gallery', '30 images with credit, licence, source and download')),
        ('h', 'Designed in this set, not built yet'),
        ('row', ('auth', 'Sign in, register, verify, reset: no server side yet')),
        ('row', ('account', 'Dashboard, favourites, notifications, settings')),
        ('row', ('competitions', 'List, detail, submission, leaderboard')),
        ('row', ('admin', 'Seven admin screens, read-only in the design')),
        ('row', ('/sources', 'Licensing page, written but not wired to the database')),
        ('h', 'Waiting on the licence decisions'),
        ('p', 'The publishing gate is designed into every content screen and will be enforced in the schema.'),
        ('p', 'Until a licence row is cleared, that content is not served: no exception in the code path.'),
    ], 'status')
    c.showPage()

    for i, screen in enumerate(MANIFEST, start=1):
        spread_primary(c, i, screen)
        c.showPage()
        spread_variants(c, i, screen)
        c.showPage()

    phones = [s['name'] for s in MANIFEST]
    per_page, cols = 6, 3
    for start in range(0, len(phones), per_page):
        batch = phones[start:start + per_page]
        page_bg(c)
        c.setFillColor(GOLD)
        c.setFont('Helvetica-Bold', 7.5)
        c.drawString(MARGIN, H - 34, 'PHONE LAYOUTS')
        c.setFillColor(INK)
        c.setFont('Helvetica-Bold', 15)
        c.drawString(MARGIN, H - 54, 'The same screens at 430 px')
        c.setStrokeColor(LINE)
        c.line(MARGIN, H - 62, W - MARGIN, H - 62)
        gap = 16
        colw = (W - 2 * MARGIN - gap * (cols - 1)) / cols
        for idx, name in enumerate(batch):
            row, col = divmod(idx, cols)
            x = MARGIN + col * (colw + gap)
            top = H - 74 - row * 232
            path = SHOTS / f'{name}-ar-light-mobile.png'
            iw, ih = Image.open(path).size
            dw, dh = fit(iw, ih, colw - 8, 190)
            c.drawImage(jpeg(path, 460), x, top - dh, dw, dh, mask=None)
            c.setStrokeColor(LINE)
            c.rect(x, top - dh, dw, dh, stroke=1, fill=0)
            c.setFillColor(INK_3)
            c.setFont('Helvetica', 7)
            c.drawString(x, top - dh - 11, name)
        footer(c, 'phone layouts')
        c.showPage()

    c.save()
    size = OUT.stat().st_size / 1e6
    print(f'wrote {OUT} · {size:.1f} MB · {c.getPageNumber()} pages')


if __name__ == '__main__':
    main()
