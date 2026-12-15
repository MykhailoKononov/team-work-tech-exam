"""Fill the database with demo students:  python -m app.seed"""

from app.database import Base, SessionLocal, engine
from app.models import Student

DEMO = [
    ("Anna", "Kowalska", "CS-21", 2, 4.6),
    ("Jan", "Nowak", "CS-21", 2, 3.8),
    ("Maria", "Wiśniewska", "CS-22", 1, 4.9),
    ("Piotr", "Wójcik", "CS-22", 1, 3.2),
    ("Olena", "Shevchenko", "BA-11", 3, 4.1),
    ("Mykola", "Kovalenko", "BA-11", 3, None),
    ("Katarzyna", "Lewandowska", "IT-31", 4, 4.4),
    ("Tomasz", "Zieliński", "IT-31", 4, 3.5),
]

_ASCII = str.maketrans("ąćęłńóśźżĄĆĘŁŃÓŚŹŻ", "acelnoszzACELNOSZZ")


def _email(first: str, last: str) -> str:
    return f"{first}.{last}".translate(_ASCII).lower() + "@stu.vistula.edu.pl"


def seed() -> int:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Student).count():
            return 0
        db.add_all(
            Student(first_name=f, last_name=l, email=_email(f, l), group=g, year=y, average_grade=a)
            for f, l, g, y, a in DEMO
        )
        db.commit()
    return len(DEMO)


if __name__ == "__main__":
    added = seed()
    print(f"Seeded {added} students." if added else "Database already has data, skipped.")
