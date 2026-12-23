"""Create labeled side-by-side images from two capture.mjs output folders.

Usage: python scripts/compare-captures.py REFERENCE LOCAL OUTPUT
Requires Pillow. Frames are paired by requested scroll position.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw


def read_capture(folder):
    return json.loads((folder / 'capture.json').read_text(encoding='utf-8-sig'))


def main():
    reference, local, output = map(Path, sys.argv[1:4])
    ref_data, local_data = read_capture(reference), read_capture(local)
    if (ref_data['width'], ref_data['height']) != (local_data['width'], local_data['height']):
        raise SystemExit('Capture dimensions must match.')
    local_frames = {frame['requestedY']: frame for frame in local_data['frames']}
    output.mkdir(parents=True, exist_ok=True)
    count = 0
    for ref in ref_data['frames']:
        y = ref['requestedY']
        if y not in local_frames:
            continue
        loc = local_frames[y]
        with Image.open(reference / ref['file']) as a, Image.open(local / loc['file']) as b:
            a, b = a.convert('RGB'), b.convert('RGB')
            width = min(a.width, 720 if a.width > 800 else 390)
            height = round(a.height * width / a.width)
            a, b = a.resize((width, height)), b.resize((width, height))
            sheet = Image.new('RGB', (width * 2, height + 32), '#15191c')
            sheet.paste(a, (0, 32))
            sheet.paste(b, (width, 32))
            draw = ImageDraw.Draw(sheet)
            draw.text((8, 9), f'Reference | {ref_data["width"]}x{ref_data["height"]} | y={ref["scrollY"]}', fill='white')
            draw.text((width + 8, 9), f'Local | y={loc["scrollY"]}', fill='white')
            sheet.save(output / f'compare-{y}.png', optimize=True)
            count += 1
    print(f'Created {count} comparisons in {output}')


if __name__ == '__main__':
    main()
