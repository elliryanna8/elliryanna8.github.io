#!/usr/bin/env python3
"""Builds sources/data/rules.json: short rules-glossary entries for the clickable term tooltips.
Text comes from the same place as the other bundled data: 5e-bits/5e-database (SRD 5.1 and 5.2, CC BY 4.0).
Run from the repo root: python3 tools/build-rules.py  (needs network once; the app itself stays offline)."""
import json, re, urllib.request

BASE = 'https://raw.githubusercontent.com/5e-bits/5e-database/main/src/{v}/en/5e-SRD-{f}.json'
def get(v, f):
    with urllib.request.urlopen(BASE.format(v=v, f=f)) as r: return json.load(r)

# rows: k key, n title, a aliases (any case), c case-sensitive aliases, x regex the text right after must not match, y regex the whole text must match, t text, v edition
# key, title, aliases (any case), case-sensitive aliases, [(section, heading or None for the intro)]
TERMS = [
 ('advantage', 'Advantage and disadvantage', ['advantage', 'disadvantage'], [], [('Advantage and Disadvantage', None)]),
 ('proficiency', 'Proficiency bonus', ['proficiency bonus'], [], [('Proficiency Bonus', None)]),
 ('saving-throw', 'Saving throws', ['saving throw', 'saving throws'], [], [('Saving Throws', None)]),
 ('ability-check', 'Ability checks', ['ability check', 'ability checks'], [], [('Ability Checks', None)]),
 ('passive', 'Passive checks', ['passive check', 'passive checks', 'passive perception', 'passive wisdom (perception)'], [], [('Ability Checks', 'Passive Checks')]),
 ('surprise', 'Surprise', ['surprised'], [], [('The Order of Combat', 'Surprise')]),
 ('initiative', 'Initiative', ['initiative'], [], [('The Order of Combat', 'Initiative')]),
 ('bonus-action', 'Bonus actions', ['bonus action', 'bonus actions'], [], [('The Order of Combat', 'Bonus Actions')]),
 ('reaction', 'Reactions', ['reaction', 'reactions'], [], [('The Order of Combat', 'Reactions')]),
 ('difficult-terrain', 'Difficult terrain', ['difficult terrain'], [], [('Movement and Position', 'Difficult Terrain')]),
 ('attack-action', 'Attack action', ['attack action'], [], [('Actions in Combat', 'Attack')]),
 ('dash', 'Dash action', ['dash action'], [], [('Actions in Combat', 'Dash')]),
 ('disengage', 'Disengage action', ['disengage action'], [], [('Actions in Combat', 'Disengage')]),
 ('dodge', 'Dodge action', ['dodge action'], [], [('Actions in Combat', 'Dodge')]),
 ('help', 'Help action', ['help action'], [], [('Actions in Combat', 'Help')]),
 ('hide', 'Hide action', ['hide action'], [], [('Actions in Combat', 'Hide')]),
 ('ready', 'Ready action', ['ready action'], [], [('Actions in Combat', 'Ready')]),
 ('search', 'Search action', ['search action'], [], [('Actions in Combat', 'Search')]),
 ('use-object', 'Use an Object action', ['use an object action', 'utilize action'], [], [('Actions in Combat', 'Use an Object')]),
 ('attack-roll', 'Attack rolls', ['attack roll', 'attack rolls'], [], [('Making an Attack', 'Attack Rolls'), ('Making an Attack', 'Rolling 1 or 20')]),
 ('critical-hit', 'Critical hits', ['critical hit', 'critical hits', 'critical'], [], [('Damage and Healing', 'Critical Hits')]),
 ('ranged-attack', 'Ranged attacks', ['ranged attack', 'ranged attacks', 'ranged weapon attack', 'ranged weapon attacks'], [], [('Making an Attack', 'Ranged Attacks'), ('Making an Attack', 'Range'), ('Making an Attack', 'Ranged Attacks in Close Combat')]),
 ('melee-attack', 'Melee attacks', ['melee attack', 'melee attacks', 'melee weapon attack', 'melee weapon attacks'], [], [('Making an Attack', 'Melee Attacks')]),
 ('opportunity-attack', 'Opportunity attacks', ['opportunity attack', 'opportunity attacks'], [], [('Making an Attack', 'Opportunity Attacks')]),
 ('two-weapon', 'Two-weapon fighting', ['two-weapon fighting'], [], [('Making an Attack', 'Two-Weapon Fighting')]),
 ('grapple', 'Grappling', ['grapple', 'grapples', 'grappling'], [], [('Making an Attack', 'Grappling')]),
 ('shove', 'Shoving a creature', ['shove', 'shoves'], [], [('Making an Attack', 'Shoving a Creature')]),
 ('cover', 'Cover', ['cover', 'half cover', 'three-quarters cover', 'total cover'], [], [('Cover', None)]),
 ('resistance', 'Damage resistance and vulnerability', ['resistance', 'vulnerability', 'resistant', 'vulnerable'], [], [('Damage and Healing', 'Damage Resistance and Vulnerability')]),
 ('temp-hp', 'Temporary hit points', ['temporary hit points', 'temp hp'], [], [('Damage and Healing', 'Temporary Hit Points')]),
 ('death-save', 'Death saving throws', ['death saving throw', 'death saving throws', 'death save', 'death saves'], [], [('Damage and Healing', 'Death Saving Throws')]),
 ('stabilize', 'Stabilizing a creature', ['stabilize', 'stabilized', 'stabilizes'], [], [('Damage and Healing', 'Stabilizing a Creature')]),
 ('short-rest', 'Short rest', ['short rest', 'short rests'], [], [('Resting', 'Short Rest')]),
 ('long-rest', 'Long rest', ['long rest', 'long rests'], [], [('Resting', 'Long Rest')]),
 ('darkvision', 'Darkvision', ['darkvision'], [], [('The Environment', 'Darkvision')]),
 ('blindsight', 'Blindsight', ['blindsight'], [], [('The Environment', 'Blindsight')]),
 ('truesight', 'Truesight', ['truesight'], [], [('The Environment', 'Truesight')]),
 ('jumping', 'Jumping', ['long jump', 'high jump'], [], [('Movement', 'Jumping')]),
 ('climb-swim', 'Climbing, swimming and crawling', ['climbing speed', 'swimming speed', 'climb speed', 'swim speed'], [], [('Movement', 'Climbing, Swimming, and Crawling')]),
 ('flying', 'Flying movement', ['flying speed', 'fly speed'], [], [('Movement and Position', 'Flying Movement')]),
 ('concentration', 'Concentration', ['concentration'], [], [('Casting a Spell', 'Concentration')]),
 ('ritual', 'Rituals', ['ritual', 'rituals'], [], [('What Is a Spell?', 'Rituals')]),
 ('cantrip', 'Cantrips', ['cantrip', 'cantrips'], [], [('What Is a Spell?', 'Cantrips')]),
 ('spell-slot', 'Spell slots', ['spell slot', 'spell slots'], [], [('What Is a Spell?', 'Spell Slots'), ('What Is a Spell?', 'Casting a Spell at a Higher Level')]),
 ('verbal', 'Verbal components', ['verbal component', 'verbal components'], [], [('Casting a Spell', 'Verbal (V)')]),
 ('somatic', 'Somatic components', ['somatic component', 'somatic components'], [], [('Casting a Spell', 'Somatic (S)')]),
 ('material', 'Material components', ['material component', 'material components', 'spellcasting focus'], [], [('Casting a Spell', 'Material (M)')]),
 ('spell-attack', 'Spell attack rolls', ['spell attack', 'spell attacks', 'spell attack roll', 'spell attack rolls'], [], [('Casting a Spell', 'Spell Attack Rolls')]),
 ('spell-save', 'Spell saving throws', ['spell save dc', 'spell save'], [], [('Casting a Spell', 'Spell Saving Throws')]),
 ('cone', 'Cone', ['cone'], [], [('Casting a Spell', 'Cone')]),
 ('cube', 'Cube', ['cube'], [], [('Casting a Spell', 'Cube')]),
 ('cylinder', 'Cylinder', ['cylinder'], [], [('Casting a Spell', 'Cylinder')]),
 ('line', 'Line', [], ['Line'], [('Casting a Spell', 'Line')]),
 ('sphere', 'Sphere', ['sphere'], [], [('Casting a Spell', 'Sphere')]),
 ('attunement', 'Attunement', ['attunement', 'attune', 'attuned'], [], [('Attunement', None)]),
]
CS_PROPS = {'heavy', 'light', 'loading', 'reach', 'thrown'}
SKIP_PROPS = {'special', 'monk', 'range'}  # ordinary words that would link all over
NEEDS = r'\b(?:weapons?|propert(?:y|ies)|finesse|thrown|versatile|two-handed|ammunition|loading)\b'  # Light/Heavy only link in text about weapons
NOT_BEFORE = {'heavy': r'^\s+(?:armou?r|crossbow)', 'light': r'^\s+(?:armou?r|crossbow)'}  # Light armor isn't the Light property

def sections(rs):
    """{(section, heading): text} with heading None = the text before the first subheading."""
    out = {}
    for s in rs:
        cur, buf = None, []
        for ln in s['desc'].split('\n'):
            m = re.match(r'^(#+)\s+(.*)', ln)
            if m:
                if cur is None and len(m.group(1)) <= 2 and not ''.join(buf).strip(): continue
                out.setdefault((s['name'], cur), '\n'.join(buf).strip())
                cur, buf = m.group(2).strip(), []
            else: buf.append(ln)
        out.setdefault((s['name'], cur), '\n'.join(buf).strip())
    return out

def clean(t):
    lines = []
    for ln in t.split('\n'):
        ln = ln.rstrip()
        if re.match(r'^\|?\s*:?-{2,}', ln): continue
        if ln.startswith('|'): ln = ' · '.join(c.strip() for c in ln.strip('|').split('|'))
        ln = re.sub(r'\*\*\*(.+?)\*\*\*', r'**\1**', ln)
        ln = re.sub(r'(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)', r'\1', ln)
        lines.append(ln)
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(lines)).strip()

def main():
    sec = sections(get(2014, 'Rule-Sections'))
    out = []
    for k, n, a, c, parts in TERMS:
        txt = '\n\n'.join(clean(sec[p]) for p in parts if sec.get(p))
        assert txt, (k, parts)
        e = {'k': k, 'n': n, 'a': a, 't': txt, 'v': 2014}
        if c: e['c'] = c
        out.append(e)
    for v in (2014, 2024):
        for p in get(v, 'Weapon-Properties'):
            d = p.get('desc') or p.get('description') or ''
            d = '\n\n'.join(d) if isinstance(d, list) else d
            if not d: continue
            nm, lo = p['name'], p['name'].lower()
            e = {'k': 'wp-' + p['index'], 'n': nm + ' (weapon property)', 'a': [] if lo in CS_PROPS else [lo], 't': clean(d), 'v': v}
            if lo in SKIP_PROPS: continue
            if lo in CS_PROPS: e['c'] = [nm]
            if lo in NOT_BEFORE: e['x'], e['y'] = NOT_BEFORE[lo], NEEDS
            out.append(e)
    for p in get(2014, 'Damage-Types'):
        d = p.get('desc') or p.get('description') or ''
        d = ' '.join(d) if isinstance(d, list) else d
        out.append({'k': 'dt-' + p['index'], 'n': p['name'] + ' damage', 'a': [p['name'].lower() + ' damage'], 't': clean(d), 'v': 2014})
    for p in get(2014, 'Magic-Schools'):
        d = p.get('desc') or p.get('description') or ''
        d = ' '.join(d) if isinstance(d, list) else d
        lo = p['name'].lower()
        e = {'k': 'school-' + p['index'], 'n': p['name'] + ' (school of magic)', 'a': [] if lo == 'illusion' else [lo], 't': clean(d), 'v': 2014}
        if lo == 'illusion': e['c'] = ['Illusion']
        out.append(e)
    with open('sources/data/rules.json', 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in out) + '\n]\n')
    print(len(out), 'entries')

if __name__ == '__main__': main()
