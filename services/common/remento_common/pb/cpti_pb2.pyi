from . import common_pb2 as _common_pb2
from google.protobuf.internal import containers as _containers
from google.protobuf import descriptor as _descriptor
from google.protobuf import message as _message
from typing import ClassVar as _ClassVar, Iterable as _Iterable, Mapping as _Mapping, Optional as _Optional, Union as _Union

DESCRIPTOR: _descriptor.FileDescriptor

class CptiAxis(_message.Message):
    __slots__ = ("key", "left", "right", "left_label", "right_label", "left_score", "right_score", "picked")
    KEY_FIELD_NUMBER: _ClassVar[int]
    LEFT_FIELD_NUMBER: _ClassVar[int]
    RIGHT_FIELD_NUMBER: _ClassVar[int]
    LEFT_LABEL_FIELD_NUMBER: _ClassVar[int]
    RIGHT_LABEL_FIELD_NUMBER: _ClassVar[int]
    LEFT_SCORE_FIELD_NUMBER: _ClassVar[int]
    RIGHT_SCORE_FIELD_NUMBER: _ClassVar[int]
    PICKED_FIELD_NUMBER: _ClassVar[int]
    key: str
    left: str
    right: str
    left_label: str
    right_label: str
    left_score: int
    right_score: int
    picked: str
    def __init__(self, key: _Optional[str] = ..., left: _Optional[str] = ..., right: _Optional[str] = ..., left_label: _Optional[str] = ..., right_label: _Optional[str] = ..., left_score: _Optional[int] = ..., right_score: _Optional[int] = ..., picked: _Optional[str] = ...) -> None: ...

class CptiResult(_message.Message):
    __slots__ = ("code", "axes", "title", "description", "keywords", "enough_data")
    CODE_FIELD_NUMBER: _ClassVar[int]
    AXES_FIELD_NUMBER: _ClassVar[int]
    TITLE_FIELD_NUMBER: _ClassVar[int]
    DESCRIPTION_FIELD_NUMBER: _ClassVar[int]
    KEYWORDS_FIELD_NUMBER: _ClassVar[int]
    ENOUGH_DATA_FIELD_NUMBER: _ClassVar[int]
    code: str
    axes: _containers.RepeatedCompositeFieldContainer[CptiAxis]
    title: str
    description: str
    keywords: _containers.RepeatedScalarFieldContainer[str]
    enough_data: bool
    def __init__(self, code: _Optional[str] = ..., axes: _Optional[_Iterable[_Union[CptiAxis, _Mapping]]] = ..., title: _Optional[str] = ..., description: _Optional[str] = ..., keywords: _Optional[_Iterable[str]] = ..., enough_data: bool = ...) -> None: ...

class PointTx(_message.Message):
    __slots__ = ("amount", "reason", "created_at")
    AMOUNT_FIELD_NUMBER: _ClassVar[int]
    REASON_FIELD_NUMBER: _ClassVar[int]
    CREATED_AT_FIELD_NUMBER: _ClassVar[int]
    amount: int
    reason: str
    created_at: str
    def __init__(self, amount: _Optional[int] = ..., reason: _Optional[str] = ..., created_at: _Optional[str] = ...) -> None: ...

class PointBalance(_message.Message):
    __slots__ = ("balance", "earned_total", "history", "awarded")
    BALANCE_FIELD_NUMBER: _ClassVar[int]
    EARNED_TOTAL_FIELD_NUMBER: _ClassVar[int]
    HISTORY_FIELD_NUMBER: _ClassVar[int]
    AWARDED_FIELD_NUMBER: _ClassVar[int]
    balance: int
    earned_total: int
    history: _containers.RepeatedCompositeFieldContainer[PointTx]
    awarded: int
    def __init__(self, balance: _Optional[int] = ..., earned_total: _Optional[int] = ..., history: _Optional[_Iterable[_Union[PointTx, _Mapping]]] = ..., awarded: _Optional[int] = ...) -> None: ...

class AwardRequest(_message.Message):
    __slots__ = ("user_id", "reason", "ref_id")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    REASON_FIELD_NUMBER: _ClassVar[int]
    REF_ID_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    reason: str
    ref_id: int
    def __init__(self, user_id: _Optional[int] = ..., reason: _Optional[str] = ..., ref_id: _Optional[int] = ...) -> None: ...

class ShopItem(_message.Message):
    __slots__ = ("id", "name", "kind", "price", "owned", "equipped", "preview", "description")
    ID_FIELD_NUMBER: _ClassVar[int]
    NAME_FIELD_NUMBER: _ClassVar[int]
    KIND_FIELD_NUMBER: _ClassVar[int]
    PRICE_FIELD_NUMBER: _ClassVar[int]
    OWNED_FIELD_NUMBER: _ClassVar[int]
    EQUIPPED_FIELD_NUMBER: _ClassVar[int]
    PREVIEW_FIELD_NUMBER: _ClassVar[int]
    DESCRIPTION_FIELD_NUMBER: _ClassVar[int]
    id: str
    name: str
    kind: str
    price: int
    owned: bool
    equipped: bool
    preview: str
    description: str
    def __init__(self, id: _Optional[str] = ..., name: _Optional[str] = ..., kind: _Optional[str] = ..., price: _Optional[int] = ..., owned: bool = ..., equipped: bool = ..., preview: _Optional[str] = ..., description: _Optional[str] = ...) -> None: ...

class ShopList(_message.Message):
    __slots__ = ("items", "balance")
    ITEMS_FIELD_NUMBER: _ClassVar[int]
    BALANCE_FIELD_NUMBER: _ClassVar[int]
    items: _containers.RepeatedCompositeFieldContainer[ShopItem]
    balance: int
    def __init__(self, items: _Optional[_Iterable[_Union[ShopItem, _Mapping]]] = ..., balance: _Optional[int] = ...) -> None: ...

class ShopItemRequest(_message.Message):
    __slots__ = ("user_id", "item_id")
    USER_ID_FIELD_NUMBER: _ClassVar[int]
    ITEM_ID_FIELD_NUMBER: _ClassVar[int]
    user_id: int
    item_id: str
    def __init__(self, user_id: _Optional[int] = ..., item_id: _Optional[str] = ...) -> None: ...

class PurchaseReply(_message.Message):
    __slots__ = ("ok", "message", "balance", "item")
    OK_FIELD_NUMBER: _ClassVar[int]
    MESSAGE_FIELD_NUMBER: _ClassVar[int]
    BALANCE_FIELD_NUMBER: _ClassVar[int]
    ITEM_FIELD_NUMBER: _ClassVar[int]
    ok: bool
    message: str
    balance: int
    item: ShopItem
    def __init__(self, ok: bool = ..., message: _Optional[str] = ..., balance: _Optional[int] = ..., item: _Optional[_Union[ShopItem, _Mapping]] = ...) -> None: ...
