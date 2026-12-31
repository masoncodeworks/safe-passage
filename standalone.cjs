'use strict';

// Build the offline edition with Node's standard library. Run node standalone.cjs.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const output = path.join(__dirname, 'Safe-Passage.html');
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
const types = {
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

// Only local media in art/ belongs in data URLs. Leave SVG fragment IDs alone.
function embedMedia(source) {
  return source.replace(/\bart\/[\w.-]+\.(?:webp|woff2|mp3|mp4)\b/g, (file) => {
    const data = fs.readFileSync(path.join(__dirname, file));
    return 'data:' + types[path.extname(file)] + ';base64,' + data.toString('base64');
  });
}

function inlineScript(tag, file) {
  const source = embedMedia(read(file));
  new vm.Script(source, { filename: file });
  return '<script>\n' + source + '\n</script>';
}

const notices = fs
  .readdirSync(path.join(__dirname, 'art'))
  .filter((file) => file.endsWith('-LICENSE.txt'))
  .sort()
  .map((file) => file + '\n' + read('art/' + file))
  .join('\n\n');

const page = read('index.html').replace(/<meta property="og:image"[^>]*>/, '');
const html = embedMedia(page)
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => '<style>' + embedMedia(read('style.css')) + '</style>'
  )
  .replace(/<script src="(js\/[\w.-]+\.js)"><\/script>/g, inlineScript)
  .replace(
    '</body>',
    () => '<script type="text/plain" id="font-licenses">' + notices + '</script></body>'
  );

if (/<script\s+src=|<link\s+rel="stylesheet"|['"(]art\//.test(html)) {
  throw new Error('Offline build still references external project files.');
}
fs.writeFileSync(output, html);
console.log('Built', path.basename(output), Buffer.byteLength(html), 'bytes');
