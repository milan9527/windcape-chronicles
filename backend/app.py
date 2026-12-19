from functools import wraps
import hashlib
import hmac
import json
import os
import re
import time
import secrets

import boto3
from botocore.config import Config
from flask import Flask, abort, request, jsonify

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096
origin_key = os.environ["ORIGIN_KEY"].encode()
table = os.environ["TABLE"]
db = boto3.client("dynamodb", config=Config(connect_timeout=2, read_timeout=2,
                                          retries={"total_max_attempts": 2}))


@app.before_request
def check_origin():
    if request.path != "/health" and not hmac.compare_digest(
        request.headers.get("X-Origin-Key", "").encode(), origin_key
    ):
        abort(403)


@app.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health")
@app.get("/api/health")
def health():
    return {"ok": True}


def in_range(n, high):
    return type(n) is int and 0 <= n <= high


def vector(values, limits):
    return (type(values) is list and len(values) == len(limits)
            and all(in_range(v, lim) for v, lim in zip(values, limits)))


def valid(s):
    if type(s) is not dict or set(s) - {"purchases", "bestMs", "festival"} != {
        "stage", "x", "z", "hp", "idx", "chests", "foes", "coins", "fruit"
    }:
        return False
    purchases = s.get("purchases", [0, 0, 0])
    best = s.get("bestMs", 0)
    if not in_range(s.get("festival", 0), 4) or (s.get("festival") and s["stage"] != 5):
        return False
    if not vector(purchases, [28, 1, 17]) or not in_range(best, 90000):
        return False
    if best and (s["stage"] != 5 or best < 1000):
        return False
    treatments, roses, packs = purchases
    if not (in_range(s["stage"], 5) and in_range(s["idx"], 2)
            and vector(s["hp"], [3410, 3190, 3270]) and s["hp"][s["idx"]]
            and vector(s["foes"], [1380, 1380, 6300])
            and vector(s["chests"], [1] * 8)
            and in_range(s["coins"], 1710) and in_range(s["fruit"], 48)
            and type(s["x"]) in (int, float) and -48 <= s["x"] <= 48
            and type(s["z"]) in (int, float) and -77 <= s["z"] <= 45):
        return False
    a, b, boss = s["foes"]
    stage = s["stage"]
    if (stage >= 2) != (a + b == 0) or (stage >= 4) != (boss == 0):
        return False
    opened = sum(s["chests"])
    kills = [a, b].count(0)
    spent = 60 * treatments + 200 * roses + 100 * packs
    return (s["coins"] + spent == 100 * opened + 60 * kills + 290 * (boss == 0) + 500 * (stage == 5)
            and s["fruit"] <= 3 + opened + kills + (boss == 0) + 2 * packs)


COOKIE = "__Host-fengjia"
LIFETIME = 12 * 3600
NAME = r"[a-z0-9_]{3,32}"


def read(player):
    key = {"player": {"S": player}}
    return db.get_item(TableName=table, Key=key, ConsistentRead=True).get("Item")


def replacement(user):
    # Never create an account here. A concurrent reset, logout or write wins.
    previous = user["version"]
    user["version"] = {"S": secrets.token_hex(16)}
    return dict(TableName=table, Item=user, ConditionExpression="#v = :v",
                ExpressionAttributeNames={"#v": "version"},
                ExpressionAttributeValues={":v": previous})


def commit(user):
    try:
        db.put_item(**replacement(user))
    except db.exceptions.ConditionalCheckFailedException:
        abort(409)


def current(check_tab=True):
    match = re.fullmatch(f"({NAME})[.]([0-9a-f]{{64}})", request.cookies.get(COOKIE, ""))
    if not match:
        return None
    user = read("user:" + match[1])
    digest = hashlib.sha256(match[2].encode()).hexdigest()
    if (not user or "disabled" in user or "sessionHash" not in user
            or int(user["until"]["N"]) <= time.time()
            or not hmac.compare_digest(user["sessionHash"]["S"], digest)):
        return None
    if check_tab and request.headers.get("X-Session") != digest[:24]:
        return None
    return user


def session_info(user):
    if not user:
        return {"player": None}
    return {"player": user["player"]["S"][5:], "session": user["sessionHash"]["S"][:24],
            "empty": "data" not in user, "until": int(user["until"]["N"])}


@app.get("/api/session")
def session():
    return session_info(current(False))


@app.post("/api/login")
def login():
    body = request.get_json()
    if type(body) is not dict or set(body) != {"player", "password"}:
        abort(400)
    name, password = body["player"], body["password"]
    if (not isinstance(name, str) or not re.fullmatch(NAME, name)
            or not isinstance(password, str) or not password.isascii() or len(password) > 128):
        abort(401)
    user = read("user:" + name)
    now = int(time.time())
    blocked = not user or "disabled" in user
    if user and int(user.get("retryAt", {"N": "0"})["N"]) > now:
        abort(429)
    salt = bytes.fromhex(user["salt"]["S"]) if user else bytes(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600000).hex()
    if blocked or not hmac.compare_digest(derived, user["passwordHash"]["S"]):
        if not blocked:
            failures = 1 + int(user.get("failures", {"N": "0"})["N"])
            if failures >= 5:
                user["retryAt"] = {"N": str(now + 300)}
                failures = 0
            user["failures"] = {"N": str(failures)}
            commit(user)
        abort(401)
    user.pop("failures", None)
    user.pop("retryAt", None)
    token = secrets.token_hex(32)
    user["sessionHash"] = {"S": hashlib.sha256(token.encode()).hexdigest()}
    user["until"] = {"N": str(now + LIFETIME)}
    commit(user)
    response = jsonify(session_info(user))
    response.set_cookie(COOKIE, name + "." + token, max_age=LIFETIME,
                        secure=True, httponly=True, samesite="Strict")
    return response


@app.post("/api/logout")
def logout():
    user = current()
    if not user:
        abort(401)
    del user["sessionHash"], user["until"]
    commit(user)
    response = jsonify(ok=True)
    response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="Strict")
    return response


@app.post("/api/migrate")
def migrate():
    user = current()
    if not user:
        abort(401)
    body = request.get_json()
    token = body.get("token") if type(body) is dict else None
    if not isinstance(token, str) or not re.fullmatch("[0-9a-f]{64}", token):
        abort(400)
    if "data" in user:
        abort(409)
    old = read(hashlib.sha256(token.encode()).hexdigest())
    if not old or "data" not in old or int(old["expires"]["N"]) <= time.time():
        abort(404)
    if not valid(json.loads(old["data"]["S"])):
        abort(400)
    user.update(data=old["data"], revision={"N": "1"})
    tombstone = dict(TableName=table, Item={"player": old["player"], "expires": old["expires"]},
                     ConditionExpression="#r = :r", ExpressionAttributeNames={"#r": "revision"},
                     ExpressionAttributeValues={":r": old["revision"]})
    try:
        db.transact_write_items(TransactItems=[{"Put": replacement(user)}, {"Put": tombstone}])
    except db.exceptions.TransactionCanceledException:
        abort(409)
    return {"ok": True}


def player_write(handler):
    # Saves and card draws share one account item but have independent revisions.
    # Re-read after a competing write, including session and revision checks.
    @wraps(handler)
    def write():
        for _ in range(3):
            user = current()
            if not user:
                abort(401)
            result = handler(user)
            if request.method in ("GET", "HEAD"):
                return result
            try:
                db.put_item(**replacement(user))
                return result
            except db.exceptions.ConditionalCheckFailedException:
                continue
        abort(409)
    return write


# Permanent card IDs, ordered from blue through violet to gold.
CARD_POOLS = ((0, 1, 2, 3), (4, 5, 6), (7, 8))
DAILY_DRAWS = 10


def draw_card(book, now):
    roll = secrets.randbelow(100)
    if book["gold"] >= 29 or roll < 5:
        tier = 2
    elif book["violet"] >= 9 or roll < 25:
        tier = 1
    else:
        tier = 0
    book["gold"] = 0 if tier == 2 else book["gold"] + 1
    book["violet"] = 0 if tier else book["violet"] + 1
    card = secrets.choice(CARD_POOLS[tier])
    new = book["counts"][card] == 0
    book["counts"][card] += 1
    if book["daily"]:
        book["daily"] -= 1
    else:
        book["extra"] -= 1
    if not new:
        book["shards"] += 1
        if book["shards"] == 5:
            book["shards"] = 0
            book["extra"] += 1
    entry = {"id": card, "new": new, "at": now}
    book["history"].insert(0, entry)
    del book["history"][30:]
    return entry


@app.route("/api/cards", methods=["GET", "POST"])
@player_write
def cards(user):
    now = int(time.time())
    day = now // 86400
    book = json.loads(user["cards"]["S"]) if "cards" in user else {
        "revision": 0, "counts": [0] * sum(map(len, CARD_POOLS)), "equipped": None,
        "violet": 0, "gold": 0, "history": [], "extra": 0, "shards": 0,
    }
    if book.get("day") != day:
        book.update(day=day, daily=DAILY_DRAWS)
    if request.method in ("GET", "HEAD"):
        return {"book": book}
    body = request.get_json()
    if (type(body) is not dict or not in_range(body.get("revision"), 2**53 - 2)
            or not in_range(body.get("day"), 2**31)):
        abort(400)
    if body["revision"] != book["revision"] or body["day"] != day:
        abort(409)
    results = []
    if set(body) == {"revision", "day", "draw"}:
        n = body["draw"]
        if type(n) is not int or n not in (1, 10):
            abort(400)
        if n > book["daily"] + book["extra"]:
            abort(422)
        results = [draw_card(book, now) for _ in range(n)]
    elif set(body) == {"revision", "day", "equip"}:
        card = body["equip"]
        if card is not None and (not in_range(card, len(book["counts"]) - 1)
                                 or not book["counts"][card]):
            abort(400)
        book["equipped"] = card
    else:
        abort(400)
    book["revision"] += 1
    user["cards"] = {"S": json.dumps(book, separators=(",", ":"))}
    return {"book": book, "results": results}


@app.route("/api/save", methods=["GET", "PUT"])
@player_write
def save(user):
    revision = int(user.get("revision", {"N": "0"})["N"])
    if request.method != "PUT":
        state = json.loads(user["data"]["S"]) if revision else None
        return {"revision": revision, "state": state}
    body = request.get_json()
    if (type(body) is not dict or not in_range(body.get("revision"), 2**53 - 2)
            or not valid(body.get("state"))):
        abort(400)
    if body["revision"] != revision:
        abort(409)
    # Preserve the night voyage for clients that predate this optional field.
    state = body["state"]
    if revision and state["stage"] == 5 and "festival" not in state:
        previous = json.loads(user["data"]["S"])
        if "festival" in previous:
            state["festival"] = previous["festival"]
    user["revision"] = {"N": str(revision + 1)}
    user["data"] = {"S": json.dumps(body["state"], allow_nan=False)}
    return {"revision": revision + 1}
