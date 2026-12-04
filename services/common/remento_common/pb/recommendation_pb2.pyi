from . import common_pb2 as _common_pb2
from google.protobuf.internal import containers as _containers
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Iterable as _Iterable, Mapping as _Mapping, Optional as _Optional, Union as _Union

DESCRIPTOR: _descriptor.FileDescriptor

class RecommendRequest(_message.Message):
    __slots__ = ("user_id", "limit", "type")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    LIMIT_FIELD_NUMBER: _ClassVar[int]
    TYPE_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    limit: int
    type: str
    def __init__(self, user_id: _Optional[int] = ..., limit: _Optional[int] = ..., type: _Optional[str] = ...) -> None: ...

class Recommendation(_message.Message):
    __slots__ = ("item", "score", "reason")
    ITEM_FIELD_NUMBER: _ClassVar[int]
    SCORE_FIELD_NUMBER: _ClassVar[int]
    REASON_FIELD_NUMBER: _ClassVar[int]
    item: _common_pb2.CatalogItem
    score: int
    reason: str
    def __init__(self, item: _Optional[_Union[_common_pb2.CatalogItem, _Mapping]] = ..., score: _Optional[int] = ..., reason: _Optional[str] = ...) -> None: ...

class RecommendList(_message.Message):
    __slots__ = ("items", "cpti_code", "top_genres")
    ITEMS_FIELD_NUMBER: _ClassVar[int]
    CPTI_CODE_FIELD_NUMBER: _ClassVar[int]
    TOP_GENRES_FIELD_NUMBER: _ClassVar[int]
    items: _containers.RepeatedCompositeFieldContainer[Recommendation]
    cpti_code: str
    top_genres: _containers.RepeatedScalarFieldContainer[str]
    def __init__(self, items: _Optional[_Iterable[_Union[Recommendation, _Mapping]]] = ..., cpti_code: _Optional[str] = ..., top_genres: _Optional[_Iterable[str]] = ...) -> None: ...
