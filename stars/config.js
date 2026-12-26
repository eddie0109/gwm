// 건우스타즈 서버 주소 (Render에 올린 server 폴더)
// 앞에서부터 차례로 접속해 보고, 서버가 없으면 다음 주소로 넘어가요.
// 싱가포르 서버(gwstars-sg)가 먼저예요. 주소가 다르면 Render 대시보드에 나오는 주소로 바꿔 주세요. (https → wss)
// 주소 뒤에 ?server=ws://localhost:10000 을 붙이면 그 서버로 접속해요 (테스트용).
window.GWSTARS_SERVERS=['wss://gwstars-sg.onrender.com','wss://gwstars-server.onrender.com'];
window.GWSTARS_SERVER=window.GWSTARS_SERVERS[0];
