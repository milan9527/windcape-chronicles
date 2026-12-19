"""Short-lived, isolated test accounts. Offline tests simulate API via Playwright."""
import secrets
import time
from contextlib import contextmanager

from player import manage, dynamo


@contextmanager
def temporary_player():
    name = 'qa_' + secrets.token_hex(10)
    password = manage('create', name)
    try:
        yield dict(player=name, password=password)
    finally:
        dynamo('delete-item', Key={'player': {'S': 'user:' + name}})


def login(page, credentials):
    page.wait_for_function("!document.getElementById('loginForm').hidden", polling=150)
    page.evaluate("""({player,password})=>{
        document.getElementById('playerName').value=player;
        document.getElementById('playerPass').value=password;
        document.getElementById('loginForm').requestSubmit();
    }""", credentials)


def simulate_session(page):
    state = {'revision': 0, 'state': None}

    def api(route):
        if route.request.url.endswith('/session'):
            return route.fulfill(json=dict(session='fake', player='local', until=int(time.time())+3600))
        if route.request.url.endswith('/cards') and route.request.method == 'GET':
            return route.fulfill(json={'book': dict(day=int(time.time()) // 86400, daily=10,
                extra=0, shards=0, counts=[0]*9, equipped=None, history=[], revision=0, gold=0, violet=0)})
        if route.request.method == 'PUT':
            value = route.request.post_data_json
            if value['revision'] != state['revision']:
                return route.fulfill(status=409)
            state.update(revision=state['revision'] + 1, state=value['state'])
        route.fulfill(json=state)

    page.route('**/api/*', api)


def open_game(page, url, credentials):
    if credentials is None:
        from pathlib import Path
        frontend = Path('frontend').resolve()

        def assets(route):
            path = (frontend / route.request.url.split('local.test/')[1]).resolve()
            if path.is_relative_to(frontend) and path.is_file():
                route.fulfill(path=path)
            else:
                route.fulfill(status=404)
        page.route('https://local.test/**', assets)
        simulate_session(page)
        url = 'https://local.test/index.html'
    page.goto(url, timeout=90000)
    if credentials:
        login(page, credentials)
