"""Path expressions for extracting values from annotation JSON."""

from __future__ import annotations

from typing import Any, NoReturn


def template_paths(value: Any, field: str) -> tuple[str, ...]:
    if isinstance(value, str) and value.strip():
        return (value.strip(),)
    if (
        isinstance(value, (list, tuple))
        and value
        and all(isinstance(item, str) and item.strip() for item in value)
    ):
        return tuple(item.strip() for item in value)
    raise ValueError(f"Template field {field!r} must be a path string or a list of paths")


def parse_path(path: str) -> tuple[str, ...]:
    path = path.strip()

    def invalid() -> NoReturn:
        raise ValueError(f"Unsupported annotation template path: {path!r}")

    tokens: list[str] = []
    position = 0
    expect_field = True
    while position < len(path):
        if expect_field:
            end = position
            while end < len(path) and path[end] not in ".[":
                if path[end] == "]":
                    invalid()
                end += 1
            name = path[position:end].strip()
            if not name:
                invalid()
            tokens.append(name)
            position = end
            expect_field = False
        elif path[position] == ".":
            position += 1
            if position >= len(path):
                invalid()
            expect_field = True
        elif path[position] == "[":
            close = path.find("]", position + 1)
            if close < 0:
                invalid()
            selector = path[position + 1 : close]
            if selector != "*" and not selector.isdigit():
                invalid()
            tokens.append(selector)
            position = close + 1
            if position < len(path) and path[position] not in ".[":
                invalid()
        else:
            invalid()
    return tuple(tokens)


def _resolve_path(data: Any, path: str) -> list[Any]:
    """Resolve a simple dotted path with ``[*]``/``[0]`` selectors."""
    current: list[Any] = [data]
    for token in parse_path(path):
        next_values: list[Any] = []
        for node in current:
            if token == "*":
                if isinstance(node, list):
                    next_values.extend(node)
                elif isinstance(node, dict):
                    next_values.extend(node.values())
            elif token.isdigit():
                index = int(token)
                if isinstance(node, list) and -len(node) <= index < len(node):
                    next_values.append(node[index])
            elif isinstance(node, dict) and token in node:
                next_values.append(node[token])
        current = next_values
    return current


def extract_values(data: Any, paths: tuple[str, ...]) -> list[Any]:
    values: list[Any] = []
    for path in paths:
        for value in _resolve_path(data, path):
            if isinstance(value, (list, tuple)):
                values.extend(value)
            else:
                values.append(value)
    return values
