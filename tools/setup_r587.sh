#!/bin/bash
# setup_r587.sh <path to a clone that has origin/main at 0395d37> : builds the r587 baseline site in /tmp/live
set -e
cd "$1"; C=0395d3715525b6198915d9a8f4328f65b1d1f369; mkdir -p /tmp/live /tmp/shots
git ls-tree --name-only $C > /tmp/r587.names
git show "$C:846-index-ae32fb1e.js" > /tmp/live/index-ae32fb1e.js
css=$(grep -m1 'index-DTIAA9ND.css' /tmp/r587.names); git show "$C:$css" > /tmp/live/index-DTIAA9ND.css
h=$(grep -E -- '-release-573\.html$' /tmp/r587.names | head -1); git show "$C:$h" | sed 's/index-64ee923d/index-ae32fb1e/' > /tmp/live/index.html
for a in $(grep -oE '[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.zip' /tmp/live/index-ae32fb1e.js | sort -u); do
  s=$(grep -E "^[0-9]+-$a$" /tmp/r587.names | head -1); [ -n "$s" ] && git show "$C:$s" > "/tmp/live/$a"; done
ls /tmp/live | wc -l
