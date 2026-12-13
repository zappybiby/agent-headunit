"""Respond to the packaged provider's RPC calls without starting Android."""

import json
import sys


request = json.load(sys.stdin)
scene = {
    "serial": "fixture-phone", "receiver": "fixture-receiver", "keyboardVisible": False,
    "viewport": {"x": 0, "y": 0, "width": 800, "height": 480},
    "displays": [{"id": 1, "width": 800, "height": 480, "carBounds": [0, 0, 800, 480]}],
    "nodes": [{"ref": "@play", "parent": None, "className": "android.widget.Button",
               "packageName": "com.google.android.projection.gearhead", "text": "Play music",
               "actions": ["press"], "clickable": True, "enabled": True, "carBounds": [20, 50, 130, 100]}],
}
if request["op"] == "tap":
    assert request["expectedRef"] == "@play"
    assert (request["x"], request["y"]) == (75, 75)
    print(json.dumps({"ok": True}))
else:
    assert request["op"] in ("layout", "snapshot")
    print(json.dumps({"ok": True, **scene}))
