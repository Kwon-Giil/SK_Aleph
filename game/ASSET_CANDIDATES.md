# Godot Asset Store 후보 리소스

확인일: 2026-12-04

현재 프로토타입은 도형 기반 임시 그래픽과 `assets/prototype_bgm.wav`를 사용합니다. Godot Asset Store의 후보 페이지와 라이선스를 확인했으며, 이 실행 환경에서 스토어 파일 다운로드가 TLS 인증 오류로 실패해 에셋 파일은 아직 프로젝트에 넣지 않았습니다.

## 그래픽

| 용도 | 패키지 | 내용 / 라이선스 | 판단 |
|---|---|---|---|
| 플레이어 | [Free 2D Topdown Shooter Pack](https://store.godotengine.org/asset/twodpixx/free-2d-topdown-shooter-pack/) — 2DPIXX | 회전 가능한 병사 스프라이트 시트(걷기·사격·피격)와 전투 로봇. CC BY 4.0, 배포 시 `Jana Ochse (2DPIXX), www.2dpixx.de` 표기 필요. 3.60 MB. | 플레이어 후보로 적합. 스토어가 현재 버전을 불안정(unstable)으로 표시하므로 가져온 뒤 Godot 4.7.2에서 확인 필요. |
| 좀비 후보 | [Admurins Freebies](https://store.godotengine.org/asset/admurin/admurins-freebies/) — Admurin | 탑다운 플레이어 2종, 탑다운 몹 20종 등. Apache 2.0. 11.06 MB. | 좀비 전용이라고 명시되어 있지 않아 실제 몹 그림을 확인한 뒤 좀비로 쓸 수 있는지 판단해야 함. 불안정 표시 있음. |
| 좀비 분위기 소품 | [Pixel Horror Starter Pack](https://store.godotengine.org/asset/morbidember/pixel-horror-starter-pack/) — MorbidEmber | MIT, 160.11 KB. 무기·탄약·생존 소품·해골 등 PNG 64종 및 시트. | 좀비 캐릭터 스프라이트는 포함하지 않음. 소품 보조용으로 적합. |

## BGM

| 패키지 | 내용 / 라이선스 | 판단 |
|---|---|---|
| [Horror & Psychological Thriller Music Pack Vol. 1](https://store.godotengine.org/asset/talon-trueblood/horror-psychological-thriller-music-pack-vol-1/) — Talon Trueblood | 어두운 분위기의 트랙 10개, OGG, Godot 사용 준비 완료. CC BY 4.0, 출처 표기 필요. | 현재 후보 중 우선 추천. 용량은 상세 페이지에서 추가 확인 필요. |
| [SHADOWS - Horror Music Pack](https://store.godotengine.org/asset/ozone-interactive/shadows-horror-music-pack/) — Ozone Interactive | 공포 분위기 앰비언트 9곡. CC BY 4.0, 게임 내 `Ozone Interactive` 크레딧 필요. 146.25 MB. | 분위기는 적합하지만 프로토타입용으로는 용량이 큼. |
| [LAMENT | Post-Apocalyptic Music](https://store.godotengine.org/asset/magnality/lament-post-apocalyptic-music/) — Magnality | 심리스 루프 5곡, WAV. 사용자 정의 라이선스이며 상품 설명에 상업/비상업 사용 및 표기 조건이 안내됨. 199.34 MB. | 좀비 생존물 분위기에 가장 직접적으로 맞지만 용량이 큼. 적용 전 상세 라이선스 문구 확인 필요. |

## 다음 적용 순서

1. 플레이어 후보와 몹 후보를 내려받아 스프라이트 미리보기로 실제 스타일 및 좀비 적합성을 확인합니다.
2. 좀비에 어울리는 몹이 없으면 현재 스토어 검색 결과만으로는 전용 2D 좀비팩을 확인하지 못한 것이므로, 별도 팩을 더 찾거나 임시 그래픽을 유지합니다.
3. BGM은 우선 추천 팩에서 짧은 트랙을 골라 Godot의 음소거 설정과 함께 연결합니다.
4. 프로젝트에 넣을 때 원본 라이선스/크레딧을 `ASSET_CREDITS.md`에 기록합니다.
