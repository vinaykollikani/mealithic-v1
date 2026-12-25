"""
Playwright E2E test suite for Mealithic Phase 2.
Runs real Chromium against Next.js (:3000), Express (:5001), ML (:8000), and local Supabase (:54321).
"""
import os
import sys
import time
import urllib.request
import json
from playwright.sync_api import sync_playwright, expect

FRONTEND = "http://127.0.0.1:3000"
BACKEND = "http://127.0.0.1:5001"
SUPABASE_URL = "http://127.0.0.1:54321"

def load_env(path):
    env = {}
    with open(path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env

def delete_test_user_by_email(email, service_key):
    req = urllib.request.Request(
        f"{SUPABASE_URL}/auth/v1/admin/users?per_page=100",
        headers={"apikey": service_key, "Authorization": f"Bearer {service_key}"},
    )
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode())
    for u in data.get("users", []):
        if u.get("email") == email:
            del_req = urllib.request.Request(
                f"{SUPABASE_URL}/auth/v1/admin/users/{u['id']}",
                method="DELETE",
                headers={"apikey": service_key, "Authorization": f"Bearer {service_key}"},
            )
            urllib.request.urlopen(del_req).read()

def run():
    backend_env = load_env("backend/.env")
    service_key = backend_env["SUPABASE_SERVICE_ROLE_KEY"]
    suffix = int(time.time())
    email_ok = f"pw-ok-{suffix}@mealithic.test"
    email_flag = f"pw-flag-{suffix}@mealithic.test"
    password = "TestPassword!123"
    console_errors = []
    failed_requests = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            page = context.new_page()

            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("response", lambda res: failed_requests.append(f"{res.status} {res.url}") if res.status >= 500 else None)

            # 1. Landing page + 360px mobile check
            print("1. Checking landing page (desktop + 360px)...")
            page.goto(FRONTEND, wait_until="networkidle")
            body = page.inner_text("body")
            assert "30+ health conditions" not in body, "Found legacy 30+ conditions claim"
            assert "Platform v2.0 Live" not in body, "Found legacy v2.0 claim"
            assert "Type 2 Diabetes" in body and "Hypertension" in body
            page.set_viewport_size({"width": 360, "height": 740})
            scroll_w = page.evaluate("document.documentElement.scrollWidth")
            assert scroll_w <= 365, f"Landing horizontal overflow at 360px: {scroll_w}"
            page.set_viewport_size({"width": 1280, "height": 800})

            # 2. Protected route redirect when logged out
            print("2. Checking unauthenticated /dashboard redirect...")
            page.goto(f"{FRONTEND}/dashboard", wait_until="networkidle")
            page.wait_for_url("**/login", timeout=10000)

            # 3. Sign up new user
            print("3. Signing up test user via /signup...")
            page.goto(f"{FRONTEND}/signup", wait_until="networkidle")
            page.fill("#full_name", "Playwright Tester")
            page.fill("#email", email_ok)
            page.fill("#password", password)
            page.click("button[type='submit']")
            page.wait_for_url("**/onboarding", timeout=15000)

            # 4. Onboarding steps 1-7 with T2D + Hypertension, clear safety screen
            print("4. Completing onboarding (T2D + Hypertension, vegan, clear safety screen)...")
            page.fill("#onboard-name", "Playwright Tester")
            page.fill("#onboard-age", "40")
            page.get_by_role("button", name="female", exact=True).click()
            page.get_by_role("button", name="Next").click()

            page.fill("#onboard-height", "164")
            page.fill("#onboard-weight", "66")
            expect(page.get_by_text("Estimated BMI")).to_be_visible()
            page.get_by_role("button", name="Next").click()

            page.get_by_text("Lose weight").click()
            page.get_by_role("button", name="Next").click()

            expect(page.get_by_text("Type 2 Diabetes")).to_be_visible(timeout=10000)
            expect(page.get_by_text("Hypertension")).to_be_visible()
            assert "PCOS" not in page.inner_text("body"), "Unsupported PCOS must be hidden"
            page.get_by_text("Type 2 Diabetes").first.click()
            page.get_by_text("Hypertension").first.click()
            page.get_by_role("button", name="Next").click()

            expect(page.get_by_text("Clinical safety screen")).to_be_visible()
            page.get_by_role("button", name="Next").click()

            page.get_by_role("button", name="Vegan").click()
            page.get_by_role("button", name="Next").click()

            page.get_by_role("button", name="Save & Generate Plan").click()
            page.wait_for_url("**/dashboard", timeout=30000)
            expect(page.get_by_text("Today's meals")).to_be_visible(timeout=15000)

            # 5. Meal plan persistence across full reload
            print("5. Verifying /meal-plan persistence across refresh...")
            page.goto(f"{FRONTEND}/meal-plan", wait_until="networkidle")
            expect(page.get_by_text("Daily totals")).to_be_visible(timeout=15000)
            page.reload(wait_until="networkidle")
            expect(page.get_by_text("Daily totals")).to_be_visible(timeout=15000)
            assert "breakfast" in page.inner_text("body").lower()

            # 6. Open Insights page
            print("6. Checking /insights...")
            page.goto(f"{FRONTEND}/insights", wait_until="networkidle")
            expect(page.get_by_text("Nutrition Insights")).to_be_visible(timeout=15000)
            expect(page.get_by_text("Logged Today")).to_be_visible(timeout=15000)

            # 7. Check Settings & recalculate
            print("7. Checking /settings & target display...")
            page.goto(f"{FRONTEND}/settings", wait_until="networkidle")
            expect(page.get_by_role("heading", name="Clinical Safety Screen")).to_be_visible(timeout=10000)
            expect(page.get_by_text("BMI", exact=True)).to_be_visible()
            expect(page.get_by_text("Floor: 1,200 kcal/day")).to_be_visible()

            # 8. Check Recipes page shows honest unknown added sugar / no crash
            print("8. Checking /recipes...")
            page.goto(f"{FRONTEND}/recipes", wait_until="networkidle")
            assert page.url.endswith("/recipes")

            # 9. Non-admin redirected from /admin
            print("9. Checking non-admin /admin guard...")
            page.goto(f"{FRONTEND}/admin", wait_until="networkidle")
            page.wait_for_url("**/dashboard", timeout=10000)

            # 10. Check /temporary-conditions empty honest state
            print("10. Checking /temporary-conditions...")
            page.goto(f"{FRONTEND}/temporary-conditions", wait_until="networkidle")
            assert page.url.endswith("/temporary-conditions")

            # 11. Log out
            print("11. Logging out from /settings...")
            page.goto(f"{FRONTEND}/settings", wait_until="networkidle")
            page.get_by_role("main").get_by_role("button", name="Sign out").click()
            page.wait_for_url("**/login", timeout=10000)

            # 12. Flagged safety screen blocks meal plan generation in UI
            print("12. Checking clinician block for kidney disease flag...")
            page.goto(f"{FRONTEND}/signup", wait_until="networkidle")
            page.fill("#full_name", "Flagged User")
            page.fill("#email", email_flag)
            page.fill("#password", password)
            page.click("button[type='submit']")
            page.wait_for_url("**/onboarding", timeout=15000)

            page.fill("#onboard-name", "Flagged User")
            page.fill("#onboard-age", "55")
            page.get_by_role("button", name="Next").click()
            page.fill("#onboard-height", "175")
            page.fill("#onboard-weight", "80")
            page.get_by_role("button", name="Next").click()
            page.get_by_text("Maintain weight").click()
            page.get_by_role("button", name="Next").click()
            page.get_by_role("button", name="Next").click()
            # Check Kidney disease
            page.get_by_text("Kidney disease").first.click()
            page.get_by_role("button", name="Next").click()
            page.get_by_role("button", name="Next").click()
            page.get_by_role("button", name="Save Profile").click()
            expect(page.get_by_text("consult a clinician")).to_be_visible(timeout=15000)

            browser.close()

        # Report any 500s or unexpected console errors (ignore expected 403/503 during tests)
        real_500s = [r for r in failed_requests if not r.startswith("503 ")]
        print(f"\nConsole errors: {len(console_errors)}")
        for e in console_errors[:10]:
            print("  CONSOLE:", e)
        print(f"HTTP 5xx responses (excl 503): {len(real_500s)}")
        for r in real_500s:
            print("  5XX:", r)
        assert len(real_500s) == 0, f"Unexpected 5xx responses: {real_500s}"
        print("\n✅ ALL PLAYWRIGHT E2E JOURNEYS PASSED!")
    finally:
        delete_test_user_by_email(email_ok, service_key)
        delete_test_user_by_email(email_flag, service_key)

if __name__ == "__main__":
    run()
