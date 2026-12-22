"""
건우대전쟁 - 햄찬 (골든 햄스터) 픽셀 아트 스프라이트 생성기
모션: attack_idle(공격대기), move(이동), attack(깨물어부수기), hitback(히트백)
프레임 크기: 80x56, 피벗(발 중앙) = (22, 52)
"""
import math, json, os
import numpy as np
from PIL import Image, ImageDraw

W, H = 80, 56
GROUND = 52
PIVOT = (22, 52)
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

# ---------- 팔레트 ----------
OUTLINE = (58, 33, 18)
GOLD_D = (196, 118, 38)
GOLD = (233, 160, 58)
GOLD_L = (250, 200, 104)
CREAM = (255, 241, 212)
CREAM_D = (238, 212, 172)
PINK = (247, 165, 160)
PINK_D = (214, 112, 116)
FRECKLE = (200, 132, 82)
EYE = (24, 14, 10)
WHITE = (255, 255, 255)
MOUTH = (112, 26, 34)
TOOTH = (255, 249, 226)
TOOTH_D = (220, 205, 170)
# 깨물어부수기 이펙트 (악 타입 느낌의 보라 에너지)
FX_OUT = (26, 10, 42)
GUM = (74, 30, 112)
GUM_L = (132, 78, 196)
AURA = (150, 96, 220)
AURA_L = (205, 170, 255)
SPARK = (255, 232, 120)
SHARD = (214, 204, 240)
SWEAT = (120, 190, 255)
DUST = (222, 208, 186)

YY, XX = np.mgrid[0:H, 0:W]


def ell(cx, cy, rx, ry):
    return ((XX + 0.5 - cx) / rx) ** 2 + ((YY + 0.5 - cy) / ry) ** 2 <= 1.0


def poly(pts):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in pts], fill=1)
    return np.array(im).astype(bool)


class Layer:
    def __init__(self):
        self.a = np.zeros((H, W, 4), np.uint8)

    def fill(self, mask, col, alpha=255):
        self.a[mask] = (*col, alpha)

    def px(self, x, y, col, alpha=255):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H:
            self.a[y, x] = (*col, alpha)

    def rect(self, x, y, w, h, col):
        for j in range(h):
            for i in range(w):
                self.px(x + i, y + j, col)

    def mask(self):
        return self.a[..., 3] > 0

    def outline(self, col):
        m = self.mask()
        d = np.zeros_like(m)
        d[1:, :] |= m[:-1, :]
        d[:-1, :] |= m[1:, :]
        d[:, 1:] |= m[:, :-1]
        d[:, :-1] |= m[:, 1:]
        self.fill(d & ~m, col)
        return self

    def dither(self, phase=0):
        m = ((XX + YY + phase) % 2) == 0
        self.a[m] = 0
        return self


def over(dst, src):
    m = src.a[..., 3] > 0
    dst.a[m] = src.a[m]


# ---------- 햄찬 본체 ----------
def draw_hamchan(p):
    ox, oy = p.get("ox", 0), p.get("oy", 0)
    sx, sy = p.get("sx", 1.0), p.get("sy", 1.0)
    lean = p.get("lean", 0)
    mouth = p.get("mouth", 0)
    eyes = p.get("eyes", "normal")
    ff, fb = p.get("ff", 0), p.get("fb", 0)
    ear = p.get("ear", 0)
    paws = p.get("paws", "down")

    L = Layer()
    bx = PIVOT[0] + ox
    rx, ry = 13 * sx, 10 * sy
    cy = GROUND - 2 - ry + oy
    hcx = bx + 10 * sx + lean
    hcy = cy - 7 * math.sqrt(sy)

    # 꼬리
    L.fill(ell(bx - 12.5 * sx, cy + 1, 2.2, 1.6), GOLD_D)
    # 뒤쪽 귀
    L.fill(ell(hcx + 1.5, hcy - 8.5 + ear, 3.2, 3.2), GOLD_D)
    L.fill(ell(hcx + 1.8, hcy - 8.0 + ear, 1.6, 1.6), PINK_D)
    # 몸통 (음영)
    body = ell(bx, cy, rx, ry)
    nx = (XX + 0.5 - bx) / rx
    ny = (YY + 0.5 - cy) / ry
    L.fill(body, GOLD)
    L.fill(body & (ny < -0.45) & (nx > -0.6), GOLD_L)
    L.fill(body & ((ny > 0.4) | (nx < -0.75)), GOLD_D)
    # 배
    L.fill(body & ell(bx + 5 * sx, cy + 5.5 * sy, 10 * sx, 5 * sy), CREAM)
    L.fill(body & ell(bx + 5 * sx, cy + 5.5 * sy, 10 * sx, 5 * sy) & (ny > 0.75), CREAM_D)
    # 앞쪽 귀
    L.fill(ell(hcx - 4, hcy - 8 + ear, 3.6, 3.6), GOLD)
    L.fill(ell(hcx - 3.6, hcy - 7.6 + ear, 2.0, 2.0), PINK)
    # 머리
    head = ell(hcx, hcy, 10, 9)
    hny = (YY + 0.5 - hcy) / 9
    L.fill(head, GOLD)
    L.fill(head & (hny < -0.45), GOLD_L)
    # 볼주머니 + 주둥이
    L.fill(head & ell(hcx + 1, hcy + 5, 5.5, 3.8), CREAM)
    if mouth == 2:
        L.fill(ell(hcx + 8, hcy + 9.5, 4.2, 2.6), CREAM)   # 내려간 아래턱
    L.fill(ell(hcx + 7, hcy + 3.5, 4.6, 3.6), CREAM)
    # 주근깨 (볼 위 작은 점들)
    for fx, fy in [(0, 3), (2, 4), (-1, 5), (1, 6)]:
        L.px(int(hcx) + fx, int(hcy) + fy, FRECKLE)
    # 코
    L.rect(int(hcx + 10), int(hcy + 1), 2, 1, PINK_D)
    L.px(hcx + 10, hcy + 2, PINK)

    # 입
    if mouth == 1:
        L.fill(poly([(hcx + 5, hcy + 5), (hcx + 11.5, hcy + 3.5), (hcx + 11.5, hcy + 7)]), MOUTH)
        L.rect(int(hcx + 9), int(hcy + 4), 2, 1, TOOTH)
        L.rect(int(hcx + 9), int(hcy + 6), 2, 1, TOOTH)
    elif mouth == 2:
        L.fill(poly([(hcx + 3, hcy + 5), (hcx + 12.5, hcy + 1.5), (hcx + 12.5, hcy + 10.5)]), MOUTH)
        L.rect(int(hcx + 10), int(hcy + 3), 2, 2, TOOTH)
        L.px(hcx + 10, hcy + 4, TOOTH_D)
        L.rect(int(hcx + 10), int(hcy + 8), 2, 2, TOOTH)
        L.px(hcx + 10, hcy + 8, TOOTH_D)
    else:
        L.px(hcx + 9, hcy + 5, OUTLINE)
        L.px(hcx + 8, hcy + 6, OUTLINE)

    # 눈
    ex, ey = int(hcx + 3), int(hcy - 2)
    if eyes == "normal":
        L.rect(ex, ey, 2, 3, EYE)
        L.px(ex + 1, ey, WHITE)
    elif eyes == "fierce":
        L.rect(ex, ey + 1, 2, 2, EYE)
        L.px(ex + 1, ey + 1, WHITE)
        for (x, y) in [(ex - 1, ey - 2), (ex, ey - 1), (ex + 1, ey - 1), (ex + 2, ey)]:
            L.px(x, y, OUTLINE)
    elif eyes == "hurt":
        for (x, y) in [(ex - 1, ey - 1), (ex, ey), (ex + 1, ey + 1), (ex, ey + 2), (ex - 1, ey + 3)]:
            L.px(x, y, EYE)
    elif eyes == "closed":
        L.rect(ex - 1, ey + 2, 3, 1, EYE)

    # 앞발
    if paws == "up":
        L.fill(ell(hcx + 4.5, hcy + 10.5, 2.0, 1.6), PINK)
        L.px(hcx + 6, hcy + 10, PINK_D)
    else:
        L.fill(ell(hcx + 2, cy + 3, 2.0, 1.5), PINK)
    # 발
    L.fill(ell(bx - 8 + fb, GROUND - 1.5, 3.2, 1.7), PINK)
    L.fill(ell(bx + 6 + ff, GROUND - 1.5, 3.2, 1.7), PINK)
    L.px(bx - 6 + fb, GROUND - 1, PINK_D)
    L.px(bx + 8 + ff, GROUND - 1, PINK_D)

    L.outline(OUTLINE)
    if p.get("flash"):
        m = L.mask()
        inner = m & ~np.all(L.a[..., :3] == OUTLINE, axis=-1)
        L.a[inner] = (255, 255, 255, 255)
        L.a[m & ~inner] = (190, 70, 80, 255)
    return L, dict(hcx=hcx, hcy=hcy, bx=bx, cy=cy)


# ---------- 이펙트 ----------
def jaws(F, cx, cy, gap):
    """거대한 에너지 턱. gap = 위/아래 송곳니 끝 사이 거리 (음수면 맞물림)"""
    uy = cy - gap / 2 - 8
    ly = cy + gap / 2 + 8
    # 윗턱
    F.fill(ell(cx, uy, 13, 4.5), GUM)
    F.fill(ell(cx, uy - 1.5, 10, 2), GUM_L)
    for x, ln in [(cx - 10, 8), (cx - 5, 5), (cx, 5), (cx + 5, 8)]:
        F.fill(poly([(x, uy + 2), (x + 5, uy + 2), (x + 2.5, uy + 2 + ln)]), TOOTH)
        F.fill(poly([(x + 2.5, uy + 2), (x + 5, uy + 2), (x + 2.5, uy + 2 + ln)]), TOOTH_D)
    # 아랫턱
    F.fill(ell(cx, ly, 13, 4.5), GUM)
    F.fill(ell(cx, ly + 1.5, 10, 2), GUM_L)
    for x, ln in [(cx - 7.5, 7), (cx - 2.5, 5), (cx + 2.5, 7)]:
        F.fill(poly([(x, ly - 2), (x + 5, ly - 2), (x + 2.5, ly - 2 - ln)]), TOOTH)
        F.fill(poly([(x + 2.5, ly - 2), (x + 5, ly - 2), (x + 2.5, ly - 2 - ln)]), TOOTH_D)


def star(F, cx, cy, r, col, pts=8, inner=0.4, rot=0.0):
    v = []
    for i in range(pts * 2):
        a = rot + math.pi * i / pts
        rr = r if i % 2 == 0 else r * inner
        v.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    F.fill(poly(v), col)


def sparkle(F, x, y, col=WHITE, size=2):
    for i in range(-size, size + 1):
        F.px(x + i, y, col)
        F.px(x, y + i, col)


def shards(F, cx, cy, d, n=6, seed=3):
    rnd = np.random.RandomState(seed)
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-0.3, 0.3)
        x, y = cx + d * math.cos(a), cy + d * math.sin(a) * 0.8
        s = rnd.uniform(1.5, 2.6)
        F.fill(poly([(x, y - s), (x + s, y + s * 0.6), (x - s, y + s * 0.4)]), SHARD)


def aura_dots(F, pts, col=AURA):
    for x, y, s in pts:
        F.rect(int(x), int(y), s, s, col)


def speed_lines(R, x0, ys, ln):
    for y in ys:
        for i in range(ln):
            R.px(x0 - i, y, WHITE, 200 if i < ln // 2 else 120)


def puff(F, x, y, r):
    F.fill(ell(x, y, r, r * 0.75), DUST)
    F.fill(ell(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.35), WHITE)


def compose(back=None, char=None, front=None, raw=None):
    out = Layer()
    for l in [back, char, front, raw]:
        if l is not None:
            over(out, l)
    return Image.fromarray(out.a, "RGBA")


# ---------- 모션 ----------
def anim_attack_idle():
    frames = []
    sys_ = [1.0, 0.97, 0.94, 0.97]
    ears = [0, 0, 1, 0]
    auras = [
        [(8, 30, 2), (44, 22, 1), (12, 44, 1)],
        [(9, 27, 1), (45, 19, 2), (40, 46, 1)],
        [(10, 24, 1), (6, 40, 2), (41, 43, 1)],
        [(7, 34, 1), (46, 24, 1), (11, 41, 2)],
    ]
    for i in range(4):
        L, g = draw_hamchan(dict(sy=sys_[i], eyes="fierce", mouth=1, paws="up", ear=ears[i]))
        B = Layer(); aura_dots(B, auras[i])
        R = Layer()
        if i == 1:
            sparkle(R, g["hcx"] + 11, g["hcy"] + 3, WHITE, 2)
        frames.append(compose(B, L, None, R))
    return frames, [160, 160, 160, 160]


def anim_move():
    frames = []
    for i in range(6):
        t = 2 * math.pi * i / 6
        s = math.sin(t)
        up = abs(s)
        p = dict(
            ff=round(2 * s), fb=-round(2 * s),
            oy=-round(1.6 * up), sy=1.0 + 0.05 * up - 0.04 * (1 - up),
            sx=1.0 - 0.03 * up, ear=1 if up > 0.5 else 0, eyes="normal",
        )
        L, g = draw_hamchan(p)
        F = Layer()
        if i in (0, 3):
            puff(F, g["bx"] - 14, GROUND - 2, 2.2)
            F.outline(OUTLINE).dither(i)
        frames.append(compose(None, L, F))
    return frames, [90] * 6


def anim_attack():
    frames, dur = [], []
    JX, JY = 61, 37

    # 0 예비동작: 몸을 뒤로 빼며 이빨 드러냄
    L, g = draw_hamchan(dict(ox=-2, sy=0.93, sx=1.03, lean=-1, eyes="fierce", mouth=1, ear=1, paws="up"))
    B = Layer(); aura_dots(B, [(6, 34, 2), (42, 20, 2), (16, 22, 1)])
    frames.append(compose(B, L)); dur.append(110)

    # 1 차징: 입 크게 벌리고 앞니 번쩍
    L, g = draw_hamchan(dict(ox=-3, sy=0.9, sx=1.05, lean=-1, eyes="fierce", mouth=2, ear=1, paws="up"))
    B = Layer()
    B.fill(ell(g["bx"] + 4, g["cy"] - 2, 19, 15) & ~ell(g["bx"] + 4, g["cy"] - 2, 17, 13), AURA)
    B.dither(0)
    aura_dots(B, [(4, 30, 2), (44, 16, 2), (14, 18, 1), (40, 48, 1)], AURA_L)
    R = Layer(); sparkle(R, g["hcx"] + 12, g["hcy"] + 2, WHITE, 3)
    frames.append(compose(B, L, None, R)); dur.append(120)

    # 2 돌진 + 에너지 턱 등장 (열림)
    L, g = draw_hamchan(dict(ox=5, sx=1.12, sy=0.95, lean=1, eyes="fierce", mouth=2, ff=2, fb=-3))
    F = Layer(); jaws(F, JX, JY, 20); F.outline(FX_OUT).dither(0)
    R = Layer(); speed_lines(R, g["bx"] - 14, [30, 36, 43], 8)
    frames.append(compose(None, L, F, R)); dur.append(60)

    # 3 턱이 다물어지기 직전
    L, g = draw_hamchan(dict(ox=7, sx=1.12, sy=0.95, lean=1, eyes="fierce", mouth=2, ff=2, fb=-3))
    F = Layer(); jaws(F, JX, JY, 9); F.outline(FX_OUT)
    R = Layer(); speed_lines(R, g["bx"] - 14, [31, 37, 44], 10)
    frames.append(compose(None, L, F, R)); dur.append(60)

    # 4 콱! (맞물림 + 임팩트)
    L, g = draw_hamchan(dict(ox=7, sx=1.06, sy=0.97, lean=1, eyes="closed", mouth=0, ff=2, fb=-2))
    B = Layer(); star(B, JX, JY, 19, SPARK, 8, 0.4)
    B.fill(ell(JX, JY, 6, 6), WHITE)
    F = Layer(); jaws(F, JX, JY, -3); F.outline(FX_OUT)
    frames.append(compose(B, L, F)); dur.append(130)

    # 5 와작와작 (흔들림 + 파편)
    L, g = draw_hamchan(dict(ox=6, sx=1.04, sy=0.98, eyes="fierce", mouth=0, ff=1, fb=-1))
    B = Layer(); star(B, JX + 1, JY, 10, SPARK, 6, 0.4, rot=0.4); B.dither(1)
    F = Layer(); jaws(F, JX + 1, JY + 1, -4); shards(F, JX, JY, 13); F.outline(FX_OUT)
    frames.append(compose(B, L, F)); dur.append(100)

    # 6 회수
    L, g = draw_hamchan(dict(ox=3, eyes="fierce", mouth=1, paws="up"))
    F = Layer(); jaws(F, JX, JY, -4); shards(F, JX, JY, 18, seed=3); F.outline(FX_OUT).dither(0)
    frames.append(compose(None, L, F)); dur.append(100)

    # 7 대기 자세 복귀
    L, g = draw_hamchan(dict(ox=0, eyes="fierce", mouth=1, paws="up"))
    F = Layer(); shards(F, JX, JY, 16, n=4, seed=5); F.outline(FX_OUT).dither(1)
    frames.append(compose(None, L, F)); dur.append(130)
    return frames, dur


def anim_hitback():
    frames, dur = [], []
    # 0 피격 플래시
    L, g = draw_hamchan(dict(ox=0, lean=-1, eyes="hurt", mouth=1, flash=True))
    F = Layer(); star(F, g["hcx"] + 12, g["hcy"] + 1, 6, SPARK, 5, 0.45); F.outline(OUTLINE)
    frames.append(compose(None, L, F)); dur.append(70)
    # 1 뒤로 젖혀짐
    L, g = draw_hamchan(dict(ox=-3, lean=-3, sx=0.95, sy=0.92, eyes="hurt", mouth=1, ear=2, ff=-1, fb=-2))
    F = Layer()
    F.fill(ell(g["hcx"] + 2, g["hcy"] - 12, 1.6, 2.2) | poly([(g["hcx"] + 1, g["hcy"] - 13), (g["hcx"] + 3, g["hcy"] - 13), (g["hcx"] + 2, g["hcy"] - 16)]), SWEAT)
    sparkle(F, g["hcx"] - 7, g["hcy"] - 12, SPARK, 1)
    sparkle(F, g["hcx"] + 9, g["hcy"] - 9, SPARK, 1)
    F.outline(OUTLINE)
    frames.append(compose(None, L, F)); dur.append(90)
    # 2 밀려남 + 먼지
    L, g = draw_hamchan(dict(ox=-5, lean=-2, sy=0.95, eyes="hurt", mouth=1, ear=1, ff=-1, fb=-1))
    F = Layer(); puff(F, g["bx"] + 10, GROUND - 2, 2.6); puff(F, g["bx"] + 15, GROUND - 3, 1.8)
    sparkle(F, g["hcx"] - 6, g["hcy"] - 11, SPARK, 1)
    F.outline(OUTLINE)
    frames.append(compose(None, L, F)); dur.append(90)
    # 3 버팀
    L, g = draw_hamchan(dict(ox=-5, lean=-1, eyes="closed", mouth=0))
    F = Layer(); puff(F, g["bx"] + 14, GROUND - 3, 2.2); F.outline(OUTLINE).dither(0)
    frames.append(compose(None, L, F)); dur.append(110)
    # 4 회복
    L, g = draw_hamchan(dict(ox=-4, eyes="fierce", mouth=1, paws="up"))
    frames.append(compose(None, L)); dur.append(140)
    return frames, dur


# ---------- 출력 ----------
def preview_bg(img, scale):
    bg = Image.new("RGBA", img.size, (232, 238, 250, 255))
    d = ImageDraw.Draw(bg)
    d.line([(0, GROUND), (W, GROUND)], fill=(190, 200, 220, 255))
    bg.alpha_composite(img)
    return bg.resize((W * scale, H * scale), Image.NEAREST)


def main():
    anims = {
        "attack_idle": anim_attack_idle(),
        "move": anim_move(),
        "attack_crunch": anim_attack(),
        "hitback": anim_hitback(),
    }
    cols = max(len(f) for f, _ in anims.values())
    sheet = Image.new("RGBA", (W * cols, H * len(anims)), (0, 0, 0, 0))
    meta = {"frame_w": W, "frame_h": H, "pivot": PIVOT, "animations": {}}
    for r, (name, (frames, dur)) in enumerate(anims.items()):
        for c, f in enumerate(frames):
            sheet.paste(f, (c * W, r * H))
        meta["animations"][name] = {"row": r, "frames": len(frames), "durations_ms": dur,
                                    "loop": name in ("attack_idle", "move")}
        gif = [preview_bg(f, 6).convert("P", palette=Image.ADAPTIVE) for f in frames]
        gif[0].save(os.path.join(OUT_DIR, f"hamchan_{name}.gif"), save_all=True,
                    append_images=gif[1:], duration=dur, loop=0, disposal=2)
    sheet.save(os.path.join(OUT_DIR, "hamchan_spritesheet.png"))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(
        os.path.join(OUT_DIR, "hamchan_spritesheet_x4.png"))
    with open(os.path.join(OUT_DIR, "hamchan_spritesheet.json"), "w", encoding="utf-8") as fp:
        json.dump(meta, fp, ensure_ascii=False, indent=2)

    # 라벨 붙인 미리보기 시트
    scale = 4
    lab_w = 150
    prev = Image.new("RGBA", (lab_w + W * scale * cols, H * scale * len(anims)), (250, 250, 252, 255))
    d = ImageDraw.Draw(prev)
    labels = ["공격대기 attack_idle", "이동 move", "깨물어부수기 attack", "히트백 hitback"]
    for r, (name, (frames, _)) in enumerate(anims.items()):
        d.text((8, r * H * scale + H * scale // 2 - 6), name, fill=(40, 40, 60, 255))
        for c, f in enumerate(frames):
            prev.paste(preview_bg(f, scale), (lab_w + c * W * scale, r * H * scale))
    prev.save(os.path.join(OUT_DIR, "hamchan_preview.png"))
    print("done", meta)


if __name__ == "__main__":
    main()
