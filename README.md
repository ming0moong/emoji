# Emoji Decor

사진을 업로드하면 사진 분위기와 사물을 바탕으로 어울리는 이모티콘을 추천하고, 직접 드래그해서 귀엽게 꾸밀 수 있는 PWA 웹앱입니다.

## 주요 기능

- 사진 업로드 및 미리보기
- TensorFlow.js MobileNet 기반 이미지 분석
- 사진 분위기 색감 분석 후 이모티콘 자동 추천
- 이모티콘 스티커 추가 / 드래그 이동 / 크기 / 회전 / 투명도 조절
- 빠른 무드 프리셋 제공
- 완성 이미지 PNG 저장
- PWA 설치 지원

## 파일 구성

- `index.html` : 앱 메인 화면
- `style.css` : 전체 UI 스타일
- `app.js` : 업로드, 분석, 스티커 편집, 저장 기능
- `manifest.json` : PWA 설정
- `sw.js` : 오프라인 캐시용 서비스 워커
- `icons/` : 앱 아이콘

## 실행 방법

### 1) 로컬에서 바로 보기
정적 파일이라서 폴더를 열어도 되지만, 서비스 워커와 일부 기능까지 안정적으로 보려면 로컬 서버 실행을 권장합니다.

### 2) VS Code Live Server
- 프로젝트 폴더 열기
- `index.html` 우클릭
- **Open with Live Server**

### 3) Python 로컬 서버
```bash
python3 -m http.server 5500
```
브라우저에서 `http://localhost:5500` 접속

## GitHub 업로드 방법

1. 새 GitHub 저장소 생성
2. 이 폴더의 파일 전체 업로드
3. `Settings > Pages`
4. **Deploy from a branch** 선택
5. 브랜치 `main` / 폴더 `/root` 선택
6. 저장 후 GitHub Pages 주소로 접속

## 배포 팁

- GitHub Pages는 정적 사이트 배포에 바로 사용 가능
- 앱 설치형처럼 쓰려면 모바일 사파리/크롬에서 홈 화면 추가 가능
- TensorFlow.js 모델은 CDN에서 불러오므로 인터넷 연결이 필요함

## 커스터마이징 포인트

- `PRESETS` 배열 수정: 무드 세트 변경
- `EMOJI_MAP` 수정: 분류 키워드와 추천 이모티콘 확장
- `:root` 색상 수정: 전체 앱 무드 변경

## 주의

- 브라우저/OS에 따라 컬러 이모지 렌더링이 조금 다를 수 있음
- 이미지 분석은 가벼운 자동 추천용이라 100% 정확하지 않을 수 있음
