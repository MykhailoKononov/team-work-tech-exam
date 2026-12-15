from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app import crud
from app.crud import SortField
from app.database import get_db
from app.models import Student
from app.schemas import Stats, StudentCreate, StudentPage, StudentRead, StudentUpdate

router = APIRouter(prefix="/api/students", tags=["Students"])

DB = Annotated[Session, Depends(get_db)]


def get_student_or_404(student_id: int, db: DB) -> Student:
    student = crud.get_student(db, student_id)
    if student is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Student {student_id} not found")
    return student


ExistingStudent = Annotated[Student, Depends(get_student_or_404)]


def ensure_email_free(db: Session, email: str, exclude_id: int | None = None) -> None:
    existing = crud.get_student_by_email(db, email)
    if existing and existing.id != exclude_id:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Email {email} is already in use")


@router.get("", response_model=StudentPage, summary="List students")
def list_students(
    db: DB,
    search: Annotated[str | None, Query(description="Matches first/last name or email")] = None,
    group: str | None = None,
    year: Annotated[int | None, Query(ge=1, le=5)] = None,
    sort: SortField = SortField.id,
    desc: bool = False,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    items, total = crud.list_students(
        db, search=search, group=group, year=year, sort=sort, desc=desc, limit=limit, offset=offset
    )
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/stats", response_model=Stats, summary="Aggregate statistics")
def get_stats(db: DB):
    return crud.stats(db)


@router.get("/{student_id}", response_model=StudentRead, summary="Get one student")
def get_student(student: ExistingStudent):
    return student


@router.post(
    "", response_model=StudentRead, status_code=status.HTTP_201_CREATED, summary="Create a student"
)
def create_student(data: StudentCreate, db: DB):
    ensure_email_free(db, data.email)
    return crud.create_student(db, data)


@router.patch("/{student_id}", response_model=StudentRead, summary="Update a student")
def update_student(data: StudentUpdate, db: DB, student: ExistingStudent):
    if data.email is not None:
        ensure_email_free(db, data.email, exclude_id=student.id)
    return crud.update_student(db, student, data)


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a student")
def delete_student(db: DB, student: ExistingStudent):
    crud.delete_student(db, student)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
