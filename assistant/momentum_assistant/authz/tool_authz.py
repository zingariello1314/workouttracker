"""Contrats d'autorisation métier factices — préparation MA4 sans accès production.

Règles impératives :
- L'identité propriétaire est dérivée côté serveur (session / durable_owner_id).
- Un owner fourni par le navigateur n'est jamais une preuve d'identité.
- Aucun accès arbitraire IndexedDB / filesystem.
- Les moteurs métier restent souverains des résultats analytiques.
- Journalisation sans secrets.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from enum import Enum
from typing import Any


class AuthzDenial(str, Enum):
    UNAUTHENTICATED = "unauthenticated"
    REVOKED = "revoked"
    UNKNOWN_OPERATION = "unknown_operation"
    SCOPE_MISMATCH = "scope_mismatch"
    ARGUMENT_INVALID = "argument_invalid"
    OWNER_MISMATCH = "owner_mismatch"
    RESOURCE_ABSENT = "resource_absent"
    RESOURCE_UNKNOWN = "resource_unknown"
    CROSS_OWNER = "cross_owner"
    LOCKED = "locked"


# Opérations explicitement autorisées (fixtures factices uniquement).
ALLOWED_OPERATIONS: frozenset[str] = frozenset(
    {
        "fixture.echo",
        "fixture.owner_probe",
        "fixture.synthetic_metric",
    }
)

ALLOWED_SCOPES: frozenset[str] = frozenset(
    {
        "assistant.work.read",
        "assistant.work.write",
        "fixture.metric.read",
    }
)


@dataclass(frozen=True)
class ToolAuthzRequest:
    """Demande d'autorisation — identité serveur uniquement."""

    operation: str
    # Identité dérivée côté serveur (jamais trustée depuis le body navigateur).
    server_owner_id: str | None
    session_revoked: bool = False
    app_locked: bool = False
    requested_scope: str | None = None
    # Arguments métier (validés ; pas d'owner client comme preuve).
    arguments: dict[str, Any] = field(default_factory=dict)
    # Corrélation
    generation_id: str | None = None
    request_id: str | None = None
    conversation_id: str | None = None
    work_id: str | None = None
    # Claim navigateur (ignoré pour l'identité ; journalisé comme non fiable).
    client_claimed_owner_id: str | None = None


@dataclass(frozen=True)
class AuthzDecision:
    allowed: bool
    operation: str
    owner_id: str | None
    denial: AuthzDenial | None = None
    resource_status: str | None = None  # authorized | absent | unknown
    correlation: dict[str, str | None] = field(default_factory=dict)
    audit: dict[str, Any] = field(default_factory=dict)

    def public(self) -> dict[str, Any]:
        d = asdict(self)
        if self.denial is not None:
            d["denial"] = self.denial.value
        # Jamais de secrets dans l'audit public.
        return d


class FakeToolAuthz:
    """Validateur d'autorisation pour outils factices (pas d'accès métier réel)."""

    def __init__(self) -> None:
        self._known_resources: dict[str, str] = {}  # resource_id -> owner_id
        self.decisions: list[AuthzDecision] = []

    def register_resource(self, resource_id: str, owner_id: str) -> None:
        self._known_resources[resource_id] = owner_id

    def authorize(self, req: ToolAuthzRequest) -> AuthzDecision:
        corr = {
            "generation_id": req.generation_id,
            "request_id": req.request_id,
            "conversation_id": req.conversation_id,
            "work_id": req.work_id,
        }
        audit: dict[str, Any] = {
            "operation": req.operation,
            "requested_scope": req.requested_scope,
            "client_claimed_owner_ignored": bool(req.client_claimed_owner_id),
            # Ne jamais journaliser de jetons / secrets.
            "has_server_owner": bool(req.server_owner_id),
        }

        def deny(reason: AuthzDenial, *, resource_status: str | None = None) -> AuthzDecision:
            d = AuthzDecision(
                allowed=False,
                operation=req.operation,
                owner_id=req.server_owner_id,
                denial=reason,
                resource_status=resource_status,
                correlation=corr,
                audit=audit,
            )
            self.decisions.append(d)
            return d

        if req.app_locked:
            return deny(AuthzDenial.LOCKED)
        if req.session_revoked:
            return deny(AuthzDenial.REVOKED)
        if not req.server_owner_id:
            return deny(AuthzDenial.UNAUTHENTICATED)
        if req.operation not in ALLOWED_OPERATIONS:
            return deny(AuthzDenial.UNKNOWN_OPERATION)
        if req.requested_scope and req.requested_scope not in ALLOWED_SCOPES:
            return deny(AuthzDenial.SCOPE_MISMATCH)

        # Validation d'arguments (schémas minimaux par opération).
        args = req.arguments or {}
        if req.operation == "fixture.echo":
            if "text" not in args or not isinstance(args.get("text"), str):
                return deny(AuthzDenial.ARGUMENT_INVALID)
        elif req.operation == "fixture.owner_probe":
            # Un owner client ne doit jamais élargir les droits.
            if args.get("ownerId") and args.get("ownerId") != req.server_owner_id:
                audit["rejected_client_owner"] = True
                return deny(AuthzDenial.OWNER_MISMATCH)
        elif req.operation == "fixture.synthetic_metric":
            rid = args.get("resourceId")
            if not isinstance(rid, str) or not rid:
                return deny(AuthzDenial.ARGUMENT_INVALID)
            if rid not in self._known_resources:
                # Distinction absente vs inconnue : ici fixture → unknown si préfixe
                # réservé, absent sinon.
                status = "unknown" if rid.startswith("unk:") else "absent"
                return deny(
                    AuthzDenial.RESOURCE_UNKNOWN
                    if status == "unknown"
                    else AuthzDenial.RESOURCE_ABSENT,
                    resource_status=status,
                )
            if self._known_resources[rid] != req.server_owner_id:
                return deny(AuthzDenial.CROSS_OWNER, resource_status="authorized_other")

        decision = AuthzDecision(
            allowed=True,
            operation=req.operation,
            owner_id=req.server_owner_id,
            denial=None,
            resource_status="authorized",
            correlation=corr,
            audit=audit,
        )
        self.decisions.append(decision)
        return decision
