# PRD: 전국 어린이 보호구역 지도 애플리케이션 (Child Safety Zone Map App)

## 1. 프로젝트 개요 (Overview)
본 프로젝트는 `전국어린이보호구역표준데이터.csv` (총 14,647건) 데이터를 바탕으로, 전국 어린이 보호구역의 위치, CCTV 설치 여부, 시설 종류 등의 정보를 시각화하고 필터링할 수 있는 모던 인터랙티브 웹 지도 애플리케이션을 구축하는 것을 목표로 합니다.

---

## 2. 핵심 요구사항 (Core Requirements)

### 2.1 지도 시각화 (Map Visualization)
- **위도/경도 기반 좌표 매핑**: CSV 내 `위도`, `경도` 컬럼을 기반으로 지도 상에 마커 표시.
- **성능 최적화**: 14,000건 이상의 많은 마커를 원활하게 렌더링하기 위해 `Leaflet.markercluster` 및 Canvas 마커 렌더링 적용.

### 2.2 마커 구분 (Marker Classification)
- **CCTV 설치 (Y)**: **파란색(Blue)** 마커 / 클러스터 지표 표시.
- **CCTV 미설치 (N)**: **빨간색(Red)** 마커 / 클러스터 지표 표시.

### 2.3 사이드바 및 필터링 (Sidebar & Filtering)
- **시설종류 필터**: 어린이집, 초등학교, 유치원, 특수학교, 학원 등 11개 구분 항목별 필터링 기능 (전체 선택 / 다중 필터 가능).
- **CCTV 설치여부 필터**: 전체 / CCTV 설치(Y) / CCTV 미설치(N) 선택 필터.
- **실시간 데이터 요약 카드**: 현재 필터 조건에 부합하는 총 시설 수, CCTV 설치 수, 미설치 수 실시간 대시보드 카운터 제공.
- **시설명/주소 검색**: 키워드 입력 시 해당 시설 검색 및 위치 이동 기능.

### 2.4 마커 클릭 팝업 (Marker Popup)
- 마커 클릭 시 깔끔한 카드 형태의 팝업 창에 다음 정보 표출:
  1. **대상시설명** (`대상시설명`)
  2. **주소** (`소재지도로명주소` 우선, 데이터 부재 시 `소재지지번주소` 표시)
  3. **보호구역도로폭** (`보호구역도로폭`, 미기재 시 ' 정보 없음' 처리)
  4. **관할경찰서명** (`관할경찰서명`)

---

## 3. 데이터 구조 및 전처리 (Data Schema & Preprocessing)

| 원본 CSV 컬럼 | 데이터 타입 | 용도 및 매핑 |
|---|---|---|
| `위도` | Float | 마커 Latitude |
| `경도` | Float | 마커 Longitude |
| `CCTV설치여부` | String ('Y'/'N') | 마커 색상 구분 (파란색: Y, 빨간색: N) |
| `시설종류` | String | 사이드바 시설종류 필터 |
| `대상시설명` | String | 팝업 제목 및 검색 |
| `소재지도로명주소` / `소재지지번주소` | String | 팝업 주소 표시 |
| `보호구역도로폭` | String / Float | 팝업 도로폭 정보 |
| `관할경찰서명` | String | 팝업 관할 경찰서 |

*주: 원본 CSV 파일(`cp949` 인코딩)을 웹에서 빠르게 로딩할 수 있도록 UTF-8 인코딩의 JSON 파일(`data.json`)로 자동 변환하는 파이썬 전처리 스크립트(`convert_data.py`)를 포함합니다.*

---

## 4. UI/UX 디자인 사양 (Design Specifications)

- **레이아웃**: 반응형 패널 레이아웃 (좌측 유리질 효과(Glassmorphism) 사이드바 패널 + 우측 전체 화면 지도).
- **컬러 팔레트**:
  - Primary Accent: `#3B82F6` (CCTV 설치 / 파란색)
  - Warning/Danger Accent: `#EF4444` (CCTV 미설치 / 빨간색)
  - Background: Sleek Dark / Clean Light Mode Support (기본 모던 다크/라이트 테마)
- **인터랙션**: Smooth transition, 마커 Hover/Click 애니메이션, 필터 변경 시 지도 마커 즉시 갱신.

---

## 5. 단계별 개발 계획 (Implementation Roadmap)

1. **[Step 1] PRD 문서 작성 (`PRD.md`)** ✅ 완료
2. **[Step 2] 데이터 전처리 (`convert_data.py`)**
   - CP949 CSV 읽기 ➡️ 필터링에 필요한 필드만 추출하여 경량 UTF-8 `data.json` 파싱 생성.
3. **[Step 3] 프론트엔드 웹 앱 구축 (`index.html`, `style.css`, `app.js`)**
   - Leaflet.js 기반 맵 파이프라인 구축.
   - Custom Blue/Red SVG 마커 및 클러스터 스타일 정의.
   - 필터링 시스템 & 실시간 통계 카운터 구현.
   - 클릭 팝업 UI 구현.
4. **[Step 4] 실행 및 검증 (Testing & Verification)**
   - 로컬 서버 실행 및 14,647개 전체 데이터 마커 렌더링, 필터 동작, 팝업 출력 테스트.
