"""Google 로그인 계정 연결 로직 테스트 (토큰 검증은 가짜로 바꿔서 DB 동작만 확인)."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.environ["REMENTO_DATA_DIR"] = tempfile.mkdtemp()
os.environ["DEMO_SEED"] = "0"
os.environ["GOOGLE_CLIENT_ID"] = "test-client.apps.googleusercontent.com"
sys.path[:0] = [str(ROOT / "services" / "common"), str(ROOT / "services" / "user")]

import grpc  # noqa: E402
import jwt  # noqa: E402

from app import main as user  # noqa: E402
from remento_common.pb import common_pb2, user_pb2  # noqa: E402


class Abort(Exception):
    pass


class Ctx:
    async def abort(self, code, msg):
        raise Abort(code, msg)


async def run():
    await user.startup()
    svc, ctx = user.UserService(), Ctx()
    assert (await svc.AuthConfig(common_pb2.Empty(), ctx)).google_client_id.startswith("test-client")

    tokens = {
        "new": {"sub": "g-1", "email": "Kim@Example.com", "email_verified": True, "name": "김태후"},
        "existing": {"sub": "g-2", "email": "old@example.com", "email_verified": True, "name": "Old"},
    }

    def fake_verify(token):
        if token not in tokens:
            raise jwt.InvalidTokenError("bad")
        return tokens[token]

    real_verify = user.verify_google_token
    user.verify_google_token = fake_verify

    r1 = await svc.GoogleLogin(user_pb2.GoogleLoginRequest(id_token="new"), ctx)
    assert r1.is_new and r1.user.email == "kim@example.com" and r1.user.nickname == "김태후" and r1.token
    r1b = await svc.GoogleLogin(user_pb2.GoogleLoginRequest(id_token="new"), ctx)
    assert not r1b.is_new and r1b.user.id == r1.user.id, "같은 Google 계정은 같은 사용자"

    # 이메일로 먼저 가입한 사용자 → Google 로그인하면 같은 계정에 연결
    su = await svc.SignUp(user_pb2.SignUpRequest(email="old@example.com", password="password123", nickname="옛계정"), ctx)
    r2 = await svc.GoogleLogin(user_pb2.GoogleLoginRequest(id_token="existing"), ctx)
    assert not r2.is_new and r2.user.id == su.user.id and r2.user.nickname == "옛계정"
    # 이메일 로그인도 그대로 됨
    assert (await svc.Login(user_pb2.LoginRequest(email="old@example.com", password="password123"), ctx)).user.id == su.user.id
    # 발급한 토큰으로 인증 확인
    assert (await svc.VerifyToken(user_pb2.VerifyTokenRequest(token=r1.token), ctx)).id == r1.user.id

    try:
        await svc.GoogleLogin(user_pb2.GoogleLoginRequest(id_token="forged"), ctx)
        raise AssertionError("위조 토큰이 통과함")
    except Abort as e:
        assert e.args[0] == grpc.StatusCode.UNAUTHENTICATED

    # 실제 검증 함수: Google 키로 서명되지 않은 토큰은 거절해야 한다
    forged = jwt.encode({"sub": "x", "email": "a@b.c", "email_verified": True,
                         "aud": "test-client.apps.googleusercontent.com", "iss": "accounts.google.com"},
                        "k", algorithm="HS256", headers={"kid": "nope"})
    try:
        real_verify(forged)
        raise AssertionError("위조 토큰이 실제 검증을 통과함")
    except (jwt.PyJWTError, jwt.PyJWKClientError):
        pass
    print("google login tests passed")


def test_google_login():
    asyncio.run(run())


if __name__ == "__main__":
    test_google_login()
