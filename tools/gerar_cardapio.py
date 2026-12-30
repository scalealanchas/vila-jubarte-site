#!/usr/bin/env python3
"""Gera /cardapio/index.html a partir do cardápio público do sistema da Vila Jubarte.

Fonte: https://vilajubarte-new.v.frappe.cloud/api/method/vila_jubarte.api.publico.cardapio
(o mesmo cardápio do QR das mesas). Roda todo dia pelo GitHub Actions; se a API
falhar, mantém a última versão salva em cardapio/dados.json.
"""
import html
import json
import os
import sys
import urllib.request
import zlib
from datetime import date

SISTEMA = "https://vilajubarte-new.v.frappe.cloud"
API = "https://vilajubarte-new.v.frappe.cloud/api/method/vila_jubarte.api.publico.cardapio"
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, "cardapio", "dados.json")
SAIDA = os.path.join(RAIZ, "cardapio", "index.html")
URL = "https://vilajubarteilhabela.com.br/"
FOTOS = os.path.join(RAIZ, "cardapio", "fotos")  # miniaturas quadradas; nome = código do item em minúsculas


def foto(i):
    """Baixa a miniatura do item para cardapio/fotos/ e devolve o endereço dela no site.
    Se o sistema não tiver foto (ou falhar), usa a que já estiver na pasta."""
    nome = slug(i.get("code") or "") + ".jpg"
    arq = os.path.join(FOTOS, nome)
    mini = i.get("mini") or ""
    if mini.startswith("/assets/"):
        try:
            req = urllib.request.Request(SISTEMA + mini, headers={"User-Agent": "vilajubarte-site"})
            with urllib.request.urlopen(req, timeout=30) as r:
                dados = r.read()
            if dados[:2] == b"\xff\xd8":
                os.makedirs(FOTOS, exist_ok=True)
                with open(arq, "wb") as f:
                    f.write(dados)
        except Exception as e:
            print(f"foto {nome}: {e}", file=sys.stderr)
    if not os.path.exists(arq):
        return ""
    with open(arq, "rb") as f:
        return f"/cardapio/fotos/{nome}?v={zlib.crc32(f.read()):08x}"


def baixar():
    req = urllib.request.Request(API, headers={"User-Agent": "vilajubarte-site"})
    with urllib.request.urlopen(req, timeout=30) as r:
        m = json.load(r)["message"]
    secoes = []
    for s in m.get("secoes", []):
        itens = []
        for i in m.get("itens", []):
            if i.get("secao") != s.get("id") or i.get("esgotado"):
                continue
            itens.append({
                "nome": i.get("nome") or "",
                "preco": i.get("preco"),
                "desc": i.get("desc") or "",
                "porcao": i.get("porcao") or "",
                "alcool": 1 if i.get("alcool") else 0,
                "foto": foto(i),
            })
        if itens:
            secoes.append({"nome": s.get("nome") or "", "intro": s.get("intro") or "", "itens": itens,
                           "momento": s.get("momento") or "", "estacao": s.get("estacao") or ""})
    if not secoes:
        raise ValueError("cardápio vazio")
    return secoes


def brl(v):
    if v is None:
        return ""
    v = float(v)
    txt = f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    if txt.endswith(",00"):
        txt = txt[:-3]
    return "R$ " + txt


def slug(t):
    import unicodedata
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    out = "".join(c if c.isalnum() else "-" for c in t)
    while "--" in out:
        out = out.replace("--", "-")
    return out.strip("-") or "secao"


def limpa(t):
    # tira emojis e espaços sobrando dos nomes de seção
    return "".join(c for c in t if ord(c) < 0x2600).strip()


MANHA_NOMES = ("café da manhã", "cafés", "café ", "pães", "sanduíches de chapa", "mexido", "ovos", "croque",
               "tapioca", "crepioca", "waffle", "toast", "salgado", "suco", "chás")


def da_manha(s):
    """Seção que vai para o topo antes do meio-dia: buffet, cafés e comidas da manhã."""
    nome = limpa(s["nome"]).lower() + " "
    if s.get("estacao") == "Bar":
        return False
    if s.get("estacao") == "Barista" or s.get("momento") == "manha":
        return True
    return any(n in nome for n in MANHA_NOMES)


def gerar(secoes):
    schema = {
        "@context": "https://schema.org",
        "@type": "Menu",
        "name": "Cardápio da Vila Jubarte",
        "url": URL + "cardapio/",
        "inLanguage": "pt-BR",
        "hasMenuSection": [{
            "@type": "MenuSection",
            "name": limpa(s["nome"]),
            "hasMenuItem": [{
                "@type": "MenuItem",
                "name": i["nome"],
                **({"description": i["desc"]} if i["desc"] else {}),
                **({"offers": {"@type": "Offer", "price": f'{float(i["preco"]):.2f}', "priceCurrency": "BRL"}} if i["preco"] is not None else {}),
            } for i in s["itens"]],
        } for s in secoes],
    }
    nav = "".join(f'<a href="#{slug(limpa(s["nome"]))}"{" data-manha" if da_manha(s) else ""}>{html.escape(limpa(s["nome"]))}</a>' for s in secoes)
    blocos = []
    for s in secoes:
        nome = limpa(s["nome"])
        itens = []
        for i in s["itens"]:
            extra = " · ".join(x for x in [i["porcao"]] if x)
            itens.append(
                '<li>{f}<div><h3>{n}</h3>{d}{e}</div><span class="p">{p}</span></li>'.format(
                    f=f'<img src="{html.escape(i["foto"])}" alt="{html.escape(i["nome"])}" width="84" height="84" loading="lazy" decoding="async">' if i.get("foto") else "",
                    n=html.escape(i["nome"]),
                    d=f'<p>{html.escape(i["desc"])}</p>' if i["desc"] else "",
                    e=f'<small>{html.escape(extra)}</small>' if extra else "",
                    p=html.escape(brl(i["preco"])),
                )
            )
        intro = f'<p class="intro">{html.escape(s["intro"])}</p>' if s["intro"] else ""
        blocos.append(f'<section id="{slug(nome)}"{" data-manha" if da_manha(s) else ""}><h2>{html.escape(nome)}</h2>{intro}<ul>{"".join(itens)}</ul></section>')
    tem_alcool = any(i["alcool"] for s in secoes for i in s["itens"])
    return PAGINA.format(
        schema=json.dumps(schema, ensure_ascii=False, separators=(",", ":")),
        nav=nav,
        blocos="".join(blocos),
        aviso='<p class="aviso">Venda de bebidas alcoólicas proibida para menores de 18 anos.</p>' if tem_alcool else "",
    )


PAGINA = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cardápio | Vila Jubarte, Ilhabela</title>
<meta name="description" content="Cardápio da Vila Jubarte em Ilhabela: buffet de café da manhã à vontade, cafés, baguetes artesanais, ciabattas, saladas, salgados, sobremesas, chopp e drinks, com preços.">
<link rel="canonical" href="https://vilajubarteilhabela.com.br/cardapio/">
<meta name="theme-color" content="#0B1E36">
<meta property="og:type" content="website">
<meta property="og:title" content="Cardápio da Vila Jubarte — Ilhabela">
<meta property="og:description" content="Café da manhã, baguetes, cafés e drinks na beira do mar no Perequê.">
<meta property="og:url" content="https://vilajubarteilhabela.com.br/cardapio/">
<meta property="og:image" content="https://vilajubarteilhabela.com.br/img/og.jpg">
<link rel="icon" href="/img/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" as="font" type="font/woff2" href="/fontes/libre-caslon.woff2" crossorigin>
<script src="/assets/site.js?v=3"></script>
<script type="application/ld+json">{schema}</script>
<style>
@font-face{{font-family:"Libre Caslon";src:url(/fontes/libre-caslon.woff2) format("woff2");font-weight:400;font-display:swap}}
@font-face{{font-family:"Source Sans";src:url(/fontes/source-sans.woff2) format("woff2");font-weight:200 900;font-display:swap}}
:root{{--pedra:#EEF1F4;--marinho:#123258;--abismo:#0B1E36;--sub:#44566C;--linha:#DDE3EA}}
*{{box-sizing:border-box;min-width:0}}
html{{scroll-behavior:smooth;scroll-padding-top:128px}}
body{{margin:0;color:var(--abismo);font:18px/1.6 "Source Sans",system-ui,sans-serif;overflow-x:clip}}
a{{color:inherit}}
header{{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);backdrop-filter:blur(10px);border-bottom:1px solid var(--linha)}}
.top{{max-width:960px;margin:0 auto;padding:0 20px;height:64px;display:flex;align-items:center;justify-content:space-between;gap:12px}}
.top img{{height:40px;width:auto;display:block}}
.btn{{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:var(--marinho);color:#fff;text-decoration:none;font-weight:700;font-size:15px}}
nav{{display:flex;gap:8px;overflow-x:auto;padding:10px 20px;max-width:960px;margin:0 auto;scrollbar-width:none}}
nav::-webkit-scrollbar{{display:none}}
nav a{{flex:none;text-decoration:none;font-size:14px;font-weight:600;color:var(--marinho);background:var(--pedra);border-radius:999px;padding:8px 14px}}
main{{max-width:960px;margin:0 auto;padding:40px 20px 80px}}
h1{{font-family:"Libre Caslon",Georgia,serif;font-weight:400;font-size:clamp(32px,5vw,46px);line-height:1.12;color:var(--marinho);margin:0 0 10px}}
.lead{{color:var(--sub);margin:0 0 32px}}
section{{margin-top:44px}}
h2{{font-family:"Libre Caslon",Georgia,serif;font-weight:400;font-size:24px;color:var(--marinho);margin:0 0 6px}}
.intro{{color:var(--sub);margin:0 0 8px}}
ul{{list-style:none;margin:12px 0 0;padding:0;border-top:1px solid var(--linha)}}
li{{display:flex;justify-content:space-between;gap:20px;padding:16px 0;border-bottom:1px solid var(--linha)}}
h3{{font-size:17px;margin:0;font-weight:650}}
li img{{flex:none;width:84px;height:84px;object-fit:cover;border-radius:14px;background:var(--pedra)}}
li>div{{flex:1}}
li p{{margin:4px 0 0;color:var(--sub);font-size:15px;line-height:1.55}}
li small{{display:block;color:var(--sub);font-size:13.5px;margin-top:2px}}
.p{{font-weight:800;color:var(--marinho);white-space:nowrap}}
.aviso,.atual{{color:var(--sub);font-size:14px;margin-top:40px}}
footer{{background:var(--abismo);color:#C9D6E6;padding:36px 20px;font-size:14px;text-align:center}}
footer a{{color:#fff}}
.zap{{position:fixed;right:18px;bottom:18px;z-index:30;width:58px;height:58px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.25)}}
.zap svg{{width:30px;height:30px;fill:#fff}}
.vj-cookies{{position:fixed;left:16px;right:16px;bottom:16px;z-index:40;max-width:520px;background:#fff;border:1px solid var(--linha);border-radius:18px;padding:16px 18px;box-shadow:0 12px 40px rgba(11,30,54,.18);display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:14.5px;line-height:1.45}}
.vj-cookies p{{margin:0;flex:1 1 220px}}
.vj-cookies div{{display:flex;gap:8px}}
.vj-cookies button{{min-height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--linha);background:#fff;color:var(--marinho);font:600 14px "Source Sans",system-ui,sans-serif;cursor:pointer}}
.vj-cookies button.ok{{background:var(--marinho);border-color:var(--marinho);color:#fff}}
</style>
</head>
<body>
<header>
  <div class="top"><a href="/" aria-label="Vila Jubarte, início"><img src="/img/logo.png" alt="Vila Jubarte" width="67" height="40"></a><a class="btn" data-ev="como_chegar" data-local="cardapio" href="/#onde">Como chegar</a></div>
  <nav aria-label="Seções do cardápio">{nav}</nav>
</header>
<main>
  <h1>Cardápio</h1>
  <p class="lead">Av. Princesa Isabel, 683 – Perequê, Ilhabela · das 7h às 23h, <span data-depois="fechado às terças">todos os dias até 10/01, exceto 01/01</span> · buffet de café da manhã das 7h às 11h.</p>
  {blocos}
  {aviso}
  <p class="atual">Preços em reais. Pode haver variação de itens conforme o dia.</p>
</main>
<footer>Vila Jubarte · Av. Princesa Isabel, 683 – Perequê, Ilhabela – SP · <a href="/">Início</a> · <a href="/privacidade/">Privacidade</a></footer>
<a class="zap" data-ev="whatsapp" data-local="flutuante" href="https://wa.me/5512997064975?text=Ol%C3%A1%2C%20Vila%20Jubarte!" rel="noopener" aria-label="Falar com a Vila Jubarte no WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.3-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.6 14.6 0 0 0 5.6 5c2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg></a>
<script>
// Antes do meio-dia (horário de Ilhabela) as seções do café da manhã sobem para o topo; depois, a ordem normal do sistema.
(function(){{
  try{{var h=+new Intl.DateTimeFormat("en-US",{{timeZone:"America/Sao_Paulo",hour:"numeric",hourCycle:"h23"}}).format(new Date());}}catch(e){{var h=new Date().getHours();}}
  if(h>=12)return;
  [["main","section"],["nav","a"]].forEach(function(p){{
    var box=document.querySelector(p[0]);if(!box)return;
    var manha=[].slice.call(box.querySelectorAll(p[1]+"[data-manha]"));if(!manha.length)return;
    var resto=box.querySelector(p[1]+":not([data-manha])");if(!resto)return;
    manha.forEach(function(el){{resto.parentNode.insertBefore(el,resto);}});
  }});
}})();
</script>
<script>if(Date.now()>=Date.parse('2027-01-11T00:00:00-03:00'))document.querySelectorAll('[data-depois]').forEach(function(e){{var t=e.getAttribute('data-depois');t?e.textContent=t:e.remove()}})</script>
</body>
</html>
"""


def main():
    os.makedirs(os.path.dirname(DADOS), exist_ok=True)
    try:
        secoes = baixar()
        with open(DADOS, "w", encoding="utf-8") as f:
            json.dump(secoes, f, ensure_ascii=False, indent=1)
        print(f"cardápio baixado: {sum(len(s['itens']) for s in secoes)} itens")
    except Exception as e:  # mantém a última versão boa
        print(f"falha ao baixar ({e}); usando {DADOS}", file=sys.stderr)
        if not os.path.exists(DADOS):
            sys.exit(1)
        with open(DADOS, encoding="utf-8") as f:
            secoes = json.load(f)
    with open(SAIDA, "w", encoding="utf-8") as f:
        f.write(gerar(secoes))


if __name__ == "__main__":
    main()
