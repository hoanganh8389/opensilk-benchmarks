// [2026-12-15 01:10 AM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — strict outline check: exact section names in order, every FR linked to a UAT in either table. Structure only, not correctness
// node outline.mjs <folder> <path to open-ketoan KHUON.md> <run…>
import fs from 'node:fs';import path from 'node:path';
const [,,B,K,...ten]=process.argv;
const M=[...fs.readFileSync(K,'utf8').matchAll(/^\| (\d+) \| ([^|]+?) \|/gm)].map(m=>m[2]);
const chuan=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').normalize('NFC').replace(/^[\s#]*(mục\s*)?\d+[\s.:)·–-]*/i,'').trim().toLowerCase();
const tep=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?tep(path.join(d,e.name)):[path.join(d,e.name)]);
for(const t of ten){const f=tep(`${B}/${t}`);const doc=f.filter(x=>/\.(md|html)$/.test(x)).map(x=>[x,fs.readFileSync(x,'utf8').replace(/<style[\s\S]*?<\/style>/g,'')]).sort((a,b)=>/\.md$/.test(b[0])-/\.md$/.test(a[0]))[0];
if(!doc){console.log(t,'no document',f);continue}
const h=[...doc[1].matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>|^#{1,4}\s+(.+)$/gm)].map(m=>chuan(m[1]??m[2]));
let i=-1,dung=0,thieu=[];for(const m of M){const k=h.findIndex((x,n)=>n>i&&x===m.toLowerCase());if(k>=0){i=k;dung++}else thieu.push(m)}
const hang=[...doc[1].matchAll(/<tr[\s\S]*?<\/tr>|^\|.*$/gm)].map(m=>m[0].replace(/<[^>]+>/g,' '));
const fr=[...new Set([...doc[1].matchAll(/\bFR-?\d+\b/g)].map(m=>m[0]))];const uh=hang.filter(x=>/^[\s|]*UAT-?\d+/.test(x));
const mo=[];for(const x of uh){for(const r of x.matchAll(/FR(\d+)\s*[–-]\s*(?:FR)?(\d+)/g))for(let n=+r[1];n<=+r[2];n++)mo.push('FR'+String(n).padStart(2,'0'))}
const mc=fr.filter(x=>!uh.some(y=>new RegExp('\\b'+x+'\\b').test(y))&&!mo.includes(x)&&!hang.some(y=>new RegExp('^[\\s|]*'+x+'\\b').test(y)&&/UAT-?\d/.test(y)));
console.log(t,path.basename(doc[0]),`sections ${dung}/20`,thieu.join(';'),`FR ${fr.length} without UAT: ${mc.join(',')||'0'}`,'handoff',/silk_handoff/.test(doc[1]),'svg',(doc[1].match(/<svg/g)||[]).length+f.filter(x=>/\.svg$/.test(x)).length,"says not ready",/chưa sẵn sàng/i.test(doc[1]))}
