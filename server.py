from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os
import webbrowser

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
address = ("127.0.0.1", 8000)
print("تشغيل الموقع على http://localhost:8000")
try:
    webbrowser.open("http://localhost:8000")
except Exception:
    pass
ThreadingHTTPServer(address, SimpleHTTPRequestHandler).serve_forever()
