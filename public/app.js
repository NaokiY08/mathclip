const latexInput = document.getElementById("latexInput");
const displayMode = document.getElementById("displayMode");
const renderBtn = document.getElementById("renderBtn");
const copySvgBtn = document.getElementById("copySvgBtn");
const copyTexBtn = document.getElementById("copyTexBtn");
const copyBothBtn = document.getElementById("copyBothBtn");
const preview = document.getElementById("preview");
const statusEl = document.getElementById("status");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.style.color = isError ? "#b00020" : "#1a1a1a";
}

async function renderMath() {
  const tex = latexInput.value.trim();
  if (!tex) {
    preview.innerHTML = "";
    setStatus("LaTeXを入力してください", true);
    return null;
  }

  try {
    const wrapped = displayMode.checked ? `\\[${tex}\\]` : `\\(${tex}\\)`;
    preview.innerHTML = wrapped;

    await MathJax.typesetPromise([preview]);
    setStatus("レンダリング完了");
    return getRenderedSvgString();
  } catch (err) {
    console.error(err);
    setStatus(`レンダリング失敗: ${err.message}`, true);
    return null;
  }
}

function getRenderedSvgElement() {
  return preview.querySelector("svg");
}

function getRenderedSvgString() {
  const svg = getRenderedSvgElement();
  if (!svg) return null;

  // SVGをそのままXML文字列化
  const serializer = new XMLSerializer();
  return serializer.serializeToString(svg);
}

async function copyText(text) {
  await navigator.clipboard.writeText(text);
}

async function copySvg(svgString) {
  if (!svgString) throw new Error("SVGが見つかりません");

  // SVG MIME がサポートされるなら image/svg+xml でコピー
  if (window.ClipboardItem && ClipboardItem.supports?.("image/svg+xml")) {
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/svg+xml": blob
      })
    ]);
    return;
  }

  // フォールバック: text/plain と text/html
  const html = `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}" alt="math" />`;
  await navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": new Blob([svgString], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" })
    })
  ]);
}

async function copySvgAndTex(svgString, tex) {
  const payload = JSON.stringify({
    tex,
    svg: svgString
  }, null, 2);

  await navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": new Blob([payload], { type: "text/plain" }),
      "application/json": new Blob([payload], { type: "application/json" })
    })
  ]);
}

renderBtn.addEventListener("click", async () => {
  await renderMath();
});

copySvgBtn.addEventListener("click", async () => {
  try {
    const svgString = await renderMath();
    await copySvg(svgString);
    setStatus("SVGをクリップボードへコピーしました");
  } catch (err) {
    console.error(err);
    setStatus(`SVGコピー失敗: ${err.message}`, true);
  }
});

copyTexBtn.addEventListener("click", async () => {
  try {
    const tex = latexInput.value.trim();
    if (!tex) throw new Error("LaTeXが空です");
    await copyText(tex);
    setStatus("TeXをクリップボードへコピーしました");
  } catch (err) {
    console.error(err);
    setStatus(`TeXコピー失敗: ${err.message}`, true);
  }
});

copyBothBtn.addEventListener("click", async () => {
  try {
    const tex = latexInput.value.trim();
    if (!tex) throw new Error("LaTeXが空です");

    const svgString = await renderMath();
    await copySvgAndTex(svgString, tex);
    setStatus("SVG + TeX情報をクリップボードへコピーしました");
  } catch (err) {
    console.error(err);
    setStatus(`コピー失敗: ${err.message}`, true);
  }
});

// 初期値
latexInput.value = String.raw`\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`;