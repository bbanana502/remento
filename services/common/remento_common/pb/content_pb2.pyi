from . import common_pb2 as _common_pb2
from google.protobuf.internal import containers as _containers
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Iterable as _Iterable, Mapping as _Mapping, Optional as _Optional, Union as _Union

DESCRIPTOR: _descriptor.FileDescriptor

class SearchCatalogRequest(_message.Message):
    __slots__ = ("query", "type")
    QUERY_FIELD_NUMBER: _ClassVar[int]
    TYPE_FIELD_NUMBER: _ClassVar[int]
    query: str
    type: str
    def __init__(self, query: _Optional[str] = ..., type: _Optional[str] = ...) -> None: ...

class CatalogItemId(_message.Message):
    __slots__ = ("id",)
    ID_FIELD_NUMBER: _ClassVar[int]
    id: int
    def __init__(self, id: _Optional[int] = ...) -> None: ...

class CatalogList(_message.Message):
    __slots__ = ("items",)
    ITEMS_FIELD_NUMBER: _ClassVar[int]
    items: _containers.RepeatedCompositeFieldContainer[_common_pb2.CatalogItem]
    def __init__(self, items: _Optional[_Iterable[_Union[_common_pb2.CatalogItem, _Mapping]]] = ...) -> None: ...

class AddToLibraryRequest(_message.Message):
    __slots__ = ("user_id", "catalog_id")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    CATALOG_ID_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    catalog_id: int
    def __init__(self, user_id: _Optional[int] = ..., catalog_id: _Optional[int] = ...) -> None: ...

class LibraryEntry(_message.Message):
    __slots__ = ("id", "user_id", "item", "position", "status", "started_at", "last_activity_at", "days_since_last", "review_count")
    ID_FIELD_NUMBER: _ClassVar[int]
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ITEM_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    STATUS_FIELD_NUMBER: _ClassVar[int]
    STARTED_AT_FIELD_NUMBER: _ClassVar[int]
    LAST_ACTIVITY_AT_FIELD_NUMBER: _ClassVar[int]
    DAYS_SINCE_LAST_FIELD_NUMBER: _ClassVar[int]
    REVIEW_COUNT_FIELD_NUMBER: _ClassVar[int]
    id: int
    user_id: int
    item: _common_pb2.CatalogItem
    position: int
    status: str
    started_at: str
    last_activity_at: str
    days_since_last: int
    review_count: int
    def __init__(self, id: _Optional[int] = ..., user_id: _Optional[int] = ..., item: _Optional[_Union[_common_pb2.CatalogItem, _Mapping]] = ..., position: _Optional[int] = ..., status: _Optional[str] = ..., started_at: _Optional[str] = ..., last_activity_at: _Optional[str] = ..., days_since_last: _Optional[int] = ..., review_count: _Optional[int] = ...) -> None: ...

class LibraryList(_message.Message):
    __slots__ = ("entries",)
    ENTRIES_FIELD_NUMBER: _ClassVar[int]
    entries: _containers.RepeatedCompositeFieldContainer[LibraryEntry]
    def __init__(self, entries: _Optional[_Iterable[_Union[LibraryEntry, _Mapping]]] = ...) -> None: ...

class EntryRequest(_message.Message):
    __slots__ = ("user_id", "entry_id")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ...) -> None: ...

class UpdateProgressRequest(_message.Message):
    __slots__ = ("user_id", "entry_id", "position", "minutes")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    MINUTES_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    position: int
    minutes: int
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ..., position: _Optional[int] = ..., minutes: _Optional[int] = ...) -> None: ...

class CreateReviewRequest(_message.Message):
    __slots__ = ("user_id", "entry_id", "position", "characters", "relations", "events", "review_text", "rating", "focus")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    CHARACTERS_FIELD_NUMBER: _ClassVar[int]
    RELATIONS_FIELD_NUMBER: _ClassVar[int]
    EVENTS_FIELD_NUMBER: _ClassVar[int]
    REVIEW_TEXT_FIELD_NUMBER: _ClassVar[int]
    RATING_FIELD_NUMBER: _ClassVar[int]
    FOCUS_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    position: int
    characters: _containers.RepeatedCompositeFieldContainer[_common_pb2.Character]
    relations: _containers.RepeatedCompositeFieldContainer[_common_pb2.Relation]
    events: _containers.RepeatedCompositeFieldContainer[_common_pb2.StoryEvent]
    review_text: str
    rating: int
    focus: str
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ..., position: _Optional[int] = ..., characters: _Optional[_Iterable[_Union[_common_pb2.Character, _Mapping]]] = ..., relations: _Optional[_Iterable[_Union[_common_pb2.Relation, _Mapping]]] = ..., events: _Optional[_Iterable[_Union[_common_pb2.StoryEvent, _Mapping]]] = ..., review_text: _Optional[str] = ..., rating: _Optional[int] = ..., focus: _Optional[str] = ...) -> None: ...

class Review(_message.Message):
    __slots__ = ("id", "entry_id", "user_id", "position", "characters", "relations", "events", "review_text", "rating", "focus", "created_at", "item_title", "item_type", "unit_label")
    ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    CHARACTERS_FIELD_NUMBER: _ClassVar[int]
    RELATIONS_FIELD_NUMBER: _ClassVar[int]
    EVENTS_FIELD_NUMBER: _ClassVar[int]
    REVIEW_TEXT_FIELD_NUMBER: _ClassVar[int]
    RATING_FIELD_NUMBER: _ClassVar[int]
    FOCUS_FIELD_NUMBER: _ClassVar[int]
    CREATED_AT_FIELD_NUMBER: _ClassVar[int]
    ITEM_TITLE_FIELD_NUMBER: _ClassVar[int]
    ITEM_TYPE_FIELD_NUMBER: _ClassVar[int]
    UNIT_LABEL_FIELD_NUMBER: _ClassVar[int]
    id: int
    entry_id: int
    user_id: int
    position: int
    characters: _containers.RepeatedCompositeFieldContainer[_common_pb2.Character]
    relations: _containers.RepeatedCompositeFieldContainer[_common_pb2.Relation]
    events: _containers.RepeatedCompositeFieldContainer[_common_pb2.StoryEvent]
    review_text: str
    rating: int
    focus: str
    created_at: str
    item_title: str
    item_type: str
    unit_label: str
    def __init__(self, id: _Optional[int] = ..., entry_id: _Optional[int] = ..., user_id: _Optional[int] = ..., position: _Optional[int] = ..., characters: _Optional[_Iterable[_Union[_common_pb2.Character, _Mapping]]] = ..., relations: _Optional[_Iterable[_Union[_common_pb2.Relation, _Mapping]]] = ..., events: _Optional[_Iterable[_Union[_common_pb2.StoryEvent, _Mapping]]] = ..., review_text: _Optional[str] = ..., rating: _Optional[int] = ..., focus: _Optional[str] = ..., created_at: _Optional[str] = ..., item_title: _Optional[str] = ..., item_type: _Optional[str] = ..., unit_label: _Optional[str] = ...) -> None: ...

class ListReviewsRequest(_message.Message):
    __slots__ = ("user_id", "entry_id", "limit")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    LIMIT_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    limit: int
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ..., limit: _Optional[int] = ...) -> None: ...

class ReviewList(_message.Message):
    __slots__ = ("reviews",)
    REVIEWS_FIELD_NUMBER: _ClassVar[int]
    reviews: _containers.RepeatedCompositeFieldContainer[Review]
    def __init__(self, reviews: _Optional[_Iterable[_Union[Review, _Mapping]]] = ...) -> None: ...

class RecapSourceRequest(_message.Message):
    __slots__ = ("user_id", "entry_id", "position")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    entry_id: int
    position: int
    def __init__(self, user_id: _Optional[int] = ..., entry_id: _Optional[int] = ..., position: _Optional[int] = ...) -> None: ...

class RecapSource(_message.Message):
    __slots__ = ("entry", "position", "reviews")
    ENTRY_FIELD_NUMBER: _ClassVar[int]
    POSITION_FIELD_NUMBER: _ClassVar[int]
    REVIEWS_FIELD_NUMBER: _ClassVar[int]
    entry: LibraryEntry
    position: int
    reviews: _containers.RepeatedCompositeFieldContainer[Review]
    def __init__(self, entry: _Optional[_Union[LibraryEntry, _Mapping]] = ..., position: _Optional[int] = ..., reviews: _Optional[_Iterable[_Union[Review, _Mapping]]] = ...) -> None: ...

class RecordActivityRequest(_message.Message):
    __slots__ = ("user_id", "kind", "entry_id", "minutes")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    KIND_FIELD_NUMBER: _ClassVar[int]
    ENTRY_ID_FIELD_NUMBER: _ClassVar[int]
    MINUTES_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    kind: str
    entry_id: int
    minutes: int
    def __init__(self, user_id: _Optional[int] = ..., kind: _Optional[str] = ..., entry_id: _Optional[int] = ..., minutes: _Optional[int] = ...) -> None: ...

class ActivityRequest(_message.Message):
    __slots__ = ("user_id", "days")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    DAYS_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    days: int
    def __init__(self, user_id: _Optional[int] = ..., days: _Optional[int] = ...) -> None: ...

class DayCount(_message.Message):
    __slots__ = ("date", "count", "watch", "review", "recap")
    DATE_FIELD_NUMBER: _ClassVar[int]
    COUNT_FIELD_NUMBER: _ClassVar[int]
    WATCH_FIELD_NUMBER: _ClassVar[int]
    REVIEW_FIELD_NUMBER: _ClassVar[int]
    RECAP_FIELD_NUMBER: _ClassVar[int]
    date: str
    count: int
    watch: int
    review: int
    recap: int
    def __init__(self, date: _Optional[str] = ..., count: _Optional[int] = ..., watch: _Optional[int] = ..., review: _Optional[int] = ..., recap: _Optional[int] = ...) -> None: ...

class ActivitySummary(_message.Message):
    __slots__ = ("days", "current_streak", "longest_streak", "total", "this_week")
    DAYS_FIELD_NUMBER: _ClassVar[int]
    CURRENT_STREAK_FIELD_NUMBER: _ClassVar[int]
    LONGEST_STREAK_FIELD_NUMBER: _ClassVar[int]
    TOTAL_FIELD_NUMBER: _ClassVar[int]
    THIS_WEEK_FIELD_NUMBER: _ClassVar[int]
    days: _containers.RepeatedCompositeFieldContainer[DayCount]
    current_streak: int
    longest_streak: int
    total: int
    this_week: int
    def __init__(self, days: _Optional[_Iterable[_Union[DayCount, _Mapping]]] = ..., current_streak: _Optional[int] = ..., longest_streak: _Optional[int] = ..., total: _Optional[int] = ..., this_week: _Optional[int] = ...) -> None: ...

class KeyCount(_message.Message):
    __slots__ = ("key", "count")
    KEY_FIELD_NUMBER: _ClassVar[int]
    COUNT_FIELD_NUMBER: _ClassVar[int]
    key: str
    count: int
    def __init__(self, key: _Optional[str] = ..., count: _Optional[int] = ...) -> None: ...

class ContentStats(_message.Message):
    __slots__ = ("type_counts", "genre_counts", "format_counts", "world_counts", "focus_counts", "hour_histogram", "total_minutes", "review_count", "library_count", "done_count", "seen_catalog_ids")
    TYPE_COUNTS_FIELD_NUMBER: _ClassVar[int]
    GENRE_COUNTS_FIELD_NUMBER: _ClassVar[int]
    FORMAT_COUNTS_FIELD_NUMBER: _ClassVar[int]
    WORLD_COUNTS_FIELD_NUMBER: _ClassVar[int]
    FOCUS_COUNTS_FIELD_NUMBER: _ClassVar[int]
    HOUR_HISTOGRAM_FIELD_NUMBER: _ClassVar[int]
    TOTAL_MINUTES_FIELD_NUMBER: _ClassVar[int]
    REVIEW_COUNT_FIELD_NUMBER: _ClassVar[int]
    LIBRARY_COUNT_FIELD_NUMBER: _ClassVar[int]
    DONE_COUNT_FIELD_NUMBER: _ClassVar[int]
    SEEN_CATALOG_IDS_FIELD_NUMBER: _ClassVar[int]
    type_counts: _containers.RepeatedCompositeFieldContainer[KeyCount]
    genre_counts: _containers.RepeatedCompositeFieldContainer[KeyCount]
    format_counts: _containers.RepeatedCompositeFieldContainer[KeyCount]
    world_counts: _containers.RepeatedCompositeFieldContainer[KeyCount]
    focus_counts: _containers.RepeatedCompositeFieldContainer[KeyCount]
    hour_histogram: _containers.RepeatedScalarFieldContainer[int]
    total_minutes: int
    review_count: int
    library_count: int
    done_count: int
    seen_catalog_ids: _containers.RepeatedScalarFieldContainer[int]
    def __init__(self, type_counts: _Optional[_Iterable[_Union[KeyCount, _Mapping]]] = ..., genre_counts: _Optional[_Iterable[_Union[KeyCount, _Mapping]]] = ..., format_counts: _Optional[_Iterable[_Union[KeyCount, _Mapping]]] = ..., world_counts: _Optional[_Iterable[_Union[KeyCount, _Mapping]]] = ..., focus_counts: _Optional[_Iterable[_Union[KeyCount, _Mapping]]] = ..., hour_histogram: _Optional[_Iterable[int]] = ..., total_minutes: _Optional[int] = ..., review_count: _Optional[int] = ..., library_count: _Optional[int] = ..., done_count: _Optional[int] = ..., seen_catalog_ids: _Optional[_Iterable[int]] = ...) -> None: ...
