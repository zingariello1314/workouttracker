"""Source de vérité SQLite des travaux / conversations / messages (MA3 bis).

Choix SQLite (vs IndexedDB / localStorage) :
- indépendant du navigateur et du redémarrage UI ;
- transactions ACID pour streaming + finalisation ;
- isolation par owner_id durable ;
- migrations versionnées ;
- pas de collision avec les bases sportives Momentum ;
- FTS éventuel borné sans index clair des contenus chiffrés.
"""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import time
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable, Optional

from . import dpapi_win

SCHEMA_VERSION = 1

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'active',
  pinned INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  primary_conversation_id TEXT,
  contract_version INTEGER NOT NULL DEFAULT 1,
  created_at REAL NOT NULL,
  updated_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_works_owner_updated ON works(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_works_owner_pinned ON works(owner_id, pinned DESC, updated_at DESC);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'idle',
  active_request_id TEXT,
  created_at REAL NOT NULL,
  updated_at REAL NOT NULL,
  FOREIGN KEY(work_id) REFERENCES works(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_conversations_owner ON conversations(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_work ON conversations(work_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content_enc BLOB,
  content_plain_system TEXT,
  ordinal INTEGER NOT NULL,
  created_at REAL NOT NULL,
  request_id TEXT,
  status TEXT NOT NULL,
  generation_id TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_conv_ord ON messages(conversation_id, ordinal);
CREATE INDEX IF NOT EXISTS idx_messages_owner ON messages(owner_id);

CREATE TABLE IF NOT EXISTS generations (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  user_message_id TEXT,
  assistant_message_id TEXT,
  model TEXT,
  config_json TEXT,
  prompt_revision TEXT,
  personality_revision TEXT,
  started_at REAL NOT NULL,
  ended_at REAL,
  status TEXT NOT NULL,
  error_json TEXT,
  tech_json TEXT,
  FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_generations_conv ON generations(conversation_id, started_at DESC);

CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT,
  contract_version INTEGER NOT NULL DEFAULT 1,
  payload_enc BLOB,
  created_at REAL NOT NULL,
  updated_at REAL NOT NULL,
  FOREIGN KEY(work_id) REFERENCES works(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS work_events (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  durable INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT,
  created_at REAL NOT NULL,
  FOREIGN KEY(work_id) REFERENCES works(id) ON DELETE CASCADE
);
"""


def default_db_path(home: Path | None = None) -> Path:
    if home is None:
        local = Path(os.environ.get("LOCALAPPDATA", str(Path.home())))
        home = local / "MomentumAssistant"
    return Path(home) / "works" / "works.db"


@dataclass
class WorkRow:
    id: str
    owner_id: str
    title: str
    state: str
    pinned: bool
    archived: bool
    primary_conversation_id: str | None
    contract_version: int
    created_at: float
    updated_at: float


class WorksStore:
    """Magasin transactionnel des travaux. Thread-safe."""

    def __init__(self, db_path: Path, *, entropy: bytes | None = None) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._entropy = entropy or b"MomentumAssistant-works-v1"
        self._lock = threading.RLock()
        self._conn = sqlite3.connect(str(self.db_path), check_same_thread=False, isolation_level=None)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA foreign_keys = ON")
        self._conn.execute("PRAGMA journal_mode = WAL")
        self._migrate()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def _migrate(self) -> None:
        with self._lock:
            self._conn.executescript(SCHEMA_SQL)
            row = self._conn.execute(
                "SELECT value FROM schema_meta WHERE key = 'schema_version'"
            ).fetchone()
            if row is None:
                self._conn.execute(
                    "INSERT INTO schema_meta(key, value) VALUES('schema_version', ?)",
                    (str(SCHEMA_VERSION),),
                )
            self._conn.execute(
                "INSERT OR REPLACE INTO schema_meta(key, value) VALUES('encryption', ?)",
                ("dpapi_user",),
            )

    def schema_info(self) -> dict[str, Any]:
        with self._lock:
            rows = {
                r["key"]: r["value"]
                for r in self._conn.execute("SELECT key, value FROM schema_meta")
            }
            n_works = self._conn.execute("SELECT COUNT(*) AS c FROM works").fetchone()["c"]
            size = self.db_path.stat().st_size if self.db_path.exists() else 0
            return {
                "schemaVersion": int(rows.get("schema_version") or 0),
                "encryption": rows.get("encryption"),
                "path": str(self.db_path),
                "workCount": n_works,
                "bytes": size,
            }

    def _enc(self, text: str) -> bytes:
        return dpapi_win.protect(text.encode("utf-8"), entropy=self._entropy)

    def _dec(self, blob: bytes | None) -> str:
        if not blob:
            return ""
        return dpapi_win.unprotect(bytes(blob), entropy=self._entropy).decode("utf-8")

    # --- Works ---
    def create_work(
        self,
        *,
        owner_id: str,
        title: str = "Nouvelle conversation",
        work_id: str | None = None,
        conversation_id: str | None = None,
    ) -> dict[str, Any]:
        if not owner_id:
            raise ValueError("owner_id requis")
        now = time.time()
        wid = work_id or uuid.uuid4().hex
        cid = conversation_id or uuid.uuid4().hex
        with self._lock:
            self._conn.execute("BEGIN IMMEDIATE")
            try:
                self._conn.execute(
                    "INSERT INTO works(id, owner_id, title, state, pinned, archived, primary_conversation_id, contract_version, created_at, updated_at) "
                    "VALUES(?,?,?,?,0,0,?,?,?,?)",
                    (wid, owner_id, title, "active", cid, SCHEMA_VERSION, now, now),
                )
                self._conn.execute(
                    "INSERT INTO conversations(id, work_id, owner_id, state, created_at, updated_at) VALUES(?,?,?,?,?,?)",
                    (cid, wid, owner_id, "idle", now, now),
                )
                self._conn.execute("COMMIT")
            except Exception:
                self._conn.execute("ROLLBACK")
                raise
        return self.get_work(wid, owner_id=owner_id)  # type: ignore[return-value]

    def get_work(self, work_id: str, *, owner_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM works WHERE id = ? AND owner_id = ?",
                (work_id, owner_id),
            ).fetchone()
            return dict(row) if row else None

    def list_works(
        self,
        *,
        owner_id: str,
        include_archived: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict[str, Any]]:
        q = "SELECT * FROM works WHERE owner_id = ?"
        args: list[Any] = [owner_id]
        if not include_archived:
            q += " AND archived = 0"
        q += " ORDER BY pinned DESC, updated_at DESC LIMIT ? OFFSET ?"
        args.extend([limit, offset])
        with self._lock:
            return [dict(r) for r in self._conn.execute(q, args)]

    def update_work(
        self,
        work_id: str,
        *,
        owner_id: str,
        title: str | None = None,
        pinned: bool | None = None,
        archived: bool | None = None,
        state: str | None = None,
    ) -> dict[str, Any] | None:
        fields = []
        args: list[Any] = []
        if title is not None:
            fields.append("title = ?")
            args.append(title)
        if pinned is not None:
            fields.append("pinned = ?")
            args.append(1 if pinned else 0)
        if archived is not None:
            fields.append("archived = ?")
            args.append(1 if archived else 0)
        if state is not None:
            fields.append("state = ?")
            args.append(state)
        if not fields:
            return self.get_work(work_id, owner_id=owner_id)
        fields.append("updated_at = ?")
        args.append(time.time())
        args.extend([work_id, owner_id])
        with self._lock:
            cur = self._conn.execute(
                f"UPDATE works SET {', '.join(fields)} WHERE id = ? AND owner_id = ?",
                args,
            )
            if cur.rowcount == 0:
                return None
        return self.get_work(work_id, owner_id=owner_id)

    def delete_work(self, work_id: str, *, owner_id: str) -> bool:
        with self._lock:
            self._conn.execute("BEGIN IMMEDIATE")
            try:
                row = self._conn.execute(
                    "SELECT id FROM works WHERE id = ? AND owner_id = ?",
                    (work_id, owner_id),
                ).fetchone()
                if not row:
                    self._conn.execute("ROLLBACK")
                    return False
                self._conn.execute("DELETE FROM works WHERE id = ? AND owner_id = ?", (work_id, owner_id))
                self._conn.execute("COMMIT")
                return True
            except Exception:
                self._conn.execute("ROLLBACK")
                raise

    def search_works(
        self,
        *,
        owner_id: str,
        query: str,
        limit: int = 30,
    ) -> list[dict[str, Any]]:
        """Recherche titre (toujours) + contenu déchiffré borné (owner only)."""
        q = (query or "").strip()
        if not q:
            return []
        needle = q.casefold()
        with self._lock:
            title_hits = [
                dict(r)
                for r in self._conn.execute(
                    "SELECT * FROM works WHERE owner_id = ? AND archived = 0 AND lower(title) LIKE ? "
                    "ORDER BY pinned DESC, updated_at DESC LIMIT ?",
                    (owner_id, f"%{needle}%", limit),
                )
            ]
            # Contenu : déchiffrement temporaire borné (pas d'index FTS clair).
            content_hits: list[dict[str, Any]] = []
            if len(title_hits) < limit:
                rows = self._conn.execute(
                    "SELECT m.conversation_id, m.content_enc, m.role, w.id AS work_id, w.title, w.updated_at, w.pinned "
                    "FROM messages m JOIN conversations c ON c.id = m.conversation_id "
                    "JOIN works w ON w.id = c.work_id "
                    "WHERE m.owner_id = ? AND w.archived = 0 AND m.role != 'system' "
                    "ORDER BY m.created_at DESC LIMIT 400",
                    (owner_id,),
                ).fetchall()
                seen = {h["id"] for h in title_hits}
                for r in rows:
                    if r["work_id"] in seen:
                        continue
                    try:
                        text = self._dec(r["content_enc"])
                    except Exception:  # noqa: BLE001
                        continue
                    if needle in text.casefold():
                        excerpt = text[:160]
                        content_hits.append(
                            {
                                "id": r["work_id"],
                                "title": r["title"],
                                "updated_at": r["updated_at"],
                                "pinned": r["pinned"],
                                "match": "content",
                                "excerpt": excerpt,
                                "primary_conversation_id": r["conversation_id"],
                            }
                        )
                        seen.add(r["work_id"])
                        if len(title_hits) + len(content_hits) >= limit:
                            break
            for h in title_hits:
                h["match"] = "title"
            return title_hits + content_hits

    # --- Conversations / messages ---
    def get_conversation(self, conversation_id: str, *, owner_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM conversations WHERE id = ? AND owner_id = ?",
                (conversation_id, owner_id),
            ).fetchone()
            return dict(row) if row else None

    def conversation_for_work(self, work_id: str, *, owner_id: str) -> dict[str, Any] | None:
        work = self.get_work(work_id, owner_id=owner_id)
        if not work:
            return None
        cid = work.get("primary_conversation_id")
        if not cid:
            return None
        return self.get_conversation(cid, owner_id=owner_id)

    def next_ordinal(self, conversation_id: str) -> int:
        with self._lock:
            row = self._conn.execute(
                "SELECT COALESCE(MAX(ordinal), -1) AS m FROM messages WHERE conversation_id = ?",
                (conversation_id,),
            ).fetchone()
            return int(row["m"]) + 1

    def find_user_message_by_request_id(
        self,
        *,
        conversation_id: str,
        owner_id: str,
        request_id: str,
    ) -> dict[str, Any] | None:
        rid = (request_id or "").strip()
        if not rid:
            return None
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM messages WHERE conversation_id = ? AND owner_id = ? AND request_id = ? AND role = 'user' "
                "ORDER BY ordinal ASC LIMIT 1",
                (conversation_id, owner_id, rid),
            ).fetchone()
            if not row:
                return None
            content = row["content_plain_system"] if row["role"] == "system" else self._dec(row["content_enc"])
            return {
                "id": row["id"],
                "role": row["role"],
                "content": content,
                "status": row["status"],
                "ordinal": row["ordinal"],
                "createdAt": row["created_at"],
                "requestId": row["request_id"],
                "generationId": row["generation_id"],
            }

    def append_message(
        self,
        *,
        conversation_id: str,
        owner_id: str,
        role: str,
        content: str,
        status: str = "complete",
        request_id: str | None = None,
        message_id: str | None = None,
        generation_id: str | None = None,
        ordinal: int | None = None,
    ) -> dict[str, Any]:
        if role == "system":
            # Les instructions système restent contrôlées ; stockées en clair technique non exposé UI.
            content_enc = None
            content_plain_system = content
        else:
            content_enc = self._enc(content)
            content_plain_system = None
        mid = message_id or uuid.uuid4().hex
        now = time.time()
        ord_v = self.next_ordinal(conversation_id) if ordinal is None else ordinal
        with self._lock:
            self._conn.execute("BEGIN IMMEDIATE")
            try:
                conv = self._conn.execute(
                    "SELECT work_id FROM conversations WHERE id = ? AND owner_id = ?",
                    (conversation_id, owner_id),
                ).fetchone()
                if not conv:
                    raise KeyError("conversation introuvable")
                self._conn.execute(
                    "INSERT INTO messages(id, conversation_id, owner_id, role, content_enc, content_plain_system, ordinal, created_at, request_id, status, generation_id) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        mid,
                        conversation_id,
                        owner_id,
                        role,
                        content_enc,
                        content_plain_system,
                        ord_v,
                        now,
                        request_id,
                        status,
                        generation_id,
                    ),
                )
                self._conn.execute(
                    "UPDATE conversations SET updated_at = ? WHERE id = ? AND owner_id = ?",
                    (now, conversation_id, owner_id),
                )
                self._conn.execute(
                    "UPDATE works SET updated_at = ? WHERE id = ? AND owner_id = ?",
                    (now, conv["work_id"], owner_id),
                )
                self._conn.execute("COMMIT")
            except Exception:
                self._conn.execute("ROLLBACK")
                raise
        return {
            "id": mid,
            "conversationId": conversation_id,
            "role": role,
            "content": content if role != "system" else "",
            "status": status,
            "ordinal": ord_v,
            "createdAt": now,
            "requestId": request_id,
        }

    def update_message_content(
        self,
        message_id: str,
        *,
        owner_id: str,
        content: str | None = None,
        status: str | None = None,
    ) -> bool:
        with self._lock:
            row = self._conn.execute(
                "SELECT role FROM messages WHERE id = ? AND owner_id = ?",
                (message_id, owner_id),
            ).fetchone()
            if not row:
                return False
            fields = []
            args: list[Any] = []
            if content is not None and row["role"] != "system":
                fields.append("content_enc = ?")
                args.append(self._enc(content))
            if status is not None:
                fields.append("status = ?")
                args.append(status)
            if not fields:
                return True
            args.extend([message_id, owner_id])
            self._conn.execute(
                f"UPDATE messages SET {', '.join(fields)} WHERE id = ? AND owner_id = ?",
                args,
            )
            return True

    def list_messages(
        self,
        conversation_id: str,
        *,
        owner_id: str,
        limit: int = 100,
        before_ordinal: int | None = None,
        include_system: bool = False,
    ) -> list[dict[str, Any]]:
        q = "SELECT * FROM messages WHERE conversation_id = ? AND owner_id = ?"
        args: list[Any] = [conversation_id, owner_id]
        if not include_system:
            q += " AND role != 'system'"
        if before_ordinal is not None:
            q += " AND ordinal < ?"
            args.append(before_ordinal)
        q += " ORDER BY ordinal DESC LIMIT ?"
        args.append(limit)
        with self._lock:
            rows = list(self._conn.execute(q, args))
        out = []
        for r in reversed(rows):
            content = r["content_plain_system"] if r["role"] == "system" else self._dec(r["content_enc"])
            out.append(
                {
                    "id": r["id"],
                    "role": r["role"],
                    "content": content,
                    "status": r["status"],
                    "ordinal": r["ordinal"],
                    "createdAt": r["created_at"],
                    "requestId": r["request_id"],
                    "generationId": r["generation_id"],
                }
            )
        return out

    def create_generation(self, **fields: Any) -> dict[str, Any]:
        gid = fields.get("id") or uuid.uuid4().hex
        with self._lock:
            self._conn.execute(
                "INSERT INTO generations(id, request_id, conversation_id, owner_id, user_message_id, assistant_message_id, model, config_json, prompt_revision, personality_revision, started_at, ended_at, status, error_json, tech_json) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    gid,
                    fields["request_id"],
                    fields["conversation_id"],
                    fields["owner_id"],
                    fields.get("user_message_id"),
                    fields.get("assistant_message_id"),
                    fields.get("model"),
                    json.dumps(fields.get("config") or {}, ensure_ascii=False),
                    fields.get("prompt_revision"),
                    fields.get("personality_revision"),
                    fields.get("started_at") or time.time(),
                    fields.get("ended_at"),
                    fields.get("status") or "streaming",
                    json.dumps(fields.get("error"), ensure_ascii=False) if fields.get("error") else None,
                    json.dumps(fields.get("tech") or {}, ensure_ascii=False),
                ),
            )
        return {"id": gid, **fields}

    def finalize_generation(
        self,
        generation_id: str,
        *,
        owner_id: str,
        status: str,
        error: dict | None = None,
    ) -> None:
        with self._lock:
            self._conn.execute(
                "UPDATE generations SET status = ?, ended_at = ?, error_json = ? WHERE id = ? AND owner_id = ?",
                (
                    status,
                    time.time(),
                    json.dumps(error, ensure_ascii=False) if error else None,
                    generation_id,
                    owner_id,
                ),
            )

    def mark_streaming_uncertain_on_startup(self) -> int:
        """Après crash : les messages streaming deviennent uncertain."""
        with self._lock:
            cur = self._conn.execute(
                "UPDATE messages SET status = 'uncertain' WHERE status = 'streaming'"
            )
            self._conn.execute(
                "UPDATE generations SET status = 'uncertain', ended_at = COALESCE(ended_at, ?) WHERE status = 'streaming'",
                (time.time(),),
            )
            self._conn.execute(
                "UPDATE conversations SET state = 'idle', active_request_id = NULL WHERE state = 'generating'"
            )
            return int(cur.rowcount)

    def export_work(self, work_id: str, *, owner_id: str) -> dict[str, Any] | None:
        work = self.get_work(work_id, owner_id=owner_id)
        if not work:
            return None
        conv = self.conversation_for_work(work_id, owner_id=owner_id)
        messages = []
        if conv:
            messages = self.list_messages(conv["id"], owner_id=owner_id, limit=10000)
        return {
            "format": "momentum.assistant.work.export",
            "formatVersion": 1,
            "exportedAt": time.time(),
            "warning": "Peut contenir des informations personnelles.",
            "work": {
                "id": work["id"],
                "title": work["title"],
                "createdAt": work["created_at"],
                "updatedAt": work["updated_at"],
                "state": work["state"],
            },
            "conversation": {"id": conv["id"]} if conv else None,
            "messages": messages,
        }
