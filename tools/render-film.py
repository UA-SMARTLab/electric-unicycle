"""Records tools/film.html to media/film.mp4.
Needs: pip install playwright, playwright install chromium, and ffmpeg.
Run from the repository folder: python tools/render-film.py
Optional: START END OUTPUT, in seconds, to record one piece."""
import base64, functools, http.server, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

FPS = 30
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(f"http://127.0.0.1:{server.server_port}/tools/film.html")
    page.wait_for_function("document.title=='ready'", timeout=120000)
    start = float(sys.argv[1]) if len(sys.argv) > 1 else 0
    end = float(sys.argv[2]) if len(sys.argv) > 2 else page.evaluate("DURATION")
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(root, "media", "film.mp4")
    part = out[:-4] + ".part.mp4"
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", part], stdin=subprocess.PIPE)
    for i in range(round(start * FPS), round(end * FPS)):
        data = page.evaluate("t => { renderAt(t); return out.toDataURL('image/jpeg', .94) }", i / FPS)
        enc.stdin.write(base64.b64decode(data.split(",")[1]))
    enc.stdin.close()
    if enc.wait() == 0: os.replace(part, out)
