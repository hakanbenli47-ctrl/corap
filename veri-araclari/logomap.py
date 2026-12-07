import os, sys, unicodedata, re, json
sys.path.insert(0, '/home/claude/build')
from clubs import LEAGUES, UCL_EXTRA
ROOT = '/tmp/logos/fl/logos'
FOLD = {'tr': 'Türkiye - Süper Lig', 'en': 'England - Premier League', 'es': 'Spain - LaLiga', 'it': 'Italy - Serie A',
        'de': 'Germany - Bundesliga', 'fr': 'France - Ligue 1', 'pt': 'Portugal - Liga Portugal', 'nl': 'Netherlands - Eredivisie'}
MANUAL = {
 'Başakşehir': 'Basaksehir FK', 'Beşiktaş': 'Besiktas JK', 'Amedspor': 'Amed SK', 'Gençlerbirliği': 'Genclerbirligi Ankara',
 'Kasımpaşa': 'Kasimpasa', 'Fenerbahçe': 'Fenerbahce', 'Çaykur Rizespor': 'Caykur Rizespor', 'Çorum FK': 'Corum FK',
 'Brighton': 'Brighton & Hove Albion', 'Athletic Club': 'Athletic Bilbao', 'Atlético Madrid': 'Atlético de Madrid',
 'Barcelona': 'FC Barcelona', 'Espanyol': 'RCD Espanyol Barcelona', 'Alavés': 'Deportivo Alavés', 'Osasuna': 'CA Osasuna',
 'Celta Vigo': 'Celta de Vigo', 'Real Betis': 'Real Betis Balompié', 'Deportivo La Coruña': 'Deportivo A Coruña',
 'Inter': 'Inter Milan', 'Milan': 'AC Milan', 'Roma': 'AS Roma', 'Lazio': 'SS Lazio', 'Napoli': 'SSC Napoli', 'Atalanta': 'Atalanta BC',
 'Fiorentina': 'ACF Fiorentina', 'Bologna': 'Bologna FC 1909', 'Torino': 'Torino FC', 'Como': 'Como 1907', 'Genoa': 'Genoa CFC',
 'Parma': 'Parma Calcio 1913', 'Udinese': 'Udinese Calcio', 'Cagliari': 'Cagliari Calcio', 'Monza': 'AC Monza', 'Lecce': 'US Lecce',
 'Venezia': 'Venezia FC', 'Sassuolo': 'US Sassuolo', 'Frosinone': 'Frosinone Calcio', 'Juventus': 'Juventus FC',
 'Bayern München': 'Bayern Munich', 'Bayer Leverkusen': 'Bayer 04 Leverkusen', "M'gladbach": 'Borussia Mönchengladbach',
 'Hoffenheim': 'TSG 1899 Hoffenheim', 'Werder Bremen': 'SV Werder Bremen', 'Union Berlin': '1.FC Union Berlin', 'Mainz 05': '1.FSV Mainz 05',
 '1. FC Köln': '1.FC Köln', 'Schalke 04': 'FC Schalke 04', 'SC Paderborn': 'SC Paderborn 07', 'SV Elversberg': 'SV 07 Elversberg',
 'Monaco': 'AS Monaco', 'Marsilya': 'Olympique Marseille', 'Lyon': 'Olympique Lyon', 'Lille': 'LOSC Lille', 'Nice': 'OGC Nice', 'Lens': 'RC Lens',
 'Rennes': 'Stade Rennais FC', 'Brest': 'Stade Brestois 29', 'Strasbourg': 'RC Strasbourg Alsace', 'Toulouse': 'FC Toulouse', 'Auxerre': 'AJ Auxerre',
 'Angers': 'Angers SCO', 'Le Havre': 'Le Havre AC', 'Lorient': 'FC Lorient', 'Troyes': 'ESTAC Troyes', 'Le Mans': 'Le Mans FC',
 'Benfica': 'SL Benfica', 'Porto': 'FC Porto', 'Braga': 'SC Braga', 'Vitória Guimarães': 'Vitória Guimarães SC', 'Famalicão': 'FC Famalicão',
 'Rio Ave': 'Rio Ave FC', 'Estoril': 'GD Estoril Praia', 'Gil Vicente': 'Gil Vicente FC', 'Casa Pia': 'Casa Pia AC', 'Arouca': 'FC Arouca',
 'Moreirense': 'Moreirense FC', 'Santa Clara': 'CD Santa Clara', 'Nacional': 'CD Nacional', 'Estrela Amadora': 'CF Estrela Amadora',
 'Alverca': 'FC Alverca', 'Marítimo': 'CS Marítimo', 'Académico de Viseu': 'Académico Viseu FC',
 'Ajax': 'Ajax Amsterdam', 'PSV': 'PSV Eindhoven', 'Feyenoord': 'Feyenoord Rotterdam', 'FC Twente': 'FC Twente Enschede',
 'Heerenveen': 'SC Heerenveen', 'NEC Nijmegen': 'NEC Nijmegen', 'Willem II': 'Willem II Tilburg', 'Excelsior': 'Excelsior Rotterdam',
 'SC Cambuur': 'SC Cambuur Leeuwarden', 'Telstar': 'SC Telstar',
 'Arsenal': 'Arsenal FC', 'Bournemouth': 'AFC Bournemouth', 'Brentford': 'Brentford FC', 'Chelsea': 'Chelsea FC', 'Everton': 'Everton FC',
 'Fulham': 'Fulham FC', 'Liverpool': 'Liverpool FC', 'Sunderland': 'Sunderland AFC',
 'Getafe': 'Getafe CF', 'Levante': 'Levante UD', 'Elche': 'Elche CF', 'Málaga': 'Málaga CF', 'Sevilla': 'Sevilla FC', 'Valencia': 'Valencia CF', 'Villarreal': 'Villarreal CF',
 'Paris Saint-Germain': 'Paris Saint-Germain', 'Paris FC': 'Paris FC',
}
EXTRA = {'Club Brugge': 'Belgium - Jupiler Pro League/Club Brugge KV', 'Shakhtar Donetsk': 'Ukraine - Premier Liga/Shakhtar Donetsk',
         'Slavia Prag': 'Czech Republic - Chance Liga/SK Slavia Prague', 'AEK Atina': 'Greece - Super League 1/AEK Athens',
         'LASK': 'Austria - Bundesliga/LASK', 'Bodø/Glimt': 'Norway - Eliteserien/FK BodøGlimt', 'Viking': 'Norway - Eliteserien/Viking FK'}
def slug(s):
    s = unicodedata.normalize('NFKD', s.replace('ı', 'i').replace('ø', 'o')); s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def find():
    out = {}
    for lk, L in LEAGUES.items():
        files = {f[:-4]: f for f in os.listdir(os.path.join(ROOT, FOLD[lk]))}
        for s in L['clubs']:
            disp = s[1]
            key = MANUAL.get(disp, disp)
            if key not in files:
                print('MISSING', lk, disp, '->', key); continue
            out[disp] = os.path.join(ROOT, FOLD[lk], files[key])
    for s in UCL_EXTRA:
        if s[1] in EXTRA:
            out[s[1]] = os.path.join(ROOT, EXTRA[s[1]] + '.png')
    return out
if __name__ == '__main__':
    m = find(); print(len(m))
    for k, v in m.items():
        assert os.path.exists(v), v
