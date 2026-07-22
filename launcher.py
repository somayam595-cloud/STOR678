from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Timer
import os
import socket
import sys
import webbrowser

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}"


def open_browser():
    try:
        webbrowser.open(URL)
    except Exception:
        pass


def port_is_open():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex((HOST, PORT)) == 0


if port_is_open():
    print("The game server is already running.")
    print(f"Open: {URL}")
    open_browser()
    input("Press Enter to close this window...")
    sys.exit(0)

print("Starting Invertebrates XR game...")
print(f"Open: {URL}")
print("Keep this window open while using the game.")
print("Press Ctrl+C to stop the server.")
Timer(1.0, open_browser).start()

try:
    ThreadingHTTPServer((HOST, PORT), SimpleHTTPRequestHandler).serve_forever()
except KeyboardInterrupt:
    print("\nServer stopped.")
except OSError as exc:
    print(f"Could not start the server: {exc}")
    print("Close any other program using port 8000, then try again.")
    input("Press Enter to close...")
