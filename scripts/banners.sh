#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
renderer=$(mktemp)
trap 'rm -f "$renderer"' EXIT
g++ -std=c++17 -O3 scripts/banners.cpp -o "$renderer"
ffmpeg -v error -i src/assets/banners.jpg -vf scale=1920:824 -f rawvideo -pix_fmt rgb24 - | "$renderer" |
  ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x824 -r 24 -i - -an -c:v libx264 -crf 20 -preset medium -pix_fmt yuv420p -movflags +faststart public/film/banners.mp4
