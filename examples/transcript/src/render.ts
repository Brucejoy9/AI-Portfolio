import type { Article } from './workflow.ts'
import type { Chapter } from './contracts.ts'

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const num = (n: number) => String(n).padStart(2, '0')

export function render(article: Article, chapters: Chapter[]): string {
  const rows = article.quotes.map((row, i) => {
    const context = chapters[i].rows.map(({ line, at, text }) =>
      `<li${line === row.line ? ' class="selected"' : ''}><b>L${num(line)} · ${at}</b> ${escape(text)}</li>`
    ).join('\n')
    return `<section>
      <span class="num">${num(i + 1)}</span>
      <div><p>${escape(row.text)}</p>
        <details><summary>核对原文　L${num(row.line)}　·　${row.at}</summary>
          <ol>${context}</ol>
        </details>
      </div>
    </section>`
  }).join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${escape(article.title)} · 直播摘录</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#edf1eb;color:#162e2c;font:16px/1.65 system-ui,sans-serif}
main{width:min(100%,840px);margin:auto;background:#fffefa;min-height:100vh}
header{padding:34px 48px 30px;background:#123f3c;color:#fffefa;position:relative;overflow:hidden}
header:before,header:after{content:"";position:absolute;border:1px solid #52847c;border-radius:50%;
width:280px;height:280px;right:-65px;top:-72px;pointer-events:none}
header:after{right:-22px;top:-104px}
nav,h1,.meta{position:relative;z-index:1}
nav,.meta,footer{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
nav{font-size:13px;letter-spacing:.1em;color:#c1e8dc}
nav b{color:#fffefa;letter-spacing:.18em}
nav b:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:#ffd38e;margin-right:10px}
nav span{background:#ffe1aa;color:#59360a;font-weight:600;padding:3px 10px;letter-spacing:0;border-radius:5px;margin-left:auto}
h1{font:700 clamp(26px,5.6vw,40px)/1.35 Georgia,"Songti SC",serif;letter-spacing:.045em;margin:23px 0 14px;overflow-wrap:anywhere}
.meta{font-size:14px;color:#cae4dc}.meta i{width:3px;height:3px;border-radius:50%;background:#8fbfb4}
article,footer{padding:0 48px}section{display:grid;grid-template-columns:48px 1fr;gap:15px;padding:25px 0;border-bottom:1px solid #dfe4dd}
.num{font:italic 28px/1.25 Georgia,serif;color:#267468}
p{font-weight:500;font-size:19px;line-height:1.8;margin:0;overflow-wrap:anywhere}
summary{cursor:pointer;color:#16665b;font-size:14px;margin-top:8px;width:fit-content}
summary:hover,summary:focus-visible{text-decoration:underline}
ol{background:#f2f5ee;font-size:14px;list-style:none;padding:12px 16px;margin:12px 0 0;overflow-wrap:anywhere}
li+li{margin-top:8px}li b{font:13px ui-monospace,monospace;color:#43615c;margin-right:6px}.selected{font-weight:650}
footer{padding-block:22px;font-size:13px;color:#4a605d;justify-content:space-between}
code{font-size:12px}
@media(max-width:620px){header{padding:24px}article,footer{padding-inline:24px}section{grid-template-columns:30px 1fr;gap:10px}
.num{font-size:22px}p{font-size:17px}nav{font-size:11px;gap:6px}.meta{font-size:13px;gap:7px}}
</style>
</head>
<body>
<main>
  <header>
    <nav><b>REDBAY</b> 直播摘录 / 教学示例 <span>待人工核对</span></nav>
    <h1>${escape(article.title)}</h1>
    <div class="meta">${article.mode === 'offline' ? '规则选句' : '模型选句'}<i></i>原稿 ${article.lines} 行<i></i>主讲 ${article.eligible} 行<i></i>摘录 ${article.quotes.length} 条</div>
  </header>
  <article>${rows}</article>
  <footer><span>虚构材料 · 点击行号可查看该段主讲原文</span><code>SHA-256 / ${article.source.slice(0, 12)}</code></footer>
</main>
</body>
</html>
`
}
