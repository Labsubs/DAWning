import os
import re, json
CATS = [
 ('Experimentales', r'JET ROAR|MOTORCY|TYPHOON|EXPLOSION|CAVERN|SCRATCH|COMPUTER GAME|LASER|MIRACLE|MARS|FEEDBACK|WHRR|DUHRB|RREMO|DUU\b'),
 ('Percusión', r'DRUM|CONGA|TABLA|CLAPPER|TAMBOUR|COWBELL|PERCUSSION|AFRO'),
 ('Bajos', r'BASS|BLING'),
 ('Órganos', r'ORGAN|ACCORD|CHURCH|SAKRAL'),
 ('Teclas', r'PIANO|HONKY|CLAV|HARPSI'),
 ('Campanas', r'BELL|CARILLON|CELESTA|VIB|LYRA|XYLO|MARIMBA|MALLET|MUSIC BOX|METALLIC SOUND|PEARL'),
 ('Metales', r'BRASS|HORN|TRUMPET|SAX'),
 ('Cuerdas', r'STRING|SYMPHON|ORCHESTRA|VIOLIN|CELLO|ENS\.|ENSEMBLE'),
 ('Plucks', r'GUITAR|HARP\b|KOTO|SITAR|SHAMISEN|QANUN|PLUNK|LIGHT ATTACK|DOUBLE ATTACK|SYNTH HARP'),
 ('Leads', r'LEAD|FLUTE|WHISTLE|RECORDER|HARMONICA|SHAKUHACHI|REED|MEOW|WAH'),
 ('Pads', r'VOICE|CHORUS|SOFT ATTACK|FANTASY|MAGICAL|SOUTHERN|DUNGEON'),
 ('Texturas', r'SWEEP'),
]
def cat(n):
    u = n.upper()
    for c, r in CATS:
        if re.search(r, u): return c
    return ''
if __name__ == '__main__':
    T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tonos.json')))
    for t in T:
        c = cat(t[2])
        if not c: print('SIN', t[2])
    from collections import Counter; print(Counter(cat(t[2]) for t in T))
