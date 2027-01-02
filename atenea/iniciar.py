"""ATENEA: avatar visual para el audio compartido de ChatGPT. Solo biblioteca estándar."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
import threading

ROOT = Path(__file__).resolve().parent
VERSION = '1.0.0-beta.1'
PORT = 55625
ALLOWED = {'/', '/index.html', '/videos/neutro.mp4', '/labios.js', '/avatar.js', '/personalizar.js', '/personalizar-ui.js', '/boca_tracking.json', '/boca/cerrada.webp', '/boca/abierta.webp'}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass

    def allowed(self):
        return self.headers.get('Host') == f'127.0.0.1:{self.server.server_port}' and self.path in ALLOWED

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

    def do_GET(self):
        if not self.allowed():
            self.send_error(404)
            return
        super().do_GET()

    def do_HEAD(self):
        if not self.allowed():
            self.send_error(404)
            return
        super().do_HEAD()


def main():
    try:
        server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    except OSError:
        print('Cierra la otra versión de ATENEA antes de abrir el avatar.')
        return
    url = f'http://127.0.0.1:{PORT}/'
    print('ATENEA Avatar: ' + url + '\nPara cerrar el servidor, pulsa Ctrl+C en esta ventana.')
    timer = threading.Timer(.5, lambda: webbrowser.open(url))
    timer.daemon = True
    timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
