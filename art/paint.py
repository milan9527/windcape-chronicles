"""Generate both eye poses from the same face drawing."""
from pathlib import Path
import re
import cairosvg

root = Path(__file__).parent
face = (root / "face.svg").read_text()
closed, count = re.subn(
    r'<g id="eyes">.*?</g>\s*</g>\s*</defs>',
    '<path d="M22 24Q71 56 124 15L139 12L131 21L145 20Q136 27 122 28Q65 63 22 24" fill="#321c32"/></g></defs>',
    face, flags=re.S)
assert count == 1
for name, drawing in [("face", face), ("blink", closed)]:
    cairosvg.svg2png(bytestring=drawing.encode(), write_to=str(root / (name + ".png")))
