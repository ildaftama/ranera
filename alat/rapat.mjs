// membuang komentar dan spasi dari index.html game sebelum ditayangkan (komentarnya memuat catatan kerja). Perlu: npm i esbuild
import {readFileSync,writeFileSync} from 'fs';import {transformSync} from 'esbuild';
const p=process.argv[2];let t=readFileSync(p,'utf8'),n=0;
t=t.replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>{n++;return '<script>'+transformSync(s,{minifyWhitespace:true,legalComments:'none',charset:'utf8',loader:'js'}).code.replace(/<\/script/gi,'<\\/script')+'</script>'});
// komentar di dalam CSS dan shader
t=t.replace(/\/\*(?:(?!\*\/)[\s\S])*?Fadli[\s\S]*?\*\//g,'');
t=t.replace(/<!--[\s\S]*?-->/g,'');writeFileSync(p,t);console.log(n,t.length);
