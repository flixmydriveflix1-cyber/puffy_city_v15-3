#!/usr/bin/env python3
"""
Puffy — Local Server Launcher
Doppio click su questo file (o: python3 start_server.py) per avviare il gioco nel browser.
"""
import http.server, webbrowser, threading, os, sys

PORT = 8765
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass   # silenziosa

print(f"\n🐾  Puffy — Server avviato su http://localhost:{PORT}")
print(f"📂  Cartella: {os.getcwd()}")
print(f"🌐  Apertura browser...\n")
print("    (premi Ctrl+C per fermare il server)\n")

server = http.server.HTTPServer(('', PORT), Handler)
threading.Timer(0.8, lambda: webbrowser.open(f'http://localhost:{PORT}/index.html')).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\n⛔  Server fermato.")
