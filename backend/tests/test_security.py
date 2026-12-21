from app.utils.security import hash_password, verify_password


def test_password_hash_is_not_plain_text():
    password = "StrongPassword123!"
    hashed = hash_password(password)

    assert hashed != password


def test_correct_password_verification():
    password = "StrongPassword123!"
    hashed = hash_password(password)

    assert verify_password(password, hashed) is True


def test_wrong_password_verification():
    password = "StrongPassword123!"
    hashed = hash_password(password)

    assert verify_password("WrongPassword123!", hashed) is False