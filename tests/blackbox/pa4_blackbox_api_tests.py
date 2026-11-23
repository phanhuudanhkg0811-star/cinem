"""PA4 black-box API execution against the running Docker Compose stack.
Usage (from the repo root): docker compose up -d && make db-seed && python tests/blackbox/pa4_blackbox_api_tests.py result.json [--skip-ttl]
Sends real HTTP requests, compares observable results with UCS-derived expectations,
and writes evidence (request/response) to JSON for the test report."""
import json, os, shutil, sys, time, uuid, threading, subprocess, urllib.request, urllib.error, datetime

BASE = "http://localhost:8080/api"
DOCKER = os.environ.get("DOCKER_BIN") or shutil.which("docker") or "docker"  # Docker CLI used to query the test DB
OUT = sys.argv[1]
SKIP_TTL = "--skip-ttl" in sys.argv
results = []
sys.stdout.reconfigure(encoding="utf-8")


def http(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode()
            status = r.status
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        status = e.code
    try:
        js = json.loads(raw) if raw else None
    except ValueError:
        js = raw
    return status, js


def sql(q):
    r = subprocess.run([DOCKER, "exec", "-i", "cinem-postgres", "psql", "-U", "cinem_user", "-d", "cinem_db", "-tA", "-c", q],
                       capture_output=True, text=True, encoding="utf-8")
    return r.stdout.strip()


def msg(js):
    return js.get("message") if isinstance(js, dict) else str(js)[:200]


def record(case, title, expected, actual, passed, evidence):
    results.append({"case": case, "title": title, "expected": expected, "actual": actual,
                    "status": "Pass" if passed else "Fail", "evidence": evidence,
                    "time": datetime.datetime.now().strftime("%d/%m/%Y %H:%M")})
    print(f"[{'PASS' if passed else 'FAIL'}] {case} {title} -> {actual}")


def login(email, pw="password123"):
    s, js = http("POST", "/v1/auth/login", {"email": email, "password": pw})
    return js["data"]["accessToken"] if s == 200 else None


def seat_map(showtime, token=None):
    s, js = http("GET", f"/v1/showtimes/{showtime}/seats", token=token)
    return {x["id"]: x for x in js["data"]["seats"]}


def seat_status(showtime, seat_id, token=None):
    return seat_map(showtime, token)[seat_id]["status"]


def avail(showtime, token=None):
    return sorted(k for k, v in seat_map(showtime, token).items() if v["status"] == "AVAILABLE")


def lock(showtime, seats, token, ct):
    return http("POST", f"/v1/showtimes/{showtime}/seats/lock", {"seatIds": seats, "clientToken": ct}, token)


def unlock(showtime, seats, token, ct):
    return http("DELETE", f"/v1/showtimes/{showtime}/seats/lock", {"seatIds": seats, "clientToken": ct}, token)


RUN = uuid.uuid4().hex[:6]

# ---------------- choose test showtimes (start >= now + 3h) ----------------
rows = sql("select id from showtimes where start_time > now() + interval '3 hours' and status='OPEN_BOOKING' order by start_time limit 4").split()
ST_A, ST_B, ST_C, ST_D = [int(x) for x in rows]
print("Showtimes used:", ST_A, ST_B, ST_C, ST_D)
cust = login("customer@cinem.vn")
cust2 = login("customer2@cinem.vn")

# ================= UC01 Register & Login =================
email = f"bb_{RUN}@test.cinem.vn"
reg = {"fullName": "Black Box Tester", "email": email, "password": "Test@1234",
       "phoneNumber": "0912345678", "dateOfBirth": "2000-01-15", "gender": "MALE"}
s, js = http("POST", "/v1/auth/register", reg)
s2, js2 = http("POST", "/v1/auth/login", {"email": email, "password": "Test@1234"})
ok = s in (200, 201) and s2 == 200 and js2["data"]["user"]["role"] == "ROLE_CUSTOMER"
record("TC_UC01_01", "Register new customer account with valid data",
       "Account created (201); new user can log in with role CUSTOMER",
       f"HTTP {s} \"{msg(js)}\"; login HTTP {s2}, role={js2['data']['user']['role'] if s2 == 200 else '-'}", ok,
       {"request": {k: v for k, v in reg.items() if k != 'password'}, "register_status": s, "login_status": s2})

s, js = http("POST", "/v1/auth/register", reg)
record("TC_UC01_02", "Register with an email that already exists",
       "Rejected with 409 Conflict and a duplicate-email message; no second account",
       f"HTTP {s} \"{msg(js)}\"", s == 409,
       {"status": s, "body": js, "accounts_with_email": sql(f"select count(*) from users where email='{email}'")})

s, js = http("POST", "/v1/auth/login", {"email": "customer@cinem.vn", "password": "password123"})
d = js.get("data") or {}
ok = s == 200 and d.get("accessToken") and d.get("refreshToken") and d["user"]["role"] == "ROLE_CUSTOMER"
record("TC_UC01_03", "Login with valid credentials",
       "200 OK; access token + refresh token returned; role CUSTOMER",
       f"HTTP {s} \"{msg(js)}\"; tokenType={d.get('tokenType')}, expiresIn={d.get('expiresIn')}s, role={d.get('user', {}).get('role')}",
       bool(ok), {"status": s, "tokenType": d.get("tokenType"), "expiresIn": d.get("expiresIn")})

s, js = http("POST", "/v1/auth/login", {"email": "customer@cinem.vn", "password": "WrongPass999"})
record("TC_UC01_04", "Login with wrong password",
       "401 Unauthorized; generic message that does not reveal which field is wrong; no token",
       f"HTTP {s} \"{msg(js)}\"", s == 401 and not (js or {}).get("data"), {"status": s, "body": js})

bad = {"fullName": "", "email": "not-an-email", "password": "123", "phoneNumber": "", "dateOfBirth": None}
s, js = http("POST", "/v1/auth/register", bad)
record("TC_UC01_05", "Register with blank name, invalid email and 3-char password",
       "400 Bad Request with field validation messages; no account created",
       f"HTTP {s} \"{msg(js)}\"; data={json.dumps(js.get('data'), ensure_ascii=False)[:180] if isinstance(js, dict) else ''}",
       s == 400, {"status": s, "body": js})

s, js = http("GET", "/v1/admin/users", token=cust)
s0, _ = http("GET", "/v1/admin/users")
record("TC_UC01_06", "Customer token calls an admin-only API (/v1/admin/users)",
       "403 Forbidden for CUSTOMER; 401 when no token",
       f"CUSTOMER -> HTTP {s} \"{msg(js)}\"; anonymous -> HTTP {s0}", s == 403 and s0 == 401,
       {"customer_status": s, "anonymous_status": s0})

# ================= UC03 Seat selection & lock =================
seats_A = avail(ST_A, cust)
a1, a2 = seats_A[0], seats_A[1]
ctA, ctB = "bb-A-" + RUN, "bb-B-" + RUN
s, js = lock(ST_A, [a1, a2], cust, ctA)
st_other = seat_status(ST_A, a1, cust2)
record("TC_UC03_01", "Customer A selects 2 available seats",
       "Seats held for A (200); other users now see them as not available",
       f"HTTP {s} \"{msg(js)}\"; seat status seen by customer B = {st_other}",
       s == 200 and st_other != "AVAILABLE", {"status": s, "body": js, "status_for_B": st_other})

s, js = lock(ST_A, [a1], cust2, ctB)
record("TC_UC03_02", "Customer B tries to hold a seat already held by A",
       "409 Conflict 'seat already held'; A keeps the seat",
       f"HTTP {s} \"{msg(js)}\"", s == 409, {"status": s, "body": js})

nine = seats_A[10:19]
s, js = lock(ST_A, nine, cust2, ctB)
record("TC_UC03_03", "Hold 9 seats in one request (limit is 8)",
       "400 Bad Request 'maximum 8 seats'; no seat held",
       f"HTTP {s} \"{msg(js)}\"; seats held after call = {sum(1 for x in nine if seat_status(ST_A, x, cust) != 'AVAILABLE')}",
       s == 400, {"status": s, "body": js})

s, js = unlock(ST_A, [a2], cust, ctA)
st = seat_status(ST_A, a2, cust2)
s3, js3 = lock(ST_A, [a2], cust2, ctB)
record("TC_UC03_04", "Customer A deselects a held seat",
       "Seat released immediately; becomes AVAILABLE and another user can hold it",
       f"release HTTP {s}; status after release = {st}; B holds it -> HTTP {s3}",
       s == 200 and st == "AVAILABLE" and s3 == 200, {"release": s, "status_after": st, "b_lock": s3})
unlock(ST_A, [a2], cust2, ctB)
unlock(ST_A, [a1], cust, ctA)

# ================= UC04 Checkout & payment (mock gateway) =================
def checkout(showtime, seats, token, ct, coupon=None, fnb=None, method="MOCK_FALLBACK"):
    body = {"showtimeId": showtime, "seatIds": seats, "clientToken": ct, "paymentMethod": method,
            "couponCode": coupon, "fnbItems": fnb or []}
    return http("POST", "/v1/payments/create-url", body, token)


def order_code(js):
    d = (js or {}).get("data") or {}
    return d.get("orderCode") or d.get("order_code")


seats_B = avail(ST_B, cust)
ct = "bb-pay1-" + RUN
stock_before = sql("select stock_quantity from fnb_items where id=1")
lock(ST_B, seats_B[:2], cust, ct)
s, js = checkout(ST_B, seats_B[:2], cust, ct, fnb=[{"fnbItemId": 1, "quantity": 2}])
oc = order_code(js)
s2, js2 = http("POST", "/v1/payments/mock-complete", {"orderCode": oc, "success": True, "channel": "MOCK_FALLBACK"})
ostatus = sql(f"select status from booking_orders where order_code='{oc}'")
tickets = sql(f"select count(*) from tickets bt join booking_orders o on o.id=bt.booking_order_id where o.order_code='{oc}'") if oc else "0"
stock_after = sql("select stock_quantity from fnb_items where id=1")
seat_after = seat_status(ST_B, seats_B[0], cust2)
ok = s == 201 and ostatus == "PAID" and seat_after not in ("AVAILABLE",)
record("TC_UC04_01", "Checkout 2 seats + 2 Solo Combo, pay successfully (mock gateway)",
       "Order PAID, e-tickets issued, seats SOLD, F&B stock reduced by 2 (UCS UC04 step 14)",
       f"create-url HTTP {s}; order {oc} status={ostatus}; tickets={tickets}; seat now {seat_after}; "
       f"F&B stock {stock_before} -> {stock_after}",
       ok and stock_after.isdigit() and int(stock_after) == int(stock_before) - 2,
       {"create": js, "complete": js2, "stock_before": stock_before, "stock_after": stock_after})
SOLD_SEAT, SOLD_ORDER = seats_B[0], oc

# UC03_05 sold seat cannot be held
s, js = lock(ST_B, [SOLD_SEAT], cust2, ctB)
record("TC_UC03_05", "Try to hold a seat that is already sold",
       "Seat shown as SOLD and lock rejected (409)",
       f"seat status={seat_status(ST_B, SOLD_SEAT, cust2)}; lock HTTP {s} \"{msg(js)}\"", s == 409,
       {"status": s, "body": js})

# UC04_02 valid coupon
ct = "bb-pay2-" + RUN
lock(ST_B, seats_B[5:7], cust, ct)
s, js = checkout(ST_B, seats_B[5:7], cust, ct, coupon="CINEM20")
oc2 = order_code(js)
row = sql(f"select seat_subtotal||'|'||discount_amount||'|'||total_amount||'|'||coalesce(coupon_code,'') from booking_orders where order_code='{oc2}'")
parts = row.split("|") if row else ["", "", "", ""]
ok = s == 201 and parts[1] == "20000" and int(parts[2]) == int(parts[0]) - 20000
record("TC_UC04_02", "Apply valid coupon CINEM20 (-20,000 VND, min order 60,000)",
       "Discount 20,000 applied; total = subtotal - 20,000",
       f"HTTP {s}; subtotal={parts[0]}, discount={parts[1]}, total={parts[2]}, coupon={parts[3]}", ok,
       {"create": js, "order_row": row})
http("POST", "/v1/payments/mock-complete", {"orderCode": oc2, "success": False, "channel": "MOCK_FALLBACK"})

# UC04_03 invalid coupon
ct = "bb-pay3-" + RUN
lock(ST_B, seats_B[8:9], cust, ct)
s, js = checkout(ST_B, seats_B[8:9], cust, ct, coupon="KHONGTONTAI99")
record("TC_UC04_03", "Apply a coupon code that does not exist",
       "Rejected (400/404) with 'invalid coupon' message; no order created",
       f"HTTP {s} \"{msg(js)}\"", s in (400, 404), {"status": s, "body": js})

# UC04_04 exhausted coupon
sql("insert into coupons(code,description,discount_type,discount_value,min_order_amount,max_discount_amount,is_active,expires_at,usage_limit,used_count,status,campaign_name) "
    f"values('BBFULL{RUN.upper()}','black-box exhausted','FIXED_AMOUNT',10000,0,10000,true,now()+interval '10 days',1,1,'ACTIVE','BB test') on conflict do nothing")
s, js = checkout(ST_B, seats_B[8:9], cust, ct, coupon=f"BBFULL{RUN.upper()}")
record("TC_UC04_04", "Apply a coupon whose usage quota is used up (usage_limit=1, used=1)",
       "Rejected (400/409) with 'coupon has run out of uses' message; no order created",
       f"HTTP {s} \"{msg(js)}\"", s in (400, 409) and not order_code(js), {"status": s, "body": js})
unlock(ST_B, seats_B[8:9], cust, ct)

# UC04_05 payment cancelled
ct = "bb-pay5-" + RUN
lock(ST_B, seats_B[10:12], cust, ct)
s, js = checkout(ST_B, seats_B[10:12], cust, ct)
oc5 = order_code(js)
s2, js2 = http("POST", "/v1/payments/mock-complete", {"orderCode": oc5, "success": False, "channel": "MOCK_FALLBACK"})
ost = sql(f"select status from booking_orders where order_code='{oc5}'")
st = seat_status(ST_B, seats_B[10], cust2)
record("TC_UC04_05", "Customer cancels at the payment gateway",
       "Order not PAID (CANCELLED/FAILED); no ticket issued; seats returned to AVAILABLE",
       f"order {oc5} status={ost}; seat status={st}; message \"{msg(js2)}\"",
       ost not in ("PAID", "") and st == "AVAILABLE", {"complete": js2, "order_status": ost, "seat": st})

# UC04_06 checkout seats that were never held
s, js = checkout(ST_B, seats_B[13:14], cust, "bb-nolock-" + RUN)
oc6 = order_code(js)
record("TC_UC04_06", "Checkout seats that were never held by this customer",
       "Rejected (400/409 'seat hold missing or expired'); no order created (UCS UC04 step 4)",
       f"HTTP {s} \"{msg(js)}\"; order created={oc6 or 'none'}", s in (400, 409) and not oc6,
       {"status": s, "body": js})
if oc6:
    http("POST", "/v1/payments/mock-complete", {"orderCode": oc6, "success": False, "channel": "MOCK_FALLBACK"})

# UC04_07 bypass payment via POST /v1/bookings
ct = "bb-bypass-" + RUN
seat_c = avail(ST_C, cust)[0]
lock(ST_C, [seat_c], cust, ct)
s, js = http("POST", "/v1/bookings", {"showtimeId": ST_C, "seatIds": [seat_c], "clientToken": ct, "paymentMethod": "VNPAY"}, cust)
d = (js or {}).get("data") or {}
record("TC_UC04_07", "Call booking API directly without going through payment",
       "No ticket issued before payment; order stays PENDING_PAYMENT (UCS UC04 steps 9-14)",
       f"HTTP {s} \"{msg(js)}\"; order status={d.get('status')}", d.get("status") != "PAID",
       {"status": s, "order_status": d.get("status"), "orderCode": d.get("orderCode")})
BYPASS_ORDER = d.get("orderCode")

# UC05 order lookup ownership
s, js = http("GET", f"/v1/bookings/{SOLD_ORDER}")
d = (js or {}).get("data") or {}
leak = {k: d.get(k) for k in ("guestEmail", "customerEmail", "email", "guestPhone", "customerPhone") if d.get(k)}
s2, _ = http("GET", f"/v1/bookings/{SOLD_ORDER}", token=cust2)
record("TC_UC05_01", "View another customer's order by order code (anonymous / other customer)",
       "401 for anonymous, 403/404 for a different customer (UCS UC05 'Ticket not owned')",
       f"anonymous -> HTTP {s}; other customer -> HTTP {s2}; personal fields returned: {list(leak) or 'none'}; tickets={len(d.get('tickets') or [])}",
       s == 401 and s2 in (403, 404), {"anonymous": s, "other_customer": s2, "fields": list(d.keys())})

# UC03_07 real concurrency: 8 customers race for the same seat
emails = ["customer@cinem.vn", "customer2@cinem.vn", "baoanh@cinem.vn", "quochuy@cinem.vn",
          "minhtriet@cinem.vn", "giabao@cinem.vn", "thutrang@cinem.vn", email]
toks = [login(e) if e != email else login(e, "Test@1234") for e in emails]
race_results = []
for attempt in range(5):
    seat = avail(ST_D, cust)[0]
    barrier = threading.Barrier(len(toks))
    codes = [None] * len(toks)

    def worker(i):
        barrier.wait()
        codes[i] = lock(ST_D, [seat], toks[i], f"race-{RUN}-{attempt}-{i}")[0]

    th = [threading.Thread(target=worker, args=(i,)) for i in range(len(toks))]
    [t.start() for t in th]
    [t.join() for t in th]
    race_results.append(sum(1 for c in codes if c == 200))
record("TC_UC03_07", "8 customers press 'hold' on the same seat at the same instant (5 rounds)",
       "Exactly 1 customer gets the seat in every round; the other 7 receive 409",
       f"successful holds per round = {race_results}", all(x == 1 for x in race_results),
       {"rounds": race_results})

# UC03_06 real TTL expiry (5 minutes)
if not SKIP_TTL:
    seat = avail(ST_C, cust)[0]
    ct = "bb-ttl-" + RUN
    s, js = lock(ST_C, [seat], cust, ct)
    t0 = time.time()
    st_mid = seat_status(ST_C, seat, cust2)
    print("waiting 305s for hold expiry...", flush=True)
    time.sleep(305)
    st_end = seat_status(ST_C, seat, cust2)
    s2, _ = lock(ST_C, [seat], cust2, "bb-ttl2-" + RUN)
    record("TC_UC03_06", "Seat hold expires after 5 minutes without checkout",
           "Seat automatically returns to AVAILABLE after 300 s and can be held by another customer",
           f"after lock: {st_mid}; after {int(time.time() - t0)} s: {st_end}; customer B hold -> HTTP {s2}",
           st_end == "AVAILABLE" and s2 == 200, {"mid": st_mid, "end": st_end, "b_lock": s2})
    unlock(ST_C, [seat], cust2, "bb-ttl2-" + RUN)

json.dump({"run": RUN, "showtimes": [ST_A, ST_B, ST_C, ST_D], "results": results},
          open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("passed", sum(r["status"] == "Pass" for r in results), "/", len(results))
