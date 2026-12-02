from pathlib import Path
root=Path(__file__).resolve().parent.parent
data=(root/'dist/server/default-catalog.json').read_text()
source=(root/'worker/index.js').read_text()
(root/'dist/server/index.js').write_text('const DEFAULT_CATALOG = '+data+';\n'+source)
(root/'dist/client/default-catalog.json').write_text(data)
