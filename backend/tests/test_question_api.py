from services import question_service
from services.question_sessions import QuestionSessions


def test_ask_uses_indexed_chinese_excerpts_and_links_to_sources(synced_client, monkeypatch):
    async def generate(question, sources):
        assert question == "语义分割是什么？"
        assert any("对像素分类" in source.excerpt for source in sources)
        return "语义分割是对像素分类。"

    monkeypatch.setattr(question_service, "_generate", generate)
    response = synced_client.post("/api/knowledge/ask", json={"question": " 语义分割是什么？ "})

    assert response.status_code == 200
    result = response.json()
    assert result["status"] == "answered"
    assert result["answer"] == "语义分割是对像素分类。"
    assert {source["title"] for source in result["sources"]} == {"深度学习基础", "Unet 详解"}
    for source in result["sources"]:
        entry = synced_client.get(f"/api/knowledge/entries/{source['entry_id']}")
        assert entry.json()["title"] == source["title"]


def test_ask_without_matches_skips_model(synced_client, monkeypatch):
    async def unexpected_generation(*args):
        raise AssertionError("The model should not be called without evidence")

    monkeypatch.setattr(question_service, "_generate", unexpected_generation)
    response = synced_client.post("/api/knowledge/ask", json={"question": "zzunusedtopic"})

    assert response.status_code == 200
    assert response.json()["status"] == "no_matches"
    assert response.json()["sources"] == []
    assert "没有检索到" in response.json()["answer"]


def test_ask_returns_sources_when_model_fails_and_rejects_blank_questions(synced_client, monkeypatch):
    async def unavailable(*args):
        raise RuntimeError("internal detail")

    monkeypatch.setattr(question_service, "_generate", unavailable)
    response = synced_client.post("/api/knowledge/ask", json={"question": "UNet"})

    assert response.status_code == 200
    assert response.json()["status"] == "model_unavailable"
    assert response.json()["sources"][0]["title"] == "Unet 详解"
    assert "internal detail" not in response.text
    assert synced_client.post("/api/knowledge/ask", json={"question": "  "}).status_code == 422


def test_follow_up_reuses_conversation_and_retrieval_context(synced_client, monkeypatch):
    calls = []

    async def run_turn(self, session_id, session, question, sources):
        calls.append((str(session_id), session, question, [source.title for source in sources]))
        return "参考 Unet 详解。"

    monkeypatch.setattr(QuestionSessions, "_run_turn", run_turn)
    first = synced_client.post("/api/knowledge/ask/sessions")
    assert first.status_code == 201
    first_id = first.json()["session_id"]
    first_answer = synced_client.post("/api/knowledge/ask", json={"session_id": first_id, "question": "UNet 是什么？"})
    assert first_answer.json()["status"] == "answered"
    follow_up = {"session_id": first_id, "question": "它呢？"}
    assert synced_client.post("/api/knowledge/ask", json=follow_up).json()["status"] == "answered"
    assert calls[0][0] == calls[1][0] == first_id
    assert calls[0][1] is calls[1][1]
    assert "Unet 详解" in calls[1][3]

    fresh_id = synced_client.post("/api/knowledge/ask/sessions").json()["session_id"]
    assert fresh_id != first_id
    follow_up["session_id"] = fresh_id
    assert synced_client.post("/api/knowledge/ask", json=follow_up).json()["status"] == "no_matches"
    assert len(calls) == 2


def test_unknown_session_returns_not_found(synced_client):
    response = synced_client.post(
        "/api/knowledge/ask", json={"question": "UNet", "session_id": "00000000-0000-0000-0000-000000000000"}
    )
    assert response.status_code == 404
