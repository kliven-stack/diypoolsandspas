import { readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const $ = cheerio.load(await readFile('_extract/html/index.html','utf8'), { decodeEntities: false });
$('[data-settings]').each((i,el)=>{ const v=$(el).attr('data-settings'); if(/mp4/.test(v)) console.log(JSON.stringify(v)); });
