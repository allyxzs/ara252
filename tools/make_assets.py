#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (1100x640) com PIL.
Roxo vidro: semana em grade, blocos ocupados roxos e a janela comum
em lima — números reais da demo."""
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
L, A = 1100, 640
DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
# Blocos ocupados fundidos por dia (janela 08:00–20:00) e janelas livres.
OCUPADOS = {
    0: [(8, 17)], 1: [(8, 17)], 2: [(8, 12), (14, 18)], 3: [(9, 11)],
    4: [(13, 19)], 5: [(8, 18)], 6: [(10, 12)],
}
LIVRES = {
    0: [(17, 20)], 1: [(17, 20)], 2: [(12, 14), (18, 20)],
    3: [(8, 9), (11, 20)], 4: [(8, 13), (19, 20)], 5: [(18, 20)],
    6: [(8, 10), (12, 20)],
}


def fonte(t, b=False):
    nome = "DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf"
    for pasta in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
        if os.path.exists(pasta + nome):
            return ImageFont.truetype(pasta + nome, t)
    return ImageFont.load_default()


def cena(quadro):
    img = Image.new("RGB", (L, A), (27, 15, 46))
    dr = ImageDraw.Draw(img, "RGBA")
    dr.ellipse([-260, -300, 560, 240], fill=(76, 29, 149, 130))
    dr.ellipse([800, -260, 1320, 220], fill=(109, 40, 217, 110))
    dr.rounded_rectangle([36, 28, 96, 88], 16, fill=(167, 139, 250))
    dr.text((47, 44), "252", font=fonte(24, True), fill=(27, 15, 46))
    dr.text((112, 32), "ARA 252 · Calendários de Grupo",
            font=fonte(30, True), fill=(245, 240, 255))
    dr.text((114, 70), "eventos e disponibilidade compartilhados — 127.0.0.1:2520",
            font=fonte(16), fill=(196, 181, 253))
    numeros = [("qui 11:00", "melhor janela (540 min)", (163, 230, 53)),
               ("80", "índice de agenda /100", (245, 240, 255)),
               ("11", "janelas livres ≥ 60 min", (245, 240, 255)),
               ("1", "conflito no sábado", (251, 191, 36))]
    x = 36
    for valor, rotulo, cor in numeros:
        dr.rounded_rectangle([x, 106, x + 248, 182], 20,
                             fill=(255, 255, 255, 16),
                             outline=(196, 181, 253, 80), width=1)
        dr.text((x + 18, 118), valor, font=fonte(36, True), fill=cor)
        dr.text((x + 18, 158), rotulo, font=fonte(13), fill=(196, 181, 253))
        x += 262
    # semana em grade; o dia destacado anda com o quadro
    destaque = [3, 3, 6, 0, 1, 2, 3, 4, 5, 6, 3, 3][quadro % 12]
    for dia in range(7):
        cx = 36 + dia * 148
        cor_borda = (163, 230, 53) if dia == destaque else (196, 181, 253, 80)
        dr.rounded_rectangle([cx, 202, cx + 136, 606], 20,
                             fill=(255, 255, 255, 14), outline=cor_borda,
                             width=2 if dia == destaque else 1)
        dr.text((cx + 14, 216), DIAS[dia], font=fonte(15, True),
                fill=(245, 240, 255))
        topo, altura = 248, 340

        def y(hora):
            return topo + (hora - 8) / 12 * altura

        dr.rounded_rectangle([cx + 10, topo, cx + 126, topo + altura], 10,
                             fill=(27, 15, 46, 160))
        for inicio, fim in OCUPADOS[dia]:
            dr.rounded_rectangle([cx + 16, y(inicio), cx + 120, y(fim)], 7,
                                 fill=(139, 92, 246, 210))
            dr.text((cx + 22, y(inicio) + 4), f"{inicio:02d}–{fim:02d}",
                    font=fonte(11), fill=(245, 240, 255))
        for inicio, fim in LIVRES[dia]:
            dr.rounded_rectangle([cx + 16, y(inicio), cx + 120, y(fim)], 7,
                                 fill=(163, 230, 53, 225))
            if fim - inicio >= 2:
                dr.text((cx + 22, y(inicio) + 4), f"livre {inicio:02d}–{fim:02d}",
                        font=fonte(11, True), fill=(27, 15, 46))
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena(0).save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(i) for i in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=220, loop=0)
    print("print.png e demo.gif gerados (1100x640, 12 quadros)")


if __name__ == "__main__":
    main()
