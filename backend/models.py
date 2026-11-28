"""Pydantic request/response models for the Idea Machine API."""

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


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


class GenerateRequest(BaseModel):
    # Strip spaces first, so a whitespace-only topic fails the min_length check.
    model_config = ConfigDict(str_strip_whitespace=True)

    topic: str = Field(min_length=1, max_length=200)
    content_type: ContentType
    tone: Tone


class Description(BaseModel):
    hook: str = Field(min_length=1)
    summary: str = Field(min_length=1)
    cta: str = Field(min_length=1)


class ReleaseKit(BaseModel):
    """The full output. The counts are enforced here, after the AI responds."""

    titles: list[str] = Field(min_length=8, max_length=8)
    description: Description
    hashtags: list[str] = Field(min_length=15, max_length=15)
