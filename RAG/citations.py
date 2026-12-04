"""Validate citations generated from the final retrieval context."""

from dataclasses import dataclass
import re


_BRACKET_TOKEN = re.compile(r"\[([^\[\]\r\n]*)\]")
_CITATION_NUMBER = re.compile(r"[1-9][0-9]*")
_CITATION_GROUP = re.compile(r"[1-9][0-9]*(?:\s*,\s*[1-9][0-9]*)+")


@dataclass(frozen=True)
class CitationValidation:
    """Result of checking an answer against the sources sent to Gemini."""

    valid: bool
    citations: tuple[int, ...]
    errors: tuple[str, ...]


def normalize_citation_groups(answer: str) -> str:
    """Expand a common grouped form such as ``[1, 2]`` into ``[1] [2]``."""
    def replace(match: re.Match[str]) -> str:
        numbers = [part.strip() for part in match.group(1).split(",")]
        return " ".join(f"[{number}]" for number in numbers)

    return re.sub(
        r"\[\s*((?:[1-9][0-9]*)(?:\s*,\s*[1-9][0-9]*)+)\s*\]",
        replace,
        answer or "",
    )


def validate_citations(answer: str, source_count: int) -> CitationValidation:
    """Ensure answer citations are numeric and point to final sources.

    The RAG contract uses citations such as ``[1]``. Any bracketed token in an
    answer is treated as a citation token so malformed references cannot pass
    through unnoticed. An answer generated with available evidence must cite
    at least one source. Answers generated without evidence are handled before
    Gemini is called and therefore normally have ``source_count == 0``.
    """
    if source_count < 0:
        raise ValueError("source_count không được âm.")

    errors: list[str] = []
    citations: list[int] = []
    for match in _BRACKET_TOKEN.finditer(answer or ""):
        token = match.group(1).strip()
        if _CITATION_NUMBER.fullmatch(token):
            token_numbers = [int(token)]
        elif _CITATION_GROUP.fullmatch(token):
            token_numbers = [int(part.strip()) for part in token.split(",")]
        else:
            errors.append("malformed_citation")
            continue
        for citation in token_numbers:
            citations.append(citation)
            if citation > source_count:
                errors.append("citation_out_of_range")

    if source_count > 0 and not citations:
        errors.append("missing_citation")
    if source_count == 0 and citations:
        errors.append("citation_without_source")
    unique_errors = tuple(dict.fromkeys(errors))
    return CitationValidation(
        valid=not unique_errors,
        citations=tuple(citations),
        errors=unique_errors,
    )
