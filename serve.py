#!/usr/bin/env python3
"""Serve Avvisi Comune in locale."""

import http.server
import os
import socket
import socketserver
import sys

PORT = 8090
DIR = os.path.dirname(os.path.abspath(__file__))


class DualStackServer(socketserver.TCPServer):
    address_family = socket.AF_INET6
    allow_reuse_address = True

    def server_bind(self):
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIR, **kwargs)

    def end_headers(self):
        if self.path.endswith((".js", ".html", ".css", ".json")):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()


def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    os.chdir(DIR)
    ip = get_local_ip()
    httpd = None
    bound_port = None

    for port in range(PORT, PORT + 10):
        try:
            httpd = DualStackServer(("::", port), Handler)
            bound_port = port
            break
        except OSError:
            try:
                httpd = socketserver.TCPServer(("", port), Handler)
                bound_port = port
                break
            except OSError as e:
                if e.errno != 48:
                    raise

    if httpd is None:
        print(f"\n  Porte {PORT}–{PORT + 9} occupate.\n")
        sys.exit(1)

    print()
    print("  Avvisi Comune — server locale")
    print(f"  Mac:     http://localhost:{bound_port}")
    print(f"  Rete:    http://{ip}:{bound_port}")
    print()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStop.")
        sys.exit(0)