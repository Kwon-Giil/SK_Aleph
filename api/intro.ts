import { auth } from "../lib/auth.js";
import { isSameSiteRequest } from "../lib/security.js";

const INTRO_HTML = `<header>
  <div class="wrap top">
    <div class="who">
      <div class="avatar"><img src="/profile.jpg" alt="권기일 증명사진" width="48" height="48"></div>
      <h1>권기일</h1>
    </div>
    <nav aria-label="페이지 메뉴">
      <ul>
        <li><a href="#strengths">장점</a></li>
        <li><a href="#hist">프로젝트 이력</a></li>
        <li><a href="#contact">연락처</a></li>
        <li><a href="https://github.com/Kwon-Giil/QA" target="_blank" rel="noopener noreferrer">GitHub 포트폴리오<span class="sr"> (새 탭에서 열림)</span></a></li>
        <li><button type="button" id="logout-btn" class="nav-logout">로그아웃</button></li>
      </ul>
    </nav>
  </div>
</header>

<main>
  <div class="wrap">
    <div class="session-banner">
      <span>로그인 계정: <strong id="signed-user-email"></strong></span>
      <span class="session-note">일기 페이지(diarysk)와 동일한 계정으로 인증되었습니다.</span>
    </div>

    <p class="tagline hero">비즈니스 로직 분석과 프로세스 자동화로<br><strong>품질 혁신을 주도하는 QA 엔지니어</strong></p>
    <h2 id="strengths">세 가지 장점과 근거</h2>
    <div class="vtabs">
      <div class="vtabs-list" role="tablist" aria-label="세 가지 장점" aria-orientation="vertical">
        <button type="button" role="tab" id="tab-1" aria-selected="true" aria-controls="panel-1" class="vtab-btn">
          <span class="vtab-num">01</span>
          <span class="vtab-title">남들이 하려고 하지 않는 일을 해내는 사람</span>
        </button>
        <button type="button" role="tab" id="tab-2" aria-selected="false" aria-controls="panel-2" tabindex="-1" class="vtab-btn">
          <span class="vtab-num">02</span>
          <span class="vtab-title">안 되면 되는 다른 방법을 생각할 줄 아는 사람</span>
        </button>
        <button type="button" role="tab" id="tab-3" aria-selected="false" aria-controls="panel-3" tabindex="-1" class="vtab-btn">
          <span class="vtab-num">03</span>
          <span class="vtab-title">출시 전에 약관과 동작의 불일치를 찾아내고, 해결 방안까지 제안하는 사람</span>
        </button>
      </div>

      <div class="vtabs-panels">
        <div role="tabpanel" id="panel-1" aria-labelledby="tab-1" class="vtab-panel">
          <h3>남들이 하려고 하지 않는 일을 해내는 사람</h3>
          <p><span class="k">상황</span> 클라이언트마다 이슈 관리 도구(BTS)가 흩어져 있어, 다른 프로젝트에 이슈가 생겨도 대응이 늦었습니다.</p>
          <p><span class="k">과제</span> 흩어진 이슈를 한 곳으로 모으고, 도구가 낯선 직원도 바로 쓰게 만들기.</p>
          <p><span class="k">행동</span> 2022년 말~2023년, 사내 Jira로 이슈를 옮기고 먼저 도입했습니다. 이어서 사용 가이드를 최초 작성해 팀과 보완·배포했습니다.</p>
          <p class="result"><span class="k">결과</span> 새 프로젝트 히스토리 파악이 약 1시간에서 10분 이내로 줄었습니다.</p>
          <div class="row"><p><span class="k">근거</span> <a href="/evidence/jira-guide-excerpt.pdf" target="_blank" rel="noopener noreferrer">Jira 사용 가이드 발췌본</a></p><button type="button" class="detail-toggle" aria-expanded="false" aria-controls="d1">근거 자세히 보기</button></div>
          <div class="detail" id="d1" hidden>
            <p>결과 수치는 측정값이 아니라 동료 직원 여러 명의 체감을 모아 산정한 값입니다. 가이드는 13~18쪽(이슈 등록·상태 변경 방법)만 발췌했습니다.</p>
          </div>
        </div>

        <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" class="vtab-panel" hidden>
          <h3>안 되면 되는 다른 방법을 생각할 줄 아는 사람</h3>
          <p><span class="k">상황</span> 2024년 5월 서울 머니쇼 전에 배포해야 했는데, 앱스토어는 출시됐지만 구글 플레이 심사만 이유 없이 거절됐습니다.</p>
          <p><span class="k">과제</span> 행사 전에 구글 플레이 심사를 통과시켜 출시하기.</p>
          <p><span class="k">행동</span> 운영 서버로 심사를 넣어 투자 등 주요 기능을 쓸 수 없던 것이 원인임을 확인했습니다. 정책의 핵심(주요 기능 사용 가능)을 찾아, 개발 서버와 같은 리뷰 서버를 만들어 심사용 버전에만 연결하고 재심사를 요청했습니다.</p>
          <p class="result"><span class="k">결과</span> 심사가 통과되어 구글 플레이에 출시했습니다.</p>
          <div class="row"><p><span class="k">근거</span> <a href="https://play.google.com/store/apps/details?id=ai.moneymove.intergrate&amp;hl=ko" target="_blank" rel="noopener noreferrer">머니무브 구글 플레이 페이지</a></p><button type="button" class="detail-toggle" aria-expanded="false" aria-controls="d2">근거 자세히 보기</button></div>
          <div class="detail" id="d2" hidden>
            <p>스토어 링크는 앱이 출시되어 있다는 사실을 보여 줍니다. 원인 분석과 리뷰 서버 방안은 제가 직접 판단해 도출했습니다.</p>
          </div>
        </div>

        <div role="tabpanel" id="panel-3" aria-labelledby="tab-3" class="vtab-panel" hidden>
          <h3>출시 전에 약관과 동작의 불일치를 찾아내고, 해결 방안까지 제안하는 사람</h3>
          <p><span class="k">상황</span> 2024년 6월 투자 수수료 도입 직전 테스트에서, 정상 상환에만 적용될 수수료가 중도·연체 상환에도 적용되는 것을 발견했습니다.</p>
          <p><span class="k">과제</span> 기능을 빨리 고치기 어려운 상황에서, 약관과 어긋난 채 출시되지 않게 하기.</p>
          <p><span class="k">행동</span> 불일치를 보고하고, 약관의 연체·부실 단서 조항을 정리하는 방안을 제안해 준법 검토와 상위 보고를 추진했습니다. 최종 결정은 검토를 거쳐 회사가 내렸습니다.</p>
          <p class="result"><span class="k">결과</span> 2024.06.07 약관 개정 공지, 06.14 적용으로 출시 전에 불일치가 해소되었습니다.</p>
          <div class="row"><p><span class="k">근거</span> <a href="/evidence/terms-notice.png" target="_blank" rel="noopener noreferrer">약관 개정 공지 캡처(개정 전후 비교)</a></p><button type="button" class="detail-toggle" aria-expanded="false" aria-controls="d3">근거 자세히 보기</button></div>
          <div class="detail" id="d3" hidden>
            <img src="/evidence/terms-notice.png" alt="약관 제8조 개정 전후 비교표와 공지일 2024.06.07, 적용일 2024.06.14" width="560">
          </div>
        </div>
      </div>
    </div>

    <section class="block" aria-labelledby="hist">
      <h2 id="hist">프로젝트 이력</h2>
      <ol class="timeline">
        <li><strong>이너뷰 · 외주 프로젝트 QA</strong><span class="when">2022.09~2023.08</span><span class="d">정부 프로젝트 3건 기능·부하 테스트, 앱 프로젝트 TC 5000여 개 수행.</span></li>
        <li><strong>이너뷰 · 카페24 입점 업체 유지 보수 QA</strong><span class="when">2023.04~2024.01</span><span class="d">상품권·복합 결제 기능 테스트, Katalon으로 일부 구간을 자동화해 테스트 소요 시간 약 25% 단축.</span></li>
        <li><strong>이너뷰 · 카페24 플러그인 앱 QA</strong><span class="when">2023.05~2023.12</span><span class="d">배너 관리와 앱 프론트·관리자 기능 테스트. 개발 테스트 전 사전 테스트 도입으로 개발 QA 단계 이슈 약 90% 감소.</span></li>
        <li><strong>머니무브 · 투자 앱 출시·운영 QA</strong><span class="when">2024.02~2025.08</span><span class="d">출시 전·업데이트 기능 TC 설계와 검증, 스토어 심사 정책 검토, 운영 서비스 일일 체크리스트 작성.</span></li>
        <li><strong>머니무브 · 저축은행 연계 투자 QA</strong><span class="when">2024.04~2025.06</span><span class="d">하위 7개 프로젝트 QA 총괄, 투자 수수료 검증식 제작과 상환 케이스별 검수. 대출 미모집 취소율 60% 감소.</span></li>
      </ol>
    </section>

    <section class="block" aria-labelledby="about">
      <h2 id="about">기술 스택·관심 분야·연락처</h2>
      <div class="about">
        <div>
          <h3>기술 스택</h3>
          <ul class="tags">
            <li>Jira</li><li>Confluence</li><li>Katalon</li><li>Selenium</li><li>Playwright</li><li>Python</li><li>C#</li><li>Unity</li><li>Docker</li><li>GitHub Actions</li><li>Apache JMeter</li><li>Figma</li>
          </ul>
        </div>
        <div>
          <h3>관심 분야</h3>
          <ul class="tags">
            <li>게임 기획 및 개발</li><li>AI를 활용한 편곡·작곡</li><li>테스트 자동화</li>
          </ul>
        </div>
        <div>
          <h3 id="contact" tabindex="-1">학력·연락처</h3>
          <p>4년제 대학 졸업</p>
          <p>이메일: <a href="mailto:kwoni19@naver.com?subject=%5B%ED%8F%AC%ED%8A%B8%ED%8F%B4%EB%A6%AC%EC%98%A4%5D%20%EA%B6%8C%EA%B8%B0%EC%9D%BC%EB%8B%98%EA%BB%98%20%EB%AC%B8%EC%9D%98%EB%93%9C%EB%A6%BD%EB%8B%88%EB%8B%A4&amp;body=%EC%95%88%EB%85%95%ED%95%98%EC%84%B8%EC%9A%94%2C%20%EA%B6%8C%EA%B8%B0%EC%9D%BC%EB%8B%98.%0A%ED%8F%AC%ED%8A%B8%ED%8F%B4%EB%A6%AC%EC%98%A4%20%ED%8E%98%EC%9D%B4%EC%A7%80%EB%A5%BC%20%EB%B3%B4%EA%B3%A0%20%EC%97%B0%EB%9D%BD%EB%93%9C%EB%A6%BD%EB%8B%88%EB%8B%A4.%0A%0A%28%ED%9A%8C%EC%82%AC%EB%AA%85/%EB%8B%B4%EB%8B%B9%EC%9E%90%EB%AA%85/%EB%AC%B8%EC%9D%98%20%EB%82%B4%EC%9A%A9%29%0A">kwoni19@naver.com</a></p>
        </div>
      </div>
    </section>

    <section class="block" aria-labelledby="more">
      <h2 id="more">링크 안내</h2>
      <ul class="links">
        <li><a href="https://github.com/Kwon-Giil/QA" target="_blank" rel="noopener noreferrer">GitHub 포트폴리오</a>: Playwright 테스트 시나리오와 GitHub Actions(Docker 실행) 구성 등 더 자세한 작업물이 있는 저장소로 이동합니다(새 탭).</li>
        <li><a href="https://play.google.com/store/apps/details?id=ai.moneymove.intergrate&amp;hl=ko" target="_blank" rel="noopener noreferrer">머니무브 구글 플레이 페이지</a>: 출시된 앱 페이지로 이동합니다(새 탭).</li>
        <li><a href="https://sites.google.com/view/pulsedodge3" target="_blank" rel="noopener noreferrer">웹 게임 열기</a>: 2단계 과제로 만든 게임 페이지로 이동합니다(새 탭).</li>
        <li><a href="mailto:kwoni19@naver.com?subject=%5B%ED%8F%AC%ED%8A%B8%ED%8F%B4%EB%A6%AC%EC%98%A4%5D%20%EA%B6%8C%EA%B8%B0%EC%9D%BC%EB%8B%98%EA%BB%98%20%EB%AC%B8%EC%9D%98%EB%93%9C%EB%A6%BD%EB%8B%88%EB%8B%A4&amp;body=%EC%95%88%EB%85%95%ED%95%98%EC%84%B8%EC%9A%94%2C%20%EA%B6%8C%EA%B8%B0%EC%9D%BC%EB%8B%98.%0A%ED%8F%AC%ED%8A%B8%ED%8F%B4%EB%A6%AC%EC%98%A4%20%ED%8E%98%EC%9D%B4%EC%A7%80%EB%A5%BC%20%EB%B3%B4%EA%B3%A0%20%EC%97%B0%EB%9D%BD%EB%93%9C%EB%A6%BD%EB%8B%88%EB%8B%A4.%0A%0A%28%ED%9A%8C%EC%82%AC%EB%AA%85/%EB%8B%B4%EB%8B%B9%EC%9E%90%EB%AA%85/%EB%AC%B8%EC%9D%98%20%EB%82%B4%EC%9A%A9%29%0A">이메일 보내기</a>: 메일 작성 창이 열리고 받는 사람과 제목이 미리 채워집니다.</li>
      </ul>
    </section>
  </div>
</main>

<footer><div class="wrap"><p class="notice">공개하지 않는 정보: 전화번호, 출신 학교명, 주소</p><p class="copy">© 권기일</p></div></footer>`;

export async function GET(request: Request): Promise<Response> {
  if (!isSameSiteRequest(request.headers, request.method)) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return new Response(JSON.stringify({ error: "로그인이 필요합니다." }), {
      status: 401,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  return new Response(
    JSON.stringify({
      user: {
        name: session.user.name ?? "",
        email: session.user.email ?? "",
      },
      html: INTRO_HTML,
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
}
