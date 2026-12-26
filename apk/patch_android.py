#!/usr/bin/env python3
"""`cap add android` sonrasi: dikey ekran kilidi ve surum numarasi."""
import os, pathlib
root = pathlib.Path(__file__).resolve().parent / "android/app"
man = root / "src/main/AndroidManifest.xml"; s = man.read_text()
if "screenOrientation" not in s:
    man.write_text(s.replace("<activity", '<activity\n            android:screenOrientation="portrait"', 1))
g = root / "build.gradle"; n = os.environ.get("GITHUB_RUN_NUMBER", "3")
g.write_text(g.read_text().replace("versionCode 1", f"versionCode {int(n) + 1}"))
print("OK android yamasi")
