"""Run from the repository root with Python, ReportLab and Arial (Windows)."""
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


def text(value, size=10.5, font="Regular", color=gray, left=x, right=False, link=None):
    length = pdfmetrics.stringWidth(value, font, size)
    if right:
        left = width - x - length
    assert left + length <= width - x + 0.1 and y > 24, (value, y)
    page.setFont(font, size)
    page.setFillColor(color)
    page.drawString(left, y, value)
    if link:
        page.linkURL(link, (left, y-2, left+length, y+size), relative=0)


def paragraph(value, size=10.5, leading=16, bullet=False):
    global y
    pad = 12 if bullet else 0
    if bullet:
        text("•", size, "Bold", blue)
    for line in simpleSplit(value, "Regular", size, w-pad):
        text(line, size, left=x+pad)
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


def project(title, tech, repo):
    global y
    text(title, 11.5, "Bold", blue, link="https://github.com/"+repo)
    text(tech, 10, right=True)
    y -= 16


start("Resume", "OJT résumé")
text(name, 24, "Bold", ink)
text("clarkrdnt.github.io/Portfolio", 10.5, "Bold", blue, right=True,
     link="https://clarkrdnt.github.io/Portfolio/#home")
y -= 23
text("Software development and QA  /  OJT applicant", 12, "Bold", blue)
text("Cebu, Philippines", right=True)
y -= 21
for pos, label, url in [
    (x, "krvlc.rdnt@gmail.com", "mailto:krvlc.rdnt@gmail.com"),
    (170, "(+63) 949-350-9967", "tel:+639493509967"),
    (289, "github.com/clarkrdnt", "https://github.com/clarkrdnt"),
    (410, "linkedin.com/in/clarkrdnt", "https://www.linkedin.com/in/clarkrdnt/"),
]:
    text(label, 10, color=blue, left=pos, link=url)
y -= 23
paragraph("BSIT student seeking an OJT placement in software development or quality assurance. I build web and mobile apps, connect sensors to software, and test how features work together.")
section("Education")
text("BS in Information Technology", 11, "Bold", ink)
text("Expected graduation · AY 2026–2027", 10, right=True)
y -= 16
paragraph("University of Cebu Lapu-Lapu and Mandaue (UCLM)   ·   Dean’s List, third year")
section("Project experience")
project("AeroDrop  /  Flutter development and QA", "Flutter, Dart, Supabase, PostgreSQL", "Rzenz/AeroDrop")
paragraph("Developed account features with the team building a campus ordering and drone delivery app.", bullet=True)
paragraph("Contributed to a team suite of 142 unit and 34 integration test cases across mobile and web. Participated in alpha and user acceptance testing.", bullet=True)
y -= 13
project("SafeDegrees  /  Firmware and mobile development", "ESP32, DS18B20, Flutter, Bluetooth", "Rzenz/SafeDegrees")
paragraph("Connected a waterproof sensor to an ESP32 and Flutter app to warn users when water is too hot or cold. Added spoken alerts over Bluetooth.", bullet=True)
paragraph("Implemented local device discovery with a cloud fallback, an Android widget, and PDF history exports.", bullet=True)
y -= 13
project("SynithAI  /  Web development", "React, Express, Neon PostgreSQL, Gemini, Stripe", "VanquishVoid/SynithAI")
paragraph("Connected the React player to a Node.js API and helped implement sign-in and account storage.", bullet=True)
paragraph("Used Gemini to suggest tracks by mood and integrated Stripe into the payment flow.", bullet=True)
y -= 13
text("Additional technical work", 11, "Bold", ink)
y -= 16
paragraph("Automated browser checks with Robot Framework and SeleniumLibrary, analyzed data in Python, and built a Java console application to manage orders and receipts.", bullet=True)
section("Technical skills")
for label, desc in [
    ("Development", "Flutter, Dart, React, TypeScript, JavaScript, Python, Java, C++, HTML, CSS"),
    ("Quality assurance", "Robot Framework, SeleniumLibrary, integration testing, defect reporting"),
    ("APIs and data", "Node.js, Express, FastAPI, Flask, SQL, PostgreSQL, Supabase, Neon"),
    ("Devices and tools", "ESP32, Arduino, MQTT, Wokwi, Git, GitHub, Vite, Figma"),
]:
    text(label, 10.4, "Bold", ink)
    text(desc, 10.3, left=x+108)
    y -= 16
section("Training and assessments")
for title, date in [
    ("Test of Practical Competency in IT (TOPCIT), Level 2", "Jul 2026"),
    ("Cisco training · CCNA: Switching, Routing, and Wireless Essentials", "Feb 2026"),
    ("Cisco Networking Essentials", "Apr 2023"),
    ("Cisco Introduction to Cybersecurity", "Mar 2023"),
]:
    text(title)
    text(date, right=True)
    y -= 16
section("Languages")
text("Bisaya (native), English (basic), Tagalog (basic)")
print("Resume baseline", y)
page.save()

# Snapshot of the eight-case Playwright run documented in the README.
start("QA", "Portfolio QA report")
text("Portfolio QA report", 24, "Bold", ink)
text("23 Dec 2026", 10.5, right=True)
y -= 23
text(name, 12, "Bold", blue)
text("Chrome   /   Playwright   /   Windows", 10, right=True)
y -= 27
paragraph("These eight automated checks cover a production build of the portfolio. The test plan prioritizes access to projects and contact details, then checks keyboard, touch, and reduced-motion behavior.")
section("Regression run")
text("8 of 8 passed", 14, "Bold", ink)
text("One worker   ·   9.7 seconds   ·   Emulated phone sizes", 10, right=True)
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
    y -= 30
section("Test investigation   /   SafeDegrees gallery")
text("Automated swipe missed the photo", 13, "Bold", ink)
text("Resolved and retested", 10.5, "Bold", "#146354", right=True)
y -= 21
paragraph("At 390 × 844 pixels, open the SafeDegrees section and swipe left across the center of the first photo. The second photo should appear and the zoom dialog should stay closed.")
y -= 6
paragraph("Seven of eight checks passed on the first run. The gallery stayed on photo 1 of 8. The added project copy pushed the photo center to about 927 px from the top, beyond the 844 px viewport. The automated swipe missed its target.")
y -= 6
paragraph("The shorter project summary and loading note brought the photo center back to about 788 px. The original swipe test then reached photo 2 of 8. The gallery code and swipe test stayed the same.")
section("Layout defect   /   Mobile homepage")
paragraph("On a 320 × 568 screen, View projects fell below the fold. Severity was low because scrolling still worked. I prioritized the fix so recruiters could reach both actions immediately. Reducing the space reserved for the sky brought both buttons into view. Check 01 now covers nine portrait and landscape sizes.")
section("Coverage limits")
paragraph("These checks cover the portfolio interface in Chrome. Physical phones, mobile Safari, and the linked projects’ own test suites were outside this run.")
print("QA baseline", y)
page.save()
