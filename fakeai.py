"""Fake AI server for testing the backend's HttpAiService. Standard library only.

  python3 fake_ai.py                      # always succeeds
  FAIL_FIRST=2 python3 fake_ai.py         # first 2 predicts return 503, then succeed (tests retry)
  FAIL_STATUS=422 python3 fake_ai.py      # every predict fails with 422 (tests no-retry + Failed)
  SLEEP=200 python3 fake_ai.py            # predict hangs 200s (tests the timeout)
  API_KEY=secret PORT=8000 python3 fake_ai.py
"""
import json, os, time, base64
from email import message_from_bytes
from email.policy import HTTP
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

API_KEY = os.environ.get("API_KEY", "test-key")
PORT = int(os.environ.get("PORT", "6925"))
FAIL_FIRST = int(os.environ.get("FAIL_FIRST", "0"))
FAIL_STATUS = int(os.environ.get("FAIL_STATUS", "0"))
SLEEP = float(os.environ.get("SLEEP", "0"))

# 1x1 PNG, stands in for a CAM heatmap
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
LABELS = ["epidural", "intraparenchymal", "intraventricular", "subarachnoid", "subdural", "any"]
calls = 0

def probs(hit):
    p = {l: 0.01 for l in LABELS}
    if hit:
        p["subdural"], p["any"] = 0.97, 0.99
    return p

class H(BaseHTTPRequestHandler):
    def _json(self, status, obj):
        data = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _error(self, status, code, msg, case_id="?"):
        self._json(status, {"schema_version": "1.0", "case_id": case_id, "status": "error",
                            "error": {"code": code, "message": msg}})

    def log_message(self, fmt, *a):
        path = getattr(self, "path", None)
        if path is None:                          # request line could not be parsed
            print("[fake-ai] malformed request:", fmt % a, flush=True)
            return
        key = self.headers.get("X-API-Key") if getattr(self, "headers", None) else None
        print("[fake-ai]", self.command, path, "key=%s" % key, flush=True)

    def do_GET(self):
        if self.path == "/health":
            return self._json(200, {"status": "ok", "model_loaded": True, "schema_version": "1.0"})
        if self.path == "/api/v1/models":
            return self._json(200, {"model_arch": "fake", "labels": LABELS})
        if self.path.startswith("/api/v1/heatmaps/"):
            if self.headers.get("X-API-Key") != API_KEY:
                return self._error(401, "UNAUTHORIZED", "bad key")
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Content-Length", str(len(PNG)))
            self.end_headers()
            return self.wfile.write(PNG)
        self._json(404, {"detail": "not found"})

    def do_POST(self):
        global calls
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if not self.path.startswith("/api/v1/predict"):
            return self._json(404, {"detail": "not found"})
        if self.headers.get("X-API-Key") != API_KEY:
            return self._error(401, "UNAUTHORIZED", "Missing or wrong X-API-Key")

        calls += 1
        if SLEEP:
            time.sleep(SLEEP)
        if calls <= FAIL_FIRST:
            return self._error(503, "MODEL_NOT_LOADED", "model is loading")
        if FAIL_STATUS:
            return self._error(FAIL_STATUS, "SLICE_UNREADABLE", "fake failure")

        # Parse the multipart body properly: clients may or may not quote field names.
        head = b"Content-Type: " + self.headers.get("Content-Type", "").encode() + b"\r\n\r\n"
        parts = message_from_bytes(head + body, policy=HTTP).get_payload()
        fields, n_files = {}, 0
        for part in parts if isinstance(parts, list) else []:
            name = part.get_param("name", header="content-disposition")
            if name == "files":
                n_files += 1
            else:
                fields[name] = part.get_payload(decode=True).decode()
        case_id = fields.get("case_id", "0")
        ids = json.loads(fields.get("scan_image_ids", "[]"))
        print(f"[fake-ai] case={case_id} ids={ids} files={n_files}", flush=True)
        if not ids or len(ids) != n_files:
            return self._error(400, "INVALID_REQUEST", "scan_image_ids missing or != number of files", case_id)

        mid = len(ids) // 2
        slices = []
        for i, sid in enumerate(ids):
            hit = i == mid
            slices.append({
                "scan_image_id": str(sid), "slice_idx": i, "z_position": i * 5.0,
                "probs": probs(hit), "is_suspicious": hit,
                "triggered_labels": ["subdural", "any"] if hit else [],
                "top_subtype": "subdural" if hit else None,
                "heatmap_path": f"/api/v1/heatmaps/{case_id}/{sid}_cam.png" if hit else None,
            })
        self._json(200, {
            "schema_version": "1.0", "case_id": case_id, "status": "ok",
            "n_slices": len(ids), "slices": slices, "case_scores": probs(True),
            "case_summary": {"n_total_slices": len(ids), "n_suspicious_slices": 1},
            "warnings": [], "inference_ms": 5,
        })

print(f"fake AI server on http://0.0.0.0:{PORT}  key={API_KEY!r} "
      f"fail_first={FAIL_FIRST} fail_status={FAIL_STATUS} sleep={SLEEP}")
ThreadingHTTPServer(("0.0.0.0", PORT), H).serve_forever()

