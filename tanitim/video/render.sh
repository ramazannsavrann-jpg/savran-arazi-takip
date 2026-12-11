#!/usr/bin/env bash
# Tanıtım videosunu çizer. Kullanım (repo kökünden): bash tanitim/video/render.sh <ai-saasavran klonu>
# Ses: ai-saasavran seslendirme dalındaki Gemini çıktısı (video/ses-out/ses-<ad>.pcm) ve müzik (video/music.wav).
set -euo pipefail
A=${1:?ai-saasavran klonu}
V=tanitim/video; R=$V/remotion; P=$R/public
ad=$(python3 -c "import json;print(json.load(open('$V/sahneler.json'))['ad'])")
pcm=$A/video/ses-out/ses-$ad.pcm; nar=$A/video/narration-$ad.txt; yazi=$A/video/yazi-$ad.txt
for f in "$pcm" "$nar" "$yazi" "$A/video/music.wav" "$A/video/remotion/kelime.py"; do [ -f "$f" ] || { echo "HATA: $f yok"; exit 1; }; done
if grep -qs HATA "$A/video/ses-out/$ad-kontrol.txt"; then echo "HATA: ses kontrolü:"; cat "$A/video/ses-out/$ad-kontrol.txt"; exit 1; fi

mkdir -p "$P/ekran" "$V/cikti"
cp tanitim/cikti/*.png "$P/ekran/"
cp apps/mobile/assets/icon.png "$P/logo.png"
for w in Medium SemiBold Bold ExtraBold Black; do cp "/usr/share/fonts/opentype/inter/Inter-$w.otf" "$P/"; done

# 1) Ses: sessizliği kırp + Türkçe tempo 1.24
ffmpeg -y -v error -f s16le -ar 24000 -ac 1 -i "$pcm" -af "silenceremove=start_periods=1:start_threshold=-45dB,atempo=1.24,aresample=44100" "$P/voice.wav"
# 2) Kelime zamanları + sahne başları
python3 "$A/video/remotion/kelime.py" "$P/voice.wav" "$nar" "$yazi" tr "$P/kelimeler.json"
python3 "$V/hazirla.py" "$V/sahneler.json" "$P/kelimeler.json" "$P/ayar.json"
D=$(python3 -c "import json;print(json.load(open('$P/ayar.json'))['sure'])")
python3 -c "import sys;sys.exit(0 if $D <= 58 else 1)" || { echo "HATA: süre $D sn > 58"; exit 1; }
# 3) Müzik 0.35, ses 1.6, sidechain, sonda 1.5 sn kısılma
F=$(python3 -c "print(round($D-1.5,2))")
ffmpeg -y -v error -i "$P/voice.wav" -i "$A/video/music.wav" -filter_complex \
 "[0:a]volume=1.6,apad=whole_dur=$D,asplit=2[vo][sc];[1:a]volume=0.35,atrim=0:$D,afade=t=out:st=$F:d=1.5[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[duck];[duck][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,atrim=0:$D[a]" \
 -map "[a]" -c:a pcm_s16le "$P/ses.wav"
# 4) Çizim
cd "$R"; [ -d node_modules ] || npm ci --silent
npx remotion render Tanitim "../cikti/$ad.mp4" --codec=h264 --crf=18 --log=error
npx remotion still Kapak "../cikti/$ad-kapak.png" --log=error
cd ../../..
python3 -c "from PIL import Image;import os;p='$V/cikti/$ad-kapak.png';Image.open(p).convert('RGB').save(p[:-4]+'.jpg',quality=92);os.remove(p)"
cp "$P/kelimeler.json" "$P/ayar.json" "$V/cikti/"
echo "TAMAM: $V/cikti/$ad.mp4 ($D sn)"
