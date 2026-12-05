#!/usr/bin/env python3
"""verify.py — 도쿄 출장 보드 로컬 E2E 검증 (PC 1440×900 · 모바일 390×844)

  · 로컬 http.server 로 work/tokyo-board 를 서비스
  · Chromium(Playwright) 으로 탭 전환 / 일정 추가·완료 / 준비물 체크 / 환율 계산 /
    일본어 큰 글씨 카드 / 새로고침 저장 유지 / 서비스 워커 등록 / 오프라인 재열기
  · 콘솔 에러 0건 확인, 스크린샷은 screenshots/ 에 저장, 결과는 screenshots/report.json

실행: python3 tools/verify.py
"""
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)

results = []
shots = []
console_errors = []


def check(name, ok, detail=""):
    results.append({"check": name, "ok": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"  → {detail}"))


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def serve(port):
    proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
        cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(50):
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.2):
                return proc
        except OSError:
            time.sleep(0.1)
    raise RuntimeError("local server did not start")


def shot(page, name):
    path = SHOTS / name
    page.screenshot(path=str(path), full_page=False)
    shots.append({"name": name, "file": str(path.relative_to(ROOT))})
    print("shot", path.name)


def no_overflow(page, label):
    over = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check(f"가로 스크롤 없음 · {label}", over <= 1, over)
    return over


def hook_console(page):
    page.on("console", lambda m: console_errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))


def run_desktop(browser, base):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=base)
    page = ctx.new_page()
    hook_console(page)
    page.goto(base, wait_until="load")

    # 1. 상단 요약
    page.wait_for_selector(".dday__num")
    check("PC: 제목 표기 (Wellness Tokyo)", page.inner_text(".summary__title").strip() == "Wellness Tokyo",
          page.inner_text(".summary__title"))
    check("PC: 기간 표기", "2026.12.10" in page.inner_text(".summary__dates") and "12.12" in page.inner_text(".summary__dates"),
          page.inner_text(".summary__dates"))
    dday = page.inner_text(".dday__num").strip()
    check("PC: D-day 계산", dday.startswith("D-") or dday.startswith("DAY"), dday)
    # 2026-12-10 기준 D-day (검증일 기준으로 계산해 기대값을 만든다)
    import datetime as _dt
    left = (_dt.date(2026, 12, 10) - _dt.date.today()).days
    want = f"D-{left}" if left > 0 else ("DAY 1" if left == 0 else None)
    if want:
        check(f"PC: D-day 기준일 2026-12-10 ({want})", dday == want, dday)
    chips = page.locator("#daychips .daychip")
    labels = chips.all_inner_texts()
    check("PC: Day 칩 4개 (출국 전·12/10·12/11·12/12)", chips.count() == 4, labels)
    check("PC: 출국 전 칩 ~12/9", "출국 전" in labels[0] and "12/9" in labels[0], labels[0] if labels else "")
    check("PC: 12/10 목 · 출국/전시", "12/10" in labels[1] and "출국" in labels[1], labels[1] if len(labels) > 1 else "")
    check("PC: 12/11 금 · 전시/미팅", "12/11" in labels[2] and "미팅" in labels[2], labels[2] if len(labels) > 2 else "")
    check("PC: 12/12 토 · 귀국", "12/12" in labels[3] and "귀국" in labels[3], labels[3] if len(labels) > 3 else "")
    check("PC: 옛 12/09·12/13 칩 없음",
          "12/09" not in " ".join(labels) and "12/13" not in " ".join(labels), labels)
    check("PC: 날씨 칩", "℃" in page.inner_text(".chip--weather"), page.inner_text(".chip--weather"))
    check("PC: 환율 칩", "원" in page.inner_text(".chip--fx"), page.inner_text(".chip--fx"))
    page.click("#btn-forecast")
    check("PC: 참고 날씨 펼치기", page.is_visible("#forecast") and page.locator(".forecast__row").count() == 3,
          page.locator(".forecast__row").count())
    fdates = page.locator(".forecast__date").all_inner_texts()
    check("PC: 날씨 표 12/10~12/12", fdates == ["12/10(수)", "12/11(목)", "12/12(금)"], fdates)
    shot(page, "01-pc-overview.png")

    # 2. 탭 전환 5개
    for tab, name in [("bookings", "02-pc-bookings.png"), ("packing", "03-pc-packing.png"),
                      ("fx", "04-pc-fx.png"), ("phrases", "05-pc-phrases.png")]:
        page.click(f'.tab[data-tab="{tab}"]')
        page.wait_for_timeout(120)
        visible = page.is_visible(f'[data-panel="{tab}"]')
        check(f"PC: 탭 {tab} 전환", visible)
        no_overflow(page, f"PC {tab}")
        shot(page, name)
    page.click('.tab[data-tab="schedule"]')
    check("PC: 일정 탭 복귀", page.is_visible('[data-panel="schedule"]'))

    # 3. 일정 추가 · 완료
    page.click('.daychip[data-day="2026-12-10"]')
    before = page.locator("#schedule-list .list__item").count()
    page.fill("#schedule-time", "08:30")
    page.fill("#schedule-title", "E2E 테스트 일정 — 호텔 조식")
    page.click('#schedule-form button[type="submit"]')
    page.wait_for_timeout(150)
    after = page.locator("#schedule-list .list__item").count()
    check("PC: 일정 추가", after == before + 1, f"{before} → {after}")
    titles = page.locator("#schedule-list .list__title").all_inner_texts()
    check("PC: 추가한 일정 노출", any("E2E 테스트 일정" in t for t in titles), titles[:6])
    first_tick = page.locator("#schedule-list .list__item .tick").first
    first_tick.click()
    page.wait_for_timeout(120)
    check("PC: 일정 완료 체크", page.locator("#schedule-list .list__item.is-done").count() >= 1,
          page.locator("#schedule-list .list__item.is-done").count())
    shot(page, "06-pc-schedule-added.png")

    # 4. 예약번호 복사
    page.click('.tab[data-tab="bookings"]')
    page.wait_for_timeout(120)
    badge = page.locator('.card[data-id="badge-me"]')
    check("PC: 배지 카드 등록번호", badge.locator(".resno__input").input_value() == "(비공개 · 피클 앱 확인)",
          badge.locator(".resno__input").input_value())
    badge.locator('button[data-act="copy"]').click()
    page.wait_for_timeout(200)
    clip = ""
    try:
        clip = page.evaluate("navigator.clipboard.readText()")
    except Exception as e:
        clip = f"clipboard-error: {e}"
    check("PC: 예약번호 클립보드 복사", clip == "(비공개 · 피클 앱 확인)", clip)

    # 5. 숙소 필드 편집 저장
    hotel = page.locator('.card[data-id="hotel"]')
    hotel.locator('.field__input[data-field="0"]').fill("E2E 호텔 신주쿠")
    hotel.locator(".resno__input").fill("HTL-12345")
    page.wait_for_timeout(250)

    # 6. 준비물 체크
    page.click('.tab[data-tab="packing"]')
    page.wait_for_timeout(120)
    count_before = page.inner_text("#packing-count")
    for i in range(3):
        page.locator("#packing-list .tick").nth(i).click()
        page.wait_for_timeout(60)
    count_after = page.inner_text("#packing-count")
    check("PC: 준비물 체크 반영", count_before != count_after and count_after.startswith("3 /"), f"{count_before} → {count_after}")
    bar_w = page.evaluate("document.querySelector('#packing-bar').style.width")
    check("PC: 준비물 진행바", bar_w not in ("", "0%"), bar_w)
    shot(page, "07-pc-packing-checked.png")

    # 7. 엔화 계산기
    page.click('.tab[data-tab="fx"]')
    page.wait_for_timeout(120)
    page.click('#fx-chips button[data-amount="10000"]')
    page.wait_for_timeout(120)
    res = page.inner_text("#fx-result")
    check("PC: 10,000엔 → 원화", res == "83,749원", res)
    check("PC: 기본 환율 표시", page.input_value("#rate-input") == "837.49", page.input_value("#rate-input"))
    page.click('#keypad button[data-key="back"]')
    page.wait_for_timeout(80)
    check("PC: ⌫ 한 자리 지우기", page.inner_text("#fx-input") == "1,000", page.inner_text("#fx-input"))
    page.click("#mode-krw")
    for k in ["1", "0", "0", "0", "0"]:
        page.click(f'#keypad button[data-key="{k}"]')
    page.wait_for_timeout(120)
    res2 = page.inner_text("#fx-result")
    check("PC: 10,000원 → 엔화", res2 == "1,194¥", res2)
    page.click("#mode-jpy")
    page.click('#keypad button[data-key="clear"]')
    page.fill("#rate-input", "900")
    page.wait_for_timeout(150)
    page.click('#fx-chips button[data-amount="5000"]')
    page.wait_for_timeout(120)
    res3 = page.inner_text("#fx-result")
    check("PC: 환율 수정 반영 (900원/100엔)", res3 == "45,000원", res3)
    shot(page, "08-pc-fx-adjusted.png")
    page.fill("#rate-input", "837.49")
    page.wait_for_timeout(200)

    # 8. 일본어 카드 크게 보기
    page.click('.tab[data-tab="phrases"]')
    page.wait_for_timeout(120)
    page.click('.daychip[data-cat="expo"]')
    page.wait_for_timeout(100)
    page.locator("button.phrase").first.click()
    page.wait_for_selector("#show:not([hidden])")
    jp = page.inner_text("#show-jp")
    size1 = page.evaluate("getComputedStyle(document.querySelector('#show-jp')).fontSize")
    check("PC: 일본어 큰 카드 열림", len(jp) > 3, jp)
    check("PC: 큰 글씨 크기 (≥ 40px)", float(size1.replace("px", "")) >= 40, size1)
    shot(page, "09-pc-phrase-big.png")
    page.click("#show-bigger")
    page.wait_for_timeout(120)
    size2 = page.evaluate("getComputedStyle(document.querySelector('#show-jp')).fontSize")
    check("PC: A+ 글씨 확대", float(size2.replace("px", "")) > float(size1.replace("px", "")), f"{size1} → {size2}")
    shot(page, "10-pc-phrase-bigger.png")
    page.click("#show-close")
    page.wait_for_timeout(100)
    check("PC: 카드 닫기", page.is_hidden("#show"))

    # 9. 새로고침 후 저장 유지
    page.reload(wait_until="load")
    page.wait_for_selector(".dday__num")
    page.click('.tab[data-tab="schedule"]')
    page.click('.daychip[data-day="2026-12-10"]')
    page.wait_for_timeout(150)
    titles = page.locator("#schedule-list .list__title").all_inner_texts()
    check("PC: 새로고침 후 일정 유지", any("E2E 테스트 일정" in t for t in titles), titles[:8])
    page.click('.tab[data-tab="bookings"]')
    page.wait_for_timeout(150)
    check("PC: 새로고침 후 숙소 메모 유지",
          page.input_value('.card[data-id="hotel"] .field__input[data-field="0"]') == "E2E 호텔 신주쿠",
          page.input_value('.card[data-id="hotel"] .field__input[data-field="0"]'))
    check("PC: 새로고침 후 예약번호 유지",
          page.input_value('.card[data-id="hotel"] .resno__input') == "HTL-12345",
          page.input_value('.card[data-id="hotel"] .resno__input'))
    page.click('.tab[data-tab="packing"]')
    page.wait_for_timeout(120)
    check("PC: 새로고침 후 준비물 체크 유지", page.inner_text("#packing-count").startswith("3 /"), page.inner_text("#packing-count"))
    shot(page, "11-pc-after-reload.png")

    # 10. 서비스 워커 + 오프라인
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    reg = page.evaluate("""async () => {
        const r = await navigator.serviceWorker.getRegistration();
        return r ? { scope: r.scope, active: !!(r.active || r.waiting || r.installing),
                     script: r.active && r.active.scriptURL } : null;
      }""")
    check("PC: 서비스 워커 등록", bool(reg and reg["active"]), reg)
    page.wait_for_timeout(500)
    controlled = page.evaluate("!!navigator.serviceWorker.controller")
    if not controlled:
        page.reload(wait_until="load")
        page.wait_for_selector(".dday__num")
        controlled = page.evaluate("!!navigator.serviceWorker.controller")
    check("PC: 서비스 워커가 페이지 제어", controlled, controlled)

    ctx.set_offline(True)
    try:
        page.reload(wait_until="load")
        page.wait_for_selector(".summary__title", timeout=8000)
        offline_ok = page.inner_text(".summary__title").strip() == "Wellness Tokyo"
        check("PC: 오프라인 재열기 (SW 캐시)", offline_ok, page.title())
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(150)
        shot(page, "12-pc-offline.png")
        page.click('.tab[data-tab="packing"]')
        page.wait_for_timeout(150)
        check("PC: 오프라인에서 저장 데이터 유지", page.inner_text("#packing-count").startswith("3 /"),
              page.inner_text("#packing-count"))
    finally:
        ctx.set_offline(False)

    # 11. 가로 스크롤 없음
    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("PC: 가로 스크롤 없음", overflow <= 1, overflow)

    ctx.close()


def run_mobile(browser, base):
    # is_mobile=True 는 Chromium 에서 layout viewport 높이를 46px 부풀려 고정 탭바가
    # 화면 밖으로 밀린다. 실제 CSS 뷰포트(390×844)를 그대로 쓰는 모바일 컨텍스트로 검증한다.
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                              has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    hook_console(page)
    page.goto(base, wait_until="load")
    page.wait_for_selector(".dday__num")
    page.wait_for_timeout(300)

    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("MOBILE: 가로 스크롤 없음 (390px)", overflow <= 1, overflow)

    box = page.evaluate("""() => {
        const t = document.querySelector('.tabs').getBoundingClientRect();
        return { bottom: Math.round(t.bottom), top: Math.round(t.top), h: Math.round(t.height) };
    }""")
    check("MOBILE: 하단 고정 탭바", abs(box["bottom"] - 844) <= 2, box)

    heights = page.evaluate("""() => Array.from(document.querySelectorAll('.tab'))
        .map(b => Math.round(b.getBoundingClientRect().height))""")
    check("MOBILE: 탭 터치 영역 ≥ 44px", min(heights) >= 44, heights)
    shot(page, "20-mobile-overview.png")

    # 탭 순회 스크린샷
    page.click('.tab[data-tab="bookings"]')
    page.wait_for_timeout(200)
    check("MOBILE: 예약 탭", page.is_visible('[data-panel="bookings"]'))
    no_overflow(page, "MOBILE 예약")
    card_w = page.evaluate("Math.round(document.querySelector('.card').getBoundingClientRect().right)")
    check("MOBILE: 예약 카드가 화면 안에", card_w <= 390, card_w)
    shot(page, "21-mobile-bookings.png")

    page.click('.tab[data-tab="packing"]')
    page.wait_for_timeout(200)
    check("MOBILE: 준비물 탭", page.is_visible('[data-panel="packing"]'))
    no_overflow(page, "MOBILE 준비물")
    # 모바일에서 체크 하나
    page.locator("#packing-list .tick").nth(0).tap()
    page.wait_for_timeout(150)
    check("MOBILE: 체크 탭 동작", page.locator("#packing-list .list__item.is-done").count() >= 1,
          page.locator("#packing-list .list__item.is-done").count())
    shot(page, "22-mobile-packing.png")

    page.click('.tab[data-tab="fx"]')
    page.wait_for_timeout(200)
    page.click('#fx-chips button[data-amount="3000"]')
    page.wait_for_timeout(150)
    check("MOBILE: 3,000엔 환산", page.inner_text("#fx-result") == "25,125원", page.inner_text("#fx-result"))
    no_overflow(page, "MOBILE 엔화")
    shot(page, "23-mobile-fx.png")

    page.click('.tab[data-tab="phrases"]')
    page.wait_for_timeout(200)
    shot(page, "24-mobile-phrases.png")
    page.locator("button.phrase").first.tap()
    page.wait_for_selector("#show:not([hidden])")
    jp_size = page.evaluate("parseFloat(getComputedStyle(document.querySelector('#show-jp')).fontSize)")
    check("MOBILE: 큰 카드 글씨 ≥ 36px", jp_size >= 36, jp_size)
    fit = page.evaluate("""() => {
        const el = document.querySelector('#show-body');
        return el.scrollHeight <= el.clientHeight + 2;
      }""")
    check("MOBILE: 큰 카드가 화면에 들어옴", fit, fit)
    shot(page, "25-mobile-phrase-big.png")
    page.click("#show-close")
    page.wait_for_timeout(120)

    # 일정 추가 (모바일)
    page.click('.tab[data-tab="schedule"]')
    page.wait_for_timeout(150)
    page.click('.daychip[data-day="2026-12-12"]')
    page.wait_for_timeout(150)
    page.fill("#schedule-title", "모바일에서 추가한 일정")
    page.click('#schedule-form button[type="submit"]')
    page.wait_for_timeout(200)
    titles = page.locator("#schedule-list .list__title").all_inner_texts()
    check("MOBILE: 일정 추가", any("모바일에서 추가한 일정" in t for t in titles), titles[:5])
    no_overflow(page, "MOBILE 일정")
    shot(page, "26-mobile-schedule.png")

    page.reload(wait_until="load")
    page.wait_for_selector(".dday__num")
    page.click('.tab[data-tab="schedule"]')
    page.click('.daychip[data-day="2026-12-12"]')
    page.wait_for_timeout(200)
    titles = page.locator("#schedule-list .list__title").all_inner_texts()
    check("MOBILE: 새로고침 후 유지", any("모바일에서 추가한 일정" in t for t in titles), titles[:5])
    shot(page, "27-mobile-after-reload.png")

    sw = page.evaluate("""async () => {
        const r = await navigator.serviceWorker.getRegistration();
        return r ? !!r.active : false;
      }""")
    check("MOBILE: 서비스 워커 등록", sw, sw)
    ctx.close()


def main():
    port = free_port()
    base = f"http://127.0.0.1:{port}/"
    server = serve(port)
    try:
        with sync_playwright() as p:
            exe = os.environ.get("CHROME_PATH") or None
            browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
            run_desktop(browser, base)
            run_mobile(browser, base)
            browser.close()
    finally:
        server.terminate()

    errors = [e for e in console_errors if "favicon" not in e.lower()]
    check("콘솔 에러 0건", len(errors) == 0, errors[:6])

    failed = [r for r in results if not r["ok"]]
    report = {"passed": len(results) - len(failed), "failed": len(failed),
              "results": results, "screenshots": shots, "console_errors": errors}
    (SHOTS / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n=== {len(results) - len(failed)}/{len(results)} passed · screenshots {len(shots)} ===")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
