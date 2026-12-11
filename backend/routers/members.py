"""Workspace member management endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

import models
import pagination as pagination_lib
import schemas
from authorization import (
    ROLE_HIERARCHY,
    Role,
    _require_member,
    require_assignable_role,
    require_permission,
    role_in_workspace,
)
from database import get_db
from dependencies import _get_workspace_or_404, get_current_user

router = APIRouter()


@router.get("/workspaces/{workspace_id}/members", response_model=list[schemas.WorkspaceMemberOut])
async def list_workspace_members(
    workspace_id: str,
    limit: int | None = pagination_lib.limit_query(),
    offset: int | None = pagination_lib.offset_query(),
    current_user: dict = Depends(require_permission("workspace.manage_members")),
    db: Session = Depends(get_db),
):
    """List all members of a workspace. Requires admin or higher role.

    Pagination: ``limit`` (1..1000; default = the 1000 cap, i.e. the whole
    collection), ``offset`` (default 0).
    """
    # RBAC enforced by require_permission dependency
    _get_workspace_or_404(db, workspace_id)
    _limit, _offset = pagination_lib.parse_list_params(limit, offset)
    members = (
        db.query(models.WorkspaceMembership)
        .options(selectinload(models.WorkspaceMembership.user))
        .filter(models.WorkspaceMembership.workspace_id == workspace_id)
        .order_by(models.WorkspaceMembership.joined_at.asc())
        .offset(_offset)
        .limit(_limit)
        .all()
    )
    return members


@router.get(
    "/workspaces/{workspace_id}/directory", response_model=list[schemas.DirectoryEntryOut]
)
async def list_workspace_directory(
    workspace_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Who can be assigned work here: a user id and a display name, nothing else.

    The member list above is an admin surface (`workspace.manage_members`) that
    also carries emails and roles. An assignee picker needs neither, and gating
    it on ``manage_members`` left every ordinary member with an empty dropdown —
    a bug that looked like "there is nobody to assign" (FE-11).

    Guests are refused for the same reason they cannot list events: they sit
    outside the team's working set. A non-member fails ``_require_member``.
    """
    _get_workspace_or_404(db, workspace_id)
    membership = _require_member(workspace_id, current_user["id"], db)
    role = Role(membership.role) if membership.role in [r.value for r in Role] else Role.GUEST
    if ROLE_HIERARCHY[role] < ROLE_HIERARCHY[Role.MEMBER]:
        raise HTTPException(status_code=403, detail="Guests cannot list the workspace directory")

    rows = (
        db.query(models.WorkspaceMembership)
        .options(selectinload(models.WorkspaceMembership.user))
        .filter(models.WorkspaceMembership.workspace_id == workspace_id)
        .order_by(models.WorkspaceMembership.joined_at.asc())
        .all()
    )
    return [
        schemas.DirectoryEntryOut(
            user_id=row.user_id,
            display_name=row.user.display_name if row.user else row.user_id,
        )
        for row in rows
    ]


@router.patch(
    "/workspaces/{workspace_id}/members/{user_id}", response_model=schemas.WorkspaceMemberOut
)
async def update_member_role(
    workspace_id: str,
    user_id: str,
    payload: schemas.MemberRoleUpdate,
    current_user: dict = Depends(require_permission("member.update_role")),
    db: Session = Depends(get_db),
):
    """Update a member's role. Requires admin or higher role. Cannot change owner role.

    The caller may only hand out a role it holds or one below it, and `owner` is
    never assignable here — it moves through `transfer-ownership` (SEC-01).
    """
    # RBAC enforced by require_permission dependency
    _get_workspace_or_404(db, workspace_id)

    membership = (
        db.query(models.WorkspaceMembership)
        .filter(
            models.WorkspaceMembership.workspace_id == workspace_id,
            models.WorkspaceMembership.user_id == user_id,
        )
        .first()
    )
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found")

    # Prevent changing owner's role
    if membership.role == Role.OWNER.value:
        raise HTTPException(status_code=403, detail="Cannot change owner's role")

    # Prevent self-demotion from owner
    if membership.user_id == current_user["id"] and membership.role == Role.OWNER.value:
        raise HTTPException(status_code=403, detail="Cannot change your own role as owner")

    # Validate role
    try:
        new_role = Role(payload.role)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid role") from None

    require_assignable_role(
        role_in_workspace(workspace_id, current_user["id"], db), new_role
    )

    membership.role = new_role.value
    db.commit()
    db.refresh(membership)
    return membership


@router.delete("/workspaces/{workspace_id}/members/{user_id}", status_code=204)
async def remove_member(
    workspace_id: str,
    user_id: str,
    current_user: dict = Depends(require_permission("member.remove")),
    db: Session = Depends(get_db),
):
    """Remove a member from the workspace. Requires admin or higher role. Cannot remove owner."""
    # RBAC enforced by require_permission dependency
    _get_workspace_or_404(db, workspace_id)

    membership = (
        db.query(models.WorkspaceMembership)
        .filter(
            models.WorkspaceMembership.workspace_id == workspace_id,
            models.WorkspaceMembership.user_id == user_id,
        )
        .first()
    )
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found")

    # Prevent removing owner
    if membership.role == Role.OWNER.value:
        raise HTTPException(status_code=403, detail="Cannot remove workspace owner")

    # Prevent self-removal if owner
    if membership.user_id == current_user["id"] and membership.role == Role.OWNER.value:
        raise HTTPException(status_code=403, detail="Cannot remove yourself as owner")

    db.delete(membership)
    db.commit()
    return None
