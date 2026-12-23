"""Manage login credentials with AWS operator permissions only."""
import argparse
import functools
import hashlib
import json
from pathlib import Path
import re
import secrets
import subprocess


def player_password():
    # Keep mobile entry on one keyboard and omit i, l and o.
    return "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz") for _ in range(12))


@functools.lru_cache()
def table():
    # deploy.py records its resources here. CloudFormation installs have no such file.
    state = Path(__file__).with_name("state.json")
    if state.exists():
        return json.loads(state.read_text())["Table"]
    return subprocess.check_output([
        "aws", "cloudformation", "describe-stacks", "--stack-name", "fengjia-base",
        "--query", "Stacks[0].Outputs[?OutputKey=='Table'].OutputValue", "--output", "text"
    ], text=True).strip()


def dynamo(operation, **params):
    payload = json.dumps(dict(TableName=table(), **params))
    result = subprocess.run(["aws", "dynamodb", operation, "--cli-input-json",
                             payload, "--output", "json"],
                            capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip())
    return json.loads(result.stdout or "{}")


def manage(action, name):
    if not re.fullmatch(r"[a-z0-9_]{3,32}", name):
        raise ValueError("账号必须为 3 至 32 位小写字母、数字或下划线")
    key = {"player": {"S": "user:" + name}}
    if action == "create":
        user = key.copy()
        condition = dict(ConditionExpression="attribute_not_exists(player)")
    else:
        user = dynamo("get-item", Key=key, ConsistentRead=True).get("Item")
        if not user:
            raise ValueError("账号不存在")
        condition = dict(ConditionExpression="#v = :v",
                         ExpressionAttributeNames={"#v": "version"},
                         ExpressionAttributeValues={":v": user["version"]})
        for field in ["sessionHash", "until", "failures", "retryAt", "disabled"]:
            user.pop(field, None)
    password = None
    if action == "disable":
        user["disabled"] = {"BOOL": True}
    elif action in ("create", "reset"):
        password = player_password()
        salt = secrets.token_bytes(16)
        derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600000)
        user.update(salt={"S": salt.hex()}, passwordHash={"S": derived.hex()})
    else:
        raise ValueError(action)
    user["version"] = {"S": secrets.token_hex(16)}
    dynamo("put-item", Item=user, **condition)
    return password


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["create", "reset", "disable"])
    parser.add_argument("name")
    args = parser.parse_args()
    password = manage(args.action, args.name)
    print("风岬纪行 · 潮音之城\n玩家账号  " + args.name)
    if password:
        print("登录密码  " + password + "\n请妥善保管，勿公开分享。")
    else:
        print("账号已停用")
