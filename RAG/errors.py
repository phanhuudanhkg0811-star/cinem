"""Exception types shared by the RAG modules."""


class RagUnavailableError(RuntimeError):
    """A dependency (PostgreSQL, index, Gemini configuration) is not ready.

    ``ValueError`` stays reserved for invalid caller input, so the HTTP server
    can answer 400 for bad requests and 503 for infrastructure problems
    without exposing connection details to end users.
    """
