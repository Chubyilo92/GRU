"""Run after build_p1.py: neutral greys, Archivo, the real Home behind the notifications banner, then normalize."""
import subprocess
NEUT = {"#F6F6F7": "#F5F5F5", "#7a7a86": "#777777", "#E2E2E6": "#E2E2E2", "#EDEDEF": "#EDEDED", "#E6E6EA": "#E6E6E6", "#A3A3AE": "#A3A3A3", "#ECECF0": "#ECECEC", "#55555F": "#555555", "#4b4b57": "#4B4B4B", "#C9C9D2": "#C9C9C9", "#E4E4EA": "#E4E4E4", "#DCE8F0": "#E2E2E2", "#E9E9EF": "#E9E9E9", "#a0a0ab": "#A0A0A0", "#ECECEE": "#ECECEC"}
for f in ("me.html", "notifications.html"):
    s = open(f).read()
    for a, b in NEUT.items(): s = s.replace(a, b).replace(a.lower(), b)
    if "archivo-black" not in s: s = s.replace("</head>", "<style>@font-face{font-family:Archivo;src:url(../brand/archivo-black-latin-400-normal.woff2)}</style></head>", 1)
    open(f, "w").write(s)
subprocess.run(["python3", "fix_notifications_home.py"], check=True)
subprocess.run(["python3", "normalize.py"], check=True)
