"""Serve only the local DIANEO frontend; no third-party hosting."""
import argparse
import ipaddress
import ssl
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from threading import Timer

ROOT = Path(__file__).resolve().parent
FILES = {"/": ("index.html", "text/html; charset=utf-8"),
         "/index.html": ("index.html", "text/html; charset=utf-8"),
         "/app.js": ("app.js", "text/javascript; charset=utf-8"),
         "/style.css": ("style.css", "text/css; charset=utf-8"),
         "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json"),
         "/icon-192.png": ("icon-192.png", "image/png"),
         "/icon-512.png": ("icon-512.png", "image/png"),
         "/icon-maskable-512.png": ("icon-maskable-512.png", "image/png"),
         "/apple-touch-icon.png": ("apple-touch-icon.png", "image/png")}
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; "
       "img-src 'self' blob: data:; connect-src 'self' https://tklryyqqlcfwnfxehimw.supabase.co; "
       "manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send_page(self, head=False):
        if self.headers.get("Host", "").lower() not in self.server.allowed_hosts:
            self.send_error(403)
            return
        entry = FILES.get(urlsplit(self.path).path)
        if entry is None:
            self.send_error(404)
            return
        file, mime = entry
        try:
            body = (ROOT / file).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        for key, value in {
            "Content-Type": mime, "Content-Length": str(len(body)),
            "Content-Security-Policy": CSP, "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow",
            "Permissions-Policy": "camera=(self), microphone=(), geolocation=()"
        }.items():
            self.send_header(key, value)
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def do_GET(self):
        self.send_page()

    def do_HEAD(self):
        self.send_page(True)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--cert")
    parser.add_argument("--key")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    addr = ipaddress.IPv4Address(args.bind)
    local = addr.is_loopback
    private = any(addr in ipaddress.ip_network(net) for net in
                  ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))
    if not local and (not private or not (args.cert and args.key)):
        parser.error("LAN requires a private IP and a trusted TLS certificate/key.")
    if bool(args.cert) != bool(args.key):
        parser.error("Specify both --cert and --key.")
    with ThreadingHTTPServer((str(addr), args.port), Handler) as server:
        server.allowed_hosts = {f"{addr}:{args.port}"}
        if local:
            server.allowed_hosts.add(f"localhost:{args.port}")
        scheme = "http"
        if args.cert:
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.minimum_version = ssl.TLSVersion.TLSv1_2
            context.load_cert_chain(args.cert, args.key)
            server.socket = context.wrap_socket(server.socket, server_side=True)
            scheme = "https"
        url = f"{scheme}://{addr}:{args.port}"
        print(f"DIANEO: {url}", flush=True)
        print("Ctrl+C = stop", flush=True)
        if not args.no_browser and local:
            Timer(0.3, lambda: webbrowser.open(url)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
