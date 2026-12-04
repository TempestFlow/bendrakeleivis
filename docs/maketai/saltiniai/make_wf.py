import sys
from wf_common import *

P = {}

# ---------- 1. Prisijungimas ir registracija ----------
P['m01'] = chrome('bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT') + '''
<div class="topbar"><div class="logo">Bendrakeleivis</div></div>
<div style="padding:16px 60px 22px">
  <div class="card" style="display:flex;align-items:center;gap:10px;background:#f0f0f0;margin-bottom:16px">
    ''' + cl('A') + ICON['info'] + '''
    <div><b>Jonas kviečia jus į kelionę „Kelionė į Romą“</b> <span class="mu">(4 nariai)</span><br>
    <span class="s">Prisijunkite arba užsiregistruokite – po to būsite iškart įtraukti į kelionę.</span></div>
  </div>
  <div style="display:flex;gap:28px">
    <div class="card" style="flex:1;padding:14px 18px">
      <div class="ct" style="font-size:15px">Prisijungimas</div>
      <div class="btn" style="width:100%;padding:7px"><span class="av sm">G</span> Prisijungti su „Google“ paskyra</div>
      <div class="note" style="margin-top:4px">Pirmą kartą prisijungus su „Google“ paskyra sukuriama automatiškai.</div>
      <div class="row" style="margin:12px 0 4px"><div style="flex:1;border-top:1.3px solid #b9b9b9"></div><span class="mu s">arba el. paštu</span><div style="flex:1;border-top:1.3px solid #b9b9b9"></div></div>
      <div class="lbl">El. paštas</div><div class="in">vardas@pastas.lt</div>
      <div class="lbl">Slaptažodis</div><div class="in" style="justify-content:space-between"><span>••••••••</span><span class="s" style="color:#1b1b1b;text-decoration:underline">Rodyti</span></div>
      <div class="row" style="margin-top:12px"><span class="s" style="text-decoration:underline">Pamiršote slaptažodį?</span><div class="sp"></div><span class="btn pri">Prisijungti</span></div>
    </div>
    <div class="card" style="flex:1;padding:14px 18px">
      <div class="ct" style="font-size:15px">Registracija</div>
      <div class="lbl" style="margin-top:0">Vardas</div><div class="in v">Eglė</div>
      <div class="lbl">El. paštas</div><div class="in v err">egle@pastas.lt</div>
      <div class="s" style="margin-top:3px"><b>!</b> Šis el. paštas jau užregistruotas – prisijunkite arba atkurkite slaptažodį.</div>
      <div class="lbl">Slaptažodis</div><div class="in" style="justify-content:space-between"><span>••••••••</span><span class="s" style="color:#1b1b1b;text-decoration:underline">Rodyti</span></div>
      <div class="note" style="margin-top:3px">Ne trumpesnis nei 8 simboliai.</div>
      <div class="row" style="margin-top:9px"><span class="check on">''' + ICON['checkw'] + '''</span><span class="s">Sutinku su <u>privatumo politika</u></span></div>
      <div class="btn pri" style="width:100%;margin-top:11px;padding:7px">Registruotis ir prisijungti prie kelionės</div>
    </div>
  </div>
</div>'''

# ---------- 2. Mano kelionės ----------
def tripcard(title, sub, avs, members, lines, status='Planuojama'):
    li = ''.join(f'<div class="row s" style="gap:6px;margin-top:3px"><span style="width:6px;height:6px;border-radius:50%;background:#222;display:inline-block"></span>{t}</div>' for t in lines)
    return f'''<div class="card" style="padding:0;overflow:hidden;width:302px">
      <div style="position:relative">{ph('100%', 72, '', 'border:none;border-bottom:1.6px solid #1b1b1b')}<span class="badge" style="position:absolute;left:8px;top:8px;background:#fff">{status}</span></div>
      <div style="padding:9px 12px 11px">
        <div class="b" style="font-size:14px">{title}</div>
        <div class="mu s" style="margin-top:2px">{sub}</div>
        <div class="row" style="margin-top:7px"><span class="stack">{''.join(av(a,'sm') for a in avs)}</span><span class="mu s">{members}</span></div>
        <div class="hr"></div>
        {li}
        <div class="row" style="margin-top:9px"><div class="sp"></div><span class="btn">Atidaryti</span></div>
      </div></div>'''

P['m02'] = chrome('bendrakeleivis.lt/keliones') + topbar() + '''
<div style="display:flex;gap:18px;padding:14px 16px 18px">
  <div style="flex:1">
    <div class="row" style="margin-bottom:10px"><span class="b" style="font-size:19px">Mano kelionės</span><div class="sp"></div>
      <div class="in" style="width:170px">Kvietimo kodas</div><span class="btn">Prisijungti</span>
      <span class="btn pri">''' + ICON['plus'] + ''' Nauja kelionė</span></div>
    <div class="row" style="margin-bottom:7px"><span class="b">Planuojamos (2)</span>''' + cl('A') + '''</div>
    <div class="row" style="align-items:flex-start;gap:14px">''' + \
    tripcard('Kelionė į Romą', 'Roma · datos renkamos', ['J', 'O', 'T', 'E'], '4 nariai · jūs – organizatorius',
             ['2 laukia jūsų balso', 'Jums turi grąžinti 142,00 €', '2 naujos žinutės']) + \
    tripcard('Savaitgalis prie jūros', 'Kryptis ir datos renkamos', ['L', 'M', 'R', 'A', 'J'], '5 nariai · jūs – dalyvis',
             ['1 laukia jūsų balso', 'Skolų nėra']) + '''
    </div>
    <div class="b" style="margin:14px 0 7px">Užbaigtos (1)</div>
    <div class="card row" style="padding:8px 10px;width:618px">''' + ph(54, 38) + '''
      <div><div class="b">Kelionė į Rygą</div><div class="mu s">Ryga · 2026-08-01 – 2026-08-03 · tik peržiūra</div></div>
      <div class="sp"></div><span class="badge">Užbaigta</span><span class="btn">Peržiūrėti</span></div>
  </div>
  <div class="card" style="width:300px;align-self:flex-start;padding:12px 14px">
    <div class="ct" style="font-size:15px">Nauja kelionė</div>
    <div class="lbl" style="margin-top:0">Pavadinimas *</div><div class="in">Pvz., Savaitgalis Taline</div>
    <div class="lbl">Kryptis (nebūtina)</div><div class="in">Įveskite miestą</div>
    <div class="lbl">Datos (nebūtinos)</div>
    <div class="row" style="gap:6px"><div class="in" style="flex:1">MMMM-MM-DD</div><span>–</span><div class="in" style="flex:1">MMMM-MM-DD</div></div>
    <div class="note" style="margin-top:6px">Jei kryptis ar datos nenurodytos, grupė jas išrinks balsuodama.</div>
    <div class="card row" style="margin-top:9px;padding:6px 8px;background:#f0f0f0;border-style:dashed">''' + ICON['info'] + '''<span class="s">Sukūrus kelionę iškart parodoma kvietimo nuoroda draugams.</span></div>
    <div class="row" style="margin-top:12px"><div class="sp"></div><span class="btn">Atšaukti</span><span class="btn pri">Sukurti</span></div>
  </div>
</div>'''

# ---------- 3. Kelionės apžvalga ----------
def attn_row(t, sub, btn):
    return f'''<div class="row" style="padding:6px 0;border-top:1.3px solid #c9c9c9"><span class="num f" style="width:9px;height:9px;border:none"></span>
      <div><div class="b s" style="font-size:12.5px">{t}</div><div class="mu s">{sub}</div></div><div class="sp"></div><span class="btn">{btn}</span></div>'''

def member(ch, name, role, bal, rm):
    if rm == 'on':
        b = f'<span class="btn ic">{ICON["trash"]}</span>'
    elif rm == 'off':
        b = f'<span class="btn ic dis">{ICON["trash_g"]}</span>'
    else:
        b = '<span style="width:25px"></span>'
    return f'''<div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9">{av(ch)}<div><div class="b s" style="font-size:12.5px">{name}</div><div class="mu xs">{role}</div></div>
      <div class="sp"></div><span class="b" style="font-size:12.5px">{bal}</span>{b}</div>'''

P['m03'] = chrome('bendrakeleivis.lt/keliones/roma') + topbar() + trip_header('Apžvalga') + '''
<div style="display:flex;gap:16px;padding:14px 16px 16px">
  <div style="flex:1;display:flex;flex-direction:column;gap:12px">
    <div class="card"><div class="ct">''' + cl('A') + '''Reikia jūsų dėmesio <span class="cnt">3</span></div>''' + \
    attn_row('Kelionės datos – balsavimas', 'Balsavo 3 iš 4 – laukiama jūsų balso', 'Balsuoti') + \
    attn_row('Koliziejus – vietos pasiūlymas', 'Siūlo Ona · dar nebalsavote', 'Balsuoti') + \
    attn_row('Tomas pažymėjo, kad grąžino 142,00 €', 'Patvirtinkite, kai gausite pinigus', 'Peržiūrėti') + '''</div>
    <div class="card"><div class="ct">''' + cl('B') + '''Kas jau nuspręsta</div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><span style="width:58px" class="mu">Kryptis</span><b>Roma</b><span class="badge dark">Išrinkta</span><div class="sp"></div><span class="mu s">Roma 3 · Barselona 1</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><span style="width:58px" class="mu">Datos</span><b>Renkamos</b><span class="badge">Balsuojama</span><div class="sp"></div><span class="mu s">2027-06-10 – 2027-06-17: 2 · 2027-07-01 – 2027-07-08: 1</span></div>
    </div>
    <div class="card"><div class="ct">''' + cl('D') + '''Rezervacijos</div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9">''' + ph(30, 30) + '''<div><div class="b s" style="font-size:12.5px">Apgyvendinimas – Via Nazionale 12</div><div class="mu s">booking.com/…</div></div><div class="sp"></div><span class="btn">Atidaryti</span><span class="btn ic">''' + ICON['trash'] + '''</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9">''' + ph(30, 30) + '''<div><div class="b s" style="font-size:12.5px">Skrydis Vilnius–Roma</div><div class="mu s">ryanair.com/…</div></div><div class="sp"></div><span class="btn">Atidaryti</span><span class="btn ic">''' + ICON['trash'] + '''</span></div>
      <div class="row" style="padding-top:7px;border-top:1.3px solid #c9c9c9"><div class="in" style="width:150px">Pavadinimas</div><div class="in" style="flex:1">Įklijuokite nuorodą</div><span class="btn">Pridėti</span></div>
      <div class="note" style="margin-top:4px">Nuorodas prideda ir šalina organizatorius, mato visi nariai.</div>
    </div>
  </div>
  <div style="width:350px;display:flex;flex-direction:column;gap:12px">
    <div class="card"><div class="ct">''' + cl('C') + '''Nariai (4)</div>''' + \
    member('J', 'Jonas (jūs)', 'Organizatorius', '+142,00 €', '') + member('O', 'Ona', 'Dalyvis', '+62,00 €', 'on') + \
    member('T', 'Tomas', 'Dalyvis', '−178,00 €', 'off') + member('E', 'Eglė', 'Dalyvis', '−26,00 €', 'off') + '''
      <div class="note" style="margin-top:4px">„+“ – nariui turi grąžinti, „−“ – narys turi grąžinti. Nario su neapmokėtomis skolomis pašalinti negalima.</div>
    </div>
    <div class="card"><div class="ct">''' + cl('D') + '''Pakviesti draugų</div>
      <div class="row"><div class="in v" style="flex:1;font-size:11px">bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT</div><span class="btn">''' + ICON['copy'] + ''' Kopijuoti</span></div>
      <div class="row" style="margin-top:7px"><div class="in" style="flex:1">draugo@pastas.lt</div><span class="btn pri">Siųsti</span></div>
      <div class="note" style="margin-top:5px">Kvietimas galioja 7 dienas – iki 2026-12-11.</div>
    </div>
    <div class="card"><div class="ct">Kelionės užbaigimas</div>
      <div class="note">Užbaigta kelionė lieka tik peržiūrai. Jei liko neapmokėtų skolų, sistema perspės.</div>
      <div class="row" style="margin-top:8px"><div class="sp"></div><span class="btn">Užbaigti kelionę</span></div>
    </div>
  </div>
</div>'''

# ---------- 4. Pasiūlymai ir balsavimas ----------
def bar(w, y, n, tot=4):
    return f'<div class="bar" style="width:{w}px"><i class="y" style="width:{y/tot*100}%"></i><i class="n" style="width:{n/tot*100}%"></i></div>'

def place(title, sub, comment, y, n, voters, right, extra=''):
    com = f'<div class="s" style="font-style:italic;margin-top:3px">{comment}</div>' if comment else ''
    return f'''<div class="card row" style="align-items:flex-start;gap:10px">{ph(78, 64)}
      <div style="flex:1"><div class="row"><span class="b" style="font-size:13.5px">{title}</span><span class="badge">Balsuojama</span></div>
        <div class="mu s" style="margin-top:2px">{sub}</div>{com}
        <div class="row" style="margin-top:7px">{bar(150, y, n)}<span class="s">Už {y} · Prieš {n} · Nebalsavo {4-y-n}</span></div>
        <div class="row s" style="margin-top:5px;gap:5px">{voters}</div>{extra}</div>
      <div class="col" style="gap:6px;align-items:flex-end">{right}</div></div>'''

P['m04'] = chrome('bendrakeleivis.lt/keliones/roma/pasiulymai') + topbar() + trip_header('Pasiūlymai') + '''
<div style="display:flex;gap:16px;padding:14px 16px 16px">
  <div style="flex:1;display:flex;flex-direction:column;gap:10px">
    <div class="card"><div class="ct">''' + cl('A') + '''Kelionės datos – balsavimas<div class="sp"></div><span class="mu s" style="font-weight:400">Balsavo 3 iš 4</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><span class="radio on"></span><span style="width:178px">2027-06-10 – 2027-06-17</span>''' + bar(150, 2, 0) + '''<b style="width:14px">2</b><span class="stack">''' + av('O', 'sm') + av('T', 'sm') + '''</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><span class="radio"></span><span style="width:178px">2027-07-01 – 2027-07-08</span>''' + bar(150, 1, 0) + '''<b style="width:14px">1</b><span class="stack">''' + av('E', 'sm') + '''</span></div>
      <div class="row" style="padding-top:7px;border-top:1.3px solid #c9c9c9"><span class="note">Laukiama jūsų balso. Balsuojama už vieną variantą, balso pakeisti negalima; lygiųjų atveju sprendžia organizatorius.</span><div class="sp"></div><span class="s" style="text-decoration:underline;white-space:nowrap">Siūlyti kitas datas</span><span class="btn pri">Balsuoti</span></div>
    </div>
    <div class="card row" style="padding:6px 12px;background:#f0f0f0">''' + ICON['check'] + '''<span><b>Kryptis: Roma</b> <span class="mu s">– išrinkta balsuojant (3 iš 4 balsų)</span></span></div>
    <div class="row" style="margin-top:2px"><span class="b" style="font-size:14px">Vietos ir veiklos</span><div class="sp"></div>
      <span class="chip on">Visi (7)</span><span class="chip">Laukia mano balso (1)</span><span class="chip">Priimti (4)</span><span class="chip">Atmesti (1)</span></div>''' + \
    place('Koliziejus', '2 diena · siūlo Ona · 2026-12-04 10:40', '„Bilietus geriau pirkti iš anksto.“', 2, 0,
          cl('B') + '<span class="mu">Už:</span><span class="stack">' + av('O', 'sm') + av('T', 'sm') + '</span><span class="mu">· nebalsavo: jūs, Eglė</span>',
          '<span class="btn" style="width:62px">Už</span><span class="btn" style="width:62px">Prieš</span>',
          '<div class="note" style="margin-top:4px">Priminimas nebalsavusiems – 2026-12-06 10:40.</div>') + \
    place('Vatikano muziejai', '3 diena · siūlote jūs · 2026-12-03 18:05', '', 1, 1,
          '<span class="mu">Jūsų balsas:</span><b>už</b>',
          '<span class="btn">' + ICON['pencil'] + ' Keisti</span><span class="btn">' + ICON['trash'] + ' Šalinti</span>') + '''
    <div class="card" style="padding:7px 12px"><div class="row"><span class="badge dark">Priimti (4)</span><span class="s">Trevi fontanas, Ispaniški laiptai, Navonos aikštė, Panteonas – įtraukti į dienų planą</span><div class="sp"></div><span class="s" style="text-decoration:underline;white-space:nowrap">Žiūrėti planą</span></div>
      <div class="row" style="margin-top:6px"><span class="badge dash">Atmesti (1)</span><span class="s">Vakarinė ekskursija motoroleriais – už 1, prieš 3</span></div></div>
  </div>
  <div class="card" style="width:330px;align-self:flex-start;padding:12px 14px">
    <div class="ct" style="font-size:14.5px">Naujas pasiūlymas</div>
    <div class="seg"><div class="on">Vieta ar veikla</div><div class="dis">Kryptis</div><div>Datos</div></div>
    <div class="note" style="margin-top:4px">Kryptis jau išrinkta, todėl jos siūlyti nebegalima.</div>
    <div class="lbl">Vietos paieška</div>
    <div class="row"><div class="in v" style="flex:1">Trastevere</div><span class="btn">''' + ICON['search'] + ''' Ieškoti</span></div>
    <div class="note" style="margin-top:3px">Ieškoma paspaudus mygtuką.</div>
    <div style="border:1.6px solid #1b1b1b;border-radius:4px;margin-top:6px">
      <div class="row s" style="padding:5px 7px"><span class="radio on"></span>Trastevere, Roma, Lazio, Italia</div>
      <div class="row s" style="padding:5px 7px;border-top:1.3px solid #c9c9c9"><span class="radio"></span>Viale di Trastevere, Roma</div>
      <div class="row s" style="padding:5px 7px;border-top:1.3px solid #c9c9c9"><span class="radio"></span>Stazione Roma Trastevere</div>
    </div>
    <div style="position:relative;margin-top:7px">''' + ph('100%', 112) + '''<span style="position:absolute;left:47%;top:34%">''' + ICON['pin'] + '''</span><span class="xs" style="position:absolute;right:5px;bottom:3px;background:#fff">© OpenStreetMap contributors</span></div>
    <div class="lbl">Diena</div><div class="in v" style="justify-content:space-between">2 diena ''' + ICON['chev'] + '''</div>
    <div class="lbl">Komentaras</div><div class="in" style="height:44px;align-items:flex-start;padding-top:5px">Vakarienė senamiestyje</div>
    <div class="row" style="margin-top:10px"><div class="sp"></div><span class="btn pri">Pateikti</span></div>
  </div>
</div>'''

# ---------- 5. Dienų planas ----------
def pitem(n, fill, time, name, who, edit=False):
    ed = ''
    if edit:
        ed = '''<div class="row" style="margin-top:8px;padding-top:8px;border-top:1.3px dashed #9a9a9a;gap:6px">
          <span class="s">Diena</span><div class="in v" style="width:86px;justify-content:space-between">1 diena ''' + ICON['chev'] + '''</div>
          <span class="s">Laikas</span><div class="in v" style="width:56px">15:00</div><div class="sp"></div>
          <span class="btn sm">Atšaukti</span><span class="btn sm pri">Išsaugoti</span></div>'''
    return f'''<div class="card" style="padding:7px 9px;border-width:{'2.4px' if edit else '1.6px'}"><div class="row">{ICON['drag']}<span class="num {'f' if fill else ''}">{n}</span>
      <div><div class="s" style="font-size:12.5px"><b>{time}</b> {name}</div><div class="mu xs">pasiūlė {who}</div></div><div class="sp"></div>
      <span class="btn ic">{ICON['pencil']}</span><span class="btn ic">{ICON['trash']}</span></div>{ed}</div>'''

def conn():
    return '<div style="margin-left:24px;height:9px;border-left:2px dotted #777"></div>'

def mk(n, x, y, fill=True):
    return f'<span class="num {"f" if fill else ""}" style="position:absolute;left:{x}px;top:{y}px;width:24px;height:24px;font-size:12px">{n}</span>'

P['m05'] = chrome('bendrakeleivis.lt/keliones/roma/planas') + topbar() + trip_header('Dienų planas') + '''
<div style="display:flex;gap:16px;padding:14px 16px 16px">
  <div style="width:410px">
    <div class="row" style="margin-bottom:10px">''' + cl('B') + '''<span class="chip on">Visos dienos</span><span class="chip">1 diena</span><span class="chip">2 diena</span><span class="chip">3 diena</span></div>
    <div class="row" style="margin:2px 0 6px"><span class="b" style="font-size:14px">1 diena</span><span class="mu s">3 veiklos</span><div class="sp"></div>''' + ICON['chev'] + '''</div>''' + \
    pitem(1, True, '09:00', 'Trevi fontanas', 'Eglė') + conn() + pitem(2, True, '11:00', 'Ispaniški laiptai', 'Tomas') + conn() + \
    pitem(3, True, '15:00', 'Navonos aikštė', 'Jonas', edit=True) + '''
    <div class="row" style="margin:12px 0 6px"><span class="b" style="font-size:14px">2 diena</span><span class="mu s">1 veikla</span><div class="sp"></div>''' + ICON['chev'] + '''</div>''' + \
    pitem(1, False, '10:00', 'Panteonas', 'Ona') + '''
    <div class="row" style="margin:12px 0 6px"><span class="b" style="font-size:14px">3 diena</span><span class="mu s">0 veiklų</span><div class="sp"></div>''' + ICON['chev'] + '''</div>
    <div class="card" style="border-style:dashed;padding:8px 10px"><span class="s">Veiklų dar nėra – priimti pasiūlymai čia atsiras automatiškai.</span> <span class="s" style="text-decoration:underline">Eiti į pasiūlymus</span></div>
    <div class="note" style="margin-top:8px">Tvarką (tempiant ''' + ICON['drag'] + '''), dieną ir laiką keičia bei veiklas šalina tik organizatorius.</div>
  </div>
  <div style="flex:1;position:relative">
    ''' + ph('100%', 548) + '''
    <svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 542 548"><polyline points="132,140 238,212 330,330" fill="none" stroke="#1b1b1b" stroke-width="3"/></svg>
    ''' + mk(1, 120, 128) + mk(2, 226, 200) + mk(3, 318, 318) + mk(1, 400, 168, False) + '''
    <div class="row" style="position:absolute;left:10px;top:10px;gap:6px"><div class="card" style="padding:5px 8px"><div class="row s"><span class="num f" style="width:14px;height:14px"></span>1 diena <span class="num" style="width:14px;height:14px;margin-left:6px"></span>2 diena</div></div>''' + cl('A') + '''</div>
    <div style="position:absolute;right:10px;top:10px" class="col"><span class="btn ic" style="width:26px;border-radius:4px 4px 0 0">+</span><span class="btn ic" style="width:26px;border-radius:0 0 4px 4px;margin-top:-1.6px">−</span></div>
    <span class="xs" style="position:absolute;right:6px;bottom:4px;background:#fff;padding:0 3px">© OpenStreetMap contributors</span>
  </div>
</div>'''

# ---------- 6. Išlaidos ir skolų suvestinė ----------
def tile(lbl, val, hl=False, c=''):
    return f'<div class="tile{" hl" if hl else ""}" style="flex:1"><div class="row s mu">{c}{lbl}</div><div class="v">{val}</div></div>'

def exp(date, title, sub, amt, eff, own=False):
    icons = f'<span class="btn ic">{ICON["pencil"]}</span><span class="btn ic">{ICON["trash"]}</span>' if own else '<span style="width:56px"></span>'
    return f'''<div class="mu xs" style="margin:8px 0 3px">{date}</div>
      <div class="card row" style="padding:7px 10px">{ph(30, 30)}<div><div class="b" style="font-size:12.5px">{title}</div><div class="mu s">{sub}</div></div><div class="sp"></div>
      <div class="col" style="align-items:flex-end"><b>{amt}</b><span class="s">{eff}</span></div>{icons}</div>'''

def balrow(name, v, px, pos):
    left = f'<i style="position:absolute;right:50%;top:3px;height:12px;width:{px}px;background:repeating-linear-gradient(45deg,#fff 0 2px,#666 2px 3.4px);border:1.3px solid #1b1b1b"></i>' if not pos else ''
    right = f'<i style="position:absolute;left:50%;top:3px;height:12px;width:{px}px;background:#333;border:1.3px solid #1b1b1b"></i>' if pos else ''
    return f'''<div class="row" style="padding:4px 0"><span class="s" style="width:84px">{name}</span>
      <div style="position:relative;width:170px;height:18px">{left}{right}<span style="position:absolute;left:50%;top:0;bottom:0;border-left:1.6px solid #1b1b1b"></span></div>
      <div class="sp"></div><b class="s" style="font-size:12px">{v}</b></div>'''

P['m06'] = chrome('bendrakeleivis.lt/keliones/roma/islaidos') + topbar() + trip_header('Išlaidos') + '''
<div style="padding:14px 16px 16px">
  <div class="row" style="gap:12px;margin-bottom:12px">''' + \
    tile('Visos išlaidos', '632,00 €', c=cl('A')) + tile('Jūs sumokėjote', '320,00 €') + tile('Jūsų dalis', '178,00 €') + \
    tile('Jums turi grąžinti', '142,00 €', hl=True) + '''</div>
  <div style="display:flex;gap:16px">
    <div style="flex:1">
      <div class="row"><span class="b" style="font-size:14px">Išlaidos</span><div class="sp"></div><span class="btn pri">''' + ICON['plus'] + ''' Nauja išlaida</span></div>''' + \
    exp('2026-11-14', 'Bilietai į Koliziejų', 'Mokėjo Eglė · dalijama 4 nariams', '72,00 €', '<span class="row" style="gap:5px">' + cl('C') + 'Jūsų dalis 18,00 €</span>') + \
    exp('2026-11-12', 'Skrydžio bilietai', 'Mokėjo Ona · dalijama 3 nariams', '240,00 €', 'Jūsų dalis 80,00 €') + \
    exp('2026-11-10', 'Apgyvendinimas', 'Mokėjote jūs · dalijama 4 nariams', '320,00 €', 'Paskolinote 240,00 €', own=True) + '''
      <div class="note" style="margin-top:8px">Keisti ir šalinti galima tik savo įvestas išlaidas.</div>
    </div>
    <div style="width:375px;display:flex;flex-direction:column;gap:12px">
      <div class="card"><div class="ct">''' + cl('B') + '''Balansai</div>''' + \
    balrow('Jonas (jūs)', '+142,00 €', 76, True) + balrow('Ona', '+62,00 €', 34, True) + balrow('Eglė', '−26,00 €', 15, False) + balrow('Tomas', '−178,00 €', 84, False) + '''
      </div>
      <div class="card"><div class="ct">''' + cl('B') + '''Kaip atsiskaityti<div class="sp"></div><span class="mu s" style="font-weight:400">3 pervedimai</span></div>
        <div class="card" style="border-width:2.4px;padding:7px 9px">
          <div class="row"><span class="stack">''' + av('T', 'sm') + '''</span><span class="s">Tomas → jums</span><div class="sp"></div><b>142,00 €</b></div>
          <div class="s" style="margin-top:4px">Tomas pažymėjo, kad grąžino. Patvirtinkite, kai gausite pinigus.</div>
          <div class="row" style="margin-top:6px"><div class="sp"></div><span class="btn">Atmesti</span><span class="btn pri">Patvirtinti</span></div>
        </div>
        <div class="row" style="padding:7px 2px 4px"><span class="stack">''' + av('T', 'sm') + '''</span><span class="s">Tomas → Ona</span><div class="sp"></div><b class="s" style="font-size:12.5px">36,00 €</b></div>
        <div class="row" style="padding:4px 2px;border-top:1.3px solid #c9c9c9"><span class="stack">''' + av('E', 'sm') + '''</span><span class="s">Eglė → Ona</span><div class="sp"></div><b class="s" style="font-size:12.5px">26,00 €</b></div>
        <div class="note" style="margin-top:5px">Skolininkas prie savo skolos mato mygtuką „Pažymėti, kad grąžinau“. Pinigai pervedami banke.</div>
      </div>
    </div>
  </div>
</div>'''

# ---------- 7. Grupės pokalbis ----------
def msg(ch, who, text, deleted=False):
    st = 'border-style:dashed;font-style:italic;color:#777' if deleted else ''
    return f'''<div class="row" style="align-items:flex-start;margin-top:9px">{av(ch)}<div><div class="mu xs">{who}</div>
      <div class="card" style="padding:6px 10px;border-radius:4px 10px 10px 10px;margin-top:2px;{st}">{text}</div></div></div>'''

P['m07'] = chrome('bendrakeleivis.lt/keliones/roma/pokalbis') + topbar() + trip_header('Pokalbis', read_chat=True) + '''
<div style="display:flex;gap:16px;padding:14px 16px 16px">
  <div style="flex:1">
    <div class="card" style="height:392px;padding:10px 14px;position:relative">
      <div class="row" style="justify-content:center"><span class="chip">Šiandien</span>''' + cl('A') + '''</div>''' + \
    msg('O', 'Ona · 10:42', 'Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.') + \
    msg('T', 'Tomas · 10:45', 'Puiku, jau balsavau „už“.') + '''
      <div style="display:flex;justify-content:flex-end;margin-top:9px"><div class="col" style="align-items:flex-end"><div class="row mu xs">Jūs · 10:47 <span class="btn ic" style="padding:1px 3px">''' + ICON['trash'] + '''</span></div>
        <div class="card" style="padding:6px 10px;border-radius:10px 4px 10px 10px;background:#e9e9e9;margin-top:2px">Apgyvendinimą užsakiau – nuorodą įdėjau apžvalgoje.</div></div></div>
      <div class="row" style="margin-top:9px"><div style="flex:1;border-top:1.6px solid #1b1b1b"></div><span class="s b">Naujos žinutės (2)</span><div style="flex:1;border-top:1.6px solid #1b1b1b"></div></div>''' + \
    msg('E', 'Eglė · 10:50', 'Žinutė ištrinta', deleted=True) + \
    msg('E', 'Eglė · 10:52', 'Aš už liepos datas – birželį dirbu.') + '''
    </div>
    <div class="row" style="margin-top:10px"><div class="in" style="flex:1;height:36px">Rašykite žinutę…</div><span class="mu s">0 / 1000</span><span class="btn pri" style="padding:7px 12px">''' + ICON['send'] + ''' Siųsti</span></div>
    <div class="note" style="margin-top:5px">Naujos žinutės atsiranda be puslapio perkrovimo. Ištrinti galima tik savo žinutę.</div>
  </div>
  <div style="width:300px;display:flex;flex-direction:column;gap:12px">
    <div class="card"><div class="ct">''' + cl('B') + '''Reikia jūsų dėmesio <span class="cnt">2</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><div><div class="b s" style="font-size:12.5px">Kelionės datos</div><div class="mu s">balsavo 3 iš 4</div></div><div class="sp"></div><span class="btn">Balsuoti</span></div>
      <div class="row" style="padding:5px 0;border-top:1.3px solid #c9c9c9"><div><div class="b s" style="font-size:12.5px">Koliziejus</div><div class="mu s">siūlo Ona</div></div><div class="sp"></div><span class="btn">Balsuoti</span></div>
    </div>
    <div class="card"><div class="ct">Artimiausios veiklos</div>
      <div class="row s" style="padding:4px 0;border-top:1.3px solid #c9c9c9"><span class="num f" style="width:18px;height:18px;font-size:10px">1</span>1 diena · 09:00 Trevi fontanas</div>
      <div class="row s" style="padding:4px 0;border-top:1.3px solid #c9c9c9"><span class="num f" style="width:18px;height:18px;font-size:10px">2</span>1 diena · 11:00 Ispaniški laiptai</div>
      <div class="s" style="margin-top:4px;text-decoration:underline">Visas dienų planas</div>
    </div>
    <div class="card"><div class="ct">Nariai (4)</div>
      <div class="row s" style="flex-wrap:wrap;gap:8px">''' + av('J') + 'Jonas' + av('O') + 'Ona' + av('T') + 'Tomas' + av('E') + '''Eglė</div>
    </div>
  </div>
</div>'''

# ---------- 8. Paskyrų administravimas ----------
def trow(cells, last=False):
    tds = ''.join(f'<td>{c}</td>' for c in cells)
    return f'<tr>{tds}</tr>'

adm_css = '''
table.t{width:100%;border-collapse:collapse;font-size:12px}
table.t th{background:#f0f0f0;text-align:left;font-weight:700;border:1.6px solid #1b1b1b;padding:6px 8px}
table.t td{border:1.6px solid #1b1b1b;padding:5px 8px;height:34px}
'''

P['m08'] = chrome('bendrakeleivis.lt/admin/paskyros') + topbar(admin=True) + '''
<div style="padding:14px 16px 16px;position:relative">
  <div class="row" style="gap:12px;margin-bottom:12px">''' + tile('Aktyvios paskyros', '1 248') + tile('Užblokuotos', '12') + tile('Ištrintos', '31') + '''</div>
  <div class="row" style="margin-bottom:10px"><div class="in" style="width:330px">''' + ICON['search'] + '''&nbsp; Ieškoti pagal vardą ar el. paštą</div>
    <span class="chip on">Visos</span><span class="chip">Aktyvios</span><span class="chip">Užblokuotos</span><span class="chip">Ištrintos</span><div class="sp"></div><span class="btn">Ieškoti</span></div>
  <table class="t"><tr><th>Vardas</th><th>El. paštas</th><th>Registracija</th><th>Paskutinis prisijungimas</th><th>Būsena</th><th style="width:110px">Veiksmas</th></tr>''' + \
    trow(['Rūta', 'ruta@pastas.lt', '2026-09-02', '2026-12-03 18:20', '<span class="badge">Aktyvi</span>', '<span class="btn sm">Blokuoti</span>']) + \
    trow(['Mantas', 'mantas@pastas.lt', '2026-09-05', '2026-12-01 09:12', '<span class="badge">Aktyvi</span>', '<span class="btn sm pri">Blokuoti</span>']) + \
    trow(['Petras', 'petras@pastas.lt', '2026-10-01', '2026-10-20 21:03', '<span class="badge dark">Užblokuota</span> <span class="mu s">2026-11-01</span>', '<span class="mu">–</span>']) + \
    trow(['<span class="mu">Buvęs narys</span>', '<span class="mu">–</span>', '2026-10-12', '<span class="mu">–</span>', '<span class="badge dash">Ištrinta</span>', '<span class="mu">–</span>']) + \
    trow(['Lina', 'lina@pastas.lt', '2026-10-14', '2026-12-04 07:45', '<span class="badge">Aktyvi</span>', '<span class="btn sm">Blokuoti</span>']) + '''
  </table>
  <div class="row s" style="margin-top:8px"><span class="mu">Rodoma 1–5 iš 1 291</span><div class="sp"></div><span class="btn sm">‹</span><span class="btn sm pri">1</span><span class="btn sm">2</span><span class="btn sm">3</span><span class="mu">…</span><span class="btn sm">259</span><span class="btn sm">›</span></div>
  <div style="display:flex;justify-content:center;margin-top:12px">
  <div class="card" style="width:440px;border-width:2.4px;box-shadow:4px 4px 0 rgba(0,0,0,.22);padding:12px 14px">
    <div class="b" style="font-size:14.5px">Užblokuoti paskyrą?</div>
    <div style="margin-top:6px">Naudotojas „Mantas“ (mantas@pastas.lt) nebegalės prisijungti. Šio veiksmo atšaukti nebus galima.</div>
    <div class="row" style="margin-top:12px"><div class="sp"></div><span class="btn">Atšaukti</span><span class="btn pri">Blokuoti</span></div>
  </div></div>
  <div class="note" style="margin-top:10px">Administratorius mato tik paskyrų duomenis – kelionių ir pokalbių nemato.</div>

</div>'''

# ---------- 9. Maketai telefone ----------
def bnav(on, cnts):
    items = [('Apžvalga', None), ('Pasiūlymai', None), ('Planas', None), ('Išlaidos', None), ('Pokalbis', None)]
    out = ''
    for name, _ in items:
        c = cnts.get(name)
        cc = f'<span class="cnt">{c}</span>' if c else ''
        out += f'<div class="{"on" if name == on else ""}"><span class="ico"></span>{name}{cc}</div>'
    return f'<div class="bnav">{out}</div>'

def phone_head(title='Kelionė į Romą'):
    return f'''<div class="status"><span>9:41</span><span>▪▪▪ ▮</span></div>
      <div class="appbar">{ICON['back']}<span class="b" style="font-size:14px">{title}</span><div class="sp"></div><div class="bell" style="width:26px;height:26px">{ICON['bell']}</div></div>'''

ph_a = '<div class="phone"><div class="screen">' + phone_head() + '''
  <div style="padding:9px 11px">
    <div class="row"><span class="b" style="font-size:15px">Pasiūlymai</span><div class="sp"></div><span class="chip on">Visi</span><span class="chip">Laukia mano balso (1)</span></div>
    <div class="card" style="margin-top:9px;padding:8px 10px"><div class="row b s" style="font-size:12.5px">Kelionės datos<div class="sp"></div><span class="mu" style="font-weight:400">3 iš 4</span></div>
      <div class="row s" style="margin-top:6px"><span class="radio on"></span><span style="width:150px">2027-06-10 – 2027-06-17</span>''' + bar(80, 2, 0) + '''<b>2</b></div>
      <div class="row s" style="margin-top:6px"><span class="radio"></span><span style="width:150px">2027-07-01 – 2027-07-08</span>''' + bar(80, 1, 0) + '''<b>1</b></div>
      <div class="btn pri big" style="width:100%;margin-top:8px">Balsuoti</div></div>
    <div class="card" style="margin-top:9px;padding:0;overflow:hidden">''' + ph('100%', 54, '', 'border:none;border-bottom:1.6px solid #1b1b1b') + '''
      <div style="padding:8px 10px"><div class="row"><span class="b">Koliziejus</span><span class="badge">Balsuojama</span></div>
        <div class="mu s" style="margin-top:2px">2 diena · siūlo Ona</div>
        <div class="row" style="margin-top:6px">''' + bar(110, 2, 0) + '''<span class="s">Už 2 · Prieš 0 · Nebalsavo 2</span></div>
        <div class="row" style="margin-top:8px;gap:8px"><span class="btn big" style="flex:1;height:44px">Už</span><span class="btn big" style="flex:1;height:44px">Prieš</span></div></div></div>
    <div class="card" style="margin-top:9px;padding:8px 10px;margin-right:56px"><div class="row"><span class="b">Vatikano muziejai</span><span class="badge">Balsuojama</span></div>
      <div class="mu s" style="margin-top:2px">3 diena · siūlote jūs</div><div class="s" style="margin-top:3px">Už 1 · Prieš 1 · jūsų balsas: <b>už</b></div></div>
  </div>
  <div style="position:absolute;left:12px;bottom:66px">''' + cl('A') + '''</div>
  <div class="fab">+</div>''' + bnav('Pasiūlymai', {'Pasiūlymai': '2', 'Išlaidos': '1', 'Pokalbis': '2'}) + '</div></div>'

def mexp(title, sub, amt, eff):
    return f'''<div class="row" style="padding:7px 0;border-top:1.3px solid #c9c9c9">{ph(28, 28)}<div><div class="b s" style="font-size:12.5px">{title}</div><div class="mu xs">{sub}</div></div><div class="sp"></div>
      <div class="col" style="align-items:flex-end"><b class="s" style="font-size:12.5px">{amt}</b><span class="xs">{eff}</span></div></div>'''

ph_b = '<div class="phone"><div class="screen">' + phone_head() + '''
  <div style="padding:9px 11px">
    <div class="b" style="font-size:15px">Išlaidos</div>
    <div class="tile hl" style="margin-top:8px"><div class="s mu">Jūs turite grąžinti</div><div class="v" style="font-size:22px">26,00 €</div>
      <div class="xs mu" style="margin-top:2px">Visos išlaidos 632,00 € · jūsų dalis 98,00 €</div></div>
    <div class="card" style="margin-top:9px;padding:8px 10px"><div class="row b s" style="font-size:12.5px">''' + cl('B') + '''Kaip atsiskaityti</div>
      <div class="row" style="margin-top:6px"><span class="stack">''' + av('E', 'sm') + av('O', 'sm') + '''</span><span class="s">Jūs → Ona</span><div class="sp"></div><b>26,00 €</b></div>
      <div class="btn pri big" style="width:100%;margin-top:8px;height:44px">Pažymėti, kad grąžinau</div>
      <div class="note" style="margin-top:4px">Ona patvirtins, kai gaus pinigus.</div></div>
    <div class="b s" style="margin-top:10px;font-size:12.5px">Visos išlaidos</div>''' + \
    mexp('Bilietai į Koliziejų', 'Mokėjote jūs · 4 nariams', '72,00 €', 'Paskolinote 54,00 €') + \
    mexp('Skrydžio bilietai', 'Mokėjo Ona · 3 nariams', '240,00 €', 'Nedalyvaujate') + \
    mexp('Apgyvendinimas', 'Mokėjo Jonas · 4 nariams', '320,00 €', 'Jūsų dalis 80,00 €') + '''
  </div>
  <div class="fab">+</div>''' + bnav('Išlaidos', {'Pasiūlymai': '2'}) + '</div></div>'

def share(ch, name, on, val):
    return f'''<div class="row" style="padding:7px 0;border-top:1.3px solid #c9c9c9"><span class="check {'on' if on else ''}">{ICON['checkw'] if on else ''}</span>{av(ch, 'sm')}<span class="s" style="font-size:12.5px">{name}</span><div class="sp"></div><b class="s" style="font-size:12.5px">{val}</b></div>'''

ph_c = '<div class="phone"><div class="screen">' + '''<div class="status"><span>9:41</span><span>▪▪▪ ▮</span></div>
  <div class="appbar">''' + ICON['close'] + '''<span class="b" style="font-size:14px">Nauja išlaida</span><div class="sp"></div><span class="b s" style="text-decoration:underline">Išsaugoti</span></div>
  <div style="padding:9px 13px">
    <div class="lbl" style="margin-top:0">Suma</div><div class="in v" style="height:46px;font-size:24px;font-weight:700">100,00 €</div>
    <div class="lbl">Aprašymas</div><div class="in v">Vakarienė</div>
    <div class="row" style="gap:8px"><div style="flex:1"><div class="lbl">Data</div><div class="in v">2026-12-04</div></div>
      <div style="flex:1"><div class="lbl">Mokėjo</div><div class="in v" style="justify-content:space-between">Jūs (Eglė) ''' + ICON['chev'] + '''</div></div></div>
    <div class="row" style="margin:11px 0 3px"><span class="b s" style="font-size:12.5px">Dalijama lygiai tarp</span>''' + cl('C') + '''<div class="sp"></div><span class="xs mu">3 iš 4 narių</span></div>''' + \
    share('J', 'Jonas', True, '33,34 €') + share('O', 'Ona', True, '33,33 €') + share('T', 'Tomas', False, '–') + share('E', 'Eglė (jūs)', True, '33,33 €') + '''
    <div class="note" style="margin-top:5px">Pagal nutylėjimą pažymėti visi nariai. Dalys apvalinamos iki cento, jų suma lygi išlaidos sumai.</div>
  </div>
  <div style="position:absolute;left:13px;right:13px;bottom:16px"><div class="btn pri big" style="width:100%;height:46px">Išsaugoti išlaidą</div></div>
</div></div>'''

P['m09'] = '''<div style="display:flex;gap:26px;padding:6px 8px 4px">
  <div>''' + ph_a + '''<div class="cap">a) Pasiūlymai (Jonas)</div></div>
  <div>''' + ph_b + '''<div class="cap">b) Išlaidos – skolininko vaizdas (Eglė)</div></div>
  <div>''' + ph_c + '''<div class="cap">c) Nauja išlaida (Eglė)</div></div>
</div>'''

EXTRA = {'m08': adm_css}

if __name__ == '__main__':
    import os
    from playwright.sync_api import sync_playwright
    only = sys.argv[1:]
    os.makedirs('out', exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for key, inner in P.items():
            if only and key not in only:
                continue
            if key == 'm09':
                html = page(inner, extra_css=EXTRA.get(key, ''))
                vw = 1240
            else:
                html = page('<div class="frame">' + inner + '</div>', extra_css=EXTRA.get(key, ''))
                vw = 1004
            open(f'out/{key}.html', 'w', encoding='utf-8').write(html)
            pg = b.new_page(viewport={'width': vw, 'height': 900}, device_scale_factor=2)
            pg.set_content(html)
            pg.wait_for_timeout(150)
            pg.locator('#cv').screenshot(path=f'out/{key}.png')
            pg.close()
            print('ok', key)
        b.close()
