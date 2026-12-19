#!/bin/sh
# 실사 하늘·입체 구름 묶음 만들기 — 소도리 3D 지도와 같은 원본(C:/jw-sky/build/src/sky_fx.js, takram three-atmosphere·three-clouds MIT)을
# 그대로 쓰고, three만 온유 집의 vendor/three.module.min.js(r170)를 보게 바꿔 vendor/sky_fx.js로 묶는다(12/19 회장 "소돌이 하늘 적용").
set -e
OUT=/c/Users/user/Documents/onyu-showroom/vendor/sky_fx.js
cd /c/jw-sky/build
npx esbuild src/sky_fx.js --bundle --format=esm --minify --external:three --outfile="$OUT" --log-level=warning
sed -i 's#from"three/addons/loaders/EXRLoader.js"#from"./exr_stub.js"#g; s#from"three"#from"./three.module.min.js"#g; s#from "three"#from "./three.module.min.js"#g' "$OUT"
grep -c 'three.module.min.js' "$OUT"; grep -o 'from"three[^"]*"' "$OUT" | sort -u || true
wc -c "$OUT"
