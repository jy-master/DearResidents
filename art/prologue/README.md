# 프롤로그 그림 원본

0일차 프롤로그의 그림 네 장입니다. [픽셀코어](https://github.com/xikhar/pixelcore)(MIT) 0.4.0(커밋 `d136d716ee02b6f2df9df9ccdcaea386108ba0e3`)으로 그렸고, 엔진과 스킬 파일은 저장소와 게임에 넣지 않습니다. 그 밖의 외부 도구나 에셋은 쓰지 않았습니다.

| 파일 | 내용 |
| --- | --- |
| `paint.js` | 붓: 도형, 면의 명암, 번지는 빛, 안개, 뉴스 화면의 주사선 |
| `guard.js` | 보안요원의 옆얼굴과 모자(사무실과 방송 장면이 함께 쓴다) |
| `office.js` | 관리실의 밤 `office-night` |
| `meteor.js` | 뉴스 1: 떨어지는 파편 `news-meteor` |
| `infection.js` | 뉴스 2: 검은 액체와 감염자 `news-infection` |
| `broadcast.js` | 안내 방송 `broadcast` |
| `pieces.js` | 그림마다의 칸 수와 빛 상태 |
| `build.mjs` | 전부 그려 시트로 묶는다 |
| `DECISIONS.md` | 구도, 빛, 색 결정 |

재질 색과 렌더러는 `art/building`의 `kit.js`, `main.js`, `render.mjs`, `indexed.mjs`를 그대로 씁니다.

## 결과

`public/assets/images/prologue/`에 저장됩니다. 한 칸은 480x270이고, 한 줄에 네 칸씩 왼쪽 위에서 오른쪽 아래로 이어집니다(가로로만 이으면 5760px가 넘어 일부 기기의 텍스처 한도를 넘습니다). 칸 수는 4의 배수여야 빈 칸이 생기지 않습니다.

| 그림 | 시트 | 칸 | 칸 간격(ms) |
| --- | --- | --- | --- |
| `office-night.png` | 1920x810 | 12 | 250 |
| `news-meteor.png` | 1920x1080 | 16 | 125 |
| `news-infection.png` | 1920x810 | 12 | 200 |
| `broadcast.png` | 1920x810 | 12 | 150 |

칸 간격은 `src/data/prologue.ts`의 `frameMs`입니다. 모두 끝 칸에서 첫 칸으로 자연스럽게 이어집니다.

## 다시 만들기

Node.js 22 이상이 필요합니다. 저장소 최상위에서 실행하며, 8코어 기준 20초쯤 걸립니다.

```sh
npx skills add xikhar/pixelcore -a claude-code
S="$PWD/.claude/skills/pixelcore"; TMP="$(mktemp -d)"
node "$S/scripts/new-project.mjs" "$TMP/work" --kind still --size 480x270
node art/prologue/build.mjs "$TMP/work" "$TMP/cache"
```

건물 그림과 작업 폴더를 함께 쓰지 마세요. 두 곳의 `pieces.js`가 서로 덮어씁니다.
