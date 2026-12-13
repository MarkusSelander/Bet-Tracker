"""Local sport detection for CSV imports when TheSportsDB has no match."""

# First match wins. League names take priority over teams with ambiguous names.
_SPORT_TERMS = (
    ("Basketball", ('nba', 'euroleague', 'ncaa basketball', 'march madness')),
    ("American Football", ('nfl', 'ncaa football', 'college football', 'super bowl')),
    ("Ice Hockey", ('nhl', 'khl', 'shl', 'liiga', 'del', 'stanley cup')),
    ("Baseball", ('mlb', 'world series', 'baseball')),
    ("Tennis", (
        'atp', 'wta', 'grand slam', 'wimbledon', 'roland garros', 'french open', 'us open',
        'australian open', 'davis cup', 'masters 1000', 'atp 500',
    )),
    ("Esports", (
        'lol', 'league of legends', 'dota', 'dota 2', 'csgo', 'cs:go', 'cs2', 'cs:2', 'valorant',
        'overwatch', 'ow', 'apex legends', 'call of duty', 'cod', 'rocket league', 'rl', 'fortnite',
        'worlds', 'the international', 'ti', 'iem', 'esl', 'blast', 'pgl major', 'vct',
    )),
    ("Handball", ('ehf', 'champions league handball', 'handball bundesliga', 'handball')),
    ("Volleyball", ('volleyball', 'cev champions league', 'superliga', 'serie a1 volleyball')),
    # Team and player names, then the broader football terms.
    ("Basketball", (
        'celtics', 'nets', '76ers', 'sixers', 'knicks', 'raptors', 'bulls', 'cavaliers', 'cavs',
        'pistons', 'pacers', 'bucks', 'hawks', 'heat', 'hornets', 'magic', 'wizards', 'nuggets',
        'timberwolves', 'thunder', 'trail blazers', 'blazers', 'jazz', 'warriors', 'clippers',
        'lakers', 'suns', 'kings', 'mavericks', 'mavs', 'rockets', 'grizzlies', 'pelicans', 'spurs',
        'real madrid', 'barcelona', 'barca', 'olympiacos', 'panathinaikos', 'fenerbahce', 'fener',
        'cska moscow', 'cska', 'zalgiris', 'kaunas', 'maccabi', 'tel aviv', 'efes', 'anadolu efes',
        'bayern munich', 'olimpia milano', 'armani', 'virtus bologna', 'virtus', 'asvel', 'monaco',
        'baskonia', 'vitoria', 'partizan', 'red star', 'crvena zvezda',
    )),
    ("American Football", (
        'patriots', 'bills', 'dolphins', 'jets', 'ravens', 'bengals', 'browns', 'steelers',
        'texans', 'colts', 'jaguars', 'jags', 'titans', 'broncos', 'chiefs', 'raiders', 'chargers',
        'cowboys', 'giants', 'eagles', 'commanders', 'washington', 'bears', 'lions', 'packers',
        'vikings', 'falcons', 'panthers', 'saints', 'buccaneers', 'bucs', 'cardinals', 'rams',
        '49ers', 'niners', 'seahawks',
    )),
    ("Ice Hockey", (
        'bruins', 'sabres', 'red wings', 'panthers', 'canadiens', 'habs', 'senators', 'lightning',
        'maple leafs', 'leafs', 'hurricanes', 'canes', 'blue jackets', 'devils', 'islanders',
        'rangers', 'flyers', 'penguins', 'pens', 'capitals', 'caps', 'blackhawks', 'hawks',
        'avalanche', 'avs', 'stars', 'wild', 'predators', 'preds', 'blues', 'jets', 'ducks',
        'flames', 'oilers', 'kings', 'sharks', 'kraken', 'canucks', 'golden knights', 'knights',
        'coyotes', 'yotes', 'jokerit', 'ska', 'cska', 'dynamo', 'spartak', 'lokomotiv', 'metallurg',
        'avangard', 'frölunda', 'hv71', 'djurgarden', 'lulea', 'vaxjo', 'zurich', 'zsc', 'bern',
        'davos',
    )),
    ("Baseball", (
        'red sox', 'yankees', 'yanks', 'blue jays', 'jays', 'orioles', 'rays', 'white sox',
        'indians', 'guardians', 'tigers', 'royals', 'twins', 'astros', 'angels', 'athletics', "a's",
        'mariners', 'rangers', 'braves', 'marlins', 'mets', 'phillies', 'nationals', 'nats', 'cubs',
        'reds', 'brewers', 'pirates', 'cardinals', 'cards', 'diamondbacks', 'd-backs', 'rockies',
        'dodgers', 'padres', 'giants',
    )),
    ("Esports", (
        'navi', "na'vi", 'natus vincere', 'faze clan', 'faze', 'g2 esports', 'g2', 'vitality',
        'team vitality', 'astralis', 'heroic', 'cloud9', 'c9', 'team liquid', 'liquid', 'fnatic',
        'mouz', 'mousesports', 'big clan', 't1', 'skt', 'gen.g', 'geng', 'damwon', 'drx',
        'jd gaming', 'jdg', 'edg', 'edward gaming', 'rng', 'royal never give up', 'tes',
        'top esports', 'fpx', 'funplus phoenix', 'we', 'team we', 'ig', 'invictus gaming',
        'og esports', 'og', 'team secret', 'evil geniuses', 'eg', 'psg.lgd', 'team spirit',
        'tundra esports', 'tundra', 'sentinels', 'optic gaming', 'loud', 'paper rex', 'prx',
        '100 thieves', '100t', 'tsm', 'team solomid', 'nrg', 'complexity',
    )),
    ("Handball", (
        'kiel', 'thw kiel', 'barcelona', 'barca', 'fc barcelona', 'montpellier', 'veszprem',
        'telekom veszprem', 'vardar', 'flensburg', 'sg flensburg', 'psg handball', 'paris',
        'aalborg', 'aalborg handbold', 'kielce', 'vive kielce', 'meshkov brest', 'meshkov', 'celje',
        'pick szeged', 'szeged', 'magdeburg', 'sc magdeburg', 'nantes', 'lemgo', 'gummersbach',
        'porto',
    )),
    ("Volleyball", (
        'perugia', 'sir perugia', 'trentino', 'itas trentino', 'modena', 'lube civitanova', 'lube',
        'cucine lube', 'zenit kazan', 'zenit', 'zaksa', 'fenerbahce', 'halkbank',
        'berlin recycling', 'berlin', 'monza', 'piacenza', 'milano',
    )),
    ("Tennis", (
        'djokovic', 'nadal', 'federer', 'alcaraz', 'medvedev', 'tsitsipas', 'zverev', 'rublev',
        'sinner', 'ruud', 'auger-aliassime', 'fritz', 'swiatek', 'sabalenka', 'gauff', 'rybakina',
        'jabeur', 'pegula', 'kvitova', 'osaka', 'halep', 'muguruza', 'raducanu', 'kerber',
    )),
    ("Football", (
        'arsenal', 'chelsea', 'liverpool', 'manchester united', 'man united', 'man utd',
        'manchester city', 'man city', 'tottenham', 'spurs', 'everton', 'leicester', 'west ham',
        'wolves', 'wolverhampton', 'newcastle', 'aston villa', 'brighton', 'crystal palace',
        'southampton', 'leeds', 'norwich', 'watford', 'burnley', 'fulham', 'brentford',
        'bournemouth', 'nottingham forest', 'real madrid', 'barcelona', 'atletico madrid',
        'atletico', 'sevilla', 'valencia', 'villarreal', 'real sociedad', 'athletic bilbao',
        'athletic club', 'real betis', 'betis', 'celta vigo', 'espanyol', 'getafe', 'osasuna',
        'bayern munich', 'bayern', 'borussia dortmund', 'dortmund', 'bvb', 'rb leipzig', 'leipzig',
        'bayer leverkusen', 'leverkusen', 'borussia monchengladbach', 'gladbach', 'wolfsburg',
        'frankfurt', 'eintracht', 'union berlin', 'freiburg', 'hoffenheim', 'cologne', 'mainz',
        'augsburg', 'hertha', 'juventus', 'juve', 'inter milan', 'inter', 'ac milan', 'milan',
        'napoli', 'roma', 'lazio', 'atalanta', 'fiorentina', 'torino', 'sassuolo', 'hellas verona',
        'sampdoria', 'genoa', 'bologna', 'udinese', 'cagliari', 'empoli', 'psg',
        'paris saint-germain', 'marseille', 'lyon', 'monaco', 'lille', 'nice', 'rennes',
        'montpellier', 'nantes', 'strasbourg', 'lens', 'benfica', 'porto', 'sporting',
        'sporting cp', 'braga', 'ajax', 'psv', 'psv eindhoven', 'feyenoord', 'az alkmaar', 'celtic',
        'rangers', 'galatasaray', 'besiktas', 'anderlecht', 'fc ', ' fc', 'united ', 'city ',
        'champions league', 'ucl', 'europa league', 'premier league', 'la liga', 'bundesliga',
        'serie a', 'ligue 1', 'championship', 'eredivisie', 'primeira liga', 'copa del rey',
        'fa cup',
    )),
)


def detect_sport_from_game(game_name: str) -> str:
    game = (game_name or "").lower()
    for sport, terms in _SPORT_TERMS:
        if any(term in game for term in terms):
            return sport

    # Short, unrecognized player matchups have historically been classed as tennis.
    if any(separator in game for separator in (" v ", " vs ", " - ")) and 3 <= len(game.split()) <= 8:
        return "Tennis"
    return "Other"
