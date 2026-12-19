"""Run against a deployed site. Use disposable QA accounts."""
from concurrent.futures import ThreadPoolExecutor
import json
import hashlib
import re
import time
from test_player import temporary_player, manage, dynamo
import secrets
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen

site, raw_api, bucket, region = sys.argv[1:]


def check(url, expected, token=None, body=None):
    headers = dict(token or {})
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    req = Request(url, data=data, headers=headers, method=("PUT" if url.endswith("/save") else "POST") if data else "GET")
    try:
        response = urlopen(req, timeout=15)
    except HTTPError as exc:
        response = exc
    with response as res:
        print(req.method, url, res.status, flush=True)
        assert res.status == expected
        if expected == 200 and "/api/" in url:
            assert "no-store" in res.headers["Cache-Control"]
            if url.endswith("/login"):
                cookie = res.headers["Set-Cookie"]
                assert all(k in cookie for k in ("Secure", "HttpOnly", "SameSite=Strict"))
                return {"Cookie": cookie.split(";")[0], "X-Session": json.load(res)["session"]}
            return json.load(res)
        if expected == 200:
            assert "save.js" in res.read().decode()


check(site, 200)
check(f"https://{bucket}.s3.{region}.amazonaws.com/index.html", 403)
check(raw_api + "/api/health", 403)
assert check(site + "api/health", 200) == {"ok": True}
save = site + "api/save"
check(save, 401)
login = site + "api/login"
migrate = site + "api/migrate"
check(site + "api/register", 404, body={})
check(save, 401, {"Authorization": "Bearer " + secrets.token_hex(32)})
check(save, 401, body={})
check(migrate, 401, body={})
assert check(site + "api/session", 200) == {"player": None}
with temporary_player() as first, temporary_player() as second, temporary_player() as third:
    check(login, 401, body=dict(first, password="incorrect"))
    a = check(login, 200, body=first)
    b = check(login, 200, body=second)
    check(save, 401, dict(a, Cookie=b["Cookie"]))
    blank = {"revision": 0, "state": None}
    assert check(save, 200, a) == blank
    state = dict(x=1.5, z=20, stage=0, coins=0, fruit=3, chests=[0]*8,
                 hp=[3410,3190,3270], idx=1, foes=[1380,1380,6300])
    check(save, 400, a, {"revision": 0, "state": dict(state, idx=9)})
    check(save, 400, a, {"revision": 0, "state": dict(state, festival=1)})
    body = {"revision": 0, "state": state}
    cards = site + "api/cards"
    check(cards, 401)
    book = check(cards, 200, a)["book"]
    draw = dict(day=book["day"], revision=0, draw=10)
    with ThreadPoolExecutor(max_workers=2) as tasks:
        saving = tasks.submit(check, save, 200, a, body)
        result = check(cards, 200, a, draw)
        assert saving.result() == {"revision": 1}
    collection = result["book"]
    assert sum(collection["counts"]) == 10 and collection["daily"] == 0
    assert result["results"][::-1] == collection["history"]
    assert any(entry["id"] >= 4 for entry in result["results"])
    check(cards, 409, a, draw)
    check(cards, 422, a, dict(draw, revision=1))
    assert check(cards, 200, b)["book"] == book
    check(save, 409, a, body)
    assert check(save, 200, a) == {"revision": 1, "state": state}
    body["revision"] = 1
    state.update(stage=5, coins=1710, fruit=14, chests=[1]*8, foes=[0]*3)
    assert check(save, 200, a, body) == {"revision": 2}
    assert check(save, 200, a) == {"revision": 2, "state": state}
    body["revision"] = 2
    state.update(coins=1350, fruit=16, purchases=[1, 1, 1], bestMs=25431)
    for bad in [dict(coins=1351), dict(fruit=17), dict(purchases=[1, 2, 1]), dict(bestMs=90001)]:
        check(save, 400, a, dict(body, state=dict(state, **bad)))
    assert check(save, 200, a, body) == {"revision": 3}
    assert check(save, 200, a) == {"revision": 3, "state": state}
    for invalid in [-1, 5, True]:
        check(save, 400, a, {"revision": 3, "state": dict(state, festival=invalid)})
    assert check(save, 200, a, {"revision": 3, "state": dict(state, festival=4)}) == {"revision": 4}
    # A client predating the festival has no field for the cosmetic.
    assert check(save, 200, a, {"revision": 4, "state": state}) == {"revision": 5}
    state["festival"] = 4
    assert check(save, 200, a) == {"revision": 5, "state": state}
    assert check(save, 200, b) == blank
    token = secrets.token_hex(32)
    key = {"player":{"S":hashlib.sha256(token.encode()).hexdigest()}}
    dynamo("put-item", Item=dict(key, data={"S":json.dumps(state)}, revision={"N":"1"},
                                  expires={"N":str(int(time.time())+600)}),
           ConditionExpression="attribute_not_exists(player)")
    try:
        check(migrate, 409, a, {"token":token})
        check(migrate, 200, b, {"token":token})
        assert check(save, 200, b)["state"] == state
        c = check(login, 200, body=third)
        check(migrate, 404, c, {"token":token})
    finally:
        dynamo("delete-item", Key=key)
    check(site+"api/logout", 200, b, {})
    check(save, 401, b)
    other = check(login, 200, body=first)
    check(save, 401, a)
    updated = dict(first, password=manage("reset", first["player"]))
    for account in (first, updated):
        assert re.fullmatch(r"[a-hjkm-np-z]{12}", account["password"])
    check(save, 401, other)
    check(login, 401, body=first)
    new = check(login, 200, body=updated)
    assert check(save, 200, new)["state"] == state
    assert check(cards, 200, new)["book"] == collection
    manage("disable", first["player"])
    check(save, 401, new)
    check(login, 401, body=updated)
    for _ in range(5):
        check(login, 401, body=dict(third, password="incorrect"))
    check(login, 429, body=third)
print("All checks passed.")
