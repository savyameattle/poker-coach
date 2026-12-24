#!/bin/sh
# Runs tests/tests.js in a terminal with JavaScriptCore, the JavaScript engine built into macOS (Safari's engine).
# On other systems, open tests/index.html in a browser instead.
cd "$(dirname "$0")/.." || exit 1
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
exec "$JSC" tests/jsc-setup.js tests/tests.js tests/jsc-summary.js
