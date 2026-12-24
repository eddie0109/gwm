# 건우스타즈 서버 (Render)

건우스타즈의 온라인 기능을 맡는 서버예요.

- **로그인 확인**: 건우 대전쟁과 같은 아이디(Firebase)를 써요.
- **친구**: 닉네임, 친구 코드, 친구 요청·수락, 접속 상태를 다뤄요.
- **클라우드 저장**: 로그인하면 진행 상황이 서버에 저장돼요.
- **친선전 방**: 방 코드, 친구 초대, 팀 자리 바꾸기, 봇 넣기, 모드 선택, 채팅이 돼요.
- **매칭**: 최대 10초 기다린 뒤, 자리가 안 차면 남은 자리를 AI로 채우고 시작해요.
- **실시간 대전 중계**: 경기 계산은 방장 브라우저가 하고, 서버는 입력과 화면 상태를 주고받게 이어 줘요.

## 해야 할 일 (처음 한 번)

### 1. Render에 서버 만들기
1. https://render.com 에 GitHub 계정으로 가입하거나 로그인해요.
2. 대시보드에서 **New → Blueprint**를 눌러요.
3. `eddie0109/gwm` 저장소를 고르면 `render.yaml`을 읽어서 `gwstars-server` 서비스를 보여 줘요.
4. `FIREBASE_SERVICE_ACCOUNT` 값을 물어보면 2번에서 받은 내용을 붙여 넣어요. 나중에 넣어도 돼요.
5. **Apply**를 눌러요. 몇 분 뒤 `https://gwstars-server.onrender.com` 같은 주소가 생겨요.
6. 주소가 `gwstars-server.onrender.com`과 다르면 `stars/config.js`의 주소를 그 주소로 바꿔요. 맨 앞 `https://`는 `wss://`로 써요.

브라우저로 서버 주소를 열었을 때 `{"ok":true,...}`가 보이면 성공이에요.

### 2. Firebase 서비스 계정 키 넣기 (강력 추천)
이 키가 없으면 닉네임·친구·클라우드 저장을 서버 메모리에만 둬요. Render 무료 서버는 15분 동안 아무도 안 쓰면 잠들고, 그때마다 메모리 내용이 **사라져요**.

1. Firebase 콘솔(https://console.firebase.google.com)에서 **gunwoo-war** 프로젝트를 열어요.
2. ⚙ **프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성**을 누르면 JSON 파일이 내려받아져요.
3. Render의 `gwstars-server` → **Environment** → `FIREBASE_SERVICE_ACCOUNT`에 JSON 파일 내용 전체를 붙여 넣고 저장해요.
4. 서버가 자동으로 다시 시작돼요. 로그에 `저장소: Firestore (stars_users)`가 보이면 성공이에요.

- 이 키는 **비밀번호와 같아요.** 깃허브나 채팅에 올리지 말고 Render 환경 변수에만 넣어요.
- 서버는 Firestore의 `stars_users` 컬렉션만 써요. 이 컬렉션은 보안 규칙에 없어서 브라우저에서는 바로 읽거나 쓸 수 없고, 서버만 다뤄요.

### 3. (선택) 서버가 잠들지 않게 하기
무료 플랜은 15분 동안 쓰는 사람이 없으면 잠들어요. 그다음 첫 접속은 30초~1분쯤 걸려요.
- https://uptimerobot.com 같은 무료 서비스로 서버 주소를 5~10분마다 열게 하면 계속 깨어 있어요.
- 무료 플랜은 한 달에 750시간까지라 서버 1개는 하루 종일 켜 둘 수 있어요.

## 환경 변수

| 이름 | 설명 |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Firebase 서비스 계정 JSON (또는 base64). 없으면 메모리 저장 |
| `ALLOWED_ORIGINS` | 접속을 허락할 사이트 주소. 기본 `https://eddie0109.github.io` |
| `FIREBASE_PROJECT_ID` | 기본 `gunwoo-war` |
| `QUEUE_WAIT_MS` | 매칭 최대 대기 시간. 기본 `10000` (10초) |
| `DEV_FAKE_AUTH` | 개발 테스트용. **실제 서버에서는 절대 켜지 마세요** |

## 내 컴퓨터에서 테스트하기

```bash
cd server && npm install && DEV_FAKE_AUTH=1 node index.js
```

그다음 게임 주소 뒤에 `?server=ws://localhost:10000`을 붙여서 열어요.
