from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import sys, webbrowser
SimpleHTTPRequestHandler.extensions_map['.mjs']='text/javascript'
root = Path(__file__).resolve().parent / "app"
port = int(sys.argv[1]) if len(sys.argv)>1 else 8091
with ThreadingHTTPServer(("127.0.0.1",port), partial(SimpleHTTPRequestHandler,directory=str(root))) as server:
    url = f"http://127.0.0.1:{port}/"
    print(url, flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    server.serve_forever()
