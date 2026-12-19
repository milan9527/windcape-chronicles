"""Reproduce town views and walk to the courtyard, using an isolated browser."""
import os
from contextlib import nullcontext
from test_player import temporary_player, open_game
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

VIEWS = {
    # x, z, yaw, pitch, zoom
    "square": [0, -45, .153, .06, 4],
    "market": [0, -50, -.7, .14, 4],
    "apothecary": [-1.6, -45.9, .96, .0, 2.6],
    "florist": [1.45, -42.35, -1.88, .04, 3.2],
    "bakery": [1.65, -48.35, -1.11, .04, 3.2],
    "sail": [0, -16, 1.48, .22, 4],
    "lighthouse": [0, -21, -1.65, .14, 4],
    "hill": [-3, 10, 3.32, .09, 4],
    "courtyard": [0, -63, .14, .05, 4],
    "alley": [-2, -56, .08, .22, 5],
    "pier": [13, -24, 3.15, .14, 3.4],
}


def check(url, output):
    output.mkdir(exist_ok=True, parents=True)
    with (temporary_player() if url.startswith('https://') else nullcontext()) as credentials, sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or None,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1120, "height": 625})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        # Advance one frame at a time so delayed GPU readback cannot change a pose.
        page.add_init_script("window.requestAnimationFrame = () => 1")
        open_game(page, url, credentials)
        page.wait_for_function("!document.body.inert && typeof progress === 'object'", polling=150)
        for name, view in VIEWS.items():
            gl_error = page.evaluate("""([x,z,r,p,d]) => {
                teleport(x,z); yaw=r; pitch=p; zoom=d;
                update(.016); draw();
                return render.getContext().getError();
            }""", view)
            page.screenshot(path=output / (name + ".jpg"), quality=97)
            assert gl_error == 0 and not errors, (name, gl_error, errors)
            if name in ("square", "hill"):
                levels = page.evaluate("""() => scene.children
                    .filter(o => o.isLOD && o.levels[0].object.material === mats[8])
                    .map(o => o.getCurrentLevel())""")
                assert levels == ([0] if name == "square" else [1]) * 3, (name, levels)
        page.evaluate("""() => {
            teleport(0,-35);
            keys.w=true;
            for (const [u,v] of [[0,-45],[-2.4,-52],[-2.05,-56],[-2.2,-59],[0,-62],[1,-63]]) {
                const distance=()=>Math.hypot(P.x-u,P.z-v);
                for (let i=0;i<240 && distance()>.11;i++) {
                    yaw=Math.atan2(P.x-u,P.z-v);
                    move(.02);
                }
                if (distance()>.25) throw Error('Blocked on approach to '+[u,v]);
            }
            keys.w=false;
            yaw=0; pitch=.16; zoom=4;
            update(.016); draw();
            if (action!==chests[6]) throw Error('Missing courtyard chest prompt');
        }""")
        page.screenshot(path=output / "arrival.jpg", quality=97)
        assert not errors, errors
        browser.close()
        print("Scene captures and courtyard walk passed.", output)


if __name__ == "__main__":
    check(sys.argv[1], Path(sys.argv[2]))
