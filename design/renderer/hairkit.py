"""Step 3: hair styles + hair colours + eye colours, drawn on the base head."""
from gen import el, P, E, C, R
from studio import lin, rad, blur, B
from studio2 import mix
from base import TONES
from facekit import eye, brow, nose, mouth

HAIR_COLS = [
    ("Black",       ["#55555E", "#2A2A30", "#1A1A1E", "#0C0C0F"]),
    ("Dark brown",  ["#7A5842", "#4A3020", "#33200F", "#1E1209"]),
    ("Brown",       ["#A77A55", "#7A5136", "#5B3A25", "#3A2416"]),
    ("Auburn",      ["#C46A48", "#8E3E26", "#6E2C1A", "#4A1A0E"]),
    ("Ginger",      ["#F2A868", "#D07A3A", "#B05E26", "#8A4418"]),
    ("Dark blonde", ["#D8B47C", "#A88452", "#8A693E", "#6A4E2C"]),
    ("Blonde",      ["#F6E2AE", "#DDBE78", "#C29F5C", "#9C7C40"]),
    ("Platinum",    ["#FFFFFF", "#E6E2D8", "#C6C1B6", "#A39E92"]),
    # fun colours (brows stay a natural dark brown)
    ("Pink",        ["#FFD0E4", "#F28AB8", "#D2608F", "#A23E6A"]),
    ("Lilac",       ["#E6D8FF", "#B49AE0", "#8C70C0", "#644C96"]),
    ("Blue",        ["#BFE0FF", "#5AA0E8", "#3270C0", "#1E4A8E"]),
    ("Mint",        ["#D8FFEE", "#8EE0BE", "#5CB894", "#3A8C6C"]),
    ("Cherry red",  ["#FF8A8A", "#D2303C", "#A21E28", "#701018"]),
]
def brow_col(hcol, hc):
    if hcol >= 8:
        return "#3A2416"
    return hc[3] if hcol < 5 else hc[2]
EYE_COLS = [
    ("Dark brown", ("#7A4E2A", "#3E2410", "#170B04")),
    ("Brown",      ("#B07C48", "#6E4320", "#2E1808")),
    ("Hazel",      ("#B5A055", "#7A6A2A", "#3A2E10")),
    ("Green",      ("#8CC08A", "#3E7A44", "#163A1C")),
    ("Blue",       ("#9CC8F0", "#3E78B8", "#163456")),
    ("Grey",       ("#D0D8E0", "#7E8C9A", "#36404A")),
]
MALE = ["Fluffy curtain", "Buzz cut", "Side part", "Quiff", "Curly top", "Afro", "Short twists", "Man bun", "Locs fade", "High top fade", "Low taper", "Mohawk", "Slicked back", "Crew cut", "Undercut", "French crop", "360 waves", "Cornrows", "Shoulder length", "Bald", "Dreads", "Half-up bun"]
FEMALE = ["Long straight", "Long waves", "Bob", "Pixie", "High ponytail", "Top bun", "Box braids", "Curls", "Curtain bangs", "Space buns", "Wolf cut", "Afro puff", "Lob", "Low ponytail", "Half-up", "Two plaits", "Low bun", "Shag", "Bantu knots", "Side swept"]
ALL = MALE + FEMALE

def hair(style, W, d, hc):
    """returns (back, front). Gradients: d+'hair' (hi->base->dark), d+'hairb' (mid->dark)."""
    hi, base, mid, dark = hc
    H, Hb = B(d + "hair"), B(d + "hairb")
    L, Rr = 150 - W, 150 + W
    back = front = ""
    strand = lambda pth, w=2.4, op=".75": P(pth, fill="none", stroke=hi, stroke_width=w, stroke_linecap="round", opacity=op)
    shade = E(150, 110, 48, 9, fill=dark, opacity=".22", filter=B(d + "b8"))
    if style == "Fluffy curtain":
        front += P(f"M{L-8} 160 Q{L-16} 100 {L+10} 64 Q122 34 156 36 Q196 36 {Rr-6} 66 Q{Rr+18} 100 {Rr+8} 160 Q{Rr+2} 136 {Rr-6} 122 L{L+6} 122 Q{L-2} 136 {L-8} 160 Z", fill=Hb)
        front += P(f"M{L-2} 156 Q{L} 98 128 80 Q150 74 172 80 Q{Rr} 98 {Rr+2} 156 Q{Rr-4} 132 {Rr-14} 130 Q{Rr-16} 112 182 118 "
                   f"Q178 100 166 110 Q160 96 152 108 Q146 96 138 110 Q128 100 122 118 Q110 112 {L+16} 130 Q{L+4} 132 {L-2} 156 Z", fill=H)
        for x1, y1, x2, y2 in ((112, 86, 104, 126), (128, 80, 122, 116), (146, 78, 140, 108), (160, 80, 166, 108), (176, 84, 182, 116), (190, 92, 196, 128)):
            front += strand(f"M{x1} {y1} Q{(x1+x2)/2-4} {(y1+y2)/2} {x2} {y2}", 2.2)
        front += strand("M108 58 Q130 44 156 44 M164 46 Q190 50 206 70", 3, ".7")
    elif style == "Buzz cut":
        front += P(f"M{L-1} 140 Q{L-4} 72 150 64 Q{Rr+4} 72 {Rr+1} 140 Q{Rr-4} 112 {Rr-12} 104 Q176 94 150 94 Q124 94 {L+12} 104 Q{L+4} 112 {L-1} 140 Z", fill=H, opacity=".88")
        for k in range(70):
            x = 96 + (k * 37) % 110
            y = 70 + (k * 53) % 34
            if ((x - 150) / (W - 2)) ** 2 + ((y - 104) / 38) ** 2 < 1 and y < 100:
                front += C(x, y, 1, fill=dark, opacity=".5")
    elif style == "Side part":
        front += P(f"M{L-2} 142 Q{L-8} 68 140 56 Q196 52 {Rr+4} 92 Q{Rr+6} 116 {Rr+2} 142 Q{Rr-4} 106 {Rr-16} 100 Q160 90 126 98 L120 72 Q106 90 {L+8} 112 Q{L+2} 124 {L-2} 142 Z", fill=H)
        front += P("M121 60 L121 100", fill="none", stroke=dark, stroke_width=2, opacity=".7")
        front += strand("M126 70 Q160 58 196 78 M128 84 Q164 72 202 96 M112 74 Q100 90 96 112", 2.6)
    elif style == "Quiff":
        front += P(f"M{L} 140 Q{L-6} 84 108 64 Q126 22 168 20 Q{Rr+6} 26 {Rr+2} 74 Q{Rr+8} 104 {Rr} 140 Q{Rr-6} 108 {Rr-20} 100 Q170 92 150 94 Q128 92 112 102 Q{L+8} 112 {L} 140 Z", fill=H)
        front += strand("M118 66 Q134 30 168 26 M130 74 Q146 42 182 40 M150 80 Q166 54 196 60", 2.8)
        front += P(f"M{L} 112 L{L} 140 M{Rr} 112 L{Rr} 140", fill="none", stroke=dark, stroke_width=6, opacity=".35")
    elif style == "Curly top":
        front += P(f"M{L-1} 140 Q{L-2} 110 {L+6} 96 L{Rr-6} 96 Q{Rr+2} 110 {Rr+1} 140 Q{Rr-6} 120 {Rr-10} 110 L{L+10} 110 Q{L+6} 120 {L-1} 140 Z", fill=dark, opacity=".75")
        for k, (x, y) in enumerate([(104, 92), (120, 80), (138, 72), (156, 70), (174, 74), (192, 84), (204, 98), (112, 70), (130, 60), (150, 56), (170, 58), (188, 66), (98, 104), (142, 86), (162, 86), (182, 96), (124, 96)]):
            front += C(x, y, 11 + (k % 3), fill=H) + P(f"M{x-6} {y} q6 -8 12 0", fill="none", stroke=hi, stroke_width=2, opacity=".7")
    elif style == "Afro":
        back += E(150, 100, 96, 80, fill=Hb)
        for k in range(26):
            import math
            a = math.pi * (0.9 + k / 25 * 1.2)
            x, y = 150 + math.cos(a) * 94, 100 + math.sin(a) * 78
            back += C(x, y, 12, fill=Hb)
        front += P(f"M{L-4} 140 Q{L-6} 92 {L+12} 84 Q150 74 {Rr-12} 84 Q{Rr+6} 92 {Rr+4} 140 Q{Rr-4} 112 {Rr-14} 104 Q176 96 150 96 Q124 96 {L+14} 104 Q{L+4} 112 {L-4} 140 Z", fill=H)
        for k in range(40):
            x, y = 70 + (k * 41) % 160, 30 + (k * 29) % 90
            back += P(f"M{x} {y} q4 -5 8 0", fill="none", stroke=hi, stroke_width=1.6, opacity=".5")
    elif style == "Short twists":
        back += P(f"M{L-8} 150 Q{L-14} 70 150 56 Q{Rr+14} 70 {Rr+8} 150 Z", fill=Hb)
        for k in range(15):
            x = 92 + k * 8.4
            top = 62 + abs(k - 7) * 2.5
            ln = 52 + (k % 3) * 6 - abs(k - 7) * 1.5
            front += R(x - 4.5, top, 9, ln, 4.5, fill=H)
            for j in range(3):
                front += P(f"M{x-4} {top+10+j*14} l8 -4", fill="none", stroke=dark, stroke_width=1.4, opacity=".6")
    elif style == "Man bun":
        front += P(f"M{L-1} 140 Q{L-4} 70 150 62 Q{Rr+4} 70 {Rr+1} 140 Q{Rr-4} 110 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 110 {L-1} 140 Z", fill=H)
        front += C(150, 50, 22, fill=H) + P("M134 64 Q150 72 166 64", fill="none", stroke=dark, stroke_width=4)
        front += strand("M110 90 Q130 70 150 66 M190 90 Q170 70 150 66 M136 40 Q150 32 162 40", 2.4)
    elif style == "Long straight":
        back += P(f"M{L-12} 150 Q{L-20} 70 150 58 Q{Rr+20} 70 {Rr+12} 150 L{Rr+16} 300 L{Rr+18} 380 L{L-18} 380 L{L-16} 300 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+4} 150 Q{Rr-4} 104 172 96 Q150 92 150 92 Q150 92 128 96 Q{L+4} 104 {L-4} 150 Z", fill=H)
        front += P(f"M{L-6} 140 Q{L-14} 240 {L-8} 380 L{L+14} 380 Q{L+8} 240 {L+8} 150 Z", fill=H) + P(f"M{Rr+6} 140 Q{Rr+14} 240 {Rr+8} 380 L{Rr-14} 380 Q{Rr-8} 240 {Rr-8} 150 Z", fill=H)
        front += P("M150 60 L150 92", fill="none", stroke=dark, stroke_width=2)
        front += strand(f"M{L-2} 180 Q{L-6} 280 {L} 370 M{Rr+2} 180 Q{Rr+6} 280 {Rr} 370 M120 74 Q136 64 148 64", 2.4, ".6")
    elif style == "Long waves":
        back += P(f"M{L-14} 150 Q{L-22} 70 150 58 Q{Rr+22} 70 {Rr+14} 150 Q{Rr+30} 200 {Rr+16} 250 Q{Rr+34} 300 {Rr+18} 380 L{L-18} 380 Q{L-34} 300 {L-16} 250 Q{L-30} 200 {L-14} 150 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+4} 150 Q{Rr-6} 100 176 94 Q160 92 140 100 Q118 108 {L+6} 130 Q{L} 138 {L-4} 150 Z", fill=H)
        for sg in (-1, 1):
            x0 = 150 + sg * (W + 4)
            front += P(f"M{x0} 140 Q{x0+sg*22} 190 {x0+sg*6} 240 Q{x0+sg*24} 290 {x0+sg*8} 370 L{x0-sg*14} 370 Q{x0+sg*2} 290 {x0-sg*14} 240 Q{x0+sg*2} 190 {x0-sg*12} 150 Z", fill=H)
            front += strand(f"M{x0} 170 Q{x0+sg*14} 200 {x0+sg*2} 240 Q{x0+sg*16} 290 {x0+sg*2} 360", 2.2, ".6")
    elif style == "Bob":
        back += P(f"M{L-12} 140 Q{L-18} 64 150 56 Q{Rr+18} 64 {Rr+12} 140 L{Rr+16} 222 Q{Rr} 236 {Rr-14} 226 L{L+14} 226 Q{L} 236 {L-16} 222 Z", fill=Hb)
        front += P(f"M{L-6} 140 Q{L-10} 64 150 56 Q{Rr+10} 64 {Rr+6} 140 Q{Rr-4} 100 170 96 Q140 94 118 104 Q{L+6} 116 {L-6} 140 Z", fill=H)
        front += P(f"M{L-8} 130 Q{L-10} 190 {L-4} 228 L{L+14} 226 Q{L+6} 190 {L+6} 140 Z", fill=H) + P(f"M{Rr+8} 130 Q{Rr+10} 190 {Rr+4} 228 L{Rr-14} 226 Q{Rr-6} 190 {Rr-6} 140 Z", fill=H)
        front += strand("M120 74 Q146 62 176 70 M106 100 Q130 86 160 84", 2.6, ".7")
    elif style == "Pixie":
        front += P(f"M{L-2} 146 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+2} 138 Q{Rr-6} 108 {Rr-14} 104 Q190 120 168 116 Q140 112 118 122 Q104 128 {L+2} 140 Z", fill=H)
        front += strand("M110 84 Q140 66 176 72 M114 104 Q146 92 178 100 M182 76 Q198 90 202 108", 2.6)
    elif style == "High ponytail":
        back += P("M168 52 Q218 40 228 110 Q236 190 214 250 Q200 200 206 150 Q208 100 176 72 Z", fill=Hb)
        front += P(f"M{L-1} 142 Q{L-4} 68 150 60 Q{Rr+4} 68 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += C(170, 58, 8, fill=dark) + strand("M112 92 Q132 70 168 60 M190 96 Q182 74 170 62", 2.4)
    elif style == "Top bun":
        front += P(f"M{L-1} 142 Q{L-4} 70 150 62 Q{Rr+4} 70 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += C(150, 40, 30, fill=H) + C(138, 34, 14, fill=H) + C(164, 36, 15, fill=H)
        front += strand("M128 36 Q150 18 172 34 M134 52 Q150 44 168 52", 2.4) + P("M130 66 Q150 74 170 66", fill="none", stroke=dark, stroke_width=4)
        front += P(f"M{L+2} 130 Q{L-6} 160 {L+2} 190", fill="none", stroke=base, stroke_width=2.2, opacity=".8")
    elif style == "Box braids":
        back += P(f"M{L-12} 150 Q{L-20} 70 150 58 Q{Rr+20} 70 {Rr+12} 150 L{Rr+18} 380 L{L-18} 380 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+4} 150 Q{Rr-4} 104 172 96 Q150 90 128 96 Q{L+4} 104 {L-4} 150 Z", fill=H)
        for k in range(8):
            front += P(f"M{116+k*9.5} 64 L{112+k*10} 96", fill="none", stroke=dark, stroke_width=1.5, opacity=".6")
        for sg in (-1, 1):
            for j in range(3):
                x = 150 + sg * (W - 2 + j * 7)
                front += P(f"M{x} 140 L{x+sg*(4+j*2)} 380", fill="none", stroke=H, stroke_width=7, stroke_linecap="round")
                for yy in range(150, 380, 12):
                    xx = x + sg * (4 + j * 2) * (yy - 140) / 240
                    front += P(f"M{xx-3} {yy} l3 4 l3 -4", fill="none", stroke=dark, stroke_width=1.2, opacity=".7")
    elif style == "Curls":
        back += P(f"M{L-26} 150 Q{L-34} 60 150 46 Q{Rr+34} 60 {Rr+26} 150 Q{Rr+40} 230 {Rr+22} 300 L{L-22} 300 Q{L-40} 230 {L-26} 150 Z", fill=Hb)
        for k in range(34):
            x = 70 + (k * 47) % 160
            y = 50 + (k * 31) % 240
            if 104 < x < 196 and 96 < y < 240:
                continue
            back += C(x, y, 16, fill=Hb) + P(f"M{x-7} {y+2} q7 -9 14 0", fill="none", stroke=mid, stroke_width=2, opacity=".8")
        front += P(f"M{L-6} 146 Q{L-10} 64 150 54 Q{Rr+10} 64 {Rr+6} 146 Q{Rr-2} 104 176 98 Q150 92 124 98 Q{L+2} 104 {L-6} 146 Z", fill=H)
        for x, y in ((116, 82), (134, 72), (152, 68), (170, 72), (186, 82)):
            front += C(x, y, 12, fill=H) + P(f"M{x-6} {y+2} q6 -8 12 0", fill="none", stroke=hi, stroke_width=1.8, opacity=".7")
    elif style in ("Locs fade", "High top fade", "Low taper", "Mohawk"):
        # faded sides shared by all four
        front += P(f"M{L-1} 146 Q{L-3} 100 {L+10} 86 L{L+16} 120 Q{L+6} 124 {L-1} 146 Z", fill=dark, opacity=".38")
        front += P(f"M{Rr+1} 146 Q{Rr+3} 100 {Rr-10} 86 L{Rr-16} 120 Q{Rr-6} 124 {Rr+1} 146 Z", fill=dark, opacity=".38")
        if style == "Locs fade":
            front += P(f"M{L+8} 106 Q{L+4} 66 150 56 Q{Rr-4} 66 {Rr-8} 106 Q176 96 150 96 Q124 96 {L+8} 106 Z", fill=Hb)
            locs = [(108, 66, 96, 118), (118, 58, 108, 112), (130, 52, 122, 108), (142, 50, 138, 106), (156, 50, 160, 106),
                    (168, 52, 178, 108), (180, 58, 192, 112), (190, 66, 204, 118), (124, 46, 104, 92), (176, 46, 196, 92),
                    (150, 44, 150, 100), (136, 44, 120, 98), (164, 44, 180, 98)]
            for x0, y0, x1, y1 in locs:
                pth = f"M{x0} {y0} Q{x0+(x1-x0)*.2} {y0-16} {x0+(x1-x0)*.6} {y0+(y1-y0)*.35} T{x1} {y1}"
                front += P(pth, fill="none", stroke=H, stroke_width=10, stroke_linecap="round")
                front += P(pth, fill="none", stroke=dark, stroke_width=10, stroke_dasharray="1.5 5", stroke_linecap="butt", opacity=".4")
                front += P(pth, fill="none", stroke=hi, stroke_width=2, stroke_linecap="round", opacity=".35")
        elif style == "High top fade":
            front += P(f"M{L+10} 104 L{L+4} 18 Q{L+6} 6 120 6 L180 6 Q{Rr-6} 6 {Rr-4} 18 L{Rr-10} 104 Q176 96 150 96 Q124 96 {L+10} 104 Z", fill=H)
            for k in range(90):
                x, y = 100 + (k * 37) % 100, 12 + (k * 53) % 86
                front += C(x, y, 1.4, fill=hi if k % 3 else dark, opacity=".45")
            front += P(f"M{L+4} 18 L{Rr-4} 18", fill="none", stroke=hi, stroke_width=2, opacity=".5")
        elif style == "Low taper":
            front += P(f"M{L+4} 120 Q{L} 68 150 60 Q{Rr} 68 {Rr-4} 120 Q{Rr-8} 104 {Rr-16} 98 L{L+16} 98 Q{L+8} 104 {L+4} 120 Z", fill=H)
            for k in range(8):
                front += P(f"M{110+k*11} 70 q2 12 -2 24", fill="none", stroke=hi, stroke_width=1.8, opacity=".6")
            front += P(f"M{L+16} 98 L{Rr-16} 98", fill="none", stroke=dark, stroke_width=2.2)
        else:  # Mohawk
            front += P("M126 102 L124 56 L132 62 L132 30 L140 40 L146 14 L152 34 L160 20 L162 44 L170 36 L168 62 L176 58 L174 102 Q150 94 126 102 Z", fill=H)
            for k in range(7):
                front += P(f"M{132+k*6} 98 L{134+k*5} {48+abs(k-3)*6}", fill="none", stroke=hi, stroke_width=1.6, opacity=".6")
            for k in range(50):
                x, y = 96 + (k * 37) % 110, 70 + (k * 53) % 40
                if not (130 < x < 170):
                    front += C(x, y, .9, fill=dark, opacity=".45")
    elif style == "Curtain bangs":
        back += P(f"M{L-12} 150 Q{L-20} 70 150 58 Q{Rr+20} 70 {Rr+12} 150 L{Rr+16} 300 L{Rr+18} 380 L{L-18} 380 L{L-16} 300 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+4} 150 Q{Rr-2} 118 {Rr-12} 104 Q176 92 152 96 Q150 92 148 96 Q124 92 {L+12} 104 Q{L+2} 118 {L-4} 150 Z", fill=H)
        front += P(f"M150 92 Q126 96 {L+14} 116 Q{L+4} 134 {L+2} 160 L{L-6} 150 Q{L-2} 110 150 92 Z", fill=H) + P(f"M150 92 Q174 96 {Rr-14} 116 Q{Rr-4} 134 {Rr-2} 160 L{Rr+6} 150 Q{Rr+2} 110 150 92 Z", fill=H)
        front += P(f"M{L-6} 140 Q{L-14} 240 {L-8} 380 L{L+14} 380 Q{L+8} 240 {L+8} 150 Z", fill=H) + P(f"M{Rr+6} 140 Q{Rr+14} 240 {Rr+8} 380 L{Rr-14} 380 Q{Rr-8} 240 {Rr-8} 150 Z", fill=H)
        front += strand("M146 96 Q124 104 112 128 M154 96 Q176 104 188 128 M120 74 Q136 64 148 64", 2.4, ".7")
    elif style == "Space buns":
        front += P(f"M{L-1} 142 Q{L-4} 68 150 60 Q{Rr+4} 68 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        for x in (104, 196):
            front += C(x, 52, 24, fill=H) + P(f"M{x-14} 48 Q{x} 34 {x+14} 48 M{x-12} 60 Q{x} 50 {x+12} 60", fill="none", stroke=hi, stroke_width=2.2, opacity=".7")
        front += P("M150 60 L150 92", fill="none", stroke=dark, stroke_width=2)
    elif style == "Wolf cut":
        back += P(f"M{L-18} 150 Q{L-24} 64 150 52 Q{Rr+24} 64 {Rr+18} 150 L{Rr+22} 200 L{Rr+8} 196 L{Rr+20} 250 L{Rr} 236 L{Rr+6} 280 L{L-6} 280 L{L} 236 L{L-20} 250 L{L-8} 196 L{L-22} 200 Z", fill=Hb)
        front += P(f"M{L-10} 150 Q{L-14} 62 150 54 Q{Rr+14} 62 {Rr+10} 150 L{Rr} 128 L{Rr-6} 112 L{Rr-14} 120 L{Rr-18} 100 L176 116 L168 98 L158 114 L150 96 L140 116 L132 98 L122 118 L114 100 L{L+14} 120 L{L+6} 112 L{L} 128 Z", fill=H)
        front += strand("M112 66 Q136 56 160 58 M170 60 Q190 66 204 84 M100 96 Q92 120 94 150", 2.6, ".7")
    elif style == "Afro puff":
        back += C(150, 36, 50, fill=Hb)
        for k in range(18):
            import math
            a = math.pi * 2 * k / 18
            back += C(150 + math.cos(a) * 46, 36 + math.sin(a) * 46, 10, fill=Hb)
        for k in range(24):
            x, y = 110 + (k * 37) % 80, 0 + (k * 29) % 70
            back += P(f"M{x} {y} q4 -5 8 0", fill="none", stroke=hi, stroke_width=1.6, opacity=".55")
        front += P(f"M{L-1} 142 Q{L-4} 74 150 66 Q{Rr+4} 74 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += P("M112 74 Q150 60 188 74", fill="none", stroke=dark, stroke_width=5)
        front += strand("M116 92 Q136 78 150 76 M184 92 Q164 78 150 76", 2.2)
    elif style in ("Slicked back", "Crew cut", "Undercut", "French crop", "360 waves", "Cornrows", "Bald"):
        fade = lambda op: (P(f"M{L-1} 146 Q{L-3} 100 {L+10} 86 L{L+16} 120 Q{L+6} 124 {L-1} 146 Z", fill=dark, opacity=op)
                           + P(f"M{Rr+1} 146 Q{Rr+3} 100 {Rr-10} 86 L{Rr-16} 120 Q{Rr-6} 124 {Rr+1} 146 Z", fill=dark, opacity=op))
        cap = f"M{L-1} 140 Q{L-4} 70 150 62 Q{Rr+4} 70 {Rr+1} 140 Q{Rr-4} 110 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 110 {L-1} 140 Z"
        if style == "Slicked back":
            front += P(f"M{L-2} 140 Q{L-6} 60 150 48 Q{Rr+6} 60 {Rr+2} 140 Q{Rr-4} 108 {Rr-14} 98 Q176 90 150 90 Q124 90 {L+14} 98 Q{L+4} 108 {L-2} 140 Z", fill=H)
            for k in range(7):
                front += P(f"M{112+k*12} 94 Q{116+k*11} 66 {124+k*9} 52", fill="none", stroke=hi, stroke_width=2, opacity=".6")
            front += E(132, 64, 16, 6, fill="#FFFFFF", opacity=".3", filter=B(d + "b2"))
        elif style == "Crew cut":
            front += fade(".35")
            front += P(f"M{L+6} 110 Q{L+2} 66 150 58 Q{Rr-2} 66 {Rr-6} 110 Q{Rr-12} 100 176 98 Q160 92 150 96 Q138 92 124 98 Q{L+12} 100 {L+6} 110 Z", fill=H)
            for k in range(9):
                front += P(f"M{112+k*9.5} 70 l-1 22", fill="none", stroke=hi, stroke_width=1.6, opacity=".55")
        elif style == "Undercut":
            front += fade(".45")
            front += P(f"M{L+8} 112 Q{L} 58 140 48 Q{Rr+6} 46 {Rr+4} 92 Q{Rr} 110 {Rr-6} 120 Q{Rr-12} 100 186 94 Q160 86 132 96 Q{L+18} 102 {L+8} 112 Z", fill=H)
            front += strand("M112 76 Q150 52 196 70 M120 90 Q160 68 204 92 M132 58 Q160 50 188 58", 2.6)
        elif style == "French crop":
            front += fade(".35")
            front += P(f"M{L+6} 116 Q{L+2} 64 150 56 Q{Rr-2} 64 {Rr-6} 116 L{Rr-10} 110 L{L+10} 110 Z", fill=H)
            front += P(f"M{L+10} 110 L{Rr-10} 110", fill="none", stroke=dark, stroke_width=3)
            for k in range(10):
                front += P(f"M{108+k*9.5} 66 l-2 40", fill="none", stroke=hi, stroke_width=1.6, opacity=".55")
        elif style == "360 waves":
            front += P(cap, fill=H, opacity=".92")
            for r in range(6):
                front += P(f"M{150-14-r*9} {98-r*2} Q150 {58-r*2+r*6} {150+14+r*9} {98-r*2}", fill="none", stroke=hi, stroke_width=1.8, opacity=".45")
        elif style == "Cornrows":
            front += P(cap, fill=dark, opacity=".75")
            for k in range(7):
                x0 = 112 + k * 12.5
                pth = f"M{x0} 98 Q{150+(x0-150)*1.02} 78 {150+(x0-150)*.7} 70"
                front += P(pth, fill="none", stroke=H, stroke_width=7, stroke_linecap="butt")
                front += P(pth, fill="none", stroke=dark, stroke_width=7, stroke_dasharray="2 4", opacity=".5")
        else:  # Bald
            front += E(128, 86, 22, 10, fill="#FFFFFF", opacity=".35", filter=B(d + "b4"))
            front += P(cap, fill=dark, opacity=".08")
        return back, front
    elif style == "Shoulder length":
        back += P(f"M{L-12} 150 Q{L-18} 66 150 56 Q{Rr+18} 66 {Rr+12} 150 L{Rr+14} 250 L{L-14} 250 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-8} 62 150 56 Q{Rr+8} 62 {Rr+4} 150 Q{Rr-4} 104 172 96 Q150 92 150 92 Q150 92 128 96 Q{L+4} 104 {L-4} 150 Z", fill=H)
        front += P(f"M{L-6} 140 Q{L-12} 200 {L-6} 252 L{L+12} 250 Q{L+8} 200 {L+8} 150 Z", fill=H) + P(f"M{Rr+6} 140 Q{Rr+12} 200 {Rr+6} 252 L{Rr-12} 250 Q{Rr-8} 200 {Rr-8} 150 Z", fill=H)
        front += P("M150 58 L150 92", fill="none", stroke=dark, stroke_width=2) + strand("M120 70 Q136 62 148 62 M180 70 Q164 62 152 62", 2.4)
    elif style == "Lob":
        back += P(f"M{L-12} 140 Q{L-18} 64 150 56 Q{Rr+18} 64 {Rr+12} 140 L{Rr+16} 262 L{L-16} 262 Z", fill=Hb)
        front += P(f"M{L-6} 140 Q{L-10} 64 150 56 Q{Rr+10} 64 {Rr+6} 140 Q{Rr-4} 100 168 96 Q140 94 118 104 Q{L+6} 116 {L-6} 140 Z", fill=H)
        front += P(f"M{L-8} 130 Q{L-12} 200 {L-6} 262 L{L+12} 260 Q{L+6} 200 {L+6} 140 Z", fill=H) + P(f"M{Rr+8} 130 Q{Rr+12} 200 {Rr+6} 262 L{Rr-12} 260 Q{Rr-6} 200 {Rr-6} 140 Z", fill=H)
        front += P("M124 58 L122 98", fill="none", stroke=dark, stroke_width=2) + strand("M128 66 Q160 60 190 80 M104 110 Q98 180 104 250", 2.4, ".6")
    elif style == "Low ponytail":
        front += P(f"M{L-1} 142 Q{L-4} 68 150 60 Q{Rr+4} 68 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += P(f"M{Rr-2} 170 Q{Rr+22} 200 {Rr+8} 260 Q{Rr} 300 {Rr+10} 340 Q{Rr-10} 300 {Rr-8} 260 Q{Rr-2} 220 {Rr-12} 186 Z", fill=H)
        front += C(Rr - 4, 176, 6, fill=dark) + strand(f"M{Rr+4} 200 Q{Rr+10} 260 {Rr+4} 320 M112 92 Q132 70 168 64", 2.2)
    elif style == "Half-up":
        back += P(f"M{L-12} 150 Q{L-20} 70 150 58 Q{Rr+20} 70 {Rr+12} 150 L{Rr+16} 300 L{Rr+18} 380 L{L-18} 380 L{L-16} 300 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-6} 66 150 58 Q{Rr+6} 66 {Rr+4} 150 Q{Rr-4} 104 172 96 Q150 92 128 96 Q{L+4} 104 {L-4} 150 Z", fill=H)
        front += P(f"M{L-6} 150 Q{L-14} 240 {L-8} 380 L{L+14} 380 Q{L+8} 240 {L+8} 160 Z", fill=H) + P(f"M{Rr+6} 150 Q{Rr+14} 240 {Rr+8} 380 L{Rr-14} 380 Q{Rr-8} 240 {Rr-8} 160 Z", fill=H)
        front += strand("M110 98 Q130 70 150 62 M190 98 Q170 70 150 62", 2.4)
    elif style == "Two plaits":
        front += P(f"M{L-1} 142 Q{L-4} 68 150 60 Q{Rr+4} 68 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += P("M150 60 L150 92", fill="none", stroke=dark, stroke_width=2)
        for sg in (-1, 1):
            x0 = 150 + sg * (W + 2)
            for k in range(11):
                y = 160 + k * 18
                front += E(x0 + sg * (k * .6), y, 11 - k * .3, 11, fill=H) + P(f"M{x0+sg*(k*.6)-8} {y-4} q8 8 16 0", fill="none", stroke=dark, stroke_width=1.4, opacity=".6")
            front += C(x0 + sg * 7, 362, 5, fill="#E05A7A")
    elif style == "Low bun":
        back += E(150, 232, 34, 14, fill=Hb)
        front += P(f"M{L-1} 142 Q{L-4} 68 150 60 Q{Rr+4} 68 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=H)
        front += P("M150 60 L150 92", fill="none", stroke=dark, stroke_width=2) + strand("M120 70 Q136 62 148 62 M180 70 Q164 62 152 62", 2.4)
    elif style == "Shag":
        back += P(f"M{L-16} 150 Q{L-22} 62 150 52 Q{Rr+22} 62 {Rr+16} 150 L{Rr+18} 210 L{Rr+4} 204 L{Rr+12} 244 L{L-12} 244 L{L-4} 204 L{L-18} 210 Z", fill=Hb)
        front += P(f"M{L-8} 150 Q{L-12} 60 150 52 Q{Rr+12} 60 {Rr+8} 150 Q{Rr} 116 {Rr-10} 108 L184 122 L176 104 L164 118 L156 100 L150 116 L144 100 L136 118 L124 104 L116 122 L{L+10} 108 Q{L} 116 {L-8} 150 Z", fill=H)
        front += strand("M104 96 Q94 130 98 170 M196 96 Q206 130 202 170 M118 66 Q146 56 174 64", 2.4, ".7")
    elif style == "Bantu knots":
        front += P(f"M{L-1} 142 Q{L-4} 70 150 62 Q{Rr+4} 70 {Rr+1} 142 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-1} 142 Z", fill=dark, opacity=".7")
        for x, y in ((108, 86), (130, 68), (150, 58), (170, 68), (192, 86), (118, 104), (182, 104), (150, 82)):
            front += C(x, y, 12, fill=H) + P(f"M{x-6} {y} a6 6 0 1 1 6 6 a3 3 0 1 1 -3 -3", fill="none", stroke=dark, stroke_width=1.6, opacity=".7")
    elif style == "Side swept":
        back += P(f"M{L-10} 150 Q{L-18} 70 150 58 Q{Rr+26} 70 {Rr+22} 150 L{Rr+28} 300 L{Rr+26} 380 L{L-6} 380 L{L-12} 300 Z", fill=Hb)
        front += P(f"M{L-4} 150 Q{L-8} 64 126 56 Q{Rr+14} 60 {Rr+8} 150 Q{Rr} 110 180 100 Q150 92 118 112 Q{L+4} 124 {L-4} 150 Z", fill=H)
        front += P(f"M{Rr+4} 130 Q{Rr+24} 230 {Rr+16} 380 L{Rr-8} 380 Q{Rr} 230 {Rr-10} 150 Z", fill=H)
        front += P("M118 58 L116 104", fill="none", stroke=dark, stroke_width=2) + strand(f"M124 64 Q170 64 204 100 M{Rr+8} 170 Q{Rr+18} 260 {Rr+12} 370", 2.4, ".7")
    elif style == "Dreads":
        back += P(f"M{L-14} 150 Q{L-20} 62 150 52 Q{Rr+20} 62 {Rr+14} 150 L{Rr+20} 320 L{L-20} 320 Z", fill=Hb)
        for k in range(10):
            x = L - 16 + k * (2 * W + 32) / 9
            back += P(f"M{x:.0f} 150 Q{x+4:.0f} 240 {x-2:.0f} 324", fill="none", stroke=dark, stroke_width=3, opacity=".5")
        front += P(f"M{L-6} 140 Q{L-10} 64 150 56 Q{Rr+10} 64 {Rr+6} 140 Q{Rr-4} 104 172 96 Q150 92 128 96 Q{L+4} 104 {L-6} 140 Z", fill=H)
        for sg in (-1, 1):
            for j in range(3):
                x0 = 150 + sg * (W - 10 + j * 9)
                pth = f"M{x0} {100+j*6} Q{x0+sg*(10+j*4)} 200 {x0+sg*(4+j*5)} {300+j*8}"
                front += P(pth, fill="none", stroke=H, stroke_width=11, stroke_linecap="round")
                front += P(pth, fill="none", stroke=dark, stroke_width=11, stroke_dasharray="1.5 6", opacity=".45")
        for x in (118, 134, 150, 166, 182):
            pth = f"M{x} 62 Q{x+(x-150)*.4} 76 {x+(x-150)*.6} 98"
            front += P(pth, fill="none", stroke=H, stroke_width=10, stroke_linecap="round") + P(pth, fill="none", stroke=dark, stroke_width=10, stroke_dasharray="1.5 6", opacity=".45")
    elif style == "Half-up bun":
        back += P(f"M{L-14} 150 Q{L-20} 66 150 56 Q{Rr+20} 66 {Rr+14} 150 Q{Rr+24} 210 {Rr+12} 270 Q{Rr+20} 300 {Rr+8} 320 L{L-8} 320 Q{L-20} 300 {L-12} 270 Q{L-24} 210 {L-14} 150 Z", fill=Hb)
        front += P(f"M{L-4} 146 Q{L-8} 66 150 58 Q{Rr+8} 66 {Rr+4} 146 Q{Rr-4} 108 {Rr-14} 100 Q176 92 150 92 Q124 92 {L+14} 100 Q{L+4} 108 {L-4} 146 Z", fill=H)
        for sg in (-1, 1):
            x0 = 150 + sg * (W + 2)
            front += P(f"M{x0} 140 Q{x0+sg*18} 200 {x0+sg*6} 250 Q{x0+sg*16} 280 {x0+sg*4} 310 L{x0-sg*12} 300 Q{x0} 270 {x0-sg*10} 240 Q{x0+sg*2} 200 {x0-sg*10} 150 Z", fill=H)
            front += strand(f"M{x0} 170 Q{x0+sg*12} 210 {x0+sg*2} 250 Q{x0+sg*10} 280 {x0} 300", 2.2, ".6")
        front += C(150, 44, 20, fill=H) + P("M136 58 Q150 64 164 58", fill="none", stroke=dark, stroke_width=4)
        front += strand("M110 96 Q130 70 148 60 M190 96 Q170 70 152 60 M140 36 Q150 28 160 36", 2.4)
    return back, front + (shade if style not in ("Afro",) else "")

def head2(g, ti, s, style, hcol=2, ecol=0, ey=0, br=0, no=0, mo=0, growth=0.0, neg=0.0):
    sk = TONES[ti][1]
    dark = ti >= 5
    hl = mix(sk[0], "#FFE2C0", .55) if dark else "#FFFFFF"
    blush = "#B0503A" if dark else "#F08A7E"
    f = g == "f"
    d = s
    hc = list(HAIR_COLS[hcol][1])
    if neg:
        greasy = ["#5A5236", "#3E3826", "#2C2618", "#8E8660"]
        grey = ["#F2F2F2", "#D0D0D0", "#B0B0B0", "#8E8E8E"]
        hc = [mix(mix(hc[i], greasy[i], min(1, neg * 1.6) * .55), grey[i], max(0, (neg - .5) * 1.6)) for i in range(4)]
    ec = EYE_COLS[ecol][1]
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "tee", (0, "#E9EBEF"), (1, "#C9CDD4"), x2="1", y2="1")
    defs += lin(d + "hair", (0, hc[0]), (.35, hc[1]), (1, hc[3]))
    defs += lin(d + "hairb", (0, hc[2]), (1, hc[3]))
    defs += rad(d + "iris", (0, ec[0]), (.55, ec[1]), (1, ec[2]), cx="40%", cy="35%", r="65%")
    defs += lin(d + "bg", (0, "#D9DCE2"), (1, "#B3B7BF"))
    W = 60 if g == "m" else (57 if f else 58)
    back, front = hair(style, W, d, hc)
    if neg >= .99:   # day 30: every style ends bald with long white sides
        back, front = "", ""
        style = "Bald"
        growth = 1.0
    o = R(0, -40, 300, 680, 0, fill=B(d + "bg"))
    o += back
    gw = max(0.0, min(1.0, (neg - .3) / .7))   # male: side hair grows out and up with neglect
    if g == "m" and gw > 0:
        o += wild_sides(W, d, mix(hc[1], "#EDEDED", .3 + gw * .7), 100 - gw * 4, .45 + gw * 1.75)
    S = 50 if g == "m" else (44 if f else 47)
    o += P(f"M{150-S-14} 330 L{150-S-14} 300 Q{150-S-10} 266 {150-S} 266 Q150 254 {150+S} 266 Q{150+S+10} 266 {150+S+14} 300 L{150+S+14} 330 Z", fill=B(d + "tee"))
    o += P("M130 262 Q150 276 170 262", fill="none", stroke="#B9BDC4", stroke_width=4)
    chinY, cw = 230, (20 if g == "m" else 15)
    o += P("M130 206 L130 246 Q127 258 108 268 L192 268 Q173 258 170 246 L170 206 Z", fill=B(d + "skinL")) + E(150, 230, 22, 11, fill=sk[3], opacity=".45", filter=B(d + "b4"))
    o += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        x = 150 + sg * (W + 1)
        o += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} 176 {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} 176 {150-W} 140 Z")
    o += P(face, fill=B(d + "skin"))
    o += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    o += E(124, 104, 26, 14, fill=hl, opacity=".45" if dark else ".3", filter=B(d + "b8"))
    o += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    o += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    o += eye(124, 152, -1, ey, f, d, sk) + eye(176, 152, 1, ey, f, d, sk)
    o += brow(-1, br, brow_col(hcol, hc), d) + brow(1, br, brow_col(hcol, hc), d)
    o += nose(no, sk, d, hl) + mouth(mo, sk, f, d)
    if style == "Bald" and growth > 0:
        o += bald_growth(W, d, growth, hc, g)
    o += front
    if 0 < neg < .99:
        o += hair_neglect(style, W, d, neg, hc, sk)
    return o, defs

LONG = {"Long straight", "Long waves", "Curtain bangs", "Half-up", "Side swept", "Shoulder length", "Lob", "Bob", "Wolf cut", "Shag", "Half-up bun"}
TEXTURED = {"Afro", "Curls", "Afro puff", "Curly top", "Bantu knots"}
ROPES = {"Box braids", "Dreads", "Locs fade", "Short twists", "Two plaits", "Cornrows"}
def hair_neglect(style, W, d, n, hc, sk):
    """Overlay that turns any style greasy, frizzy and thin before day 30."""
    o = ""
    L, Rr = 150 - W, 150 + W
    # grease shine streaks
    o += P(f"M{L+18} 74 Q{L+40} 60 {L+62} 60 M{Rr-50} 62 Q{Rr-30} 66 {Rr-14} 80", fill="none", stroke="#F4F0C8", stroke_width=2.6, stroke_linecap="round", opacity=f"{min(.8, n*1.3):.2f}")
    if style in LONG:
        for k in range(int(n * 14)):   # clumps and flyaways
            sg = -1 if k % 2 else 1
            x = 150 + sg * (W + 4 + _r(k) * 10)
            y = 130 + _r(k + 7) * 200
            o += P(f"M{x} {y} q{sg*(6+_r(k+3)*10):.1f} {-6+_r(k+4)*12:.1f} {sg*(10+_r(k+5)*12):.1f} {4+_r(k+6)*10:.1f}", fill="none", stroke=hc[2], stroke_width=1.6, opacity=".9")
    elif style in TEXTURED:
        for k in range(int(n * 26)):   # frizz halo
            a = _r(k) * 3.14
            import math
            x, y = 150 + math.cos(a + 3.14) * (W + 30), 96 - math.sin(a) * 60
            o += P(f"M{x:.0f} {y:.0f} l{(_r(k+2)-.5)*14:.1f} {-(4+_r(k+3)*8):.1f}", fill="none", stroke=hc[2], stroke_width=1.4, opacity=".8")
        for k in range(int(n * 20)):
            o += C(110 + _r(k * 3) * 80, 60 + _r(k * 5) * 50, 1.3, fill="#EFE9D6", opacity=".9")   # lint and dandruff
    elif style in ROPES:
        for k in range(int(n * 30)):   # fuzz on braids and locs
            x = L - 10 + _r(k * 7) * (2 * W + 20)
            y = 60 + _r(k * 11) * 260
            o += P(f"M{x:.0f} {y:.0f} l{(_r(k)-.5)*8:.1f} {-(3+_r(k+1)*5):.1f}", fill="none", stroke=hc[2], stroke_width=1.2, opacity=".7")
        for k in range(int(n * 12)):
            o += C(L + _r(k * 13) * 2 * W, 70 + _r(k * 17) * 200, 1.4, fill="#EFE9D6", opacity=".9")
    else:   # short styles: patchy and flat
        for k in range(int(n * 16)):
            o += C(110 + _r(k * 3) * 80, 66 + _r(k * 5) * 30, 1.2, fill="#EFE9D6", opacity=".9")
    if n > .45 and style not in ("Bald", "Buzz cut"):   # thinning crown
        r = (n - .45) / .55
        o += E(150, 62 + r * 4, 8 + r * 26, 4 + r * 10, fill=sk[0], opacity=".95")
        o += E(146, 60 + r * 4, 5 + r * 10, 2 + r * 3, fill="#FFFFFF", opacity=".3", filter=B(d + "b2"))
    return o

def _r(k):
    import math
    x = math.sin(k * 12.9898) * 43758.5453
    return x - math.floor(x)

def wild_sides(W, d, fill, top=100, scale=1.0):
    """Mad-scientist white hair: messy frizzy clumps on each side of a bald head, tufts shooting out and up."""
    import math
    rr = lambda k: (math.sin(k * 12.9898 + 78.233) * 43758.5453) % 1
    o = ""
    for sg in (-1, 1):
        x0 = 150 + sg * (W - 2)
        cx, cy = x0 + sg * 4, top + 32
        n = 13
        tips, valleys = [], []
        for k in range(n):
            t = math.radians(-84 + k * (170 / (n - 1)) + (rr(k + sg) - .5) * 10)
            up = max(0, -math.sin(t))
            r_tip = (34 + rr(k * 3 + sg) * 22 + up * 16 - max(0, math.sin(t)) * 10) * scale
            tips.append((cx + sg * math.cos(t) * r_tip, cy + math.sin(t) * r_tip * 1.1, t))
            tv = t + math.radians(170 / (n - 1) / 2)
            r_v = (22 + rr(k * 5 + 2 * sg) * 8) * scale
            valleys.append((cx + sg * math.cos(tv) * r_v, cy + math.sin(tv) * r_v * 1.1))
        path = f"M{x0:.1f} {cy - 40:.1f} "
        for k in range(n):
            tx, ty, t = tips[k]
            # each tuft bends upwards a little at the tip
            path += f"Q{(tx + cx) / 2 + sg * 2:.1f} {(ty + cy) / 2 + 6:.1f} {tx:.1f} {ty - 4:.1f} "
            vx, vy = valleys[k]
            path += f"Q{(tx + vx) / 2:.1f} {(ty + vy) / 2 - 2:.1f} {vx:.1f} {vy:.1f} "
        path += f"L{x0:.1f} {cy + 52:.1f} Z"
        o += P(path, fill=fill)
        o += P(path, fill="none", stroke="#B5B5B5", stroke_width=1.1, opacity=".8")
        for k in range(n):   # a few wiry strands near each tip
            tx, ty, t = tips[k]
            o += P(f"M{(tx + cx) / 2:.1f} {(ty + cy) / 2:.1f} q{sg * 6:.1f} {-4 - rr(k) * 4:.1f} {(tx - (tx + cx) / 2) * .8:.1f} {(ty - (ty + cy) / 2) * .8 - 3:.1f}",
                   fill="none", stroke="#A0A0A0", stroke_width=1.1, opacity=".55")
            if k % 3 == 1:   # stray frizz hairs
                o += P(f"M{tx:.1f} {ty - 4:.1f} q{sg * (4 + rr(k + 9) * 6):.1f} {-6 - rr(k + 4) * 6:.1f} {sg * (8 + rr(k + 7) * 6):.1f} {-2 + rr(k + 3) * 4:.1f}",
                       fill="none", stroke="#CFCFCF", stroke_width=1.2, stroke_linecap="round")
    return o

def bald_growth(W, d, b, hc, g="f"):
    """Dirty, patchy regrowth on the sides of a bald head under neglect; long white sides at day 30."""
    L, Rr = 150 - W, 150 + W
    o = ""
    if b >= .99 and g != "f":
        return ""   # the wild sides are drawn behind the head in head2
    if b >= .99:
        for sg in (-1, 1):
            X0 = 150 + sg * (W - 4)
            o += P(f"M{X0} 104 Q{X0+sg*30} 200 {X0+sg*18} 300 Q{X0+sg*8} 360 {X0+sg*26} 400 L{X0+sg*4} 400 "
                   f"Q{X0-sg*10} 350 {X0-sg*2} 290 Q{X0+sg*6} 200 {X0-sg*8} 130 Z", fill="#EDEDED")
            for k in range(4):
                o += P(f"M{X0+sg*(k*4-2)} 140 Q{X0+sg*(22+k*3)} 220 {X0+sg*(10+k*3)} 300 Q{X0+sg*(6+k*2)} 350 {X0+sg*(20+k*3)} 392",
                       fill="none", stroke="#A9A9A9", stroke_width=1.4, opacity=".6")
        return o
    col = mix(hc[2], "#4A4128", .6)
    for sg in (-1, 1):
        cx = 150 + sg * (W + 1)
        o += E(cx - sg * 4, 122, 8, 26, fill="#5A4A2A", opacity=f"{b*.4:.2f}", filter=B(d + "b4"))
        for k in range(int(b * 80)):
            x = cx + sg * (_r(k * 3 + sg) - .65) * 14
            y = 92 + _r(k * 7 + sg * 5) * 56
            ln = 3 + b * 10 * _r(k + 11)
            ang = (_r(k + 2) - .5) * 1.6
            import math
            o += P(f"M{x:.1f} {y:.1f} l{math.sin(ang)*ln:.1f} {-math.cos(ang)*ln*.6 + ln*.4:.1f}", fill="none", stroke=col, stroke_width=1.3, stroke_linecap="round", opacity=".85")
        for k in range(int(b * 7)):
            x = cx + sg * 2
            y = 96 + k * 7
            o += P(f"M{x} {y} q{sg*(6+b*10)} {3+b*4} {sg*(4+b*12)} {8+b*10}", fill="none", stroke=col, stroke_width=1.5, opacity=".85")
    # grease sheen on the dome
    o += E(140, 82, 20, 7, fill="#F2EBC0", opacity=f"{.15+b*.3:.2f}", filter=B(d + "b2"))
    return o

def svg(inner, defs, label, w=130, vb="40 10 220 300"):
    x, y, vw, vh = map(float, vb.split())
    hgt = round(w * vh / vw)
    return (f'<svg viewBox="{vb}" width="{w}" height="{hgt}" role="img" aria-label="{label}" style="display:block;border-radius:14px">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    rows = [("m", MALE, 3, 1), ("f", FEMALE, 1, 2), ("n", ALL[:8], 6, 0), ("n", ALL[8:], 4, 6)]
    Wd = Image.new("RGB", (8 * 165, 4 * 225), "white")
    for r, (g, styles, ti, hcol) in enumerate(rows):
        for i, st in enumerate(styles):
            inner, defs = head2(g, ti, f"x{r}{i}", st, hcol=hcol)
            s = svg(inner, defs, "x", 165).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
            open("/tmp/x.svg", "w").write(s)
            subprocess.run(["rsvg-convert", "-w", "165", "-h", "225", "/tmp/x.svg", "-o", "/tmp/x.png"], check=True)
            Wd.paste(Image.open("/tmp/x.png"), (i * 165, r * 225))
    Wd.save("/tmp/hair.png")
