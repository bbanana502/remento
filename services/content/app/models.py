from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from remento_common.timeutil import utcnow


class Base(DeclarativeBase):
    pass


class CatalogRow(Base):
    __tablename__ = "catalog_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(120), index=True)
    type: Mapped[str] = mapped_column(String(20), index=True)
    genres: Mapped[list] = mapped_column(JSON, default=list)
    creator: Mapped[str] = mapped_column(String(80), default="")
    year: Mapped[int] = mapped_column(Integer, default=0)
    total_units: Mapped[int] = mapped_column(Integer, default=0)
    unit_label: Mapped[str] = mapped_column(String(10), default="화")
    synopsis: Mapped[str] = mapped_column(Text, default="")
    world: Mapped[str] = mapped_column(String(20), default="standalone")
    cover_color: Mapped[str] = mapped_column(String(10), default="#5B3FD6")
    format: Mapped[str] = mapped_column(String(10), default="video")


class LibraryRow(Base):
    __tablename__ = "library_entries"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True)
    catalog_id: Mapped[int] = mapped_column(ForeignKey("catalog_items.id"))
    position: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="watching")
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_activity_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    item: Mapped[CatalogRow] = relationship(lazy="joined")


class ReviewRow(Base):
    __tablename__ = "reviews"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True)
    entry_id: Mapped[int] = mapped_column(ForeignKey("library_entries.id"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    characters: Mapped[list] = mapped_column(JSON, default=list)
    relations: Mapped[list] = mapped_column(JSON, default=list)
    events: Mapped[list] = mapped_column(JSON, default=list)
    review_text: Mapped[str] = mapped_column(Text, default="")
    rating: Mapped[int] = mapped_column(Integer, default=0)
    focus: Mapped[str] = mapped_column(String(10), default="story")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    entry: Mapped[LibraryRow] = relationship(lazy="joined")


class ActivityRow(Base):
    __tablename__ = "activities"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True)
    kind: Mapped[str] = mapped_column(String(10))       # watch | review | recap
    entry_id: Mapped[int] = mapped_column(Integer, default=0)
    minutes: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
