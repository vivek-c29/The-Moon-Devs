"""Pydantic request/response models for the Idea Machine API."""

from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class ContentType(str, Enum):
    song = "song"
    short_film = "short_film"
    music_video = "music_video"


class Tone(str, Enum):
    emotional = "emotional"
    hype = "hype"
    dark = "dark"
    funny = "funny"
    cinematic = "cinematic"


class Language(str, Enum):
    english = "english"
    hindi = "hindi"
    hinglish = "hinglish"


class Section(str, Enum):
    titles = "titles"
    description = "description"
    hashtags = "hashtags"
    thumbnail_texts = "thumbnail_texts"
    platform = "platform"


class GenerateRequest(BaseModel):
    # Strip spaces first, so a whitespace-only topic fails the min_length check.
    model_config = ConfigDict(str_strip_whitespace=True)

    topic: str = Field(min_length=1, max_length=200)
    content_type: ContentType
    tone: Tone
    language: Language = Language.english
    context: str | None = Field(default=None, max_length=2000)  # optional lyrics, synopsis or artist name


# Generous length caps: they never limit real AI output, but stop huge payloads in /api/regenerate.
ShortText = Annotated[str, StringConstraints(min_length=1, max_length=300)]
LongText = Annotated[str, StringConstraints(min_length=1, max_length=2000)]


class Description(BaseModel):
    hook: LongText
    summary: LongText
    cta: LongText


class Platform(BaseModel):
    """Variants for other platforms."""

    shorts_title: ShortText
    instagram_caption: LongText


class ReleaseKit(BaseModel):
    """The full output. The counts are enforced here, after the AI responds."""

    titles: list[ShortText] = Field(min_length=8, max_length=8)
    description: Description
    hashtags: list[ShortText] = Field(min_length=15, max_length=15)
    thumbnail_texts: list[ShortText] = Field(min_length=3, max_length=3)
    platform: Platform


class CurrentKit(ReleaseKit):
    # A kit made before platform variants existed (e.g. restored from history) may not have one.
    platform: Platform | None = None  # type: ignore[assignment]


class RegenerateRequest(GenerateRequest):
    section: Section
    current: CurrentKit  # the kit on screen, so the new section stays consistent and avoids repeats


class RegenerateResponse(BaseModel):
    section: Section
    value: list[str] | Description | Platform


# One-field models used as the Gemini response schema when regenerating a single section.
class TitlesOnly(BaseModel):
    titles: list[ShortText] = Field(min_length=8, max_length=8)


class DescriptionOnly(BaseModel):
    description: Description


class HashtagsOnly(BaseModel):
    hashtags: list[ShortText] = Field(min_length=15, max_length=15)


class ThumbnailTextsOnly(BaseModel):
    thumbnail_texts: list[ShortText] = Field(min_length=3, max_length=3)


class PlatformOnly(BaseModel):
    platform: Platform


SECTION_MODELS: dict[Section, type[BaseModel]] = {
    Section.titles: TitlesOnly,
    Section.description: DescriptionOnly,
    Section.hashtags: HashtagsOnly,
    Section.thumbnail_texts: ThumbnailTextsOnly,
    Section.platform: PlatformOnly,
}
