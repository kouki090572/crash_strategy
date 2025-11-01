'use strict';
// ====== ユーティリティ ======
const yen = (n) =>
                    isFinite(n) ? n.toLocaleString("ja-JP", { maximumFractionDigits: 0 }) + "円" : "-";
                  
                  const pct = (x, digits = 1) =>
                    isFinite(x) ? (x).toFixed(digits).replace(/-0\.0+/, "0.0") + "%" : "-";
                  
                  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
                  
                  // ====== 要素参照 ======
                  const totalAssetEl = document.getElementById("totalAsset");
                  const equityRatioEl = document.getElementById("equityRatio");
                  const dropRateEl   = document.getElementById("dropRate");
                  const safeToggle   = document.getElementById("safeToggle");
                  const safeInputWrap= document.getElementById("safeInputWrap");
                  const safeDropRateEl = document.getElementById("safeDropRate");
                  
                  const calcBtn = document.getElementById("calcBtn");
                  const resetBtn= document.getElementById("resetBtn");
                  
                  const assetErrorEl = document.getElementById("assetError");
                  const ratioErrorEl = document.getElementById("ratioError");
                  
                  const resultsEl = document.getElementById("results");
                  
                  // KPI
                  const kpiTotalAfter = document.getElementById("kpiTotalAfter");
                  const kpiLoss       = document.getElementById("kpiLoss");
                  const kpiDownPct    = document.getElementById("kpiDownPct");
                  const kpiRecoveryPct= document.getElementById("kpiRecoveryPct");
                  
                  // Breakdown
                  const stockBefore = document.getElementById("stockBefore");
                  const stockAfter  = document.getElementById("stockAfter");
                  const stockChange = document.getElementById("stockChange");
                  const bondBefore  = document.getElementById("bondBefore");
                  const bondAfter   = document.getElementById("bondAfter");
                  const bondChange  = document.getElementById("bondChange");
                  
                  // Chart
                  const barBefore = document.getElementById("barBefore");
                  const barAfter  = document.getElementById("barAfter");
                  const beforeValue = document.getElementById("beforeValue");
                  const afterValue  = document.getElementById("afterValue");
                  
                  // Scenarios
                  const scenarioBody = document.getElementById("scenarioBody");
                  
                  // Help
                  const helpToggle = document.getElementById("helpToggle");
                  const helpContent= document.getElementById("helpContent");
                  
                  // ====== トグル制御 ======
                  const setToggle = (on) => {
                    if (on) {
                      safeToggle.classList.add("active");
                      safeToggle.setAttribute("aria-checked", "true");
                      safeInputWrap.classList.add("show");
                    } else {
                      safeToggle.classList.remove("active");
                      safeToggle.setAttribute("aria-checked", "false");
                      safeInputWrap.classList.remove("show");
                    }
                  };
                  
                  safeToggle.addEventListener("click", () => setToggle(!safeToggle.classList.contains("active")));
                  safeToggle.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setToggle(!safeToggle.classList.contains("active"));
                    }
                  });
                  
                  // ====== バリデーション ======
                  function validate() {
                    const T = Number(totalAssetEl.value);
                    const w = Number(equityRatioEl.value);
                    let ok = true;
                  
                    if (!(isFinite(T) && T >= 0)) {
                      assetErrorEl.classList.add("show");
                      ok = false;
                    } else {
                      assetErrorEl.classList.remove("show");
                    }
                  
                    if (!(isFinite(w) && w >= 0 && w <= 100)) {
                      ratioErrorEl.classList.add("show");
                      ok = false;
                    } else {
                      ratioErrorEl.classList.remove("show");
                    }
                  
                    calcBtn.disabled = !ok;
                    return ok;
                  }
                  
                  // ====== 計算ロジック ======
                  function computeOnce() {
                    if (!validate()) return;
                  
                    const T = Number(totalAssetEl.value);             // 総資産
                    const w = clamp(Number(equityRatioEl.value),0,100)/100; // 株式比率
                    const s = clamp(Number(dropRateEl.value),0,100)/100;    // 株式下落率
                    const b = safeToggle.classList.contains("active")
                                ? clamp(Number(safeDropRateEl.value),0,100)/100
                                : 0;
                  
                    const equityBefore = T * w;
                    const safeBefore   = T * (1 - w);
                  
                    const equityAfter  = equityBefore * (1 - s);
                    const safeAfterV   = safeBefore   * (1 - b);
                    const totalAfter   = equityAfter + safeAfterV;
                  
                    const loss  = T - totalAfter;
                    const downP = T > 0 ? (loss / T) * 100 : 0;
                    const recP  = totalAfter > 0 ? ((T / totalAfter) - 1) * 100 : Infinity;
                  
                    // KPI更新
                    kpiTotalAfter.textContent = yen(totalAfter);
                    kpiLoss.textContent       = yen(loss);
                    kpiDownPct.textContent    = pct(downP);
                    kpiRecoveryPct.textContent= isFinite(recP) ? pct(recP) : "—";
                  
                    // Breakdown
                    stockBefore.textContent = yen(equityBefore);
                    stockAfter.textContent  = yen(equityAfter);
                    stockChange.textContent = pct(-s * 100);
                  
                    bondBefore.textContent  = yen(safeBefore);
                    bondAfter.textContent   = yen(safeAfterV);
                    bondChange.textContent  = pct(-b * 100);
                  
                    // Chart（棒の高さは最大200pxに正規化）
                    const maxH = 200;
                    const hBefore = T > 0 ? maxH : 0;
                    const hAfter  = T > 0 ? Math.max(2, Math.round((totalAfter / T) * maxH)) : 0;
                  
                    barBefore.style.height = `${hBefore}px`;
                    barAfter.style.height  = `${hAfter}px`;
                    beforeValue.textContent = yen(T);
                    afterValue.textContent  = yen(totalAfter);
                  
                    // シナリオ表: 10〜60%
                    renderScenarios(T, w, b);
                  
                    // 結果表示
                    resultsEl.classList.add("show");
                  }
                  
                  function renderScenarios(T, w, b) {
                    const rows = [];
                    const drops = [10, 20, 30, 40, 50, 60];
                  
                    drops.forEach((ds) => {
                      const s = ds / 100;
                      const totalAfter = T * (w * (1 - s) + (1 - w) * (1 - b));
                      const loss = T - totalAfter;
                      const downP = T > 0 ? (loss / T) * 100 : 0;
                      const recP = totalAfter > 0 ? ((T / totalAfter) - 1) * 100 : Infinity;
                  
                      rows.push(`
                        <tr>
                          <td>${pct(ds, 0)}</td>
                          <td>${yen(totalAfter)}</td>
                          <td>${yen(loss)}</td>
                          <td>${pct(downP)}</td>
                          <td>${isFinite(recP) ? pct(recP) : "—"}</td>
                        </tr>
                      `);
                    });
                  
                    scenarioBody.innerHTML = rows.join("");
                  }
                  
                  // ====== イベント ======
                  calcBtn.addEventListener("click", computeOnce);
                  resetBtn.addEventListener("click", () => {
                    totalAssetEl.value = 5000000;
                    equityRatioEl.value = 60;
                    dropRateEl.value = 30;
                    safeDropRateEl.value = 0;
                    setToggle(false);
                    assetErrorEl.classList.remove("show");
                    ratioErrorEl.classList.remove("show");
                    calcBtn.disabled = false;
                    resultsEl.classList.remove("show");
                  });
                  
                  // 入力の変化で随時バリデーション
                  [totalAssetEl, equityRatioEl, dropRateEl, safeDropRateEl].forEach(el => {
                    el.addEventListener("input", validate);
                  });
                  
                  // ヘルプトグル
                  helpToggle.addEventListener("click", () => {
                    helpContent.classList.toggle("show");
                  });
                  
                  // 初期化
                  validate();