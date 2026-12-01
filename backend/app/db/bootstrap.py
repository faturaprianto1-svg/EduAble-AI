"""Initialize the first school and administrator in an empty database."""

from getpass import getpass

from app.core.security import hashed
from app.db.models import add, engine, first, schools, users


def main():
    email = input("Email admin: ").strip().lower()
    school = input("Nama sekolah: ").strip()
    password = getpass("Kata sandi (minimal 12 karakter): ")
    if len(password) < 12 or not school or "@" not in email:
        raise ValueError("Periksa isian.")
    with engine.begin() as c:
        if first(c, schools):
            raise ValueError("Sekolah sudah terdaftar.")
        sid = add(c, schools, name=school)
        add(
            c,
            users,
            role="admin",
            school_id=sid,
            full_name="Admin sekolah",
            email=email,
            password_hash=hashed(password),
        )


if __name__ == "__main__":
    main()
