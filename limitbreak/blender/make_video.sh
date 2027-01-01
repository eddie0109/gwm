#!/usr/bin/env bash
# 렌더한 프레임(frames/0001.png …) + 합성한 사운드트랙 + 한글 자막 → mp4
# 사용: ./make_video.sh [프레임폴더] [출력.mp4]
set -euo pipefail
cd "$(dirname "$0")"
FR=${1:-frames}; OUT=${2:-../limitbreak_ep01_scene10.mp4}
FONT=${FONT:-$(fc-match -f '%{file}' 'WenQuanYi Zen Hei:lang=ko')}
python3 soundtrack.py /tmp/lb_sound.wav
T() { # 자막: 시작프레임 끝프레임 크기 y위치 "글자"
  echo "drawtext=fontfile='$FONT':text='$5':fontsize=$3:fontcolor=white:borderw=4:bordercolor=black@0.9:x=(w-text_w)/2:y=$4:enable='between(n,$1,$2)'"
}
F=$(IFS=,; echo "$(T 0 56 30 h*0.08 'LIMIT BREAK  ·  시즌 1 「한계의 시작」')","$(T 0 56 46 h*0.08+44 '1화 「최초의 각성」')","$(T 104 146 44 h*0.82 '……모여.')","$(T 238 262 64 h*0.78 '워터 샷!!')","$(T 296 344 40 h*0.82 '하아… 하아… 내가… 한 거야?')")
ffmpeg -y -framerate 24 -i "$FR/%04d.png" -i /tmp/lb_sound.wav -vf "$F,fade=t=in:st=0:d=0.6,fade=t=out:st=13.8:d=0.8" \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart "$OUT"
echo "완성: $OUT"
