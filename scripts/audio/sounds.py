# WHAT SOUNDS THE SAME IN DANISH (used by ear-check.py and short-clips.py).
# Compare rule (ours, stated once): capitals and punctuation do not count; a number in digits is the number in words; a letter is its name (S = æs);
# where the border between two written words lies is not heard (otte hundrede = ottehundrede). Pairs with the same sound are listed in SAME.
# What CAN be heard counts: hun / hund, man / mand, en / et, stor / stort, halv ni / ni. There is no "nearly right".
import re
import unicodedata

LANG = "da"
LEAD = "Lyt og gentag."
# The names help with a sentence; one word alone gets LEAD instead (names do harm there: measured in the French course).
NAMES = "Dansk, i København. Mette Larsen, Ayesha Rana, Bilal, Omar Haddad, Lina, Maya, Søren, Peter, Anne Holm, Nørrebro, Helsingør, Gujranwala, Lahore, Irbid, Pakistan, Jordan, Borgerservice, sprogcentret, rejsekort, CPR-nummer."
ONES = "nul en to tre fire fem seks syv otte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten".split()
TENS = "_ _ tyve tredive fyrre halvtreds tres halvfjerds firs halvfems".split()
ORDINALS = "_ første anden tredje fjerde femte sjette syvende ottende niende tiende ellevte tolvte trettende fjortende femtende sekstende syttende attende nittende tyvende".split() + [f"{o}ogtyvende" for o in "en to tre fire fem seks syv otte ni".split()] + ["tredivte", "enogtredivte"]
W = "a-zæøåéèäöü"
LETTERS = dict(zip("abcdefghijklmnopqrstuvwxyzæøå", "a be ce de e æf ge hå i jåd kå æl æm æn o pe ku ær æs te u ve dobbeltve æks y sæt æ ø å".split()))
LETTERS_ALSO = {"ah": "a", "bé": "be", "sé": "ce", "se": "ce", "dé": "de", "eh": "e", "é": "e", "ef": "æf", "eff": "æf", "æff": "æf", "gé": "ge", "ho": "hå", "jod": "jåd", "ko": "kå", "el": "æl", "ell": "æl", "em": "æm", "emm": "æm", "en": "æn", "enn": "æn", "oh": "o", "pé": "pe", "q": "ku", "er": "ær", "err": "ær", "es": "æs", "ess": "æs", "té": "te", "uh": "u", "vé": "ve", "eks": "æks", "ex": "æks", "set": "sæt", "zet": "sæt", "zæt": "sæt", "sæd": "sæt", "öh": "ø", "øh": "ø", "åh": "å", "æh": "æ"}
NAME_OF = {v: k for k, v in LETTERS.items()}
SAME = [  # in standard Danish -re and -rer are one sound: køre = kører
        "køre kører", "studere studerer", "høre hører", "lære lærer", "invitere inviterer", "gøre gører_",
        "hver vær", "hvid vid", "hvide vide", "hvis vis", "hvor vor", "hjul jul", "hjem jem", "værsgo værsgod_ værs'go versgo værsko_", "vejr vejer_",
        # other ways to write what is really said: sch = sk, a silent h, seksten [sejsden], sytten [søden], bryllup [brøllup]; a last -ar is [a]
        "skema schema", "skemaet schemaet", "programmør programør", "hjørne jørne", "hjørnet jørnet", "bryllup brøllup", "seksten sejsten seisten", "sytten søtten søten",
        "app ap æp appe_", "appen æppen", "cricket kricket krikket criquet kriket cricked", "moské moske", "moskéen moskeen", "juice djus jus jos_", "weekend week-end wiikend", "tjekke checke tjække", "tjekker checker", "tjek check", "kroner kr", "klokken kl", "nummer nr", "ok okay", "tager tar", "ligeud lige_ud", "toilet toalet", "menu meny", "vicevært vicevært", "fyrre førre_", "engelsk engelsk", "email e-mail",
        # names: only another way to write the same sound
        "ayesha aisha aysha ayisha aishe aiisha aisja ajesha ayscha aysja ajsha ayesja aiesha ajsja", "bilal bilahl billal bilall belal", "omar omer_ omahr oma", "haddad hadad hadda_ haddat hadat haddath", "gujranwala gujranvala gujranwalla gudjranwala gudranvala gudjranvala gutranvala gujaranwala", "lahore lahor laore lahår", "irbid irbit erbid irbed", "maya maja maia majja", "lina lena_ liina", "mette mætte", "urdu urdo ordu urdu", "nørrebro nørre-bro nørrebros_", "peter peder_", "anne ane anna_", "holm hólm", "larsen larssen", "søren sørn", "rana ranna", "halal hallal halalt_", "cpr c-p-r"]


def number(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        t, u = divmod(n, 10)
        return TENS[t] if u == 0 else ONES[u] + "og" + TENS[t]
    if n < 1000:
        h, r = divmod(n, 100)
        return ("" if h == 1 else ONES[h] + " ") + "hundrede" + ("" if r == 0 else " og " + number(r))
    if n < 10000:
        k, r = divmod(n, 1000)
        return ("" if k == 1 else ONES[k] + " ") + "tusind" + ("" if r == 0 else (" og " if r < 100 else " ") + number(r))
    return " ".join(ONES[int(d)] for d in str(n))


CLASS = {}
for group in SAME:
    g = [w.replace("-", "").replace("'", "") for w in group.split() if not w.endswith("_")]
    for w in g:
        CLASS[w] = g[0]


def words(s, digits="number", letters=False, et=False):
    """what is heard, as a list of sounds-alike classes"""
    s = unicodedata.normalize("NFC", s).replace("’", "'").replace("\u00a0", " ")
    if letters:  # A, Y, E → the listener writes AYE
        s = re.sub(r"\b[A-ZÆØÅ]{2,}\b", lambda m: " ".join(m[0]), s)
        s = re.sub(r"\b(?:dobbelt|double)[ -]?(?:ve|v)\b", "dobbeltve", s.lower())
    s = s.lower().replace("'", "")
    s = re.sub(rf"\b([12]?\d|3[01]|\d)\.(?= ?(?:januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december|sal|klasse|er\b|kommer))", lambda m: ORDINALS[int(m[1])], s)
    s = re.sub(r"\bden ([12]?\d|3[01])\.(?=\s*$)", lambda m: "den " + ORDINALS[int(m[1])] if int(m[1]) else m[0], s)
    # a time in digits is read as it stands: 8.30 = otte tredive. "halv ni", "kvart over" must be heard as words
    s = re.sub(r"\b(\d{1,2})[:.](\d\d)\b(?! ?kr)", lambda m: number(int(m[1])) + ("" if m[2] == "00" else " " + number(int(m[2]))), s)
    s = re.sub(r"(\d+)(?:,00|,-|,–)? ?kr\b\.?", r"\1 kroner", s)
    s = re.sub(r"(\d+) ?kg\b\.?", r"\1 kilo", re.sub(r"(\d+) ?%", r"\1 procent", s))
    s = re.sub(r"(?<=\d)[ .](?=\d{3}\b)", "", s)
    s = re.sub(r"\d+", (lambda m: " " + " ".join(ONES[int(d)] for d in m[0]) + " ") if digits == "digits" else (lambda m: " " + number(int(m[0])) + " "), s)
    if et:  # 1 kilo = et kilo, 100 = et hundrede
        s = re.sub(r"\ben\b", "et", re.sub(r"(?<!\w )\bhundrede\b", "et hundrede", s))
    s = re.sub(rf"(?<=[{W}])-(?=[{W}])", "" if not letters else " ", s)
    out = []
    for w in re.findall(rf"[{W}]+", s):
        if letters:
            w = LETTERS.get(w, w)
            w = LETTERS_ALSO.get(w, w)
        out.append(CLASS.get(w, w))
    return out


def spelled(s):
    """a row of three letters or letter names: "Y, I, U", "o, æm, a, ær" """
    t = re.split(r"[,.:?!–— -]+", s.strip(" .?!"))
    one = [x in NAME_OF or (len(x) == 1 and x.isalpha() and x.isupper()) for x in t]
    return any(all(one[i:i + 3]) for i in range(len(one) - 2))


def same(want, heard, voice=""):
    a = words(want)
    has_digit = re.search(r"\d", heard)
    for b in [words(heard)] + ([words(heard, "digits"), words(heard, et=True)] if has_digit else []):
        # where the border between two words is written is not heard: otte hundrede = ottehundrede
        if a == b or "".join(a) == "".join(b):
            return True
    # the listener sometimes writes a short sentence twice; the clip's length is measured, so a clip that really says it twice fails there
    if any(len(b) == k * len(a) and b == a * k for b in (words(heard), words(heard, "digits")) for k in (2, 3)):
        return True
    row = spelled(want)
    if (row or len(want.strip(" .!?")) == 1) and words(want, letters=True) == words(heard, letters=True):
        return True
    # letters said one by one may be written as one word: a, y, e, æs, hå, a → AYESHA. The names around the row are compared by their class first
    if row:
        raw = lambda s: "".join(NAME_OF.get(w, w) for w in words(s, letters=True))
        return raw(want) == raw(heard)
    return False


RULES = [  # want, heard, is it the same sound?
    ("Jeg hedder Ayesha.", "jeg hedder Aisha", True), ("Klokken er halv ni.", "Klokken er halv 9.", True), ("Klokken er halv ni.", "Klokken er 8.30.", False), ("Klokken er halv ni.", "Klokken er ni.", False), ("otteogtyve", "28", True), ("enogtyve", "21", True), ("halvtreds", "50", True), ("tres", "60", True), ("halvfjerds", "70", True), ("firs", "80", True), ("halvfems", "90", True), ("tres", "50", False), ("halvtreds", "tres", False), ("halvfems", "halvfjerds", False),
    ("Den koster otte hundrede kroner.", "Den koster 800 kr.", True), ("Den koster otte hundrede kroner.", "Den koster 800 kroner", True), ("et hundrede", "100", True), ("hundrede", "100", True), ("Et kilo tomater, tak.", "1 kilo tomater, tak.", True), ("Torsdag den attende marts har jeg fødselsdag.", "Torsdag den 18. marts har jeg fødselsdag.", True), ("Torsdag den attende marts har jeg fødselsdag.", "Torsdag den 8. marts har jeg fødselsdag.", False), ("Vi bor på tredje sal.", "Vi bor på 3. sal.", True), ("Lørdag den tyvende er der fest.", "Lørdag den 20. er der fest.", True),
    ("Ayesha: a, y, e, æs, hå, a.", "Ayesha, A, Y, E, S, H, A.", True), ("Ayesha: a, y, e, æs, hå, a.", "Aisha A-Y-E-S-H-A", True), ("Ayesha: a, y, e, æs, hå, a.", "Ayesha, AYESHA.", True), ("Ayesha: a, y, e, æs, hå, a.", "Ayesha, A, Y, E, S, H.", False), ("Omar: o, æm, a, ær.", "Omar, O-M-A-R.", True), ("Omar: o, æm, a, ær.", "Omar, O-N-A-R.", False), ("Y, I, U, O.", "Y, I, U, O.", True), ("Y, I, U, O.", "Y, E, U, O.", False), ("B, P, D, T, G, K.", "BPDTGK", True), ("C, Q, S, X, Z.", "C, Q, S, X, Z", True), ("C, Q, S, X, Z.", "C, Q, S, X", False),
    ("Jeg udfylder skemaet.", "Jeg udfylder schemaet.", True), ("Velkommen, Omar!", "Velkommen, Oma.", True), ("sytten", "Søten", True), ("seksten", "Seisten.", True), ("sytten", "Sytti", False), ("programmør", "programmer", False), ("Vi bor på anden sal.", "Vi bor på anden sag.", False), ("Lidt.", "Lid.", False),
    ("H", "Hå.", True), ("W", "Dobbelt-v.", True), ("Z", "Sæt!", True), ("J", "Jod.", True), ("E", "Æ.", False), ("Å", "O.", False), ("B", "D.", False), ("S", "Es.", True), ("Hej! H, E, J.", "Hej! H-E-J.", True), ("Hej! H, E, J.", "Hej! H-E.", False),
    ("Hun. Hund.", "Hun. Hund.", True), ("Hun. Hund.", "Hund. Hund.", False), ("Hun. Hund.", "Hun. Hun.", False), ("Man. Mand.", "Mand. Mand.", False), ("mand", "man", False), ("en", "et", False), ("Bordet er stort.", "Bordet er stor.", False), ("Jeg kører hjem.", "Jeg køre hjem.", True), ("Bussen kører til Nørrebro.", "Bussen kører til Nørrebro", True), ("lærer", "Lære.", True), ("hver", "Vær!", True), ("dreje", "Drejer.", False), ("spise", "spiser", False), ("hus", "huse", False), ("huset", "huse", False),
    ("Værsgo.", "Værsgo!", True), ("Værsgo.", "Vær så god.", False), ("Kan du lide cricket?", "Kan du lide kriket?", True), ("Jeg har fri.", "Jeg har fri, tak.", False), ("Jeg har fri i dag.", "Jeg har fri.", False), ("Jeg er i går.", "Jeg går.", False), ("Tak.", "Tak. Tak.", True), ("Tak. Farvel!", "Tak. Tak.", False), ("Skal jeg skrive mit CPR-nummer her?", "Skal jeg skrive mit CPR-nummer her?", True), ("Skal jeg skrive mit CPR-nummer her?", "Skal jeg skrive mit cpr nummer her?", True), ("Er moskéen her?", "Er moskeen her?", True), ("i går", "igår", True), ("ti", "til", False), ("to", "tog", False), ("syv", "syg", False), ("seks", "sæk", False),
    ("Den er billig.", "Det er billig.", False), ("Tag bussen.", "Tag busserne.", False), ("tolv", "tov", False), ("ja", "jah", False), ("Vi ses på torsdag.", "Vi ses på tirsdag.", False),
]
