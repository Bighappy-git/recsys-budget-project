"use strict";

(() => {
  const data = window.RECSYS_DATA;
  const byId = (id) => document.getElementById(id);
  const prices = { low: "낮음", medium: "중간", high: "높음" };
  const levels = { low: 0, medium: 1, high: 2 };
  const cuisines = {
    Mexican: "멕시코 요리", International: "세계 요리", Burgers: "버거",
    Bar: "바", Bar_Pub_Brewery: "펍·브루어리", Mediterranean: "지중해 요리",
    Fast_Food: "패스트푸드", Cafeteria: "카페테리아",
  };
  const methods = {
    A: "인기순", B: "취향 우선", "C0.25": "약한 감점", "C0.5": "중간 감점",
    C1: "강한 감점", D: "예산 이내만",
  };
  const rules = {
    B: "학습 평점에서 파악한 요리 취향만으로 순위를 정합니다.",
    "C0.25": "예산보다 한 단계 높으면 0.125점, 두 단계 높으면 0.25점을 뺍니다.",
    "C0.5": "예산보다 한 단계 높으면 0.25점, 두 단계 높으면 0.5점을 뺍니다.",
    C1: "예산보다 한 단계 높으면 0.5점, 두 단계 높으면 1점을 뺍니다.",
    D: "예산 범주를 넘는 식당을 제외하고 남은 곳을 취향순으로 정렬합니다.",
  };
  const scopes = {
    primary: "요리 유형이 확인된 95곳, 관측 평점 820건",
    extended: "요리 유형을 보완한 4곳 포함, 99곳·879건",
    without_el_chivero: "위치가 불확실한 El Chivero를 제외한 98곳·863건",
    extended_common75: "확장 자료 99곳에서 주 분석과 같은 75명·같은 보류 정답으로 평가",
    without_el_chivero_common75: "El Chivero를 제외한 98곳에서 주 분석과 같은 75명·같은 보류 정답으로 평가",
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const cuisineName = (name) => cuisines[name] || name.replaceAll("_", " ");
  const selectText = (id) => byId(id).selectedOptions[0].textContent;
  const formatRate = (rate) => (rate * 100).toFixed(2) + "%";

  function movement(baseline, id, index) {
    const previous = baseline.indexOf(id);
    if (previous === -1) return element("span", "shift up", "새로 진입");
    const change = previous - index;
    if (change === 0) return element("span", "shift", "순위 유지");
    return change > 0
      ? element("span", "shift up", "↑ " + change + "위")
      : element("span", "shift down", "↓ " + Math.abs(change) + "위");
  }

  function renderDemo() {
    const user = byId("profile").value;
    const profile = data.profiles[user];
    const budget = document.querySelector('input[name="budget"]:checked').value;
    const method = byId("policy").value;
    const baseline = profile.rankings[budget].B;
    const ids = profile.rankings[budget][method];
    const isOver = (id) => levels[data.places[id].price] > levels[budget];
    const overCount = ids.filter(isOver).length;
    byId("profile-note").textContent = "학습에서 좋게 평가한 " + profile.positiveCount +
      "곳에는 " + profile.topCuisines.map((item) => cuisineName(item.name)).join(", ") + " 등이 있습니다.";
    byId("policy-note").textContent = rules[method];
    const badge = byId("over-count");
    badge.textContent = "예산 초과 " + overCount + "/" + ids.length + "곳";
    badge.classList.toggle("in-budget", overCount === 0);
    byId("comparison-note").textContent = method === "B"
      ? "오늘의 예산을 적용하기 전, 요리 취향을 기준으로 매긴 순위입니다."
      : "오른쪽은 같은 사용자의 취향 우선 목록에서 달라진 순위입니다.";

    const rows = ids.map((id, index) => {
      const place = data.places[id];
      const row = element("li", "place");
      row.dataset.placeId = id;
      const position = element("span", "position", String(index + 1).padStart(2, "0"));
      position.setAttribute("aria-hidden", "true");
      const body = element("div");
      const meta = element("div", "meta", place.cuisines.map(cuisineName).join(" · ") + "  ·  가격대 " + prices[place.price]);
      if (isOver(id)) meta.append(element("span", "flag", "  ·  예산 초과"));
      body.append(element("span", "name", place.name), meta);
      row.append(position, body);
      if (method !== "B") row.append(movement(baseline, id, index));
      return row;
    });
    byId("places").replaceChildren(...rows);
    const dropped = baseline.filter((id) => !ids.includes(id));
    const note = byId("dropped");
    note.hidden = method === "B";
    note.replaceChildren();
    if (dropped.length) {
      note.append(element("strong", "", "다섯 곳에서 빠진 식당  "), dropped.map((id) => data.places[id].name).join(", "));
    } else {
      note.textContent = "취향 우선 목록의 다섯 식당이 모두 남았습니다.";
    }
    byId("demo-status").textContent = user + ", 예산 " + prices[budget] + ", " + methods[method] + ". " +
      badge.textContent + ". 첫 번째 식당은 " + data.places[ids[0]].name + "입니다.";
  }

  function resetBudget() {
    const budget = data.profiles[byId("profile").value].budget;
    document.querySelector('input[name="budget"][value="' + budget + '"]').checked = true;
    renderDemo();
  }

  function metricCell(text, value, maximum, extraClass) {
    const cell = element("td");
    const group = element("div", "measure " + extraClass);
    const track = element("span", "track");
    track.setAttribute("aria-hidden", "true");
    const fill = element("span", "fill");
    fill.style.width = (maximum ? value / maximum * 100 : 0) + "%";
    track.append(fill);
    group.append(track, element("b", "", text));
    cell.append(group);
    return cell;
  }

  function renderMlpComparison(scopeData, period) {
    const panel = byId("uci-mlp-panel");
    panel.hidden = !scopeData.mlp;
    if (panel.hidden) return;
    const metric = byId("uci-mlp-metric").value;
    const format = metric === "ndcg" ? value => value.toFixed(4) : formatRate;
    const metricName = selectText("uci-mlp-metric");
    byId("uci-mlp-caption").textContent = selectText("period") + " · 같은 " + scopeData.nUsers + "명에게 같은 예산 정책을 적용했습니다. " +
      "코사인은 요리 취향의 유사도로, MLP는 학습 평점에서 배운 점수로 순위를 매깁니다.";
    byId("uci-mlp-table-caption").textContent = selectText("period") + " 예산 정책별 코사인과 소형 MLP의 " + metricName;
    const rows = data.conditions.map(id => {
      const neuralId = id === "B" ? "MLP" : "MLP-" + id;
      const label = id.startsWith("C") ? "감점 λ=" + id.slice(1) : id === "B" ? "무감점" : methods[id];
      const name = element("th", "", label);
      name.scope = "row";
      const row = element("tr");
      row.append(name, element("td", "", format(scopeData.rows[period][id][metric])),
        element("td", "", format(scopeData.mlp[period][neuralId][metric])));
      return row;
    });
    byId("uci-mlp-rows").replaceChildren(...rows);
  }

  function renderMetrics() {
    const scope = byId("scope").value;
    const period = byId("period").value;
    const scopeData = data.metrics[scope];
    const rows = scopeData.rows[period];
    byId("scope-note").textContent = scopes[scope];
    byId("metric-count").textContent = "평가 " + scopeData.nUsers + "명";
    byId("metric-caption").replaceChildren(selectText("period") + " · 사용자의 기록된 예산으로 평가했습니다.",
      element("span", "bar-hint", " 막대는 각 열의 최댓값 기준입니다."));
    const maximumNdcg = Math.max(...Object.values(rows).map((row) => row.ndcg));
    const maximumHit = Math.max(...Object.values(rows).map((row) => row.hit));
    const maximumOver = Math.max(...Object.values(rows).map((row) => row.over));
    byId("metrics").replaceChildren(...data.metricConditions.map((id) => {
      const tr = element("tr");
      const name = element("th", "", id + "  " + methods[id]);
      name.scope = "row";
      const values = rows[id];
      tr.append(name, metricCell(values.ndcg.toFixed(4), values.ndcg, maximumNdcg, ""),
        metricCell(formatRate(values.hit), values.hit, maximumHit, ""),
        metricCell(formatRate(values.over), values.over, maximumOver, "cost"));
      return tr;
    }));
    renderMlpComparison(scopeData, period);
    const caseSeed = period === "mean" ? data.seed : period;
    const details = document.querySelector(".detail-link");
    details.href = "./results/dashboard.html?" + new URLSearchParams({caseScope: scope, caseSeed});
    details.replaceChildren("사용자별 추천 비교 · 시드 " + caseSeed, element("span", "", "↗"));
    details.lastChild.setAttribute("aria-hidden", "true");
    byId("result-status").textContent = selectText("scope") + ", " + selectText("period") + " 결과입니다." +
      (scopeData.mlp ? " MLP 비교 지표는 " + selectText("uci-mlp-metric") + "입니다." : "");
  }

  const views = {
    try: { panel: "demo", context: "멕시코 음식점 추천 실험", title: ["오늘의 예산으로", "고르는 다섯 곳"],
      description: ["취향이 같아도 예산을 바꾸면", " 어떤 식당이 추천 목록에 남을까요?"] },
    results: { panel: "experiment", context: "멕시코 음식점 추천 실험 · 결과", title: ["예산과 선호,", "두 기준의 결과"],
      description: ["예산 정책별 성과를 살펴보고,", " 주 분석에서 코사인과 신경망을 비교해 보세요."] },
    regions: { panel: "regions-panel", context: "서울 음식점 메뉴 조사", title: ["내 예산으로", "먹을 수 있는 한 끼"],
      description: ["여의도와 경희대에서 예산과 취향에 맞는", " 음식점을 최대 다섯 곳까지 추천받으세요."] },
  };

  function showView() {
    if (location.hash === "#workspace") return;
    const hash = location.hash.slice(1);
    const current = Object.hasOwn(views, hash) ? hash : "try";
    for (const [key, view] of Object.entries(views)) {
      byId(view.panel).hidden = key !== current;
      const link = byId("nav-" + key);
      if (key === current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    const { context, title, description } = views[current];
    byId("hero-context").textContent = context;
    byId("hero-title").replaceChildren(title[0], element("br"), title[1]);
    byId("hero-description").replaceChildren(description[0], element("br", "mobile-break"), description[1]);
    document.title = byId("nav-" + current).textContent + " · 식탁의 기준";
  }

  const regionNames = { yeouido: "여의도", kyunghee: "경희대" };
  const selectedRegion = () => document.querySelector('input[name="region"]:checked').value;
  const inRecommendationMode = () => document.querySelector('input[name="region-mode"]:checked').value === "recommend";
  const searchable = (value) => value.toLocaleLowerCase("ko").replace(/\s+/g, "");
  const won = (amount) => amount.toLocaleString("ko-KR") + "원";

  function readMenuBudget() {
    const raw = byId("menu-budget").value.trim();
    if (!raw) return Infinity;
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) return NaN;
    const amount = Number(raw.replaceAll(",", ""));
    return Number.isSafeInteger(amount) ? amount : NaN;
  }

  function menuRow(item, recommendation) {
    const row = element("li");
    const info = element("div");
    if (recommendation) {
      row.className = "regional-pick";
      const position = element("span", "position", String(recommendation.position));
      position.setAttribute("aria-hidden", "true");
      row.append(position);
      info.append(element("strong", "", item.place),
        element("p", "pick-menu", "대표 메뉴 · " + item.menu),
        element("p", "", item.location));
    } else {
      info.append(element("strong", "", item.menu),
        element("p", "", [item.place, item.location].filter(Boolean).join(" · ")));
    }
    info.append(element("p", "", [item.category, item.unit].filter(Boolean).join(" · ")));
    if (item.note && item.note !== item.unit) info.append(element("p", "", item.note));
    const cost = element("div");
    const source = element("a", "", "가격 근거");
    source.href = item.source;
    source.setAttribute("aria-label", item.place + " " + item.menu + " 가격 근거");
    cost.append(element("b", "", won(item.price)), source);
    if (recommendation) {
      const { category, tasteMatch, budget, overBy } = recommendation;
      const tags = element("div", "pick-reasons");
      tags.append(element("span", tasteMatch ? "taste-match" : "",
        category ? (tasteMatch ? "선호 일치" : "다른 종류") : "선호 미입력"));
      const difference = !Number.isFinite(budget) ? "예산 미입력" : overBy > 0 ? won(overBy) + " 초과" :
        budget === item.price ? "예산과 같음" : "예산 여유 " + won(budget - item.price);
      tags.append(element("span", overBy > 0 ? "over-budget" : "", difference));
      info.append(tags);
    }
    row.append(info, cost);
    return row;
  }

  function coverageCell(count, total, over) {
    const cell = element("td");
    cell.append(element("strong", "", count + "/" + total + "곳"),
      element("span", "coverage-rate", total ? (count / total * 100).toFixed(1) + "%" : "—"),
      element("small", over ? "coverage-over" : "", "초과 " + over + "곳"));
    return cell;
  }

  function renderYeouidoCoverage(comparison, { budget, category, query }) {
    const report = data.yeouidoPolicyCoverage || [];
    const policies = [["strict", "엄격", "예산 이내"], ["flexible", "유연", "초과 허용"]];
    const messages = [];
    const reportFor = (policy, preference) => report.find(row =>
      row.policy === policy && row.preference === preference && row.budget_won === 10000);
    const total = comparison?.catalogPlaces ?? reportFor("strict", "ALL")?.catalog_places;
    const invalid = Number.isNaN(budget);
    const settings = [invalid ? "예산 확인 필요" : budget === Infinity ? "상한 없음" : won(budget),
      category || "선호 없음"];
    if (query.trim()) settings.push("검색 ‘" + query.trim() + "’");
    byId("coverage-current-label").textContent = settings.join(" · ");
    byId("coverage-explanation").textContent = total === undefined ? "등록 지점 자료를 확인해 주세요." :
      "커버리지는 여의도 등록 지점 " + total + "곳 중 추천에 등장한 비율입니다. 보고서 열은 검색어 없이 면류·분식·버거를 차례로 선택한 세 목록에서 같은 지점을 한 번만 셉니다.";
    const summaries = policies.map(([policy, label, description]) => {
      const row = element("tr");
      const heading = element("th", "", label);
      heading.scope = "row";
      heading.append(element("small", "", description));
      row.append(heading);
      if (comparison) {
        const picks = comparison[policy];
        const over = picks.filter(pick => pick.overBy > 0).length;
        row.append(coverageCell(picks.length, total, over));
        messages.push(label + " 정책 " + total + "곳 중 " + picks.length + "곳 추천, 초과 " + over + "곳");
      } else {
        row.append(element("td", "", invalid ? "예산 확인" : "자료 확인"));
      }
      const fixed = reportFor(policy, "ALL");
      row.append(fixed ? coverageCell(fixed.unique_places, fixed.catalog_places, fixed.unique_over_budget_places) :
        element("td", "", "자료 확인"));
      return row;
    });
    byId("coverage-summary").replaceChildren(...summaries);
    const details = byId("coverage-exposures");
    const preferences = report.filter(row => row.policy === "strict" && row.budget_won === 10000);
    details.replaceChildren(...preferences.map(({ preference }) => {
      const row = element("tr");
      const label = element("th", "", preference === "ALL" ? "노출 합계" : preference);
      label.scope = "row";
      row.append(label);
      for (const [policy] of policies) {
        const fixed = reportFor(policy, preference);
        row.append(element("td", "", fixed ? fixed.over_budget_slots + " / " + fixed.recommended_slots + "회" : "자료 확인"));
      }
      return row;
    }));
    const status = messages.length ? messages.join(". ") : invalid ? "예산을 수정하면 정책별 추천 범위가 표시됩니다." : "";
    if (byId("coverage-live-status").textContent !== status) byId("coverage-live-status").textContent = status;
  }

  function renderMenuResults() {
    const region = selectedRegion();
    const recommend = inRecommendationMode();
    const menus = window.REGION_MENUS?.[region];
    const budget = readMenuBudget();
    const invalid = Number.isNaN(budget);
    const category = byId("menu-category").value;
    const query = byId("menu-query").value;
    const policy = document.querySelector('input[name="regional-policy"]:checked').value;
    byId("menu-budget").setAttribute("aria-invalid", String(invalid));
    byId("menu-budget-error").hidden = !invalid;
    byId("menu-policy-field").hidden = !recommend;
    byId("regional-policy-help").textContent = policy === "strict" ? "입력한 예산 안에서 추천합니다." :
      "입력한 예산을 넘는 메뉴도 추천할 수 있습니다.";
    byId("menu-category-label").textContent = recommend ? "선호 음식 종류" : "음식 종류";
    byId("menu-category-help").hidden = !recommend;
    byId("menu-category").options[0].textContent = recommend ? "선호 없음" : "전체";
    byId("menu-result-title").textContent = recommend ? "추천 음식점" : "조건에 맞는 메뉴";
    byId("regional-ranking-guide").hidden = !recommend;
    const unavailable = !menus || (recommend && typeof window.rankRegionalRestaurants !== "function");
    const compare = recommend && region === "yeouido";
    byId("yeouido-policy-comparison").hidden = !compare;
    let comparison = null;
    if (compare) {
      if (!unavailable && !invalid) comparison = window.compareRegionalPolicies(menus, { category, budget, query });
      renderYeouidoCoverage(comparison, { budget, category, query });
    }
    let rows = [];
    let description = regionNames[region] + "에서 공개 가격을 확인한 1인 식사 메뉴를 낮은 가격순으로 표시합니다.";
    if (recommend) {
      description = regionNames[region] + "의 공개 메뉴에서 지점마다 대표 메뉴 한 가지를 골라 최대 5곳을 추천합니다.";
      if (!unavailable && !invalid) {
        const picks = comparison ? comparison[policy] : window.rankRegionalRestaurants(menus, { category, budget, policy, query });
        rows = picks.map(({ item, tasteMatch, overBy }, index) =>
          menuRow(item, { position: index + 1, category, tasteMatch, budget, overBy }));
        if (rows.length > 0 && rows.length < 5) {
          const limits = [];
          if (query.trim()) limits.push("입력한 이름");
          if (policy === "strict" && Number.isFinite(budget)) limits.push(won(budget) + " 이하");
          description += limits.length ? " " + limits.join(" · ") + " 조건에 맞는 지점은 " + rows.length + "곳입니다." :
            " 이 지역에서 가격을 확인한 지점은 " + rows.length + "곳입니다.";
        }
      }
    } else if (!unavailable && !invalid) {
      const needle = searchable(query);
      rows = menus.filter(item =>
        item.price <= budget && (!category || item.category === category) &&
        (!needle || searchable(item.menu).includes(needle) || searchable(item.place).includes(needle))
      ).sort((a, b) => a.price - b.price || a.place.localeCompare(b.place, "ko") || a.menu.localeCompare(b.menu, "ko"))
        .map(item => menuRow(item));
    }
    byId("menu-results-list").replaceChildren(...rows);
    byId("menu-count").textContent = unavailable ? "자료 확인" : invalid ? "예산 확인" :
      recommend ? "음식점 " + rows.length + "곳" : "메뉴 " + rows.length + "개";
    byId("menu-description").textContent = description;
    const empty = byId("menu-empty");
    empty.hidden = rows.length > 0;
    empty.textContent = unavailable ? "자료를 열 수 없습니다. 조사 범위에서 지점별 조사표를 확인해 주세요." :
      invalid ? "예산을 수정하면 결과가 표시됩니다." :
      budget === 0 ? "이 지역에서 조사한 식사 메뉴는 모두 0원을 넘습니다." :
      recommend ? (query.trim() ? "입력한 이름과 조건에 맞는 지점이 없습니다. 검색어나 예산을 바꿔 보세요." :
        "이 예산으로 추천할 수 있는 지점이 없습니다. 예산을 조정하거나 ‘초과도 고려’를 골라 보세요.") :
      "조건에 맞는 메뉴가 없습니다. 예산이나 음식 종류, 검색어를 바꿔 보세요.";
  }

  function showRegion() {
    const selected = selectedRegion();
    byId("region-yeouido").hidden = selected !== "yeouido";
    byId("region-kyunghee").hidden = selected !== "kyunghee";
    byId("region-research-label").textContent = regionNames[selected] + " 조사 범위와 대표 사례";
    const category = byId("menu-category");
    const previous = category.value;
    const menus = window.REGION_MENUS?.[selected] || [];
    const options = [...new Set(menus.map(item => item.category))].sort((a, b) => a.localeCompare(b, "ko"));
    category.replaceChildren(new Option("전체", ""), ...options.map(name => new Option(name, name)));
    if (options.includes(previous)) category.value = previous;
    renderMenuResults();
  }

  for (const [id, profile] of Object.entries(data.profiles)) {
    byId("profile").add(new Option(id + " · 기록된 예산 " + prices[profile.budget], id));
  }
  byId("profile").value = "U1038";
  byId("profile").addEventListener("change", resetBudget);
  byId("policy").addEventListener("change", renderDemo);
  for (const input of document.querySelectorAll('input[name="budget"]')) input.addEventListener("change", renderDemo);
  for (const input of document.querySelectorAll('input[name="region"]')) input.addEventListener("change", showRegion);
  for (const input of document.querySelectorAll('input[name="region-mode"], input[name="regional-policy"]')) {
    input.addEventListener("change", renderMenuResults);
  }
  for (const id of ["menu-budget", "menu-query"]) byId(id).addEventListener("input", renderMenuResults);
  byId("menu-category").addEventListener("change", renderMenuResults);
  byId("menu-filters").addEventListener("submit", event => {
    event.preventDefault();
    renderMenuResults();
    byId(Number.isNaN(readMenuBudget()) ? "menu-budget" : "menu-result-title").focus();
  });
  byId("menu-filters").addEventListener("reset", event => {
    event.preventDefault();
    for (const id of ["menu-budget", "menu-category", "menu-query"]) byId(id).value = "";
    document.querySelector('input[name="regional-policy"][value="strict"]').checked = true;
    renderMenuResults();
  });
  for (const id of ["scope", "period", "uci-mlp-metric"]) byId(id).addEventListener("change", renderMetrics);
  window.addEventListener("hashchange", showView);
  resetBudget();
  renderMetrics();
  showRegion();
  showView();
})();
