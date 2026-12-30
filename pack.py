"""Bundle the offline browser edition from the local web assets."""
from pathlib import Path
from base64 import b64encode

def data(path):
    return b64encode(Path(path).read_bytes()).decode()

page = Path('index.html').read_text().replace('assets/type.woff2','data:font/woff2;base64,' + data('assets/type.woff2'))
game = Path('game.js').read_text().replace("'./assets/three.js'", "'data:text/javascript;base64," + data('assets/three.js') + "'")
game = game.replace("await (await fetch('engine.wasm?v=2')).arrayBuffer()", "Uint8Array.from(atob('" + data('engine.wasm') + "'), c=>c.charCodeAt(0))")
game = game.replace("assets/cruise.mp3", "data:audio/mpeg;base64," + data("assets/cruise.mp3"))
page = page.replace('<script type="module" src="game.js?v=2"></script>', '<script type="module">'+game+'</script>')
for asset in Path("assets").glob("*.jpg"):
    page = page.replace(str(asset), "data:image/jpeg;base64," + data(asset))
licenses = '\n'.join(p.read_text() for p in Path('assets').glob('*license.txt'))
Path('Redline.html').write_text(page + '\n<!--\n' + licenses + '\n-->')
