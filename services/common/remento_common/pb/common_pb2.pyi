from google.protobuf.internal import containers as _containers
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Iterable as _Iterable, Optional as _Optional

DESCRIPTOR: _descriptor.FileDescriptor

class Empty(_message.Message):
    __slots__ = ()
    def __init__(self) -> None: ...

class UserId(_message.Message):
    __slots__ = ("user_id",)
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    def __init__(self, user_id: _Optional[int] = ...) -> None: ...

class Ack(_message.Message):
    __slots__ = ("ok", "message")
    OK_FIELD_NUMBER: _ClassVar[int]
    MESSAGE_FIELD_NUMBER: _ClassVar[int]
    ok: bool
    message: str
    def __init__(self, ok: bool = ..., message: _Optional[str] = ...) -> None: ...

class CatalogItem(_message.Message):
    __slots__ = ("id", "title", "type", "genres", "creator", "year", "total_units", "unit_label", "synopsis", "world", "cover_color", "format")
    ID_FIELD_NUMBER: _ClassVar[int]
    TITLE_FIELD_NUMBER: _ClassVar[int]
    TYPE_FIELD_NUMBER: _ClassVar[int]
    GENRES_FIELD_NUMBER: _ClassVar[int]
    CREATOR_FIELD_NUMBER: _ClassVar[int]
    YEAR_FIELD_NUMBER: _ClassVar[int]
    TOTAL_UNITS_FIELD_NUMBER: _ClassVar[int]
    UNIT_LABEL_FIELD_NUMBER: _ClassVar[int]
    SYNOPSIS_FIELD_NUMBER: _ClassVar[int]
    WORLD_FIELD_NUMBER: _ClassVar[int]
    COVER_COLOR_FIELD_NUMBER: _ClassVar[int]
    FORMAT_FIELD_NUMBER: _ClassVar[int]
    id: int
    title: str
    type: str
    genres: _containers.RepeatedScalarFieldContainer[str]
    creator: str
    year: int
    total_units: int
    unit_label: str
    synopsis: str
    world: str
    cover_color: str
    format: str
    def __init__(self, id: _Optional[int] = ..., title: _Optional[str] = ..., type: _Optional[str] = ..., genres: _Optional[_Iterable[str]] = ..., creator: _Optional[str] = ..., year: _Optional[int] = ..., total_units: _Optional[int] = ..., unit_label: _Optional[str] = ..., synopsis: _Optional[str] = ..., world: _Optional[str] = ..., cover_color: _Optional[str] = ..., format: _Optional[str] = ...) -> None: ...

class Character(_message.Message):
    __slots__ = ("name", "role", "note")
    NAME_FIELD_NUMBER: _ClassVar[int]
    ROLE_FIELD_NUMBER: _ClassVar[int]
    NOTE_FIELD_NUMBER: _ClassVar[int]
    name: str
    role: str
    note: str
    def __init__(self, name: _Optional[str] = ..., role: _Optional[str] = ..., note: _Optional[str] = ...) -> None: ...

class Relation(_message.Message):
    __slots__ = ("to", "label", "kind")
    FROM_FIELD_NUMBER: _ClassVar[int]
    TO_FIELD_NUMBER: _ClassVar[int]
    LABEL_FIELD_NUMBER: _ClassVar[int]
    KIND_FIELD_NUMBER: _ClassVar[int]
    to: str
    label: str
    kind: str
    def __init__(self, to: _Optional[str] = ..., label: _Optional[str] = ..., kind: _Optional[str] = ..., **kwargs) -> None: ...

class StoryEvent(_message.Message):
    __slots__ = ("position", "title", "detail")
    POSITION_FIELD_NUMBER: _ClassVar[int]
    TITLE_FIELD_NUMBER: _ClassVar[int]
    DETAIL_FIELD_NUMBER: _ClassVar[int]
    position: int
    title: str
    detail: str
    def __init__(self, position: _Optional[int] = ..., title: _Optional[str] = ..., detail: _Optional[str] = ...) -> None: ...
