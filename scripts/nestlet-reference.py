"""Prints the public API of the published Python package as JSON, for scripts/nestlet-reference.ts.

Usage: python scripts/nestlet-reference.py <directory holding the unpacked wheel>
"""

import json
import sys
from pathlib import Path

import griffe

root = Path(sys.argv[1]).resolve()
package = griffe.load("nestlet", search_paths=[str(root)], resolve_aliases=True, allow_inspection=False)

DUNDER_NOTES = {
    "__aenter__": "Works with `async with`.",
    "__enter__": "Works with `with`.",
    "__aiter__": "Works with `async for`.",
    "__await__": "Can be awaited.",
}


def signature(function, name):
    parts, star = [], False
    for parameter in function.parameters:
        kind = parameter.kind.value if parameter.kind else ""
        if parameter.name in ("self", "cls"):
            continue
        prefix = ""
        if kind == "variadic positional":
            prefix, star = "*", True
        elif kind == "variadic keyword":
            prefix = "**"
        elif kind == "keyword-only" and not star:
            parts.append("*")
            star = True
        text = prefix + parameter.name
        if parameter.annotation is not None:
            text += f": {parameter.annotation}"
        if parameter.default is not None and not prefix:
            text += (" = " if parameter.annotation is not None else "=") + str(parameter.default)
        parts.append(text)
    head = ("async " if "async" in function.labels else "") + f"def {name}("
    tail = ")" + (f" -> {function.returns}" if function.returns is not None else "")
    line = head + ", ".join(parts) + tail
    return line if len(line) <= 88 else head + "".join(f"\n    {part}," for part in parts) + "\n" + tail


def describe(name, value):
    value = value.final_target if value.is_alias else value
    path = Path(value.filepath).relative_to(root).as_posix()
    entry = {
        "name": name,
        "kind": value.kind.value,
        "doc": value.docstring.value if value.docstring else "",
        "file": path,
        "line": value.lineno,
    }
    if value.is_function:
        overloads = value.overloads or [value]
        decorators = [str(d.value) for d in value.decorators if str(d.value) in ("classmethod", "staticmethod", "property")]
        entry["decl"] = "\n".join([*(f"@{d}" for d in decorators), *(signature(f, name) for f in overloads)])
    elif value.is_class:
        bases = [str(base) for base in value.bases]
        entry["bases"] = bases
        entry["decl"] = f"class {name}" + (f"({', '.join(bases)})" if bases else "")
        entry["notes"] = [note for dunder, note in DUNDER_NOTES.items() if dunder in value.all_members]
        members = []
        for member_name, member in value.all_members.items():
            if member_name.startswith("_") and member_name != "__init__":
                continue
            target = member.final_target if member.is_alias else member
            if not Path(target.filepath).is_relative_to(root) or target.is_class or target.is_module:
                continue
            members.append(describe(member_name, target))
        entry["members"] = sorted(members, key=lambda item: (item["file"], item["line"] or 0))
    else:
        annotation = f": {value.annotation}" if value.annotation is not None else ""
        assigned = f" = {value.value}" if value.value is not None and len(str(value.value)) < 120 else ""
        entry["decl"] = f"{name}{annotation}{assigned}"
    return entry


json.dump([describe(name, package[name]) for name in sorted(map(str, package.exports))], sys.stdout)
