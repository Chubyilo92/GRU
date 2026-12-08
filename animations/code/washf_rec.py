import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = await b.new_page(viewport={"width": 430, "height": 884}, device_scale_factor=2)
        await pg.goto("file:///home/claude/grumani/anim/washf.html"); await pg.wait_for_timeout(1500)
        for i in range(225):
            await pg.evaluate("([t,i])=>setFrame(t,i)", [i / 30, i])
            await pg.screenshot(path=f"/home/claude/grumani/anim/washf/f{i:04d}.png")
        await b.close()
asyncio.run(main())
