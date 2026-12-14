"""Usage: python3 shot.py page.html out.png width  -> full-page screenshot of a screen sheet."""
import sys, os
from playwright.sync_api import sync_playwright
f, out, w = sys.argv[1], sys.argv[2], int(sys.argv[3])
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': 1000})
    pg.goto('file://' + os.path.abspath(f)); pg.wait_for_timeout(900)
    pg.screenshot(path=out, full_page=True); b.close()
