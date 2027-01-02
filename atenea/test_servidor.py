"""Pruebas HTTP locales del servidor de avatar; sin modelos ni dispositivos."""
import threading
import json
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from iniciar import Handler


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        cls.base=f'http://127.0.0.1:{cls.server.server_port}'
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.server.server_close()

    def get(self,path,headers=None):
        try:
            with urllib.request.urlopen(urllib.request.Request(self.base+path,headers=headers or {}),timeout=3) as r:
                return r.status,r.read()
        except urllib.error.HTTPError as error:
            return error.code,error.read()

    def test_interfaz_y_videos(self):
        status,body=self.get('/')
        self.assertEqual(status,200);self.assertIn(b'ChatGPT',body)
        for path in ('/videos/neutro.mp4',):
            status,body=self.get(path);self.assertEqual(status,200);self.assertGreater(len(body),1000)

    def test_solo_recursos_del_avatar(self):
        for path in ('/iniciar.py','/api/chat','/api/voice/dictate','/../iniciar.py'):
            self.assertEqual(self.get(path)[0],404)

    def test_host_local(self):
        self.assertEqual(self.get('/',{'Host':'otro.example'})[0],404)

    def test_recursos_labios(self):
        status,body=self.get('/boca_tracking.json')
        self.assertEqual(status,200)
        self.assertEqual(len(json.loads(body)['frames']),168)
        self.assertEqual(self.get('/labios.js')[0],200)
        self.assertEqual(self.get('/personalizar.js')[0],200)
        self.assertEqual(self.get('/personalizar-ui.js')[0],200)
        self.assertEqual(self.get('/boca/cerrada.webp')[0],200)
        self.assertEqual(self.get('/boca/abierta.webp')[0],200)
        self.assertEqual(self.get('/videos/hablando.mp4')[0],404)

    def test_sin_ollama_ni_motores_de_voz(self):
        body=self.get('/')[1].decode()
        self.assertNotIn('/api/chat',body);self.assertNotIn('SpeechRecognition',body)
        self.assertNotIn('speechSynthesis',body)
        self.assertIn("systemAudio:'exclude'",self.get('/avatar.js')[1].decode())


if __name__=='__main__':
    unittest.main(verbosity=2)
