"""Ten softer Grumani wall marks: other things a person could hang above the bed instead of the football scarf.
Proposal 13 Dec, not yet approved. Each draws in the same spot as the scarf (back wall, just above the bed), centred on x=208."""
import math

CX, TOP = 208, 258
NAMES = ["Bunting", "Neon script", "Fairy-light wire", "Letter board", "Embroidery hoop",
         "Wooden script letters", "Flower garland", "Macrame hanging", "Ribbon banner", "Polaroid string"]
LET = "GRUMANI"

def _t(x, y, s, size, col, font="Fredoka", weight=600, anchor="middle", extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-weight="{weight}" font-size="{size}" '
            f'text-anchor="{anchor}" fill="{col}" {extra}>{s}</text>')

def _shadow(inner, d):
    return f'<g opacity=".18" transform="translate(2 4)" filter="url(#{d}b2)">{inner}</g>'

def bunting(d):
    cols = ["#F4B6C2", "#FBD9B8", "#BFE3D0", "#F7E3A1", "#F4B6C2", "#FBD9B8", "#BFE3D0"]
    L, R, sag = 122, 294, 16
    o = f'<path d="M{L} {TOP} Q{CX} {TOP+sag*2} {R} {TOP}" fill="none" stroke="#B9A68A" stroke-width="1.6"/>'
    for k, ch in enumerate(LET):
        t = (k + .5) / 7
        x = (1-t)**2*L + 2*(1-t)*t*CX + t*t*R
        y = (1-t)**2*TOP + 2*(1-t)*t*(TOP+sag*2) + t*t*TOP
        o += f'<path d="M{x-11.5:.1f} {y-1:.1f} L{x+11.5:.1f} {y-1:.1f} L{x:.1f} {y+30:.1f} Z" fill="{cols[k]}"/>'
        o += _t(x, y + 13, ch, 14, "#5A4A52", weight=700)
    o += f'<circle cx="{L}" cy="{TOP}" r="2.4" fill="#9A9AA2"/><circle cx="{R}" cy="{TOP}" r="2.4" fill="#9A9AA2"/>'
    return o

def neon(d):
    o = f'<rect x="{CX-74}" y="{TOP+2}" width="148" height="56" rx="10" fill="#FFFFFF" opacity=".25" stroke="#FFFFFF" stroke-opacity=".6"/>'
    for k in (CX-66, CX+66):
        o += f'<circle cx="{k}" cy="{TOP+10}" r="2" fill="#B8B8B8"/><circle cx="{k}" cy="{TOP+50}" r="2" fill="#B8B8B8"/>'
    o += _t(CX, TOP + 42, "grumani", 30, "#FF5FA2", "Pacifico", 400, extra=f'opacity=".75" filter="url(#{d}b4)"')
    o += _t(CX, TOP + 42, "grumani", 30, "#FFE1EE", "Pacifico", 400, extra='stroke="#FF8FBF" stroke-width="1.2"')
    return o

def fairy(d):
    o = ""
    path = f"M{CX-80} {TOP+4} Q{CX-40} {TOP-6} {CX} {TOP+4} Q{CX+40} {TOP+14} {CX+80} {TOP+4}"
    o += f'<path d="{path}" fill="none" stroke="#8A7A64" stroke-width="1.2"/>'
    for k in range(9):
        x = CX - 76 + k * 19
        y = TOP + 4 + 5 * math.sin(k * 1.3)
        o += f'<circle cx="{x:.1f}" cy="{y+5:.1f}" r="6" fill="#FFE7A8" opacity=".55" filter="url(#{d}b2)"/><circle cx="{x:.1f}" cy="{y+5:.1f}" r="2.6" fill="#FFF4C8"/>'
    o += _t(CX, TOP + 52, "grumani", 36, "none", "Dancing Script", 700, extra='stroke="#B8894A" stroke-width="2.6" stroke-linejoin="round"')
    return o

def letterboard(d):
    w, h = 126, 70
    x0, y0 = CX - w / 2, TOP
    inner = f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="4" fill="#E9D9C4"/>'
    o = _shadow(inner, d) + inner + f'<rect x="{x0+6}" y="{y0+6}" width="{w-12}" height="{h-12}" rx="2" fill="#F3C6CF"/>'
    for k in range(9):
        o += f'<line x1="{x0+6}" y1="{y0+10+k*6.5:.1f}" x2="{x0+w-6}" y2="{y0+10+k*6.5:.1f}" stroke="#E6B3BE" stroke-width=".8"/>'
    o += _t(CX, y0 + 32, "G R U M A N I", 15, "#FFFFFF", "Poppins", 700)
    o += _t(CX, y0 + 52, "home sweet home", 10, "#FFFFFF", "Poppins", 600)
    return o

def hoop(d):
    r = 40
    cy = TOP + 44
    o = _shadow(f'<circle cx="{CX}" cy="{cy}" r="{r+5}" fill="#000"/>', d)
    o += f'<circle cx="{CX}" cy="{cy}" r="{r+5}" fill="#D9B48A"/><circle cx="{CX}" cy="{cy}" r="{r}" fill="#FBF6EE"/>'
    o += f'<rect x="{CX-5}" y="{cy-r-12}" width="10" height="8" rx="2" fill="#C29A6E"/>'
    o += _t(CX, cy + 7, "grumani", 21, "#E46A8E", "Dancing Script", 700)
    for k, (dx, dy, c) in enumerate(((-22, -20, "#F4A3B8"), (-12, -26, "#FFD07A"), (18, -22, "#F4A3B8"), (24, -14, "#9CCFB0"), (-26, 22, "#9CCFB0"), (22, 24, "#FFD07A"))):
        o += f'<circle cx="{CX+dx}" cy="{cy+dy}" r="3.4" fill="{c}"/><circle cx="{CX+dx}" cy="{cy+dy}" r="1.2" fill="#FFFFFF"/>'
    o += f'<path d="M{CX-30} {cy+18} q8 -6 14 0 M{CX+16} {cy+18} q8 -6 14 0" fill="none" stroke="#9CCFB0" stroke-width="1.6"/>'
    return o

def wooden(d):
    word = _t(CX, TOP + 52, "grumani", 40, "#E8B4A6", "Pacifico", 400)
    return (_t(CX + 2, TOP + 56, "grumani", 40, "#000", "Pacifico", 400, extra=f'opacity=".18" filter="url(#{d}b2)"')
            + _t(CX, TOP + 54, "grumani", 40, "#C98E7E", "Pacifico", 400) + word)

def garland(d):
    L, R, sag = 120, 296, 14
    o = f'<path d="M{L} {TOP} Q{CX} {TOP+sag*2} {R} {TOP}" fill="none" stroke="#7FA88A" stroke-width="2.4"/>'
    for k in range(22):   # leaves
        t = k / 21
        x = (1-t)**2*L + 2*(1-t)*t*CX + t*t*R
        y = (1-t)**2*TOP + 2*(1-t)*t*(TOP+sag*2) + t*t*TOP
        o += f'<ellipse cx="{x:.1f}" cy="{y-3+6*(k%2):.1f}" rx="5" ry="2.4" fill="#8DBA97" transform="rotate({(-30 if k%2 else 30)} {x:.1f} {y:.1f})"/>'
    cols = ["#F7C6D0", "#FFE0A8", "#F7C6D0", "#FBEFE6", "#F7C6D0", "#FFE0A8", "#F7C6D0"]
    for k, ch in enumerate(LET):
        t = (k + .5) / 7
        x = (1-t)**2*L + 2*(1-t)*t*CX + t*t*R
        y = (1-t)**2*TOP + 2*(1-t)*t*(TOP+sag*2) + t*t*TOP + 10
        for p in range(6):
            a = p * math.pi / 3
            o += f'<circle cx="{x+9.5*math.cos(a):.1f}" cy="{y+9.5*math.sin(a):.1f}" r="6" fill="{cols[k]}"/>'
        o += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8.5" fill="#FFFFFF"/>' + _t(x, y + 4.5, ch, 12.5, "#5A4A52", weight=700)
    return o

def macrame(d):
    o = f'<rect x="{CX-58}" y="{TOP}" width="116" height="5" rx="2.5" fill="#B08A5E"/>'
    o += f'<path d="M{CX-46} {TOP+5} L{CX+46} {TOP+5} L{CX+40} {TOP+46} L{CX} {TOP+58} L{CX-40} {TOP+46} Z" fill="#F4EBDD"/>'
    for k in range(10):
        x = CX - 44 + k * 9.8
        o += f'<path d="M{x:.1f} {TOP+5} l0 6 m-3 -3 l6 0" stroke="#E3D5BF" stroke-width="1.4"/>'
    o += _t(CX, TOP + 30, "GRUMANI", 14, "#C98E7E", "Poppins", 700)
    o += f'<path d="M{CX-30} {TOP+38} q30 10 60 0" fill="none" stroke="#E8B4A6" stroke-width="2"/>'
    for k in range(13):   # fringe
        x = CX - 38 + k * 6.3
        yb = TOP + 46 + (12 - abs(k - 6)) * 1.0
        o += f'<line x1="{x:.1f}" y1="{yb:.1f}" x2="{x+(k-6)*.3:.1f}" y2="{yb+18:.1f}" stroke="#EFE3CF" stroke-width="2" stroke-linecap="round"/>'
    o += f'<path d="M{CX-58} {TOP} L{CX} {TOP-16} L{CX+58} {TOP}" fill="none" stroke="#B9A68A" stroke-width="1"/>'
    return o

def ribbon(d):
    col, dark = "#F6A7BE", "#E287A3"
    o = f'<path d="M{CX-88} {TOP+22} l14 -4 l0 22 l-14 4 l6 -11 Z" fill="{dark}"/><path d="M{CX+88} {TOP+22} l-14 -4 l0 22 l14 4 l-6 -11 Z" fill="{dark}"/>'
    o += f'<path d="M{CX-76} {TOP+14} Q{CX} {TOP+34} {CX+76} {TOP+14} L{CX+76} {TOP+40} Q{CX} {TOP+60} {CX-76} {TOP+40} Z" fill="{col}"/>'
    o += f'<path d="M{CX-76} {TOP+17} Q{CX} {TOP+37} {CX+76} {TOP+17}" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.2"/>'
    o += f'<path id="{d}rb" d="M{CX-60} {TOP+33} Q{CX} {TOP+53} {CX+60} {TOP+33}" fill="none"/>'
    # letters placed along the curve by hand (rsvg ignores textPath)
    for k, ch in enumerate(LET):
        t = (k + .5) / 7
        x = (1-t)**2*(CX-60) + 2*(1-t)*t*CX + t*t*(CX+60)
        y = (1-t)**2*(TOP+33) + 2*(1-t)*t*(TOP+53) + t*t*(TOP+33)
        ang = math.degrees(math.atan2(2*(1-t)*20 + 2*t*(-20), 120))
        o += _t(x, y + 5.5, ch, 16, "#FFFFFF", "Fredoka", 700, extra=f'transform="rotate({ang:.1f} {x:.1f} {y:.1f})"')
    return o

def polaroids(d):
    L, R, sag = 118, 298, 10
    o = f'<path d="M{L} {TOP} Q{CX} {TOP+sag*2} {R} {TOP}" fill="none" stroke="#B9A68A" stroke-width="1.2"/>'
    cols = ["#F4B6C2", "#BFE3D0", "#FBD9B8", "#F4B6C2", "#F7E3A1", "#BFE3D0", "#FBD9B8"]
    for k, ch in enumerate(LET):
        t = (k + .5) / 7
        x = (1-t)**2*L + 2*(1-t)*t*CX + t*t*R
        y = (1-t)**2*TOP + 2*(1-t)*t*(TOP+sag*2) + t*t*TOP
        rot = (-6, 4, -3, 5, -4, 3, -5)[k]
        g = (f'<rect x="{x-11.5:.1f}" y="{y+3:.1f}" width="23" height="28" fill="#FFFFFF"/><rect x="{x-9.5:.1f}" y="{y+5:.1f}" width="19" height="18" fill="{cols[k]}"/>'
             + _t(x, y + 19.5, ch, 13, "#5A4A52", weight=700) + f'<rect x="{x-1.6:.1f}" y="{y-2:.1f}" width="3.2" height="7" rx="1" fill="#C9A46A"/>')
        o += f'<g transform="rotate({rot} {x:.1f} {y:.1f})">' + _shadow(f'<rect x="{x-11.5:.1f}" y="{y+3:.1f}" width="23" height="28" fill="#000"/>', d) + g + "</g>"
    return o

STYLES = [bunting, neon, fairy, letterboard, hoop, wooden, garland, macrame, ribbon, polaroids]

def mark(d, k, m=0.0):
    o = STYLES[k](d)
    if m > .05:
        o = f'<g opacity="{1-m*.35:.2f}">{o}</g>'
    return o
