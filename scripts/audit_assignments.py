"""Execute every assignment reference answer against every hidden test.

The Node wrapper loads the real TypeScript assignment content. Each test gets a
fresh namespace, matching the browser grader and preventing function leakage.
"""

import contextlib
import io
import json
import sys
import traceback

import numpy as np
import pandas as pd


def execute(reference, test_code):
    namespace = {"np": np, "pd": pd}
    stdout = io.StringIO()
    try:
        with contextlib.redirect_stdout(stdout):
            exec(compile(reference, "<assignment>", "exec"), namespace, namespace)
            exec(compile(test_code, "<hidden-test>", "exec"), namespace, namespace)
        lines = [line.strip() for line in stdout.getvalue().splitlines() if line.strip()]
        return lines[-1] if lines else "(no output)", ""
    except Exception:
        return stdout.getvalue().strip(), traceback.format_exc(limit=1)


def code_only(source):
    """A program with its comments removed: the two languages must share it."""
    return "\n".join(line.split("#", 1)[0].rstrip() for line in source.splitlines())


def main():
    assignments = json.load(sys.stdin)["assignments"]
    failures = []
    test_count = 0
    variant_count = 0
    assignment_ids = []
    languages = ("en", "zh")

    for assignment in assignments:
        assignment_id = assignment.get("id", "")
        assignment_ids.append(assignment_id)
        for field in ("functionSignature", "reference", "reviewPath"):
            if not assignment.get(field, "").strip():
                failures.append((assignment_id, f"EMPTY {field}", "non-empty content", ""))
        # shown to learners: every one of these must exist in both languages
        for field in ("title", "summary", "starter"):
            for language in languages:
                if not assignment.get(field, {}).get(language, "").strip():
                    failures.append((assignment_id, f"EMPTY {field}.{language}", "non-empty content", ""))
        for index, instruction in enumerate(assignment.get("instructions", [])):
            for language in languages:
                if not instruction.get(language, "").strip():
                    failures.append((assignment_id, f"EMPTY instructions[{index}].{language}", "non-empty content", ""))
        starter = assignment.get("starter", {})
        if "en" in starter and "zh" in starter and code_only(starter["en"]) != code_only(starter["zh"]):
            failures.append((assignment_id, "STARTER", "the same code in both languages", "only comments may differ"))
        if assignment.get("lesson") not in range(1, 9):
            failures.append((assignment_id, "LESSON", "a lesson from 1 to 8", assignment.get("lesson")))
        # lessons 1-5 sit behind the L1 gate, lessons 6-8 behind L3
        expected_level = "L1" if assignment.get("lesson", 0) <= 5 else "L3"
        if assignment.get("level") != expected_level:
            failures.append((assignment_id, "LEVEL", expected_level, assignment.get("level")))

        variants = assignment.get("variants", [])
        variant_count += len(variants)
        if not 2 <= len(variants) <= 3:
            failures.append((assignment_id, "VARIANT COUNT", "2 or 3", len(variants)))

        for variant in variants:
            key = f"{assignment_id}/{variant.get('id', '')}"
            for language in languages:
                if not variant.get("description", {}).get(language, "").strip():
                    failures.append((key, f"DESCRIPTION {language}", "non-empty description", ""))
            tests = variant.get("tests", [])
            if not tests:
                failures.append((key, "TEST COUNT", "at least one test", 0))
            for test in tests:
                test_count += 1
                test_key = f"{key}/{test.get('name', '')}"
                actual, error = execute(assignment.get("reference", ""), test.get("code", ""))
                expected = test.get("expected", "").strip()
                if not expected:
                    failures.append((test_key, "EXPECTED OUTPUT", "non-empty expected output", expected))
                elif error or actual != expected:
                    failures.append((test_key, "REFERENCE ANSWER", expected, actual))
                    if error:
                        failures.append((test_key, "PYTHON ERROR", "no error", error.strip()))

    if len(assignment_ids) != len(set(assignment_ids)):
        failures.append(("ASSIGNMENTS", "DUPLICATE ID", "unique IDs", assignment_ids))
    lessons = sorted(assignment.get("lesson") for assignment in assignments)
    if lessons != list(range(1, 9)):
        failures.append(("ASSIGNMENTS", "LESSON COVERAGE", "one assignment for each lesson 1-8", lessons))

    print(
        f"Audited {len(assignments)} assignments, {variant_count} variants "
        f"and {test_count} hidden tests"
    )
    print(f"Failures: {len(failures)}")
    for key, kind, expected, actual in failures:
        print(f"\n[{key}] {kind}\nEXPECTED: {expected!r}\nACTUAL:   {actual!r}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
