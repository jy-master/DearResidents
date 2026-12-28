# 아파트 건물 화면 원본

[픽셀코어](https://github.com/xikhar/pixelcore)(MIT) 0.4.0(커밋 `d136d716ee02b6f2df9df9ccdcaea386108ba0e3`)으로 그린 그림입니다. 엔진과 스킬 파일은 저장소와 게임에 넣지 않고, 미리 그린 PNG만 씁니다. 그 밖의 외부 도구나 에셋은 쓰지 않았습니다.

| 파일 | 내용 |
| --- | --- |
| `kit.js` | 칸 크기, 깊이 기준선, 재질 색, 그리기 도구(`Pen`) |
| `rooms.js` | 호실 평면, 가구, 인테리어 6종 |
| `building.js` | 계단, 엘리베이터, 관리실, 출입구, 외벽, 옥상, 하늘과 원경, 지면 |
| `people.js` | 보안요원, 입주민, 좀비의 정지 그림과 흔적 |
| `motion.js` | 인물의 동작(걷기, 계단, 생활). 옷차림은 `people.js`를 따른다 |
| `pieces.js` | 조각 이름과 크기, 빛 상태 목록 |
| `main.js` | 조각 하나를 그리는 장면(`?piece=이름&light=상태`) |
| `render.mjs` | 조각들을 PNG로 그린다(브라우저 불필요) |
| `build.mjs` | 전부 그린 뒤 앞뒤를 나누고, 축소하고, 시트로 묶는다 |
| `indexed.mjs` | 색을 255개 이하로 줄여 PNG로 저장한다. `art/prologue`도 함께 쓴다 |
| `preview-motion.mjs` | 만든 시트로 프레임 모음과 GIF를 뽑는다(ffmpeg 필요) |
| `DECISIONS.md` | 구도, 빛, 색 결정 |
| `LAYERS.md` | 가구의 앞뒤 층, 바닥선, 그림 이름 명세 |
| `MOTION.md` | 동작 그림의 크기, 장 수, 기준점, 재생 방법 |

## 다시 만들기

Node.js 22 이상이 필요합니다. 저장소 최상위에서 실행하며, 8코어 기준 2분쯤 걸립니다.

```sh
npx skills add xikhar/pixelcore -a claude-code
S="$PWD/.claude/skills/pixelcore"; TMP="$(mktemp -d)"
node "$S/scripts/new-project.mjs" "$TMP/work" --kind still --size 372x120
node art/building/build.mjs "$TMP/work" "$TMP/cache"
npx vitest run tests/building-view.test.ts   # 그림과 배치 수치가 맞는지 확인
```

- `build.mjs`는 `art/building/*.js`를 작업 폴더로 복사한 뒤 그립니다. 원본은 항상 이 폴더에서 고칩니다.
- 한 조각만 보려면 `*.js`를 작업 폴더에 복사하고 `node art/building/render.mjs "$TMP/work" "$TMP/out" unit-a-1:lit`을 실행합니다.
- `--missing`은 중간 그림이 없는 조각만 그리고, `--reuse`는 그리지 않고 시트만 다시 묶습니다.
- 동작을 눈으로 보려면 `node art/building/preview-motion.mjs <출력 폴더>`를 실행합니다.

결과는 `public/assets/images/building/`(PNG)과 `src/data/building-art.json`(시트 좌표)에 저장됩니다. 칸 크기를 바꾸면 `src/ui/building/layout.ts`의 수치도 함께 바꿔야 합니다.
