# 메인 메뉴 배경 원본

[픽셀코어](https://github.com/xikhar/pixelcore)(MIT) 0.4.0으로 만든 장면입니다. 엔진과 스킬 파일은 저장소에 넣지 않습니다.
사용한 픽셀코어 커밋은 `d136d716ee02b6f2df9df9ccdcaea386108ba0e3`입니다. 최신판으로 다시 만들면 결과가 조금 달라질 수 있습니다.

| 파일 | 내용 |
| --- | --- |
| `main.js` | 장면 소스 (형태, 재질, 빛, 움직임) |
| `palette.js` | `tone.mjs fit`이 맞춘 팔레트 (직접 고치지 않음) |
| `DECISIONS.md` | 구도, 빛, 움직임 결정 |
| `build-sheets.mjs` | 녹화한 프레임을 게임용 배경과 부분 시트로 나누는 스크립트 |
| `build-surround.mjs` | 넓은 창에서 보이는 둘레(`surround.png`, 720x360)를 배경에서 이어 그리는 스크립트 |

## 다시 만들기

Node.js 22 이상과 크롬이 필요합니다. 저장소 최상위에서 실행합니다.

```sh
npx skills add xikhar/pixelcore -a claude-code
REPO="$PWD"; S="$REPO/.claude/skills/pixelcore"; WORK="$(mktemp -d)/menu"
node "$S/scripts/new-project.mjs" "$WORK" --kind loop --size 480x270
cp art/main-menu/* "$WORK/" && cd "$WORK" && export PX_PORT=8880
node "$S/scripts/serve.mjs" --port $PX_PORT --detach

# 색이나 빛을 바꿨을 때만: palette.js를 빈 배열로 두고 다시 맞춘다
echo 'export const PALETTE = [];' > palette.js
node "$S/scripts/tone.mjs" fit main.js --out fitted.js && mv fitted.js palette.js

node "$S/scripts/record.mjs" index.html --out frames --seconds 16 --fps 10 --upscale 1
node build-sheets.mjs "$S" frames "$REPO"
node "$REPO/art/main-menu/build-surround.mjs"
node "$S/scripts/serve.mjs" --port $PX_PORT --stop
```

결과는 `public/assets/images/main-menu/`(PNG)와 `src/data/main-menu-background.json`(위치와 재생 순서)에 저장됩니다.
