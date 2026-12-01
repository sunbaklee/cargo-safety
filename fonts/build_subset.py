import pathlib, re, urllib.request, importlib.util
from fontTools import subset

root = pathlib.Path(r"C:\Users\lsh60\OneDrive\문서\Cargo-Safety")
dl = pathlib.Path(__file__).parent / "dl"
dl.mkdir(exist_ok=True)
out = root / "fonts"
out.mkdir(exist_ok=True)

base = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
files = {
    "GothicA1-Medium": "gothica1/GothicA1-Medium.ttf",
    "GothicA1-Bold": "gothica1/GothicA1-Bold.ttf",
    "GothicA1-ExtraBold": "gothica1/GothicA1-ExtraBold.ttf",
    "Barlow-Medium": "barlow/Barlow-Medium.ttf",
    "Barlow-SemiBold": "barlow/Barlow-SemiBold.ttf",
}

# Every character the UI can show: fixed strings in the source, plus printable ASCII.
text = "".join(p.read_text(encoding="utf-8") for p in [root / "index.html", *sorted((root / "src").glob("*.js"))])
chars = set(ch for ch in text if ord(ch) > 0x7F) | set(chr(c) for c in range(0x20, 0x7F)) | set("—…°·–→")
(dl / "chars.txt").write_text("".join(sorted(chars)), encoding="utf-8")

flavor = "woff2" if importlib.util.find_spec("brotli") else "woff"
for name, path in files.items():
    src = dl / f"{name}.ttf"
    if not src.exists():
        urllib.request.urlretrieve(base + path, src)
    text_arg = "".join(sorted(chars)) if name.startswith("Gothic") else "".join(chr(c) for c in range(0x20, 0x7F)) + "°—–·"
    opts = subset.Options()
    opts.flavor = flavor
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    font = subset.load_font(str(src), opts)
    s = subset.Subsetter(opts)
    s.populate(text=text_arg)
    s.subset(font)
    dest = out / f"{name}.{flavor}"
    subset.save_font(font, str(dest), opts)
    print(dest.name, dest.stat().st_size)
print("chars", len(chars), "flavor", flavor)
