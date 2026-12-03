"""Serveur local du portfolio : py -3 serve.py [port]

Comme http.server, mais les adresses du site (/projets, /contact...) renvoient
index.html, ce qui permet de recharger la page ou d'ouvrir un lien direct.
"""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        url = urlsplit(self.path)
        target = self.translate_path(url.path)
        if not os.path.exists(target) and not os.path.splitext(url.path)[1]:
            clean = url.path.rstrip("/")
            if clean != url.path:
                # /projets/ casserait les chemins relatifs vers assets/
                self.send_response(301)
                self.send_header("Location", "/" + clean.lstrip("/"))
                self.end_headers()
                return None
            self.path = "/index.html"
        return super().send_head()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("", port), partial(Handler, directory=ROOT))
    print(f"Portfolio : http://localhost:{port}  (Ctrl+C pour arrêter)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
