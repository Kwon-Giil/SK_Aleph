# 좀비 디펜스 Godot 프로토타입

## 로컬에서 플레이

1. 프로젝트 폴더의 `run_web.bat`을 실행합니다.
2. 브라우저가 자동으로 열리지 않으면 콘솔에 표시된 `http://127.0.0.1:8766/index.html` 주소를 한 번 엽니다.
3. 서버 콘솔 창은 게임을 하는 동안 켜 둡니다. 종료할 때 `Ctrl+C`를 누릅니다.

`build/web/index.html`을 파일 탐색기에서 직접 열지 마세요. 웹 빌드는 같은 폴더의 JavaScript, WebAssembly, PCK 파일을 HTTP로 불러옵니다.

## 웹 호스팅에 배포

Godot 프로젝트 폴더 전체가 아니라 `build/web` 폴더의 **내용 전체**를 웹 호스팅의 공개 루트에 올립니다. `index.html`만 올리면 실행되지 않습니다. HTML, JS, WASM, PCK, PNG를 함께 제공해야 합니다.

GitHub Pages를 사용할 경우 저장소의 공개 루트에 `build/web` 안의 파일들을 올리거나, Pages가 공개하도록 설정한 폴더에 그대로 복사합니다. `.nojekyll` 파일은 GitHub Pages의 Jekyll 처리를 끕니다. 호스팅은 `.wasm`을 `application/wasm`, `.pck`를 `application/octet-stream`으로 제공해야 합니다.

이 웹 빌드는 스레드 지원을 사용하지 않도록 내보냈으므로 Cross-Origin Isolation용 COOP/COEP 헤더가 필요하지 않습니다.

## 프로젝트 실행

Godot 4.7.2에서 `project.godot`을 열고 프로젝트를 실행합니다. 웹 빌드를 다시 만들 때는 웹 Export Preset `Web`을 사용합니다.
