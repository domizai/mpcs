"""reference-values.md is what py/tools/make-reference-values.py writes from the package."""
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_reference_values_are_up_to_date():
    path = ROOT / "py" / "tools" / "make-reference-values.py"
    spec = importlib.util.spec_from_file_location("make_reference_values", path)
    tool = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tool)
    assert (ROOT / "reference-values.md").read_text() == tool.render(), "run py/tools/make-reference-values.py"
