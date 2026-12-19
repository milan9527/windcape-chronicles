"""Check rendering and persisted game state in a fresh browser profile."""
import os
from contextlib import nullcontext
from test_player import temporary_player, open_game
import sys
from playwright.sync_api import sync_playwright


def test_site(url):
    with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or None,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        context = browser.new_context(viewport={"width": 800, "height": 450})
        context.set_default_timeout(90000)
        # Leave time for a second tab to render on software WebGL.
        context.add_init_script("const nextFrame = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = fn => setTimeout(() => nextFrame(fn), 450)")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(45000)
        ready = "typeof progress !== 'undefined' && !document.body.inert && t > 0"
        open_game(page, url, credentials)
        page.wait_for_function(ready)
        assert page.evaluate('progress.status.includes("自动存档已开启")')
        assert page.evaluate("!!importedMeshes.Gate && !!importedMeshes.House && !!lids.image")
        page.keyboard.press("p")
        assert page.evaluate("!!storedCamera && zoom < 1")
        page.keyboard.press("p")
        assert page.evaluate("storedCamera === null")
        page.keyboard.press("2")
        page.evaluate("teleport(chests[0].x, chests[0].z)")
        page.wait_for_function("action === chests[0]")
        with page.expect_response(lambda r: r.request.method == "PUT"
                                  and r.url.endswith("/api/save")
                                  and r.request.post_data_json["state"]["coins"] == 100) as saved:
            page.keyboard.press("f")
        assert saved.value.status == 200
        page.wait_for_function('progress.status.includes("已保存")')
        page.reload()
        page.wait_for_function(ready)
        result = page.evaluate("[stage,idx,coins,fruit,chests[0].taken,render.info.render.calls]")
        assert result[:5] == [0, 1, 100, 4, True] and result[5] > 0, result
        print("Game rendered, switched character, opened chest, restored on reload.", result)
        other = context.new_page()
        other.on("pageerror", lambda error: errors.append(str(error)))
        other.goto(url)
        other.wait_for_function(ready)
        assert other.evaluate("idx === 1 && chests[0].taken")
        other.evaluate("() => { select(2); return progress.save(); }")
        other.wait_for_function('progress.status.includes("已保存")')
        page.evaluate("() => { select(0); return progress.save(); }")
        page.wait_for_function('progress.status.includes("云端已有新进度")')
        page.reload()
        page.wait_for_function(ready)
        assert page.evaluate("idx === 2 && coins === 100")
        assert not errors, errors
        print("A stale tab could not overwrite the newer save.")
        if credentials:
            page.locator("#help").click()
            page.locator("[data-do=logout]").click()
            page.locator("#loginForm").wait_for(state="visible")
            assert page.evaluate("typeof progress") == "undefined"
            assert not errors, errors
            print("Logout returned to the sign-in page.")
        browser.close()


if __name__ == "__main__":
    test_site(sys.argv[1])
