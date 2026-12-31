// What the characters say to Tancredi (parla.js shows it, and reads it aloud where the device has an Italian voice).
// Everything here is written beforehand: nothing is made up on the spot and nothing leaves the page. To change the talk,
// change the sentences. A topic is Te(id, what he says, the answer, more): the answer is a string, a list to pick from,
// or a function; more.poi: what he can say next, [[words, answer], ...]; more.gesto: what Gattaglia does (PW.gesto in
// parla.js); more.fai: something that happens in the game after the answer.
const Te = (id, d, r, more = {}) => ({ id, d, r, ...more });
const PAROLE = [], NON_SO = ['...'];
const SQUADRE = ['Nico', 'Bea', 'Teo', 'Lia', 'Gino', 'Sara', 'Pippo', 'Mia', 'Dino', 'Ambra', 'Ugo', 'Stella']; // who answers for each group
const INDOVINELLI = [
  ['Ha le strisce, ruggisce e vuole le coccole. Chi è?', 'Gattaglia!', 'Un pesce'], ['Vola, è rosso e sputa fuoco. Chi è?', 'Il drago!', 'Una gallina'], ['Ha quattro gambe, ma non cammina. Che cos\'è?', 'Il tavolo!', 'Il cavallo'],
  ['È di ferro e protegge la testa del cavaliere. Che cos\'è?', 'L\'elmo!', 'Il cappello di paglia'], ['Fa luce nel cielo e poi fa BUM! Che cos\'è?', 'Il tuono con il lampo!', 'La luna'], ['Ha la proboscide e le orecchie grandi. Chi è?', 'L\'elefante!', 'Il topo'],
];
const pezziMancanti = () => GAT_PIECES - gatHave();
const bambini = (c, corsa) => {
  const n = SQUADRE[c.n % SQUADRE.length], I = INDOVINELLI[c.n % INDOVINELLI.length];
  return {
    nome: n, apre: TK.visti.has(n) ? ['Tancredi! Sei tornato!', 'Ciao di nuovo, Prode!'] : corsa ? [`Ciao Tancredi! Sono ${n}. Stiamo facendo una gara!`, `Tancredi il Prode! Io sono ${n}. Corri con noi?`] : [`Ciao Tancredi! Sono ${n}. Giochiamo al girotondo!`, `Guardate, è Tancredi! Io sono ${n}.`],
    temi: [
      ...(corsa ? [Te('veloce', 'Chi è il più veloce?', 'Io! Però Gattaglia mi batte sempre.'), Te('trucco', 'Come si corre forte?', 'Guarda avanti e muovi le braccia. Via!')] : [Te('canta', 'Che cosa cantate?', 'Giro giro tondo... tutti giù per terra!'), Te('testa', 'Vi gira la testa?', 'Un po\'! Per questo ci sediamo.')]),
      Te('spada', 'Vuoi vedere la mia spada?', 'Uaaa! È la Spada del Tuono! Premi F e fammi vedere il lampo!'),
      Te('gioco', 'A che cosa giochi di solito?', ['Ai cavalieri! Io faccio il drago.', 'A nascondino dietro gli alberi del viale.'], { poi: [['Anch\'io!', 'Allora siamo una squadra!'], ['Io cavalco la tigre!', 'Fortunato! Le fai una carezza per me?']] }),
      Te('indovinello', 'Mi fai un indovinello?', I[0], { poi: c.n % 2 ? [[I[1], 'Giusto! Sei fortissimo!'], [I[2], `Ahah, no! ${I[1]}`]] : [[I[2], `Ahah, no! ${I[1]}`], [I[1], 'Giusto! Sei fortissimo!']] }),
      Te('paura', 'Hai paura delle ombre?', 'Un pochino. Ma se ho paura lo dico, e poi passa.', { poi: [['Vi difendo io!', 'Evviva Tancredi il Prode!'], ['Anch\'io, a volte.', 'Allora ci diamo la mano. In due è più facile!']] }),
      Te('segreto', 'Sai un segreto?', () => (pezziMancanti() ? 'Sì! Nel tempio della giungla c\'è l\'armatura di Gattaglia.' : 'Sì! Il drago ti porta in volo, se premi G.')),
    ],
    addio: ['Ciao Tancredi!', 'Ciao, Prode! Torna presto!'],
  };
};
const DIALOGHI = {
  girotondo: (c) => bambini(c, 0), rincorsa: (c) => bambini(c, 1),
  gattaglia: () => ({ nome: 'Gattaglia', apre: ['Miaooorr! (Vuol dire: ciao Tancredi!)', 'Rrron rrron... (Fa le fusa!)'], temi: [
    Te('coccole', 'Vuoi le coccole?', 'Rrron rrron! (Sì, sì! Dietro le orecchie!)', { gesto: 2 }), Te('ruggito', 'Fammi un bel ruggito!', 'ROAAARRR!', { gesto: 1 }),
    Te('fame', 'Hai fame?', 'Miao! (Sì! Mangerebbe dieci salsicce.)', { poi: [['Dieci? Che pancia!', 'Rrron! (È la pancia di una tigre!)'], ['Te ne do una.', 'Gnam! (Già finita.)']] }),
    Te('armatura', 'Dov\'è la tua armatura?', () => (pezziMancanti() ? `Miaorr! (Nel tempio della giungla. Mancano ${pezziMancanti() === 1 ? 'un pezzo' : pezziMancanti() + ' pezzi'}!)` : 'ROARR! (L\'hai trovata tutta! Premi X e guarda!)')),
    Te('maschera', 'Che bella mascherina!', 'Miaorr! (È d\'argento. La stellina azzurra brilla quando è felice: adesso brilla!)', { gesto: 2 }),
    Te('pantera', 'Conosci Graffiombra?', 'Grrr. (Sì. È una pantera forte, ma sempre sola.)'), Te('corri', 'Andiamo a correre?', 'Miao miao! (Salta su!)', { fai: () => { if (!HERO.ride) gatRide(); } }) ], addio: ['Miao! (A dopo!)'] }),
  drago: () => ({ nome: 'Il drago', apre: ['GROARR! (Tieniti forte, piccolo cavaliere!)'], temi: [
    Te('fuoco', 'Fai una fiammata!', 'FUUUSH!', { gesto: 3 }), Te('alto', 'Ti piace volare?', 'Grrr! (Tantissimo! Da qui il castello sembra un giocattolo.)'), Te('scotta', 'Perché non ti bruci?', 'Grrr! (Le sue scaglie sono spesse come uno scudo: il fuoco scivola via.)'), Te('dorme', 'Dove dormi?', 'Grrr... (Su una nuvola morbida. Ma non dirlo a nessuno!)'),
    Te('cattivo', 'Sei cattivo?', 'Grrr? (Io? No! Ho solo la voce grossa.)', { poi: [['Sei mio amico!', 'Groarr! (Il drago è tutto contento.)'], ['Fammi vedere i denti!', 'GNAC! (Sono tanti e lavatissimi!)']] }) ], addio: ['GROARR! (Si vola!)'] }),
  pan: () => ({ nome: 'Graffiombra', apre: ['Rrrr... (Ti guarda con gli occhi rossi. Nessuno le parla mai.)'], temi: [
    Te('perche', 'Perché sei arrabbiata?', 'Rrrr. (Lord Vipero la lascia sempre sola a fare la guardia.)', { poi: [['Mi dispiace.', 'Rrr...? (Abbassa un po\' le orecchie.)'], ['Non è giusto!', 'Rrr! (Anche lei la pensa così.)']] }),
    Te('pace', 'Facciamo la pace?', 'Rrr... mao. (Per oggi va bene. E se ne va.)', { fai: () => { PAN.st = 5; PAN.t = 0; } }), Te('bella', 'Hai un bel pelo viola!', 'Mrrr. (Fa finta di niente, ma è contenta.)'),
    Te('nascondino', 'Giochiamo a nascondino?', 'Mrrao! (Per la prima volta qualcuno la invita a giocare. Corre a nascondersi!)', { fai: () => { if (typeof nascondinoStart === 'function') nascondinoStart(); } }) ], addio: ['Rrrr... (Occhio, adesso ricomincia!)'] }),
  rocca: () => ({ nome: 'La voce di Maga Selene', apre: ['Chi bussa alla Rocca d\'Avorio? Oh, Tancredi! Ti sento, anche se non mi vedi.'], temi: [
    Te('dove', 'Dove sei?', 'In cima alla Rocca, tra i miei libri. La mia voce arriva lontano per magia!'), Te('magia', 'Mi insegni una magia?', 'Certo. Chiudi gli occhi, respira piano e pensa a una cosa bella. Fatto!', { poi: [['Ha funzionato!', 'Lo sapevo. Hai il cuore di un vero mago.'], ['E adesso?', 'Adesso tieni quel pensiero per quando hai paura.']] }),
    Te('consiglio', 'Mi dai un consiglio?', () => (pezziMancanti() ? 'Cerca bene nel tempio della giungla: anche in alto e anche dietro!' : 'Apri l\'album: guarda quale impresa ti manca.')), Te('vipero', 'Lord Vipero è forte?', 'È furbo, ma ha un segreto: ha paura del solletico!'),
    Te('strada', 'Come so dove andare?', 'Guarda in alto: la freccia d\'oro è una bussola magica. Segue sempre la tua prossima impresa.'),
    Te('tuono', 'Perché il tuono arriva dopo il lampo?', 'Perché la luce corre molto più veloce del suono! Conta i secondi tra lampo e tuono: più sono, più il temporale è lontano.', { poi: [['Proverò a contare!', 'Bravo: così si diventa scienziati, oltre che cavalieri.'], ['Allora è una magia?', 'No, è ancora meglio: è la natura. Si può capire!']] }) ], addio: ['Buona fortuna, Prode!'] }),
  serpi: () => ({ nome: 'La voce di Lord Vipero', apre: ['Sssss! Chi osa bussare alla mia Fortezza? Ancora tu, Tancredi?!'], temi: [
    Te('arrendi', 'Arrenditi!', 'Mai! Cioè... non oggi. Sssto facendo il bagno!'), Te('cattivo', 'Perché sei cattivo?', 'Sssss... perché nessuno mi invita mai alle feste!', { poi: [['Vieni alla mia!', 'Davvero?! Ehm... sssci penserò.'], ['Se fai il bravo!', 'Uffa! È difficilissssimo!']] }),
    Te('solletico', 'Ti faccio il solletico!', 'No! Il solletico no! Ahahah! Bassssta!'), Te('serpenti', 'Hai tanti serpenti?', 'Trentasssette! E tutti vogliono la favola della buonanotte.') ], addio: ['E non bussssare più! ...Però torna, eh.'] }),
};
