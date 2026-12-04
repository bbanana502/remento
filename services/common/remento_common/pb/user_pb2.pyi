from . import common_pb2 as _common_pb2
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Mapping as _Mapping, Optional as _Optional, Union as _Union

DESCRIPTOR: _descriptor.FileDescriptor

class User(_message.Message):
    __slots__ = ("id", "email", "nickname", "bio", "avatar_frame", "theme", "badge", "created_at")
    ID_FIELD_NUMBER: _ClassVar[int]
    EMAIL_FIELD_NUMBER: _ClassVar[int]
    NICKNAME_FIELD_NUMBER: _ClassVar[int]
    BIO_FIELD_NUMBER: _ClassVar[int]
    AVATAR_FRAME_FIELD_NUMBER: _ClassVar[int]
    THEME_FIELD_NUMBER: _ClassVar[int]
    BADGE_FIELD_NUMBER: _ClassVar[int]
    CREATED_AT_FIELD_NUMBER: _ClassVar[int]
    id: int
    email: str
    nickname: str
    bio: str
    avatar_frame: str
    theme: str
    badge: str
    created_at: str
    def __init__(self, id: _Optional[int] = ..., email: _Optional[str] = ..., nickname: _Optional[str] = ..., bio: _Optional[str] = ..., avatar_frame: _Optional[str] = ..., theme: _Optional[str] = ..., badge: _Optional[str] = ..., created_at: _Optional[str] = ...) -> None: ...

class SignUpRequest(_message.Message):
    __slots__ = ("email", "password", "nickname")
    EMAIL_FIELD_NUMBER: _ClassVar[int]
    PASSWORD_FIELD_NUMBER: _ClassVar[int]
    NICKNAME_FIELD_NUMBER: _ClassVar[int]
    email: str
    password: str
    nickname: str
    def __init__(self, email: _Optional[str] = ..., password: _Optional[str] = ..., nickname: _Optional[str] = ...) -> None: ...

class LoginRequest(_message.Message):
    __slots__ = ("email", "password")
    EMAIL_FIELD_NUMBER: _ClassVar[int]
    PASSWORD_FIELD_NUMBER: _ClassVar[int]
    email: str
    password: str
    def __init__(self, email: _Optional[str] = ..., password: _Optional[str] = ...) -> None: ...

class AuthReply(_message.Message):
    __slots__ = ("token", "user")
    TOKEN_FIELD_NUMBER: _ClassVar[int]
    USER_FIELD_NUMBER: _ClassVar[int]
    token: str
    user: User
    def __init__(self, token: _Optional[str] = ..., user: _Optional[_Union[User, _Mapping]] = ...) -> None: ...

class VerifyTokenRequest(_message.Message):
    __slots__ = ("token",)
    TOKEN_FIELD_NUMBER: _ClassVar[int]
    token: str
    def __init__(self, token: _Optional[str] = ...) -> None: ...

class UpdateProfileRequest(_message.Message):
    __slots__ = ("user_id", "nickname", "bio")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    NICKNAME_FIELD_NUMBER: _ClassVar[int]
    BIO_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    nickname: str
    bio: str
    def __init__(self, user_id: _Optional[int] = ..., nickname: _Optional[str] = ..., bio: _Optional[str] = ...) -> None: ...

class SetCosmeticsRequest(_message.Message):
    __slots__ = ("user_id", "avatar_frame", "theme", "badge")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    AVATAR_FRAME_FIELD_NUMBER: _ClassVar[int]
    THEME_FIELD_NUMBER: _ClassVar[int]
    BADGE_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    avatar_frame: str
    theme: str
    badge: str
    def __init__(self, user_id: _Optional[int] = ..., avatar_frame: _Optional[str] = ..., theme: _Optional[str] = ..., badge: _Optional[str] = ...) -> None: ...

class GoogleLoginRequest(_message.Message):
    __slots__ = ("id_token",)
    ID_TOKEN_FIELD_NUMBER: _ClassVar[int]
    id_token: str
    def __init__(self, id_token: _Optional[str] = ...) -> None: ...

class GoogleAuthReply(_message.Message):
    __slots__ = ("token", "user", "is_new")
    TOKEN_FIELD_NUMBER: _ClassVar[int]
    USER_FIELD_NUMBER: _ClassVar[int]
    IS_NEW_FIELD_NUMBER: _ClassVar[int]
    token: str
    user: User
    is_new: bool
    def __init__(self, token: _Optional[str] = ..., user: _Optional[_Union[User, _Mapping]] = ..., is_new: bool = ...) -> None: ...

class AuthConfigReply(_message.Message):
    __slots__ = ("google_client_id",)
    GOOGLE_CLIENT_ID_FIELD_NUMBER: _ClassVar[int]
    google_client_id: str
    def __init__(self, google_client_id: _Optional[str] = ...) -> None: ...
