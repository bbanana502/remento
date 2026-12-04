from . import common_pb2 as _common_pb2
from google.protobuf.internal import containers as _containers
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Iterable as _Iterable, Mapping as _Mapping, Optional as _Optional, Union as _Union

DESCRIPTOR: _descriptor.FileDescriptor

class RecapRequest(_message.Message):
    __slots__ = ("user_id", "entry_id", "position", "pasted_text")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    PASTED_TEXT_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    position: int
    pasted_text: str
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ..., position: _Optional[int] = ..., pasted_text: _Optional[str] = ...) -> None: ...

class RecapReply(_message.Message):
    __slots__ = ("title", "item_type", "position", "unit_label", "spoiler_notice", "summary", "must_know", "characters", "relations", "timeline", "keywords", "provider", "source_count", "next_position")
    TITLE_FIELD_NUMBER: _ClassVar[int]
    ITEM_TYPE_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    UNIT_LABEL_FIELD_NUMBER: _ClassVar[int]
    SPOILER_NOTICE_FIELD_NUMBER: _ClassVar[int]
    SUMMARY_FIELD_NUMBER: _ClassVar[int]
    MUST_KNOW_FIELD_NUMBER: _ClassVar[int]
    CHARACTERS_FIELD_NUMBER: _ClassVar[int]
    RELATIONS_FIELD_NUMBER: _ClassVar[int]
    TIMELINE_FIELD_NUMBER: _ClassVar[int]
    KEYWORDS_FIELD_NUMBER: _ClassVar[int]
    PROVIDER_FIELD_NUMBER: _ClassVar[int]
    SOURCE_COUNT_FIELD_NUMBER: _ClassVar[int]
    NEXT_POSITION_FIELD_NUMBER: _ClassVar[int]
    title: str
    item_type: str
    position: int
    unit_label: str
    spoiler_notice: str
    summary: str
    must_know: _containers.RepeatedScalarFieldContainer[str]
    characters: _containers.RepeatedCompositeFieldContainer[_common_pb2.Character]
    relations: _containers.RepeatedCompositeFieldContainer[_common_pb2.Relation]
    timeline: _containers.RepeatedCompositeFieldContainer[_common_pb2.StoryEvent]
    keywords: _containers.RepeatedScalarFieldContainer[str]
    provider: str
    source_count: int
    next_position: int
    def __init__(self, title: _Optional[str] = ..., item_type: _Optional[str] = ..., position: _Optional[int] = ..., unit_label: _Optional[str] = ..., spoiler_notice: _Optional[str] = ..., summary: _Optional[str] = ..., must_know: _Optional[_Iterable[str]] = ..., characters: _Optional[_Iterable[_Union[_common_pb2.Character, _Mapping]]] = ..., relations: _Optional[_Iterable[_Union[_common_pb2.Relation, _Mapping]]] = ..., timeline: _Optional[_Iterable[_Union[_common_pb2.StoryEvent, _Mapping]]] = ..., keywords: _Optional[_Iterable[str]] = ..., provider: _Optional[str] = ..., source_count: _Optional[int] = ..., next_position: _Optional[int] = ...) -> None: ...

class SummarizeRequest(_message.Message):
    __slots__ = ("text", "title")
    TEXT_FIELD_NUMBER: _ClassVar[int]
    TITLE_FIELD_NUMBER: _ClassVar[int]
    text: str
    title: str
    def __init__(self, text: _Optional[str] = ..., title: _Optional[str] = ...) -> None: ...

class SummaryReply(_message.Message):
    __slots__ = ("summary", "characters", "keywords", "events", "provider")
    SUMMARY_FIELD_NUMBER: _ClassVar[int]
    CHARACTERS_FIELD_NUMBER: _ClassVar[int]
    KEYWORDS_FIELD_NUMBER: _ClassVar[int]
    EVENTS_FIELD_NUMBER: _ClassVar[int]
    PROVIDER_FIELD_NUMBER: _ClassVar[int]
    summary: str
    characters: _containers.RepeatedCompositeFieldContainer[_common_pb2.Character]
    keywords: _containers.RepeatedScalarFieldContainer[str]
    events: _containers.RepeatedCompositeFieldContainer[_common_pb2.StoryEvent]
    provider: str
    def __init__(self, summary: _Optional[str] = ..., characters: _Optional[_Iterable[_Union[_common_pb2.Character, _Mapping]]] = ..., keywords: _Optional[_Iterable[str]] = ..., events: _Optional[_Iterable[_Union[_common_pb2.StoryEvent, _Mapping]]] = ..., provider: _Optional[str] = ...) -> None: ...
