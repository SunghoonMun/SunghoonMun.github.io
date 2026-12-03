:root{--g:#228b54;--bg:#f3f8f4;--card:#fff;--tx:#17301f;--mut:#6a7f70}
2
*{box-sizing:border-box;margin:0;padding:0}
3
[hidden]{display:none!important}
4
body{font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;background:var(--bg);color:var(--tx);padding-bottom:env(safe-area-inset-bottom)}
5
header{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:var(--g);color:#fff}
6
header h1{font-size:20px}
7
.actions{display:flex;gap:6px;align-items:center}
8
button{font:inherit;cursor:pointer;border:0;border-radius:10px;padding:8px 12px;background:#e3efe7;color:var(--tx)}
9


button.icon{background:transparent;color:#fff;font-size:20px;padding:4px 8px}
10
button.chip{background:rgba(255,255,255,.2);color:#fff}
11
button.chip.small{font-size:13px;padding:5px 10px}
12
button.chip[aria-pressed=true]{background:#fff;color:var(--g);font-weight:700}
13
nav{display:flex;gap:8px;overflow-x:auto;padding:10px 12px;background:#fff;position:sticky;top:calc(48px + env(safe-area-inset-top));z-index:4;scrollbar-width:none}
14
nav::-webkit-scrollbar{display:none}
15
nav button{white-space:nowrap;font-size:16px;padding:8px 14px;border-radius:20px}
16
nav button.on{background:var(--g);color:#fff;font-weight:700}
17
main{padding:12px}
18
#status{text-align:center;color:var(--mut);padding:30px 10px;line-height:1.6}
19
#status:empty{display:none}
20
#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
21
.card{background:var(--card);border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.1);cursor:pointer}
22
.thumb{position:relative;aspect-ratio:16/9;background:#cfe3d5}
23
.thumb img{width:100%;height:100%;object-fit:cover;display:block}
24
.dur{position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.8);color:#fff;font-size:12px;padding:2px 6px;border-radius:5px}
25
.ko{position:absolute;left:6px;top:6px;background:var(--g);color:#fff;font-size:12px;padding:2px 7px;border-radius:5px}
26
.meta{padding:10px 12px 12px}
27
.meta b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;line-height:1.35}
28
.meta small{display:block;margin-top:4px;color:var(--mut)}
29
.more{display:block;margin:18px auto;background:var(--g);color:#fff;padding:12px 28px;font-size:16px}
30
.overlay{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;gap:10px}
31
.overlay[hidden]{display:none}
32
.frame{width:min(100%,960px);aspect-ratio:16/9;background:#000}
33
.frame iframe{width:100%;height:100%;border:0}
34
#playerTitle{color:#fff;max-width:960px;text-align:center}
35
.close{background:#fff;color:#000;font-weight:700;align-self:flex-end;max-width:960px}
36
.sheet{background:#fff;border-radius:16px;padding:18px;width:min(100%,520px);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px}
37
.sheet label{display:flex;flex-direction:column;gap:6px;font-weight:600}
38
.sheet input{padding:10px;border:1px solid #bcd;border-radius:8px;font:inherit}
39
.row{display:flex;gap:8px;flex-wrap:wrap}
40
button.primary{background:var(--g);color:#fff}
41
.sheet ul{padding-left:18px;line-height:1.7;font-size:14px}
42
.hint{color:var(--mut);font-size:13px;line-height:1.5}
43
.close2{align-self:flex-end}
44
.setup{background:#fff;border-radius:14px;padding:16px;text-align:left;line-height:1.7;max-width:520px;margin:0 auto}
45
.setup ol{padding-left:20px}
46
