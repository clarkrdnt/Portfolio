"""Generate the QA sample only. The résumé is exported separately from Word."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

for name, file in [('Regular', 'arial'), ('Bold', 'arialbd')]:
    pdfmetrics.registerFont(TTFont(name, f'C:/Windows/Fonts/{file}.ttf'))

name = "Lurinylle Clark B. Ardiente"
width, height = A4
x = 38
w = width - 2 * x
blue, ink, gray = '#254DA0', '#101D37', '#2B3C55'
out = Path("public")


def start(suffix, title):
    global page, y
    page = canvas.Canvas(str(out / f"Clark-Ardiente-{suffix}.pdf"), pagesize=A4)
    page.setTitle(f"{name} | {title}")
    page.setAuthor(name)
    page.setFillColor(blue)
    page.rect(x, height - 28, 34, 3, fill=1, stroke=0)
    y = height - 59


def text(value, size=10.5, font="Regular", color=gray, left=x, right=False):
    length = pdfmetrics.stringWidth(value, font, size)
    if right:
        left = width - x - length
    assert left + length <= width - x + 0.1 and y > 24, (value, y)
    page.setFont(font, size)
    page.setFillColor(color)
    page.drawString(left, y, value)


def paragraph(value, size=10.5, leading=16):
    global y
    for line in simpleSplit(value, "Regular", size, w):
        text(line, size)
        y -= leading


def rule():
    page.setStrokeColor('#CED9E9')
    page.setLineWidth(0.65)
    page.line(x, y-5, width-x, y-5)


def section(value):
    global y
    y -= 18
    text(value.upper(), 10.8, "Bold", blue)
    rule()
    y -= 25


# Snapshot of the Playwright runs documented in the README.
start("QA", "Portfolio QA report")
text("Portfolio QA report", 24, "Bold", ink)
text("27 Dec 2026", 10.5, right=True)
y -= 23
text(name, 12, "Bold", blue)
text("Chrome   /   Playwright   /   Windows", 10, right=True)
y -= 27
paragraph("I tested the production build for access to project evidence, résumé downloads and contact details. I also checked keyboard navigation, touch gestures and motion preferences.")
section("Full suite   /   63 of 63 passed")
paragraph("Two new tests block requests to Render and play the SafeDegrees and SynithAI walkthroughs on the portfolio. Both videos played without contacting the demo servers.")
section("Selected checks   /   Separate rerun")
text("8 of 8 passed", 14, "Bold", ink)
text("One worker   ·   Two for the full suite", 10, right=True)
y -= 24
for number, subject, expected in [
    ("01", "Phone layout", "Both home actions fit on the first screen at all nine sizes."),
    ("02", "Mobile navigation", "Enter opens the menu. Escape returns focus to the toggle."),
    ("03", "Gallery swipe", "Swiping left advances one photo without opening the viewer."),
    ("04", "Case studies", "Returning from a case study restores reading position and focus."),
    ("05", "Clipboard blocked", "The email address is selected for manual copying."),
    ("06", "Résumé and email", "The résumé downloads and the shortcut copies the correct email."),
    ("07", "WebGL unavailable", "The page hides the unavailable viewing-angle control."),
    ("08", "Reduced motion", "The black hole starts still and can resume and pause."),
]:
    text(number, 10, "Bold", blue)
    text(subject, 10, "Bold", ink, left=x+24)
    text(expected, 10, left=x+138)
    text("Pass", 10, "Bold", "#146354", right=True)
    rule()
    y -= 25
section("Test investigation   /   SafeDegrees gallery")
text("Automated swipe missed the photo", 13, "Bold", ink)
text("Resolved and retested", 10.5, "Bold", "#146354", right=True)
y -= 21
paragraph("At 390 × 844 pixels, open the SafeDegrees section and swipe left across the center of the first photo. The second photo should appear and the zoom dialog should stay closed.")
y -= 6
paragraph("The original regression moved the photo center to 927 px. Adding the walkthrough link brought the issue back at about 870 px, below the screen. A swipe at that position missed the photo.")
y -= 6
paragraph("I shortened the summary and loading note. The photo center moved to about 795 px and swiping reached photo 2 of 8. The new tests also check the photo position on both projects.")
section("Layout defect   /   Mobile homepage")
paragraph("At 320 × 568, View projects required scrolling. I reduced the space above it so both home actions fit. Check 01 covers nine portrait and landscape sizes.")
section("Coverage limits")
paragraph("Chrome on Windows with desktop and emulated phone sizes. This run excludes physical devices, Safari, live AI responses and external apps.")
print("QA baseline", y)
page.save()
