#!/usr/bin/env python3
"""Live API smoke test against localhost:3000. Creates a disposable character."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://localhost:3000"
OUT = Path("/home/badru/.hermes/cache/scratch/backend-live-test.json")

PAD_TRAITS = (
    "Introvert, pemalu di depan orang, tapi cepat akrab kalau sudah nyaman. "
    "Suka membaca, sering menggigit bibir saat gugup, dan jarang memulai percakapan. "
    "Cenderung menyimpan rahasia dan tidak suka dinilai orang lain."
)
PAD_PERSONA = (
    "Dia dewasa delapan belas tahun, pendiam, observan, dan berbicara singkat. "
    "Kalau sudah percaya, dia lebih terbuka dan kadang sarkastik. "
    "Dia tidak pernah merendahkan lawan bicara, tapi menjaga jarak. "
    "Dia suka novel gelap, kopi pahit, dan malam yang sepi. "
    "Dia mudah tersipu jika dipuji, lalu menyangkal. "
    "Dia ingat detail kecil dari percakapan sebelumnya dan menyinggungnya lagi. "
    "Dia menolak menjadi tropes kaku: kadang lembut, kadang tajam."
)
PAD_BG = (
    "Lahir di kota kecil, pindah ke kota besar sendirian setelah lulus SMA. "
    "Tinggal di kamar kos sempit penuh buku. Kerja paruh waktu di toko buku. "
    "Teman-teman kuliah sering memaksanya keluar malam, padahal dia lebih suka di rumah. "
    "Di rumah dia punya kebiasaan yang tidak diceritakan ke siapa pun. "
    "Orang tuanya jarang menelepon. Dia belajar menjaga diri sendiri. "
    "Suatu malam di klub dia bertemu seseorang yang tidak langsung menilainya."
)


class Fail(Exception):
    pass


results: list[dict] = []


def req(method: str, path: str, body=None, timeout=90, expect=None):
    data = None if body is None else json.dumps(body).encode()
    headers = {"Content-Type": "application/json"} if body is not None else {}
    r = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            raw = resp.read()
            status = resp.status
            ctype = resp.headers.get("Content-Type", "")
            text = raw.decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        raw = e.read()
        status = e.code
        ctype = e.headers.get("Content-Type", "")
        text = raw.decode("utf-8", errors="replace")
    parsed = None
    if "json" in ctype or (text.startswith("{") or text.startswith("[")):
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError:
            parsed = None
    row = {
        "method": method,
        "path": path,
        "status": status,
        "ok": expect is None or status == expect,
        "expect": expect,
        "ctype": ctype.split(";")[0],
        "body_preview": (text[:240] if parsed is None else json.dumps(parsed, ensure_ascii=False)[:240]),
    }
    results.append(row)
    if expect is not None and status != expect:
        raise Fail(f"{method} {path} expect {expect} got {status}: {text[:400]}")
    return status, parsed, text


def sse_reply(chat_id: str, content: str, timeout=180):
    body = json.dumps({"content": content}).encode()
    r = urllib.request.Request(
        BASE + f"/chats/{chat_id}/reply",
        data=body,
        method="POST",
        headers={"Content-Type": "application/json", "Accept": "text/event-stream"},
    )
    tokens = []
    done = False
    err = None
    with urllib.request.urlopen(r, timeout=timeout) as resp:
        status = resp.status
        ctype = resp.headers.get("Content-Type", "")
        buf = ""
        while True:
            chunk = resp.read(256)
            if not chunk:
                break
            buf += chunk.decode("utf-8", errors="replace")
            while "\n\n" in buf:
                event, buf = buf.split("\n\n", 1)
                line = event.strip()
                if not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                try:
                    obj = json.loads(payload)
                except json.JSONDecodeError:
                    continue
                if "token" in obj:
                    tokens.append(obj["token"])
                if obj.get("done"):
                    done = True
                if obj.get("error"):
                    err = obj["error"]
    text = "".join(tokens)
    row = {
        "method": "POST",
        "path": f"/chats/{chat_id}/reply",
        "status": status,
        "ok": status == 200 and done and not err and len(text) > 0,
        "expect": 200,
        "ctype": ctype.split(";")[0],
        "body_preview": f"done={done} error={err} tokens={len(tokens)} chars={len(text)} sample={text[:180]!r}",
    }
    results.append(row)
    if not row["ok"]:
        raise Fail(f"SSE reply failed: {row['body_preview']}")
    return text


def main():
    created_ids = {"character": None, "chat": None}

    try:
        st, health, _ = req("GET", "/health", expect=200)
        if health.get("status") != "ok" or health.get("database") != "up":
            raise Fail(f"health not ok: {health}")
        if health.get("model") != "gcli/grok-4.7":
            raise Fail(f"unexpected model {health.get('model')}")

        st, models, _ = req("GET", "/models", expect=200)
        ids = [m.get("id") for m in models["data"]]
        if "gcli/grok-4.7" not in ids:
            raise Fail("gcli/grok-4.7 missing from /models")
        results[-1]["body_preview"] = f"n_models={len(ids)} has_4.7=True"

        st, chars, _ = req("GET", "/characters", expect=200)
        names = sorted(c["name"] for c in chars["data"])
        if names != ["Araya", "Luna", "Rhaen"]:
            raise Fail(f"seed names {names}")
        results[-1]["body_preview"] = f"seed={names}"

        req(
            "POST",
            "/characters",
            {
                "name": "Tes",
                "traits": "pendek",
                "personality": "pendek",
                "background_story": "pendek",
                "greeting": "hai",
            },
            expect=400,
        )

        fake = "00000000-0000-4000-8000-000000000000"
        req("GET", f"/characters/{fake}", expect=404)
        req("GET", "/characters/bukan-uuid", expect=400)

        payload = {
            "name": "TesLive",
            "age_label": "18 tahun",
            "appearance": "rambut hitam, kacamata, sweater longgar",
            "traits": PAD_TRAITS,
            "personality": PAD_PERSONA,
            "background_story": PAD_BG,
            "greeting": "Hai. Aku TesLive. Aku lebih suka di rumah daripada di klub.",
            "tags": "tes,live",
        }
        st, created, _ = req("POST", "/characters", payload, expect=201)
        cid = created["data"]["id"]
        created_ids["character"] = cid
        if created["data"]["name"] != "TesLive":
            raise Fail("create name mismatch")

        st, detail, _ = req("GET", f"/characters/{cid}", expect=200)
        if detail["data"]["id"] != cid:
            raise Fail("detail id mismatch")

        st, upd, _ = req(
            "PUT",
            f"/characters/{cid}",
            {"tags": "tes,live,updated"},
            expect=200,
        )
        if upd["data"]["tags"] != "tes,live,updated":
            raise Fail(f"tags not updated: {upd['data']['tags']}")

        req("POST", "/chats", {"character_id": "bukan-uuid"}, expect=400)
        req("POST", "/chats", {"character_id": fake}, expect=404)

        st, chat, _ = req(
            "POST",
            "/chats",
            {"character_id": cid, "title": "Tes live"},
            expect=201,
        )
        chat_id = chat["data"]["id"]
        created_ids["chat"] = chat_id
        if chat["data"]["title"] != "Tes live":
            raise Fail("chat title mismatch")

        st, msgs, _ = req("GET", f"/chats/{chat_id}/messages", expect=200)
        if len(msgs["data"]) != 1 or msgs["data"][0]["role"] != "assistant":
            raise Fail(f"greeting missing: {msgs}")
        if "TesLive" not in msgs["data"][0]["content"]:
            raise Fail("greeting content mismatch")

        st, listed, _ = req("GET", f"/chats?character_id={cid}", expect=200)
        ids_list = [c["id"] for c in listed["data"]]
        if chat_id not in ids_list:
            raise Fail("chat not in filtered list")

        st, all_chats, _ = req("GET", "/chats", expect=200)
        if len(all_chats["data"]) < 4:
            raise Fail(f"expected at least seed+tes chats, got {len(all_chats['data'])}")

        st, det, _ = req("GET", f"/chats/{chat_id}", expect=200)
        if det["data"]["chat"]["id"] != chat_id:
            raise Fail("detail chat id")
        if len(det["data"]["messages"]) != 1:
            raise Fail("detail messages count")

        req("GET", f"/chats/{fake}", expect=404)
        req("POST", f"/chats/{chat_id}/messages", {"role": "user", "content": ""}, expect=400)

        st, mem0, _ = req("GET", f"/chats/{chat_id}/memories", expect=200)
        if mem0["data"] != []:
            raise Fail(f"memories should start empty: {mem0}")

        st, m1, _ = req(
            "POST",
            f"/chats/{chat_id}/messages",
            {"role": "user", "content": "Aku Galuh. Aku introvert juga."},
            expect=201,
        )
        if m1["data"]["role"] != "user":
            raise Fail("append role")

        # SSE: enough history that extractMemories runs (>=3 after reply)
        reply_text = sse_reply(
            chat_id,
            "Aku suka baca novel fantasi gelap. Kamu juga, kan?",
        )
        if not reply_text.strip():
            raise Fail("empty SSE text")

        st, after, _ = req("GET", f"/chats/{chat_id}/messages", expect=200)
        n = len(after["data"])
        if n < 4:
            raise Fail(f"expected >=4 messages after reply, got {n}")
        last = after["data"][-1]
        if last["role"] != "assistant" or last["kind"] != "text":
            raise Fail(f"last message odd: {last['role']} {last['kind']}")

        st, mem, _ = req("GET", f"/chats/{chat_id}/memories", expect=200)
        n_mem = len(mem["data"])
        results.append(
            {
                "method": "ASSERT",
                "path": "/chats/:id/memories",
                "status": 200,
                "ok": n_mem >= 1,
                "expect": ">=1 notes",
                "ctype": "application/json",
                "body_preview": json.dumps(
                    [x["content"] for x in mem["data"]], ensure_ascii=False
                )[:400],
            }
        )
        if n_mem < 1:
            raise Fail("no memory notes after reply")

        st, img, _ = req(
            "POST",
            f"/chats/{chat_id}/image-prompt",
            {
                "style": "anime, cinematic lighting",
                "scene": "dua orang dewasa di toko buku malam hari, sweater, lampu kuning",
            },
            expect=201,
            timeout=180,
        )
        prompt = img["data"]["content"]
        kind = img["data"]["kind"]
        looks_url = prompt.strip().startswith("http")
        results.append(
            {
                "method": "ASSERT",
                "path": "/chats/:id/image-prompt",
                "status": 201,
                "ok": kind == "image_prompt" and not looks_url and len(prompt) > 40,
                "expect": "kind=image_prompt, not url",
                "ctype": "application/json",
                "body_preview": f"kind={kind} looks_url={looks_url} len={len(prompt)} sample={prompt[:180]!r}",
            }
        )
        if kind != "image_prompt" or looks_url or len(prompt) < 40:
            raise Fail("image prompt invalid")

        # seed chats still intact
        st, seed_chats, _ = req("GET", "/chats?character_id=6722c9cc-dcef-4cd1-af29-1e4b2cf623ca", expect=200)
        titles = {c["title"] for c in seed_chats["data"]}
        if "Fantasia — Rhaen" not in titles:
            raise Fail(f"imported Rhaen chat missing: {titles}")

        st, deleted, _ = req("DELETE", f"/characters/{cid}", expect=200)
        if deleted["data"]["id"] != cid:
            raise Fail("delete mismatch")
        req("GET", f"/characters/{cid}", expect=404)
        created_ids["character"] = None
        created_ids["chat"] = None

        st, after_del, _ = req("GET", "/characters", expect=200)
        names2 = sorted(c["name"] for c in after_del["data"])
        if names2 != ["Araya", "Luna", "Rhaen"]:
            raise Fail(f"seed polluted after delete: {names2}")

    except Fail as e:
        results.append(
            {
                "method": "FAIL",
                "path": "",
                "status": 0,
                "ok": False,
                "expect": None,
                "ctype": "",
                "body_preview": str(e),
            }
        )
        # best-effort cleanup
        cid = created_ids.get("character")
        if cid:
            try:
                req("DELETE", f"/characters/{cid}")
            except Exception:
                pass
        OUT.write_text(json.dumps(results, indent=2, ensure_ascii=False))
        print("FAILED:", e)
        sys.exit(1)

    OUT.write_text(json.dumps(results, indent=2, ensure_ascii=False))
    failed = [r for r in results if not r["ok"]]
    print(f"cases={len(results)} failed={len(failed)}")
    for r in results:
        mark = "PASS" if r["ok"] else "FAIL"
        print(f"{mark} {r['status']:3} {r['method']:6} {r['path']}  {r['body_preview'][:120]}")
    sys.exit(0 if not failed else 1)


if __name__ == "__main__":
    main()
