"""Tiny static server with gzip, mirroring how GitHub Pages serves the site.

    python tools/serve.py        # http://127.0.0.1:8125/old/  and  /new/

``old`` serves ``site/`` (the previously committed build) and ``new`` serves
``site_new/`` (current working tree), so both can be measured side by side.
"""

from __future__ import annotations

import gzip
import mimetypes
import os
import socketserver
import sys
from http.server import BaseHTTPRequestHandler
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOUNTS = {"old": os.path.join(ROOT, "site"), "new": os.path.join(ROOT, "site_new")}
COMPRESSIBLE = ("text/", "application/javascript", "application/json", "image/svg+xml")
CACHE: dict[str, bytes] = {}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _resolve(self) -> str | None:
        raw = unquote(self.path.split("?")[0].split("#")[0])
        parts = raw.lstrip("/").split("/", 1)
        mount = parts[0]
        directory = MOUNTS.get(mount)
        if directory is None:
            return None
        rest = parts[1] if len(parts) > 1 else ""
        target = os.path.normpath(os.path.join(directory, rest))
        if not target.startswith(directory):
            return None
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        return target if os.path.isfile(target) else None

    def _serve(self, with_body: bool) -> None:
        target = self._resolve()
        if target is None:
            self.send_response(404)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        ctype = mimetypes.guess_type(target)[0] or "application/octet-stream"
        with open(target, "rb") as fh:
            body = fh.read()
        headers = [("Content-Type", ctype), ("Cache-Control", "public, max-age=600")]
        if "gzip" in self.headers.get("Accept-Encoding", "") and ctype.startswith(
            COMPRESSIBLE
        ):
            body = gzip.compress(body, 6)
            headers += [("Content-Encoding", "gzip"), ("Vary", "Accept-Encoding")]
        self.send_response(200)
        for key, value in headers:
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if with_body:
            self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        self._serve(True)

    def do_HEAD(self) -> None:  # noqa: N802
        self._serve(False)

    def log_message(self, *args) -> None:  # silence
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8125
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), Handler) as httpd:
        print(f"serving /old/ -> site and /new/ -> site_new on http://127.0.0.1:{port}/")
        httpd.serve_forever()
