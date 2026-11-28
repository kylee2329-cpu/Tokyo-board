#!/usr/bin/env python3
"""check_subpath.py — GitHub Pages 하위 경로(/Tokyo-board/) 동작 확인

  상위 폴더에 앱을 /Tokyo-board/ 이름으로 복사해 서비스하고,
  매니페스트·아이콘·서비스 워커 범위·오프라인 재열기가 모두 상대 경로로 동작하는지 본다.

실행: python3 tools/check_subpath.py
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SUB = "Tokyo-board"
SHOT = ROOT / "screenshots" / "13-subpath-check.png"
errors = []
results = []


def check(name, ok, detail=""):
    results.append({"check": name, "ok": bool(ok), "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f" → {detail}"))


def main():
    port_sock = socket.socket()
    port_sock.bind(("127.0.0.1", 0))
    port = port_sock.getsockname()[1]
    port_sock.close()

    tmp = Path(tempfile.mkdtemp(prefix="pages-"))
    target = tmp / SUB
    shutil.copytree(ROOT, target, ignore=shutil.ignore_patterns("screenshots", ".git", "__pycache__"))
    server = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
                              cwd=str(tmp), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    base = f"http://127.0.0.1:{port}/{SUB}/"
    try:
        with sync_playwright() as p:
            exe = os.environ.get("CHROME_PATH") or None
            b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                has_touch=True, locale="ko-KR")
            page = ctx.new_page()
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(base, wait_until="load")
            page.wait_for_selector(".dday__num")
            check("/Tokyo-board/ 페이지 열림", page.inner_text(".summary__title").strip() == "Wellness Tokyo",
                  page.title())

            man = page.evaluate("""async () => {
                const r = await fetch('./manifest.webmanifest');
                return { ok: r.ok, icon: (await r.json()).icons[0].src };
            }""")
            check("/Tokyo-board/ 매니페스트 200", man["ok"], man)
            icon = page.evaluate("""async () => {
                const r = await fetch('./assets/icon-512.png');
                return r.ok;
            }""")
            check("/Tokyo-board/ 아이콘 200 (상대 경로)", icon, icon)

            scope = page.evaluate("""async () => {
                const r = await navigator.serviceWorker.ready;
                return { scope: r.scope, script: r.active && r.active.scriptURL };
            }""")
            check("SW 범위가 /Tokyo-board/ 아래", scope["scope"].endswith(f"/{SUB}/"), scope)
            check("SW 스크립트 경로", bool(scope["script"]) and f"/{SUB}/sw.js" in scope["script"], scope)

            page.reload(wait_until="load")
            page.wait_for_selector(".dday__num")
            controlled = page.evaluate("!!navigator.serviceWorker.controller")
            check("하위 경로에서 SW가 페이지 제어", controlled, controlled)

            ctx.set_offline(True)
            try:
                page.reload(wait_until="load")
                page.wait_for_selector(".summary__title", timeout=8000)
                check("/Tokyo-board/ 오프라인 재열기", page.inner_text(".summary__title").strip() == "Wellness Tokyo")
                SHOT.parent.mkdir(exist_ok=True)
                page.screenshot(path=str(SHOT))
            finally:
                ctx.set_offline(False)

            page.click('.tab[data-tab="packing"]')
            page.wait_for_timeout(150)
            check("하위 경로 탭 동작", page.is_visible('[data-panel="packing"]'))
            b.close()
    finally:
        server.terminate()
        shutil.rmtree(tmp, ignore_errors=True)

    check("콘솔 에러 0건 (하위 경로)", len(errors) == 0, errors[:4])
    failed = [r for r in results if not r["ok"]]
    out = ROOT / "screenshots" / "report-subpath.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"results": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n=== {len(results) - len(failed)}/{len(results)} passed ===")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
