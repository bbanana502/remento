"""게이트웨이에 WebSocket으로 붙어서 모든 액션을 한 번씩 호출해 보는 점검 스크립트.

    .venv/bin/python scripts/smoke_test.py   (먼저 scripts/run_all.py 로 서비스를 켜 둘 것)
"""
import asyncio
import json
import sys
import time
import urllib.request

import websockets

WS = "ws://localhost:8000/ws"
ok_count = 0


class Client:
    def __init__(self, ws):
        self.ws, self.n, self.events = ws, 0, []

    async def call(self, action, payload=None, expect_ok=True):
        global ok_count
        self.n += 1
        rid = f"t{self.n}"
        await self.ws.send(json.dumps({"id": rid, "action": action, "payload": payload or {}}))
        while True:
            msg = json.loads(await asyncio.wait_for(self.ws.recv(), 20))
            if "event" in msg:
                self.events.append(msg)
                continue
            if msg.get("id") == rid:
                break
        good = msg["ok"] == expect_ok
        mark = "PASS" if good else "FAIL"
        info = msg.get("error", {}).get("code", "") if not msg["ok"] else ""
        print(f"  [{mark}] {action:<16} {info}")
        if not good:
            print("        ", json.dumps(msg, ensure_ascii=False)[:400])
            raise SystemExit(1)
        ok_count += 1
        return msg.get("data")


async def main():
    health = json.loads(urllib.request.urlopen("http://localhost:8000/health", timeout=5).read())
    print("health:", health)
    assert all(v == "ok" for v in health["services"].values()), "서비스 일부가 꺼져 있어요"

    async with websockets.connect(WS) as ws:
        c = Client(ws)
        await c.call("home.get", expect_ok=False)               # 로그인 전에는 거절
        await c.call("auth.login", {"email": "demo@remento.app", "password": "nope"}, expect_ok=False)
        login = await c.call("auth.login", {"email": "demo@remento.app", "password": "remento1234"})
        token = login["token"]
        home = await c.call("home.get")
        assert home["user"]["nickname"] == "민지"
        assert len(home["activity"]["days"]) == 84 and home["activity"]["currentStreak"] >= 14
        moon = next(e for e in home["continueWatching"] if e["item"]["title"] == "달빛 여관")
        print(f"     streak={home['activity']['currentStreak']} cpti={home['cpti']['code']} points={home['points']['balance']}")

        r = await c.call("recap.get", {"entryId": moon["id"]})
        recap = r["recap"]
        assert recap["position"] == 10 and recap["characters"] and recap["relations"] and recap["timeline"]
        assert max(e["position"] for e in recap["timeline"]) <= 10, "스포일러 차단 실패"
        print(f"     recap: chars={len(recap['characters'])} rels={len(recap['relations'])} timeline={len(recap['timeline'])} notice={recap['spoilerNotice']}")
        r6 = await c.call("recap.get", {"entryId": moon["id"], "position": 6})
        assert max(e["position"] for e in r6["recap"]["timeline"]) <= 6
        assert all(ch["name"] != "연화" for ch in r6["recap"]["characters"]), "6화 복기에 10화 인물이 나옴"

        await c.call("ai.summarize", {"text": "서하는 여관을 지켰다. 도윤은 서하를 도왔다. 서하는 비녀를 찾았다. 도윤은 계약을 연장했다."})
        lib = await c.call("library.list")
        found = await c.call("catalog.search", {"query": "기생충"})
        added = await c.call("library.add", {"catalogId": found["items"][0]["id"]})
        await c.call("library.add", {"catalogId": found["items"][0]["id"]}, expect_ok=False)  # 중복
        eid = added["entry"]["id"]
        prog = await c.call("library.progress", {"entryId": eid, "position": 60, "minutes": 60})
        assert prog["entry"]["position"] == 60 and prog["points"]["awarded"] == 5
        rev = await c.call("review.create", {
            "entryId": eid, "position": 60, "rating": 5, "focus": "story", "reviewText": "계단 장면이 인상적",
            "characters": [{"name": "기택", "role": "아버지"}, {"name": "박 사장", "role": "IT 기업 대표"}],
            "relations": [{"from": "기택", "to": "박 사장", "label": "운전기사와 고용주", "kind": "etc"}],
            "events": [{"title": "위장 취업", "detail": "기우가 과외 선생으로 박 사장네에 들어간다."}],
        })
        assert rev["points"]["awarded"] == 20
        await c.call("review.create", {"entryId": eid, "reviewText": "", "events": []}, expect_ok=False)
        await c.call("review.list", {"entryId": eid})
        await c.call("activity.get", {"days": 182})
        stats = await c.call("stats.get")
        assert len(stats["hourHistogram"]) == 24
        await c.call("cpti.get")
        rec = await c.call("recommend.list", {"limit": 5})
        assert rec["items"] and all(i["item"]["id"] not in stats["seenCatalogIds"] for i in rec["items"])
        print("     top recommend:", rec["items"][0]["item"]["title"], rec["items"][0]["score"], rec["items"][0]["reason"])
        await c.call("recommend.list", {"type": "book"})
        pts = await c.call("points.get")
        shop = await c.call("shop.list")
        cheap = next(i for i in shop["items"] if not i["owned"] and i["price"] <= pts["balance"])
        buy = await c.call("shop.purchase", {"itemId": cheap["id"]})
        assert buy["ok"], buy
        eq = await c.call("shop.equip", {"itemId": cheap["id"]})
        assert any(i["id"] == cheap["id"] and i["equipped"] for i in eq["items"])
        await c.call("profile.update", {"nickname": "민지", "bio": "테스트 소개"})
        await c.call("auth.me")
        await c.call("nope.action", expect_ok=False)
        print(f"     push events received: {[e['event'] for e in c.events]}")
        assert any(e["event"] == "points.awarded" for e in c.events)

    # 새 연결에서 token으로 바로 요청 (auth.resume 없이 메시지에 token 포함)
    async with websockets.connect(WS) as ws:
        c = Client(ws)
        c.n = 100
        await ws.send(json.dumps({"id": "x1", "action": "points.get", "payload": {}, "token": token}))
        msg = json.loads(await ws.recv())
        assert msg["ok"], msg
        print("  [PASS] token-in-message")

    # 새 계정 가입 → 빈 상태에서도 화면이 깨지지 않는지
    async with websockets.connect(WS) as ws:
        c = Client(ws)
        email = f"new{int(time.time())}@test.app"
        await c.call("auth.signup", {"email": email, "password": "short", "nickname": "새싹"}, expect_ok=False)
        await c.call("auth.signup", {"email": email, "password": "password123", "nickname": "새싹"})
        h = await c.call("home.get")
        assert h["continueWatching"] == [] and h["cpti"]["enoughData"] is False
        await c.call("recommend.list")
        await c.call("shop.list")
    print(f"\nALL PASSED ({ok_count} checks)")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except AssertionError as e:
        print("ASSERTION FAILED:", e)
        sys.exit(1)
