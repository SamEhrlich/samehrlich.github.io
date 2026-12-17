"""Build the publishable resume from the private one.

src/assets/about/resume.pdf is the real resume and is gitignored. This produces
src/assets/about/resume_public.pdf, which is what the site ships, by removing the home
address and phone number from the contact line. It is a real redaction, so the content
leaves the PDF's content stream rather than being covered over. Re-run this after any
edit to resume.pdf.

"Swing Path Optimization" used to link a Driveline SharePoint deck whose URL carried a
sharing token; it now links the public blog post. Any SharePoint link that comes back
with a fresh export is still dropped, and the run fails if one survives.

    ~/.claude/skills/pdf-redesign/.venv/bin/python tools/make_public_resume.py
"""

import re
import sys

import fitz

SRC = "src/assets/about/resume.pdf"
DST = "src/assets/about/resume_public.pdf"

PAGE_WIDTH = 612.0
LINK_BLUE = (0x11 / 255, 0x5A / 255, 0xCC / 255)

# The contact line: everything left of the email goes, the rest is redrawn centred.
CONTACT_RECT = fitz.Rect(100, 35, 512, 51)
CONTACT_BASELINE = 47.46
CONTACT_SIZE = 11.0
CONTACT_PARTS = [
    ("sehrlich98@gmail.com", 291.02, "mailto:sehrlich98@gmail.com"),
    ("X", 405.85, "https://x.com/SamEhrlich"),
    ("LinkedIn", 426.00, "https://www.linkedin.com/in/samuel-ehrlich-5a24351a3/"),
    ("Github", 478.51, "https://github.com/SamEhrlich"),
]
CONTACT_SHIFT = (PAGE_WIDTH / 2 - (509.10 - 291.02) / 2) - 291.02

doc = fitz.open(SRC)
page = doc[0]

for link in list(page.get_links()):
    uri = link.get("uri") or ""
    if link["from"].y0 < 52 or "sharepoint" in uri:
        page.delete_link(link)

page.add_redact_annot(CONTACT_RECT)
# Line art too, so the blue underlines under the removed links go with the text.
page.apply_redactions(graphics=fitz.PDF_REDACT_LINE_ART_REMOVE_IF_TOUCHED)

for text, x0, uri in CONTACT_PARTS:
    x = x0 + CONTACT_SHIFT
    width = fitz.get_text_length(text, fontname="tiro", fontsize=CONTACT_SIZE)
    page.insert_text((x, CONTACT_BASELINE), text, fontname="tiro", fontsize=CONTACT_SIZE, color=LINK_BLUE)
    page.draw_line((x, CONTACT_BASELINE + 1.4), (x + width, CONTACT_BASELINE + 1.4), color=LINK_BLUE, width=0.6)
    page.insert_link({"kind": fitz.LINK_URI, "from": fitz.Rect(x, 36.9, x + width, 50.1), "uri": uri})

doc.save(DST, garbage=4, deflate=True)
doc.close()

# Verify the saved file rather than trusting the in-memory object.
out = fitz.open(DST)
text = out[0].get_text()
uris = [link.get("uri") or "" for link in out[0].get_links()]
failures = []
if re.search(r"\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}", text):
    failures.append("phone number still present")
if "Northbrook" in text or "60062" in text:
    failures.append("home address still present")
if any("sharepoint" in u.lower() for u in uris):
    failures.append("sharepoint link still present")
for part, _, uri in CONTACT_PARTS:
    if uri not in uris:
        failures.append(f"lost the {part} link")
if failures:
    sys.exit("FAILED: " + "; ".join(failures))
print(f"wrote {DST}: {len(uris)} links, no address, no phone, no sharepoint link")
