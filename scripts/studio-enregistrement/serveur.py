#!/usr/bin/env python3
"""Studio d'enregistrement local TOKAM (prototype de la brique « Studio »).

Lance : python3 scripts/studio-enregistrement/serveur.py
Ouvre : http://127.0.0.1:8765

Les prises sont ecrites dans corpus/audio-brut/<identifiant>-<langue>.webm,
les transcriptions dans corpus/audio-brut/transcriptions.json.
Le serveur n'ecoute que sur 127.0.0.1 et n'accepte que les identifiants de clips.json.
"""
import json
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
SORTIE = RACINE / "corpus" / "audio-brut"
SORTIE.mkdir(parents=True, exist_ok=True)
CLIPS = json.loads((ICI / "clips.json").read_text(encoding="utf-8"))
NOMS_VALIDES = {f"{c['id']}-{lang}" for c in CLIPS for lang in c["langues"]}
TRANSCRIPTIONS = SORTIE / "transcriptions.json"
VERROU = threading.Lock()


def etat():
    return {
        nom: (SORTIE / f"{nom}.webm").exists()
        for nom in sorted(NOMS_VALIDES)
    }


class Gestionnaire(BaseHTTPRequestHandler):
    def _envoyer(self, code, corps, type_="application/json"):
        donnees = corps if isinstance(corps, bytes) else json.dumps(corps, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", type_)
        self.send_header("Content-Length", str(len(donnees)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(donnees)

    def do_GET(self):
        if self.path == "/" or self.path.startswith("/?"):
            return self._envoyer(200, (ICI / "index.html").read_bytes(), "text/html; charset=utf-8")
        if self.path == "/clips":
            transcr = json.loads(TRANSCRIPTIONS.read_text(encoding="utf-8")) if TRANSCRIPTIONS.exists() else {}
            return self._envoyer(200, {"clips": CLIPS, "etat": etat(), "transcriptions": transcr})
        m = re.fullmatch(r"/audio/([a-z0-9-]+)", self.path)
        if m and m.group(1) in NOMS_VALIDES:
            f = SORTIE / f"{m.group(1)}.webm"
            if f.exists():
                return self._envoyer(200, f.read_bytes(), "audio/webm")
        return self._envoyer(404, {"erreur": "introuvable"})

    def do_POST(self):
        longueur = int(self.headers.get("Content-Length", 0))
        corps = self.rfile.read(longueur) if longueur else b""
        m = re.fullmatch(r"/enregistrer/([a-z0-9-]+)", self.path)
        if m and m.group(1) in NOMS_VALIDES:
            if len(corps) < 2000:
                return self._envoyer(400, {"erreur": "prise vide"})
            (SORTIE / f"{m.group(1)}.webm").write_bytes(corps)
            return self._envoyer(200, {"ok": True, "octets": len(corps)})
        m = re.fullmatch(r"/transcription/([a-z0-9-]+)", self.path)
        if m and m.group(1) in NOMS_VALIDES:
            with VERROU:
                transcr = json.loads(TRANSCRIPTIONS.read_text(encoding="utf-8")) if TRANSCRIPTIONS.exists() else {}
                transcr[m.group(1)] = corps.decode("utf-8")[:4000]
                TRANSCRIPTIONS.write_text(json.dumps(transcr, ensure_ascii=False, indent=1), encoding="utf-8")
            return self._envoyer(200, {"ok": True})
        return self._envoyer(400, {"erreur": "identifiant refuse"})

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print("Studio TOKAM : ouvre http://127.0.0.1:8765  (Ctrl+C pour arreter)")
    print(f"Les prises vont dans {SORTIE}")
    ThreadingHTTPServer(("127.0.0.1", 8765), Gestionnaire).serve_forever()
