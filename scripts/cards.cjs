const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(path.join(require('node:os').homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const [input, destination] = process.argv.slice(2);
if (!input || !destination) throw Error('用法 node cards.cjs 本期数据.json 新输出目录');
const config = JSON.parse(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
const { shots } = config;
if (!Array.isArray(shots) || !shots.length) throw Error('缺少镜头');
const folder = path.resolve(destination);
if (fs.existsSync(folder)) throw Error('请指定新版本目录，避免覆盖旧稿');
const escapeText = value => {
  if (value == null || !String(value).trim()) throw Error('请填写完整卡片字段');
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
};
const style = `
@font-face {font-family:Song;src:url('file:///C:/Windows/Fonts/SourceHanSerifCN-Regular-1.otf')}
@font-face {font-family:Thin;src:url('file:///C:/Windows/Fonts/SourceHanSerifCN-Light-5.otf')}
* {box-sizing:border-box;margin:0}
body {background:#040505;color:#ebe7dc;width:1080px;height:1920px;padding:102px 66px 0;font-family:Song,serif}
header,section,footer,figcaption,.swatches,.swatches span {display:flex;align-items:center;justify-content:space-between}
header,footer,figcaption {font:22px/36px 'Microsoft YaHei',sans-serif;color:#aaa9a1;letter-spacing:3px}
header {padding-bottom:27px;border-bottom:1px solid #434541}
header b {color:#ede7d7;font:30px Song;letter-spacing:6px}
header small {font:21px 'Microsoft YaHei';letter-spacing:4px;margin-left:29px}
header span {font:22px Georgia;letter-spacing:4px;font-variant-numeric:tabular-nums}
header em {color:#dbb674;font:28px Georgia}
section {height:152px;align-items:baseline;padding-top:34px}
h1 {font:65px/1.25 Thin;letter-spacing:10px}
section span {font:23px/1.5 Song;color:#b4b4a9;letter-spacing:3px}
img {display:block;width:948px;height:534px;object-fit:contain}
figcaption {height:80px;font-size:20px;letter-spacing:2px;border-bottom:1px solid #31332f}
.swatches {gap:29px;font:21px Song;letter-spacing:2px;color:#bdbdb4}
i {display:block;width:22px;height:14px;margin-right:12px}
h2 {margin:49px 0 46px;font:38px/1.45 Thin;letter-spacing:2px;color:#f0e6cd}
article {display:grid;gap:34px}
article div {display:grid;grid-template-columns:117px 1fr;align-items:baseline}
h3 {font:24px/1.6 Song;color:#d3b581;letter-spacing:6px}
p {font:27px/1.8 Song;letter-spacing:.6px;color:#d7d5cc}
p span {display:block;white-space:nowrap;width:max-content}
footer {margin-top:55px;padding-top:29px;border-top:1px solid #393a35;font-size:20px;color:#9c9e96}
footer span:last-child {font:22px Song;letter-spacing:4px}
`;
function html(raw, id, url) {
  if (raw.notes?.length !== 4 || raw.colors?.length !== 3 || !(Number(raw.duration)>0)) throw Error('检查时长、四组手记和三组配色 '+id);
  const shot = Object.fromEntries(['name','scale','duration','camera','lead'].map(k => [k, escapeText(raw[k])]));
  shot.notes = raw.notes.map(row => [0,1,2].map(i=>escapeText(row[i])));
  shot.colors = raw.colors.map(([hex, label]) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error('检查色值 '+id);
    return [hex, escapeText(label)];
  });
  const notes=shot.notes.map(([title,a,b])=>`<div><h3>${title}</h3><p><span>${a}</span><span>${b}</span></p></div>`).join('');
  const colors=shot.colors.map(([hex,name])=>`<span><i style="background:${hex}"></i>${name}</span>`).join('');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${escapeText(config.title)} · ${shot.name}</title><style>${style}</style>
  <body><header><div><b>${escapeText(config.title)}</b><small>创作手记</small></div><span><em>${id}</em>　/　${String(shots.length).padStart(2,"0")}</span></header>
  <section><h1>${shot.name}</h1><span>${shot.scale}　·　${shot.duration} 秒</span></section>
  <figure><img src="${url}" alt="${shot.name}"><figcaption><div class="swatches">${colors}</div><span>${shot.camera}</span></figcaption></figure>
  <h2>${shot.lead}</h2><article>${notes}</article>
  <footer><span>${escapeText(config.series)}　／　${escapeText(config.season)}</span><span>AI 影像</span></footer></body></html>`;
}
async function run() {
  fs.mkdirSync(path.dirname(folder), {recursive:true});
  const stage = fs.mkdtempSync(folder + '.stage-');
  const browser = await chromium.launch({channel:'msedge'});
  const names = [];
  try {
    const page = await browser.newPage({viewport:{width:1080,height:1920}});
    for (const [index, shot] of shots.entries()) {
      const id = String(index+1).padStart(2,'0');
      const photo = path.resolve(path.dirname(input), shot.image);
      const name = id + '-' + String(shot.name).replace(/[<>:"/\\|?*]/g,'_') + '-创作卡.png';
      const url = pathToFileURL(photo).href;
      const content = html(shot, id, url);
      const template = path.join(stage, 'layout.html');
      fs.writeFileSync(template, content);
      await page.goto(pathToFileURL(template).href);
      const layout = await page.evaluate(async () => {
        await document.fonts.ready;
        const image = document.querySelector('img');
        await image.decode();
        const nodes = [...document.querySelectorAll('p span, h2, header, section, figcaption, footer, h3')];
        const overflow = nodes.filter(el => el.getBoundingClientRect().right > 1015 || el.scrollWidth > el.clientWidth + 1);
        return { fonts:[...document.fonts].every(f=>f.status==='loaded'), width:image.naturalWidth,
          bottom:document.querySelector('footer').getBoundingClientRect().bottom,
          overflow:overflow.map(el=>el.textContent) };
      });
      if (!layout.fonts || !layout.width || layout.bottom > 1750 || layout.overflow.length) throw Error(id + JSON.stringify(layout));
      console.log(id, layout);
      await page.screenshot({path:path.join(stage,name)});
      names.push(name);
    }
    const cols = Math.min(3, names.length);
    await page.setViewportSize({width:417*cols-12,height:720});
    const images = names.map(name=>'<img src="'+pathToFileURL(path.join(stage,name)).href+'">');
    const template = path.join(stage, 'layout.html');
    fs.writeFileSync(template, '<!doctype html><meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:repeat('+cols+',405px);background:#222;gap:12px}img{width:405px;height:720px}</style>'+images.join(''));
    await page.goto(pathToFileURL(template).href);
    await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
    await page.screenshot({path:path.join(stage,'手机预览.png'),fullPage:true});
    fs.unlinkSync(template);
    const lines = ['# '+config.title+'｜分镜创作卡','![手机预览](手机预览.png)'];
    names.forEach((name,i)=>lines.push('['+shots[i].name+' · '+shots[i].duration+' 秒]('+encodeURIComponent(name)+')'));
    fs.writeFileSync(path.join(stage,'创作卡.md'),lines.join('\n\n')+'\n');
    fs.renameSync(stage, folder);
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
