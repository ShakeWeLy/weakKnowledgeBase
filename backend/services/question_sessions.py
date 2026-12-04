"""Manage the WeakAgent chat used by each active knowledge conversation."""

from __future__ import annotations

import logging
from collections import OrderedDict, deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from starlette.concurrency import run_in_threadpool

from schemas.knowledge import AnswerOut, AnswerSourceOut
from services import question_service
from services.errors import ConflictError, NotFoundError, ServiceUnavailableError

if TYPE_CHECKING:
    from weakagent.agent import AgentRuntime

logger = logging.getLogger(__name__)
MAX_SESSIONS = 128


@dataclass
class QuestionSession:
    agent_id: str | None = None
    running: bool = False
    previous_questions: deque[str] = field(default_factory=lambda: deque(maxlen=3))


class QuestionSessions:
    def __init__(self, memory_path: Path) -> None:
        self.memory_path = str(memory_path)
        self.sessions: OrderedDict[UUID, QuestionSession] = OrderedDict()
        self.runtime: AgentRuntime | None = None

    async def create(self) -> UUID:
        retired = None
        if len(self.sessions) >= MAX_SESSIONS:
            idle_id = next((key for key, value in self.sessions.items() if not value.running), None)
            if idle_id is None:
                raise ServiceUnavailableError("当前问答繁忙，请稍后创建新对话。")
            retired = self.sessions.pop(idle_id)
        session_id = uuid4()
        self.sessions[session_id] = QuestionSession()
        if retired:
            await self._close_agent(retired)
        return session_id

    async def answer(self, session_id: UUID, question: str) -> AnswerOut:
        session = self.sessions.get(session_id)
        if session is None:
            raise NotFoundError("该对话已失效，请点击「新对话」后继续。")
        if session.running:
            raise ConflictError("上一条问题仍在处理，请稍后再试。")

        session.running = True
        self.sessions.move_to_end(session_id)
        try:
            sources = await run_in_threadpool(
                question_service.retrieve_sources, question, tuple(session.previous_questions)
            )

            async def generate(text: str, evidence: list[AnswerSourceOut]) -> str:
                return await self._run_turn(session_id, session, text, evidence)

            result = await question_service.answer_question(question, sources, generate=generate)
            if result.status == "answered":
                session.previous_questions.append(question)
            return result
        finally:
            session.running = False

    async def _create_agent(self, session_id: UUID) -> str:
        from weakagent.config.settings import config
        from weakagent.llm.llm import LLM

        settings = question_service.load_model_settings()
        # WeakAgent 0.3.2 constructs a default LLM at import time. Its config lookup
        # may find no default when Uvicorn starts outside the repository root.
        if not config.llm:
            config.llm["default"] = settings

        from weakagent.agent import AgentRuntime
        from weakagent.memory.conversation import ConversationMemory
        from weakagent.memory.session import SessionMemory
        from weakagent.memory.short import ShortMemory
        from weakagent.memory.working import WorkingMemory

        class WebChatLLM(LLM):
            async def ask(self, *args, stream=False, **kwargs):
                return await super().ask(*args, stream=stream, **kwargs)

        self.runtime = await AgentRuntime.instance()
        llm = WebChatLLM(llm_config=settings)
        try:
            return self.runtime.create_agent(
                "chat",
                llm=llm,
                session_id=str(session_id),
                system_prompt=question_service.CHAT_SYSTEM_PROMPT,
                only_last_result=True,
                skills_enabled=False,
                short_memory=ShortMemory(db_path=self.memory_path, keep_last_n=8),
                working_memory=WorkingMemory(db_path=self.memory_path),
                conversation=ConversationMemory(db_path=self.memory_path),
                session=SessionMemory(db_path=self.memory_path, session_id=str(session_id)),
            )
        except BaseException:
            await llm.client.close()
            raise

    async def _run_turn(
        self, session_id: UUID, session: QuestionSession, question: str, sources: list[AnswerSourceOut]
    ) -> str:
        if session.agent_id is None:
            session.agent_id = await self._create_agent(session_id)
        runtime = self.runtime
        assert runtime is not None
        agent = runtime.get(session.agent_id)
        messages = list(agent.short_memory.messages)
        transcript_length = len(agent.session.messages)
        previous_leaf = agent.session.active_leaf_id
        previous_run = agent.session.active_run_id
        try:
            reply = await runtime.run(
                session.agent_id, request=question_service.grounded_request(question, sources), emit_output=False
            )
            if not reply.strip():
                raise ValueError("Empty WeakAgent answer")
            return reply
        except BaseException:
            agent.short_memory.messages = messages
            del agent.session.messages[transcript_length:]
            try:
                agent.session.set_active_leaf(previous_leaf, run_id=previous_run)
            except Exception:
                logger.warning("Could not restore the WeakAgent conversation branch", exc_info=True)
            raise

    async def _close_agent(self, session: QuestionSession) -> None:
        if self.runtime is None or session.agent_id is None:
            return
        client = self.runtime.get(session.agent_id).llm.client
        try:
            await self.runtime.cleanup(session.agent_id)
        finally:
            await client.close()

    async def close(self) -> None:
        for session in self.sessions.values():
            await self._close_agent(session)
        self.sessions.clear()
