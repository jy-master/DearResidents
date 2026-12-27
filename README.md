# 입주민 여러분께 알립니다 (DearResidents)

## 소개

**「입주민 여러분께 알립니다」(DearResidents)**는 2D 도트(픽셀아트) 게임입니다.  
플레이어는 다양한 형태와 층·호수의 거주지를 거점으로 삼아 안전을 확보하고 방어하거나, 팀을 꾸려 외부로 파밍을 보내며 리더로서 거주지 인원을 관리합니다.

세부 내용은 개발하면서 계속 추가될 예정입니다.

## 핵심 특징

- **거주지 선택 및 다양성**: 플레이어는 거주지를 랜덤 또는 직접 선택으로 정할 수 있습니다. 원룸, 반지하, 아파트, 오피스텔, 빌라, 독채 등 거주지 형태가 다양하며, 층과 호수도 다양합니다.
- **거점 방어와 외부 파밍**: 거점의 안전을 확보하고 방어하거나, 팀을 꾸려 외부로 파밍을 보낼 수 있습니다.
- **전투 방식**: 자동 전투와 직접 전투를 모두 지원합니다.
- **인원 관리**: 거주지에 따라 최대 수용 인원이 정해져 있으며, 플레이어는 리더로서 말썽을 일으키는 인원을 내보낼 수 있습니다.
- **이벤트와 웨이브**: 날짜가 지나면서 이벤트가 발생하고 랜덤 웨이브도 발생합니다.
- **아트 제작 계획**: 픽셀아트는 AI(Claude Opus 5.6)로 제작할 계획입니다.

## 게임 모드

- **스토리 모드**
- **인피니티 모드**

## 개발 상태

- **현재 상태**: 초기 프로젝트 구조만 잡힌 단계입니다. 메인 메뉴와 빈 게임 화면 전환까지 동작하며, 두 모드의 실제 게임 내용은 아직 구현되지 않았습니다.
- **엔진**: 웹(TypeScript + Phaser + Vite)으로 결정했습니다(2026-12-27). 순수 정적 빌드를 유지해 이후 Tauri 또는 Electron으로 데스크톱 패키징을 할 수 있게 합니다.

## 개발 환경

- Node.js 24 이상, npm
- TypeScript(strict), Phaser 4, Vite
- ESLint, Prettier, Vitest

기준 해상도는 480x270이며, 창 크기에 맞는 가장 큰 정수 배율로 확대합니다.

## 실행 방법

```sh
npm install
npm run dev
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 타입 검사 후 `dist/`에 정적 빌드 |
| `npm run preview` | 빌드 결과 미리 보기 |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | ESLint와 Prettier 검사 |
| `npm run format` | Prettier로 코드 정리 |
| `npm test` | Vitest 테스트 실행 |

## 폴더 구조

```text
public/assets/   정적 에셋 (fonts, images, audio)
src/
  main.ts        진입점
  config/        해상도와 Phaser 설정
  scenes/        Boot → Preload → MainMenu → Game 씬
  systems/       날짜, 이벤트, 웨이브, 전투, 파밍, 인원 관리 (현재는 인터페이스만)
  data/          거주지 형태, 게임 모드 등 타입과 데이터
  ui/            색상, 텍스트, 메뉴, 임시 텍스처
tests/           Vitest 테스트
```

`systems/`와 `data/`는 Phaser에 의존하지 않게 유지해 브라우저 없이 테스트할 수 있게 합니다.

## 사용한 외부 에셋

- 폰트: [Galmuri](https://github.com/quiple/galmuri) (SIL Open Font License 1.1, [라이선스 전문](public/assets/fonts/LICENSE-Galmuri.txt))
