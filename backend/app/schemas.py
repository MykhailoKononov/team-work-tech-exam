from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

# Polish grading scale: 2.0 (fail) – 5.0 (very good)
Grade = Field(default=None, ge=2.0, le=5.0, examples=[4.5])


class StudentInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    @field_validator("email", check_fields=False)
    @classmethod
    def normalize_email(cls, value: str | None) -> str | None:
        return value.lower() if value else value


class StudentBase(StudentInput):
    first_name: str = Field(min_length=1, max_length=50, examples=["Anna"])
    last_name: str = Field(min_length=1, max_length=50, examples=["Kowalska"])
    email: EmailStr = Field(examples=["anna.kowalska@stu.vistula.edu.pl"])
    group: str = Field(min_length=1, max_length=20, examples=["CS-21"])
    year: int = Field(ge=1, le=5, examples=[2])
    average_grade: float | None = Grade


class StudentCreate(StudentBase):
    pass


class StudentUpdate(StudentInput):
    """All fields optional — only the provided ones are changed (PATCH semantics)."""

    first_name: str | None = Field(default=None, min_length=1, max_length=50)
    last_name: str | None = Field(default=None, min_length=1, max_length=50)
    email: EmailStr | None = None
    group: str | None = Field(default=None, min_length=1, max_length=20)
    year: int | None = Field(default=None, ge=1, le=5)
    average_grade: float | None = Field(default=None, ge=2.0, le=5.0)

    @model_validator(mode="after")
    def validate_changes(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update")
        for field in self.model_fields_set - {"average_grade"}:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class StudentRead(StudentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class StudentPage(BaseModel):
    items: list[StudentRead]
    total: int
    limit: int
    offset: int


class GroupStats(BaseModel):
    group: str
    count: int
    average_grade: float | None


class Stats(BaseModel):
    total_students: int
    average_grade: float | None
    by_year: dict[int, int]
    by_group: list[GroupStats]
