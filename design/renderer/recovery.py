"""Days 0-10: rock bottom back to normal, one visible step per full-care day.
Weight starts exaggerated (fitness 1.5 = about +105 kg) so every day visibly loses ~10 kg;
skin tone, flies and weight all move every single day."""
LABELS = ["Rock bottom", "Smell fading, 3 flies fewer", "Fitter, standing straighter", "Acne half gone",
          "Hair growing back on top", "Double chin gone", "Teeth whiter", "The 2 missing teeth are back",
          "Hair short and dark again", "Eyes straight, skin healthy", "Normal"]
HYG = [1, .97, .93, .9, .8, .7, .6, .5, .35, .2, 0]
FLIES = [10, 7, 5, 3, 2, 1, 0, 0, 0, 0, 0]
ACNE = [1, .8, .7, .5, .45, .35, .3, .25, .2, .1, 0]
SMELL = [6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0]          # smell lines fade one a day (decided 15 Dec)
# days 7 to 9 (parts engine): the marks keep counting down from day 6, never come back (decided 15 Dec)
PARTS = {7: dict(flies=0, smell=0, grime=False, acne=3, stubble=18), 8: dict(flies=0, smell=0, grime=False, acne=2, stubble=12),
         9: dict(flies=0, smell=0, grime=False, acne=1, stubble=6)}
KG = [round(1.5 * 70 * (1 - d / 10)) for d in range(11)]          # extra kg shown on cards
DAYS = []
for d in range(11):
    fx = {"smell": SMELL[d]} if d == 0 else {"smell": SMELL[d], "flies": FLIES[d], "acne": ACNE[d], "washed": d >= 1}
    if 4 <= d <= 6:
        fx["teeth_missing"] = True
    if d == 6:
        fx["yellow"] = .25
    if d >= 7:
        fx["yellow"] = max(0, .15 - (d - 7) * .05)
    needs = (1 - d / 10, HYG[d], 1 - d / 10, 1.5 * (1 - d / 10))
    DAYS.append((d, LABELS[d], needs, fx))
