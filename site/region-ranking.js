"use strict";

(() => {
  const korean = new Intl.Collator("ko");
  const searchable = (text) => text.normalize("NFC").replace(/\s+/gu, "").toLowerCase();
  const hasText = (text) => typeof text === "string" && text.trim().length > 0;
  const isWon = (value) => Number.isSafeInteger(value) && value >= 0;
  const branchKey = (item) => JSON.stringify([item.place, item.location]);

  function rankRegionalRestaurants(items, options = {}) {
    const { category = "", budget = Infinity, policy = "strict", query = "" } = options ?? {};
    if (!Array.isArray(items) || (budget !== Infinity && !isWon(budget)) ||
        !["strict", "flexible"].includes(policy) || typeof query !== "string" ||
        typeof category !== "string") return [];

    const needle = searchable(query);
    const candidates = [];
    for (const item of items) {
      if (!item || !isWon(item.price) || !hasText(item.place) ||
          !hasText(item.location) || !hasText(item.menu) || !hasText(item.category)) continue;
      if (needle && !searchable(item.place).includes(needle) && !searchable(item.menu).includes(needle)) continue;

      const overBy = Math.max(0, item.price - budget);
      if (overBy > 0 && (policy === "strict" || budget === 0)) continue;
      const tasteMatch = category !== "" && item.category === category;
      // 같은 예산에서는 분모가 같다. 분자만 비교해 원 단위에서 같은 점수를 정확히 동점 처리한다.
      let score = Number(tasteMatch);
      if (policy === "flexible" && Number.isFinite(budget) && budget > 0) {
        score = (tasteMatch ? budget : 0) - overBy;
      }
      candidates.push({ item, tasteMatch, overBy, score });
    }

    candidates.sort((a, b) =>
      b.score - a.score || a.item.price - b.item.price ||
      korean.compare(a.item.place, b.item.place) || korean.compare(a.item.location, b.item.location) ||
      korean.compare(a.item.menu, b.item.menu)
    );

    const seen = new Set();
    const result = [];
    for (const { item, tasteMatch, overBy } of candidates) {
      const branch = branchKey(item);
      if (seen.has(branch)) continue;
      seen.add(branch);
      result.push({ item, tasteMatch, overBy });
      if (result.length === 5) break;
    }
    return result;
  }

  window.rankRegionalRestaurants = rankRegionalRestaurants;
  window.compareRegionalPolicies = function (items, options) {
    return {
      catalogPlaces: new Set(items.map(branchKey)).size,
      strict: rankRegionalRestaurants(items, { ...options, policy: "strict" }),
      flexible: rankRegionalRestaurants(items, { ...options, policy: "flexible" }),
    };
  };
})();
