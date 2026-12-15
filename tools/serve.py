#!/usr/bin/env python3
"""Run the site on this computer: python tools/serve.py [port]

Like `python -m http.server`, but always sends the right file types. Some Windows PCs
label .js files as plain text, and browsers then refuse to run them.
"""
import functools
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = Path(__file__).resolve().parent.parent
print(f"Open http://localhost:{port} (Ctrl+C to stop)", flush=True)
ThreadingHTTPServer(("", port), functools.partial(Handler, directory=str(root))).serve_forever()
