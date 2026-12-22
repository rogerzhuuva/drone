"""Build the standalone HTML application without downloading dependencies."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENDOR = ROOT / "vendor"


def source(name):
    return (ROOT / "src" / name).read_text(encoding="utf-8")


def module(name):
    encoded = base64.b64encode((VENDOR / name).read_bytes()).decode("ascii")
    return "data:text/javascript;base64," + encoded


def build():
    imports = {"three": module("three.module.js"), "controls": module("OrbitControls.js")}
    mapping = '<script type="importmap">' + json.dumps({"imports": imports}) + '</script>'
    app = "import * as T from 'three';import {OrbitControls} from 'controls';\n"
    app += source("app.js").replace("/*FLIGHT*/", source("flight.js") + "\n" + source("tasks.js") + "\n" + source("instruments.js"))
    page = source("ui.html").replace('<script type="module">', mapping + '<script type="module">')
    page = page.replace("/*APP*/", app).replace("<!--PLAN-->", source("flight.html"))
    page = page.replace("<!--STICKS-->", source("sticks.html"))
    license_text = (VENDOR / "LICENSE").read_text(encoding="utf-8")
    return page + "\n<!--" + license_text + "-->"


if __name__ == "__main__":
    (ROOT / "index.html").write_bytes(build().encode("utf-8"))
