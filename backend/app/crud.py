from enum import Enum

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Student
from app.schemas import StudentCreate, StudentUpdate


class SortField(str, Enum):
    id = "id"
    last_name = "last_name"
    group = "group"
    year = "year"
    average_grade = "average_grade"
    created_at = "created_at"


def list_students(
    db: Session,
    *,
    search: str | None = None,
    group: str | None = None,
    year: int | None = None,
    sort: SortField = SortField.id,
    desc: bool = False,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[Student], int]:
    query = select(Student)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Student.first_name.ilike(pattern),
                Student.last_name.ilike(pattern),
                Student.email.ilike(pattern),
            )
        )
    if group:
        query = query.where(Student.group == group)
    if year is not None:
        query = query.where(Student.year == year)

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0

    column = getattr(Student, sort.value)
    query = query.order_by(column.desc() if desc else column.asc(), Student.id)
    items = list(db.scalars(query.limit(limit).offset(offset)))
    return items, total


def get_student(db: Session, student_id: int) -> Student | None:
    return db.get(Student, student_id)


def get_student_by_email(db: Session, email: str) -> Student | None:
    return db.scalar(select(Student).where(func.lower(Student.email) == email.lower()))


def create_student(db: Session, data: StudentCreate) -> Student:
    student = Student(**data.model_dump())
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def update_student(db: Session, student: Student, data: StudentUpdate) -> Student:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(student, field, value)
    db.commit()
    db.refresh(student)
    return student


def delete_student(db: Session, student: Student) -> None:
    db.delete(student)
    db.commit()


def _round(value: float | None) -> float | None:
    return round(value, 2) if value is not None else None


def stats(db: Session) -> dict:
    total = db.scalar(select(func.count(Student.id))) or 0
    avg = db.scalar(select(func.avg(Student.average_grade)))
    by_year = dict(
        db.execute(
            select(Student.year, func.count()).group_by(Student.year).order_by(Student.year)
        ).all()
    )
    by_group = [
        {"group": g, "count": c, "average_grade": _round(a)}
        for g, c, a in db.execute(
            select(Student.group, func.count(), func.avg(Student.average_grade))
            .group_by(Student.group)
            .order_by(Student.group)
        ).all()
    ]
    return {
        "total_students": total,
        "average_grade": _round(avg),
        "by_year": by_year,
        "by_group": by_group,
    }
