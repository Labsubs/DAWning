(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dwcSub, dwcArrancar, dwcElegir, dwcReabrir, dwcDialogo });
Object.defineProperties(globalThis, { DWC_SUBS: { get: () => DWC_SUBS, enumerable: true, configurable: true }, DWC: { get: () => DWC, enumerable: true, configurable: true }, DWC_PREGUNTAR: { get: () => DWC_PREGUNTAR, set: v => { DWC_PREGUNTAR = v; }, enumerable: true, configurable: true }, dwcHay: { get: () => dwcHay, enumerable: true, configurable: true }, dwcZona: { get: () => dwcZona, enumerable: true, configurable: true } });
/* El Bajo sólido FM de Surgeon (PRESETS · BAJO SÓLIDO FM, 22-nov-2026). */
Object.assign(PRESETS_CA_N, {"Bajo sólido FM": "Baix sòlid FM"});
Object.assign(PRESETS_CA_D, {"El bajo FM del DX100 y el TX81Z (Solid/Lately Bass): golpe corto y brillante sobre un grave redondo": "El baix FM del DX100 i el TX81Z (Solid/Lately Bass): cop curt i brillant sobre un greu rodó"});
/* Las Cadenas de fábrica con reparto, en catalán (8-dic-2026). */
Object.assign(PRESETS_CA_N, {"Multibanda de cuatro bandas": "Multibanda de quatre bandes", "Saturación en tres bandas": "Saturació en tres bandes", "Bajo: sub limpio y medios rotos": "Baix: sub net i mitjos trencats", "Batería: compresión por bandas": "Bateria: compressió per bandes", "Graves en mono, agudos abiertos": "Greus en mono, aguts oberts", "Reverb sin barro": "Reverb sense fang", "Eco sólo arriba": "Eco només a dalt", "Lo-fi por arriba": "Lo-fi per dalt", "Coro sin mover el bajo": "Cor sense moure el baix", "M/S: centro firme y ancho": "M/S: centre ferm i ample", "M/S: reverb en el Side": "M/S: reverb al Side", "M/S: Side con cinta": "M/S: Side amb cinta", "M/S: pad que se mueve": "M/S: pad que es mou", "M/S: eco de dub en el Side": "M/S: eco de dub al Side", "Moldeador de golpes": "Modelador de cops", "Batería: sala en los golpes": "Bateria: sala als cops", "Eco en los golpes": "Eco als cops", "Calor en el cuerpo": "Escalfor al cos", "Guitarra: púa clara y nube": "Guitarra: pua clara i núvol", "Bajo: mordida en el ataque": "Baix: mossegada a l'atac", "Lo-fi en los golpes": "Lo-fi als cops"});
Object.assign(PRESETS_CA_D, {"Cuatro bandas que suman plano, cada una con su compresor suave: aprieta la mezcla sin que una zona tire de las demás. COMPRESIÓN baja los cuatro umbrales; GRAVES y AIRE suben o bajan los extremos.": "Quatre bandes que sumen pla, cadascuna amb el seu compressor suau: estreny la mescla sense que una zona estiri les altres. COMPRESSIÓ abaixa els quatre llindars; GREUS i AIRE pugen o baixen els extrems.", "Graves por una cinta suave, medios por TapeLab y agudos con un recorte blando, cada zona a su medida y sumadas sin cambiar el balance. GRAVES, MEDIOS y AGUDOS empujan cada una.": "Greus per una cinta suau, mitjos per TapeLab i aguts amb un retall tou, cada zona a la seva mida i sumades sense canviar el balanç. GREUS, MITJOS i AGUTS empenyen cadascuna.", "Parte en 120 Hz: el sub, limpio y en mono, y por encima una distorsión de tabla que se oye en cualquier altavoz. MORDIDA la aprieta y MEDIOS la sube.": "Parteix a 120 Hz: el sub, net i en mono, i per sobre una distorsió de taula que se sent a qualsevol altaveu. MOSSEGADA l'estreny i MITJOS la puja.", "El bombo, el cuerpo y los platos, cada uno con su compresor: el bombo pega, la caja se sujeta y los platos suenan parejos. BOMBO y PLATOS los suben o bajan.": "El bombo, el cos i els plats, cadascun amb el seu compressor: el bombo pica, la caixa s'aguanta i els plats sonen parells. BOMBO i PLATS els pugen o els baixen.", "Por debajo de 150 Hz, todo al centro; por encima de 3 kHz, más ancho; en medio, nada cambia. ANCHURA abre o cierra los agudos.": "Per sota de 150 Hz, tot al centre; per sobre de 3 kHz, més ample; al mig, res no canvia. AMPLADA obre o tanca els aguts.", "La reverb sólo por encima de 300 Hz: espacio para todo lo demás sin que el bombo y el bajo se emborronen. ESPACIO sube la sala y COLA la alarga.": "La reverb només per sobre de 300 Hz: espai per a tota la resta sense que el bombo i el baix s'embrutin. ESPAI puja la sala i CUA l'allarga.", "Los ecos sólo por encima de 600 Hz: el bajo y el bombo quedan secos y lo de arriba rebota de lado a lado. ECO los sube y REPETICIONES alarga la cola.": "Els ecos només per sobre de 600 Hz: el baix i el bombo queden secs i el de dalt rebota d'un costat a l'altre. ECO els puja i REPETICIONS allarga la cua.", "Los graves enteros y, por encima de 400 Hz, doce bits sin filtro: grano de sampler sin perder el peso del bombo. BITS quita resolución y LO-FI sube la parte sucia.": "Els greus sencers i, per sobre de 400 Hz, dotze bits sense filtre: gra de sampler sense perdre el pes del bombo. BITS treu resolució i LO-FI puja la part bruta.", "Un coro lento y ancho sólo por encima de 250 Hz: el pad o la guitarra se abren y el grave sigue firme en el centro. CORO lo sube.": "Un cor lent i ample només per sobre de 250 Hz: el pad o la guitarra s'obren i el greu continua ferm al centre. COR el puja.", "El Mid con un pegamento 2:1 y el Side sin graves y con aire: la mezcla se ensancha sin que el centro se mueva. ANCHURA sube el Side y AIRE le da brillo.": "El Mid amb una cola 2:1 i el Side sense greus i amb aire: la mescla s'eixampla sense que el centre es mogui. AMPLADA puja el Side i AIRE li dona brillantor.", "La reverb sólo en el Side: el centro —voz, bombo, bajo— se queda seco y delante, y el espacio se abre alrededor. ESPACIO sube la sala y TAMAÑO la agranda.": "La reverb només al Side: el centre —veu, bombo, baix— es queda sec i al davant, i l'espai s'obre al voltant. ESPAI puja la sala i MIDA l'engrandeix.", "El Side por una cinta caliente y el Mid limpio: el estéreo gana grano y cuerpo sin ensuciar la voz ni el bajo. CINTA la empuja y ANCHURA sube el Side.": "El Side per una cinta calenta i el Mid net: l'estèreo guanya gra i cos sense embrutar la veu ni el baix. CINTA l'empeny i AMPLADA puja el Side.", "Un phaser lento sólo en el Side: el pad cambia de color por los bordes mientras el centro se queda quieto. MOVIMIENTO lo hace más hondo y ANCHURA sube el Side.": "Un phaser lent només al Side: el pad canvia de color per les vores mentre el centre es queda quiet. MOVIMENT el fa més fondo i AMPLADA puja el Side.", "El eco de cinta de dos cabezales con muelle sólo en el Side: los acordes se van por los costados y el centro no se emborrona. ECO lo sube y REPETICIONES alarga la cola.": "L'eco de cinta de dos capçals amb moll només al Side: els acords se'n van pels costats i el centre no s'embruta. ECO el puja i REPETICIONS allarga la cua.", "Separa el golpe de lo que suena después y deja subir o bajar cada parte: más ataque y menos sala, o al revés. GOLPE y COLA, de −6 a +6 dB.": "Separa el cop del que sona després i deixa pujar o baixar cada part: més atac i menys sala, o al revés. COP i CUA, de −6 a +6 dB.", "Sólo los golpes van a una sala corta: el kit gana espacio en cada ataque y las notas largas no se emborronan. SALA la sube y COLA sube o baja lo que sigue al golpe.": "Només els cops van a una sala curta: el kit guanya espai a cada atac i les notes llargues no s'embruten. SALA la puja i CUA puja o baixa el que segueix el cop.", "Ecos a semicorcheas sólo de los ataques: un patrón se espesa con rebotes claros y lo sostenido queda limpio. ECO los sube y REPETICIONES alarga la cola.": "Ecos a semicorxeres només dels atacs: un patró s'espesseix amb rebots clars i el que es manté queda net. ECO els puja i REPETICIONS allarga la cua.", "El golpe pasa limpio y lo que sigue va por una cinta caliente: calor y grosor sin redondear los ataques. CALOR empuja la cinta y CUERPO lo sube o lo baja.": "El cop passa net i el que segueix va per una cinta calenta: escalfor i gruix sense arrodonir els atacs. CALOR empeny la cinta i COS el puja o el baixa.", "La púa pasa seca y lo que suena después se va a una nube larga: los arpegios se oyen nítidos sobre su propio colchón. NUBE la sube y PÚA sube o baja los ataques.": "La pua passa seca i el que sona després se'n va a un núvol llarg: els arpegis se senten nítids sobre el seu propi matalàs. NÚVOL el puja i PUA puja o baixa els atacs.", "Sólo el ataque de cada nota pasa por una distorsión de tabla; el resto del bajo sigue redondo. MORDIDA la aprieta y ATAQUE sube o baja el golpe.": "Només l'atac de cada nota passa per una distorsió de taula; la resta del baix continua rodona. MOSSEGADA l'estreny i ATAC puja o baixa el cop.", "Los ataques por doce bits sin filtro y las colas limpias: el grano de sampler va en cada golpe sin ensuciar las notas largas. BITS quita resolución y GOLPE sube o baja los ataques.": "Els atacs per dotze bits sense filtre i les cues netes: el gra de sampler va a cada cop sense embrutar les notes llargues. BITS treu resolució i COP puja o baixa els atacs."});
/* Las Cadenas de instrumentos del 12-dic-2026, en catalán. */
Object.assign(PRESETS_CA_N, {"Bajo FM: sub firme y dientes": "Baix FM: sub ferm i dents", "Bajo de dos máquinas": "Baix de dues màquines", "Bajo de ondículas y fase": "Baix d'ondetes i fase", "Bajo de doo-wop con sub": "Baix de doo-wop amb sub", "Lead de 8 bits con eco": "Lead de 8 bits amb eco", "Lead de fase y FM": "Lead de fase i FM", "Soprano en la catedral": "Soprano a la catedral", "Pad de cristal y ondículas": "Pad de vidre i ondetes", "Coro infinito": "Cor infinit", "Pad ancho: centro firme, lados en nube": "Pad ample: centre ferm, costats en núvol", "Consola de 32 bits: cuerdas y coro": "Consola de 32 bits: cordes i cor", "Piano eléctrico de dos épocas": "Piano elèctric de dues èpoques", "Clavinet con wah": "Clavinet amb wah", "Chip: bajo y arpegio": "Chip: baix i arpegi", "Recreativa de 16 bits": "Recreativa de 16 bits", "Arpegio de 8 bits abierto": "Arpegi de 8 bits obert", "Órgano y coro de iglesia": "Orgue i cor d'església", "Gospel de domingo": "Gòspel de diumenge", "Órgano: centro seco, lados en sala": "Orgue: centre sec, costats en sala", "Órgano de ruedas y ondículas": "Orgue de rodes i ondetes", "Órgano de feria y calíope": "Orgue de fira i cal·líope", "Sección de metales de tres motores": "Secció de metalls de tres motors", "Cuerdas de cámara en capas": "Cordes de cambra en capes", "Pluck: golpe con eco, cuerpo en nube": "Pluck: cop amb eco, cos en núvol", "Stab de dub con OTT": "Stab de dub amb OTT", "Stab de órgano y coro house": "Stab d'orgue i cor house", "Campanas de cristal FM": "Campanes de vidre FM", "Gamelán en la niebla": "Gamelan a la boira", "Kalimba, balafón y FM": "Kalimba, balafó i FM", "Susurros en la niebla": "Xiuxiueigs a la boira", "Drone de monjes y ondículas": "Drone de monjos i ondetes", "Coro de robots": "Cor de robots"});
Object.assign(PRESETS_CA_D, {"Un bajo FM partido en 120 Hz: el sub, limpio y en mono, y por encima una distorsión de tabla que se oye en cualquier altavoz. MORDIDA aprieta la distorsión y MEDIOS la sube.": "Un baix FM partit a 120 Hz: el sub, net i en mono, i per sobre una distorsió de taula que se sent a qualsevol altaveu. MOSSEGADA estreny la distorsió i MITJOS la puja.", "Un bajo analógico de los ochenta con uno FM encima que le pone la punta, y un moldeador en la capa FM. FM la sube, CORTE abre el analógico y CUERPO alarga cada nota.": "Un baix analògic dels vuitanta amb un d'FM a sobre que li posa la punta, i un modelador a la capa FM. FM la puja, TALL obre l'analògic i COS allarga cada nota.", "Un Reese de ondículas y un bajo de distorsión de fase a la vez, con un moldeador que adelanta el golpe. FASE sube el segundo y CUERPO alarga cada nota.": "Un Reese d'ondetes i un baix de distorsió de fase alhora, amb un modelador que avança el cop. FASE puja el segon i COS allarga cada nota.", "El bajo cantado del coro de formantes con un seno grave debajo que lo sostiene: el bajo de un grupo vocal de los cincuenta, con suelo de club. SUB sube el seno y VOCAL cambia la vocal del cantante.": "El baix cantat del cor de formants amb un si greu a sota que l'aguanta: el baix d'un grup vocal dels cinquanta, amb terra de club. SUB puja el si i VOCAL canvia la vocal del cantant.", "Un lead de pulso estrecho de 8 bits y uno de PWM de un chip de sonido clásico al unísono, con un ping-pong. CHIP sube el segundo y ECO las repeticiones.": "Un lead de pols estret de 8 bits i un de PWM d'un xip de so clàssic a l'uníson, amb un ping-pong. XIP puja el segon i ECO les repeticions.", "Un lead de distorsión de fase y otro FM a la vez, por un eco de cinta. FM sube el segundo y ECO las repeticiones.": "Un lead de distorsió de fase i un altre d'FM alhora, per un eco de cinta. FM puja el segon i ECO les repeticions.", "Una soprano lírica sin eses que piquen, en un hall de concierto, sobre un lecho espectral de «ooh». LECHO lo sube y SALA la reverb.": "Una soprano lírica sense esses que piquin, en un hall de concert, sobre un llit espectral d'«ooh». LLIT el puja i SALA la reverb.", "Un pad espectral de cristal y un coro de ondículas que se pierde en una nube. ONDÍCULAS sube el coro, NUBE la reverb y BRILLO abre el espectro del pad.": "Un pad espectral de vidre i un cor d'ondetes que es perd en un núvol. ONDETES puja el cor, NÚVOL la reverb i BRILLANTOR obre l'espectre del pad.", "Un coro de formantes cantando «aah» sobre un coro espectral de catedral, con una placa que no se acaba. ESPECTRO sube el de catedral, COLA la placa y VOCAL cambia la vocal.": "Un cor de formants cantant «aah» sobre un cor espectral de catedral, amb una placa que no s'acaba. ESPECTRE puja el de catedral, CUA la placa i VOCAL canvia la vocal.", "Un pad analógico por un reparto M/S: el centro, apretado con compresión de tres bandas; los lados, con coro y una nube. LADOS los sube, PEGADA aprieta el centro y CORTE abre el filtro.": "Un pad analògic per un repartiment M/S: el centre, estret amb compressió de tres bandes; els costats, amb chorus i un núvol. COSTATS els puja, COP estreny el centre i TALL obre el filtre.", "Las cuerdas y el coro de una consola de 32 bits a la vez, por una compresión de tres bandas que las pega: la banda sonora de un juego de rol. COROS lo sube y PEGADA aprieta la mezcla.": "Les cordes i el cor d'una consola de 32 bits alhora, per una compressió de tres bandes que les enganxa: la banda sonora d'un joc de rol. COR el puja i COP estreny la mescla.", "Un piano eléctrico FM con coro y un moldeador que le suaviza el golpe, y uno de distorsión de fase por debajo. FASE sube el segundo, CORO el coro y GOLPE devuelve o quita el ataque.": "Un piano elèctric FM amb chorus i un modelador que li suavitza el cop, i un de distorsió de fase per sota. FASE puja el segon, COR el chorus i COP torna o treu l'atac.", "Un clavinet de distorsión de fase por un autowah y otro FM al lado: funk de los setenta con una mano. WAH abre el filtro y FM sube el segundo.": "Un clavinet de distorsió de fase per un autowah i un altre d'FM al costat: funk dels setanta amb una mà. WAH obre el filtre i FM puja el segon.", "El teclado partido en la nota 60: el triángulo de una consola de 8 bits por debajo y sus acordes arpegiados, con eco, por encima. ECO sube las repeticiones.": "El teclat partit a la nota 60: el triangle d'una consola de 8 bits per sota i els seus acords arpegiats, amb eco, per sobre. ECO puja les repeticions.", "El teclado partido en el Fa sostenido de la segunda octava: un bajo slap FM de 16 bits por debajo y sus metales, en una cabina, por encima. METALES los sube y CABINA la sala.": "El teclat partit al Fa sostingut de la segona octava: un baix slap FM de 16 bits per sota i els seus metalls, en una cabina, per sobre. METALLS els puja i CABINA la sala.", "Los acordes arpegiados del chip de sonido de un ordenador de los ochenta, con los graves en mono y los agudos abiertos. ANCHURA abre o cierra los agudos.": "Els acords arpegiats del xip de so d'un ordinador dels vuitanta, amb els greus en mono i els aguts oberts. AMPLADA obre o tanca els aguts.", "El órgano de ruedas en registro de himno y un coro de catedral detrás, en su nave. COROS sube las voces, NAVE alarga la sala y ALTAVOZ cambia la velocidad del altavoz giratorio.": "L'orgue de rodes en registre d'himne i un cor de catedral al darrere, a la seva nau. COR puja les veus, NAU allarga la sala i ALTAVEU canvia la velocitat de l'altaveu giratori.", "Órgano de gospel apretado por una compresión de tres bandas y un coro que contesta. COROS lo sube y PEGADA aprieta el órgano.": "Orgue de gòspel estret per una compressió de tres bandes i un cor que contesta. COR el puja i COP estreny l'orgue.", "El órgano de jazz por un reparto M/S: el centro queda seco y delante, y sólo los lados se van a la reverb. LADOS sube la sala de los lados y ALTAVOZ cambia la velocidad del altavoz giratorio.": "L'orgue de jazz per un repartiment M/S: el centre queda sec i al davant, i només els costats van a la reverb. COSTATS puja la sala dels costats i ALTAVEU canvia la velocitat de l'altaveu giratori.", "El órgano de ruedas clásico con un órgano de ondículas por debajo que le da cuerpo y brillo. ONDÍCULAS lo sube y ALTAVOZ cambia la velocidad del giratorio.": "L'orgue de rodes clàssic amb un orgue d'ondetes per sota que li dona cos i brillantor. ONDETES el puja i ALTAVEU canvia la velocitat del giratori.", "La calíope del órgano de ruedas y un órgano de feria FM al unísono: un tiovivo de pueblo. FM sube el de feria y ALTAVOZ cambia la velocidad del giratorio.": "La cal·líope de l'orgue de rodes i un orgue de fira FM a l'uníson: uns cavallets de poble. FM puja el de fira i ALTAVEU canvia la velocitat del giratori.", "Metales analógicos, FM y de distorsión de fase tocando la misma sección, cada uno con su color. FM y FASE suben cada capa y CORTE abre los analógicos.": "Metalls analògics, FM i de distorsió de fase tocant la mateixa secció, cadascun amb el seu color. FM i FASE pugen cada capa i TALL obre els analògics.", "Cuerdas espectrales, analógicas y de distorsión de fase tocando juntas en una sala de concierto. ARCO sube las analógicas, FASE las de fase y SALA la reverb.": "Cordes espectrals, analògiques i de distorsió de fase tocant juntes en una sala de concert. ARC puja les analògiques, FASE les de fase i SALA la reverb.", "Un laúd FM por un reparto de transitorio y cuerpo: el golpe de la púa rebota en un ping-pong y el cuerpo se queda en una nube. ECO sube los rebotes y NUBE la reverb del cuerpo.": "Un llaüt FM per un repartiment de transitori i cos: el cop de la pua rebota en un ping-pong i el cos es queda en un núvol. ECO puja els rebots i NÚVOL la reverb del cos.", "Un stab FM por el eco de cinta de los stabs y una compresión de tres bandas que levanta las colas: cada repetición suena tan fuerte como el golpe. ECO sube las repeticiones y COLAS la compresión.": "Un stab FM per l'eco de cinta dels stabs i una compressió de tres bandes que aixeca les cues: cada repetició sona tan fort com el cop. ECO puja les repeticions i CUES la compressió.", "El stab de órgano house FM con un golpe de coro encima, pegados con una compresión de tres bandas. COROS lo sube y PEGADA aprieta la mezcla.": "El stab d'orgue house FM amb un cop de cor a sobre, enganxats amb una compressió de tres bandes. COR el puja i COP estreny la mescla.", "Una campana de cristal FM y otra espectral, con un eco de blancas. ESPECTRO sube la segunda y ECO las repeticiones.": "Una campana de vidre FM i una altra d'espectral, amb un eco de blanques. ESPECTRE puja la segona i ECO les repeticions.", "Tres gamelanes a la vez —dos FM y uno espectral— en una nube: metales de templo que se mezclan solos. ESPECTRO y BRONCE suben cada capa y NUBE la reverb.": "Tres gamelans alhora —dos d'FM i un d'espectral— en un núvol: metalls de temple que es barregen sols. ESPECTRE i BRONZE pugen cada capa i NÚVOL la reverb.", "Una kalimba, un balafón y otra kalimba FM en una sala de madera, con un moldeador que alarga la cola de la FM. BALAFÓN y FM suben cada una y SALA la reverb.": "Una kalimba, un balafó i una altra kalimba FM en una sala de fusta, amb un modelador que allarga la cua de la FM. BALAFÓ i FM pugen cadascuna i SALA la reverb.", "Un viento de voces sin eses que silben y una neblina espectral, en una nube. NEBLINA la sube, ESES doma más o menos los silbidos y NUBE la reverb.": "Un vent de veus sense esses que xiulin i una boirina espectral, en un núvol. BOIRINA la puja, ESSES doma més o menys els xiulets i NÚVOL la reverb.", "Un zumbido de monjes, un pad de ondículas que se funde y un drone espectral de catedral, en una nube. Mantén una nota grave. ONDÍCULAS y ESPECTRO suben cada capa y NUBE la reverb.": "Un brunzit de monjos, un pad d'ondetes que es fon i un drone espectral de catedral, en un núvol. Mantén una nota greu. ONDETES i ESPECTRE pugen cada capa i NÚVOL la reverb.", "Una voz de robot de formantes por un phaser, una voz de distorsión de fase y la voz sintetizada de una consola portátil: un coro de máquinas. FASE y CHIP suben cada capa y PHASER lo hace girar más.": "Una veu de robot de formants per un phaser, una veu de distorsió de fase i la veu sintetitzada d'una consola portàtil: un cor de màquines. FASE i XIP pugen cada capa i PHASER el fa girar més."});
/* Los nombres en catalán del banco de fábrica de Cadenas (RACKS · LOS PRESETS). */
Object.assign(PRESETS_CA_N, {"Compresión en paralelo": "Compressió en paral·lel", "Reverb en paralelo": "Reverb en paral·lel", "Graves y agudos": "Greus i aguts", "Eco a dos lados": "Eco a dos costats", "Coro ancho": "Cor ample", "Bajo y pad": "Baix i pad", "Capas": "Capes", "Suave y fuerte": "Suau i fort"});
/* ============================ CARPETA DE DAWNING ============================
   Pedido por Lord Labsubs el 6-dic-2026: «la primera vez que se abre DAWning,
   que pregunte por crear su propia carpeta donde se colocarían las grabaciones
   temporales, etc. Por defecto, que sugiera la ruta dentro de la carpeta de
   usuario, Music, y que cree dentro la carpeta DAWning. Dentro ya se crearían
   carpetas para grabaciones temporales, presets, plantillas propias, etc.».

   · LA PRIMERA VEZ (nada en IndexedDB ni en `localStorage`), un diálogo lo
     propone. «Crear la carpeta…» abre el selector de carpetas del sistema ya
     en Música (`startIn: 'music'`); lo elegido es el SITIO: dentro se crea
     «DAWning», salvo que lo elegido ya se llame así. El navegador no deja
     crear una carpeta en una ruta sin que la elija la persona: por eso el
     selector y no una ruta escrita.
   · DENTRO, `DWC_SUBS`: Grabaciones (las tomas del motor nativo de DAWning
     para Mac), Temporales (la zona de trabajo de CLIPS DEL DISCO: lo largo
     sin archivo y las copias de trabajo de los comprimidos), Presets y
     Plantillas. Los nombres son de disco y no se traducen, como «Plantillas»
     y «Grabaciones» ya antes.
   · QUIÉN LA USA: `clipZonaRaiz` (Temporales; sin ella, el OPFS o la carpeta
     de trabajo elegida a mano, como antes), la carpeta de presets (Presets, sólo si
     no había ya una elegida: la de antes se respeta) y las plantillas propias
     (se guardan en Plantillas; se siguen leyendo también de la subcarpeta
     Plantillas de la carpeta de presets).
   · EL PERMISO: el asa vive en IndexedDB (`'sesion'`/`carpetaDawning`). Si al
     arrancar no hay permiso (Chrome sin «Permitir en cada visita»), queda en
     `pedir` y lo de arriba sigue como si no la hubiera hasta que un gesto lo
     da: Archivo ▸ Carpeta de DAWning…, guardar una plantilla o el aviso de
     la zona de trabajo.
   · DAWNING PARA MAC: la página no sabe rutas. Deja en la carpeta un
     `.dawning-carpeta` con una ficha al azar y la carcasa
     (`dawningNativo.carpeta.fijar`) la busca —en lo último que pidió permiso
     de carpeta y en los sitios de costumbre— y apunta la ruta: el motor
     escribe las tomas en su Grabaciones desde el próximo arranque.
   · Las pruebas automáticas (`navigator.webdriver`) no ven el diálogo de la
     primera vez: `DWC_PREGUNTAR = true` lo vuelve a poner.
   ========================================================================== */
const DWC_NOMBRE = 'DAWning';
const DWC_SUBS = ['Grabaciones', 'Temporales', 'Presets', 'Plantillas', 'Proyectos', 'DUSKing'];   // Proyectos: donde arranca ⌘S (GUARDAR UN PROYECTO NUEVO)
const DWC_LS = 'dawning.carpetaDawning';          // 'hecha' · 'no'
const DWC = { dir: null, estado: 'nada', ruta: null };   // estado: nada · pedir · abierta
let DWC_PREGUNTAR = !(typeof navigator !== 'undefined' && navigator.webdriver);
const dwcHay = () => typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
const dwcNativo = () => { const N = typeof window !== 'undefined' && window.dawningNativo; return N && N.carpeta ? N : null; };

/* Una subcarpeta (se crea si falta). Null sin carpeta o sin permiso. */
async function dwcSub(nombre) {
  if (DWC.estado !== 'abierta' || !DWC.dir) return null;
  try { return await DWC.dir.getDirectoryHandle(nombre, { create: true }); } catch (e) { return null; }
}
/* Para la zona de trabajo (CLIPS DEL DISCO). */
const dwcZona = () => dwcSub('Temporales');

async function dwcArrancar() {
  if (!dwcHay()) return;
  let h = null;
  try { h = await idbLeer('sesion', 'carpetaDawning'); } catch (e) { globalThis.calla?.(e) }
  if (h) {
    DWC.dir = h;
    let per = 'prompt';
    try { per = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; } catch (e) { globalThis.calla?.(e) }
    if (per === 'granted') await dwcAbierta(false); else DWC.estado = 'pedir';
    return;
  }
  let ya = null;
  try { ya = localStorage.getItem(DWC_LS); } catch (e) { globalThis.calla?.(e) }
  if (ya || !DWC_PREGUNTAR) return;
  /* Detrás de lo que salga al arrancar (Sesión sin guardar): se espera a que
     no haya ningún diálogo abierto. */
  await new Promise(r => setTimeout(r, 1500));
  for (let i = 0; i < 900 && $('#veil').classList.contains('on'); i++) await new Promise(r => setTimeout(r, 1000));
  if (DWC.estado === 'nada' && !$('#veil').classList.contains('on')) dwcDialogo(true);
}

/* Elegir el sitio (con el gesto de un clic) y crear la carpeta dentro. */
async function dwcElegir() {
  if (!dwcHay()) { toast(T('Este navegador no deja elegir carpetas'), 6000); return false; }
  let h;
  try { h = await window.showDirectoryPicker({ id: 'dawning-carpeta', mode: 'readwrite', startIn: 'music' }); }
  catch (e) { return false; }
  let raiz = h;
  try { if (h.name.toLowerCase() !== DWC_NOMBRE.toLowerCase()) raiz = await h.getDirectoryHandle(DWC_NOMBRE, { create: true }); }
  catch (e) { toast(T('No se pudo crear la carpeta: ') + (e.message || e), 6000); return false; }
  DWC.dir = raiz; DWC.ruta = null;
  try { await idbGuardar('sesion', 'carpetaDawning', raiz); } catch (e) { globalThis.calla?.(e) }
  try { localStorage.setItem(DWC_LS, 'hecha'); } catch (e) { globalThis.calla?.(e) }
  if (!await dwcAbierta(true)) { toast(T('No se pudo crear la carpeta: ') + T('sin permiso para escribir en ella'), 6000); return false; }
  toast(T('Carpeta de DAWning: «{x}»').replace('{x}', raiz === h ? raiz.name : h.name + ' ▸ ' + raiz.name), 5000);
  return true;
}
/* Volver a pedir el permiso de la recordada. Tiene que venir de un gesto. */
async function dwcReabrir() {
  if (!DWC.dir) return dwcElegir();
  let per = 'denied';
  try { per = await DWC.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { globalThis.calla?.(e) }
  if (per !== 'granted') { toast(T('Sin permiso para la carpeta de DAWning'), 5000); return false; }
  return dwcAbierta(false);
}

/* Con permiso: las subcarpetas, y quien la usa se entera. */
async function dwcAbierta(nueva) {
  for (const s of DWC_SUBS) {
    try { await DWC.dir.getDirectoryHandle(s, { create: true }); }
    catch (e) { DWC.estado = 'pedir'; return false; }
  }
  DWC.estado = 'abierta';
  if (typeof nfeLeer === 'function') nfeLeer().then(() => renderBrowser()).catch(e => { globalThis.calla?.(e) });   // FAVORITOS Y ETIQUETAS: los de la carpeta
  /* Los presets: Presets, si no había ya una carpeta elegida. */
  let pre = PRE.dir;
  if (!pre) { try { pre = await idbLeer('sesion', 'carpetaPresets'); } catch (e) { globalThis.calla?.(e) } }
  if (!pre) {
    try {
      PRE.dir = await DWC.dir.getDirectoryHandle('Presets');
      try { await idbGuardar('sesion', 'carpetaPresets', PRE.dir); } catch (e) { globalThis.calla?.(e) }
      await presetLeer();
    } catch (e) { globalThis.calla?.(e) }
  } else await plantillasLeer();
  /* La zona de trabajo: si aún no ha escrito nada en esta sesión, a Temporales. */
  if (CLIP_ZONA.raiz && !CLIP_ZONA.ses) CLIP_ZONA.raiz = null;
  await dwcAvisarCarcasa(nueva);
  return true;
}

/* DAWning para Mac: que la carcasa sepa la ruta (la página no la ve). */
async function dwcAvisarCarcasa(nueva) {
  const N = dwcNativo();
  if (DUSK || !N || DWC.estado !== 'abierta') return;       // la ruta es para las tomas del motor nativo: la fija DAWning
  const ficha = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  try {
    const fh = await DWC.dir.getFileHandle('.dawning-carpeta', { create: true });
    const w = await fh.createWritable(); await w.write(ficha); await w.close();
  } catch (e) { return; }
  let r = null;
  try { r = await N.carpeta.fijar(ficha, DWC.dir.name); } catch (e) { globalThis.calla?.(e) }
  DWC.ruta = (r && r.raiz) || null;
  if (!nueva) return;
  if (!DWC.ruta) toast(T('DAWning para Mac no ha encontrado la carpeta en el disco: las tomas del motor nativo siguen yendo a Música ▸ DAWning ▸ Grabaciones.'), 9000);
  else if (r.proxima && r.proxima !== r.grabaciones)
    toast(T('Las tomas del motor nativo irán a «{x}» desde la próxima vez que abras DAWning.').replace('{x}', r.proxima), 9000);
}

/* Archivo ▸ Carpeta de DAWning…, y la primera vez. */
function dwcDialogo(primera) {
  if (!dwcHay()) {
    modal('Carpeta de DAWning', `<p>${T('Este navegador no deja elegir carpetas. Con Chrome o Edge, o con DAWning para Mac, DAWning guarda en una carpeta suya las grabaciones temporales, los presets y las plantillas.')}</p>`, []);
    return;
  }
  const subs = `<ul>
    <li>${T('<b translate=no>Grabaciones</b> — las tomas que graba DAWning para Mac con el motor nativo, hasta que las guardas en un proyecto.')}</li>
    <li>${T('<b translate=no>Temporales</b> — lo que DAWning escribe mientras trabajas y no está en ningún archivo: las tomas largas grabadas en el navegador, Consolidar, invertir, Separar stems y las copias de trabajo de los MP3, FLAC y demás comprimidos. DAWning lo limpia solo.')}</li>
    <li>${T('<b translate=no>Presets</b> — tus presets, si no tenías ya una carpeta de presets.')}</li>
    <li>${T('<b translate=no>Plantillas</b> — tus plantillas de proyecto.')}</li>
    <li>${T('<b translate=no>Proyectos</b> — donde DAWning propone guardar tus proyectos.')}</li>
    <li>${T('<b translate=no>DUSKing</b> — tus discos, cada uno en su carpeta.')}</li>
  </ul>`;
  const N = dwcNativo();
  if (DWC.estado === 'abierta') {
    const donde = DWC.ruta ? `<code translate="no">${escHtml(DWC.ruta)}</code>` : `«<b translate="no">${escHtml(DWC.dir.name)}</b>»`;
    const botones = [['Elegir otra…', async () => { closeModal(); await dwcElegir(); }]];
    if (N && N.carpeta.abrir) botones.unshift(['Mostrar en el Finder', () => { N.carpeta.abrir(); }, true]);
    modal('Carpeta de DAWning', `<p>${T('La carpeta de DAWning es {x}. Dentro:').replace('{x}', donde)}</p>${subs}
      <div class="note-box">${T('Elegir otra no mueve nada: lo que ya hay se queda donde está.')}</div>`, botones);
    return;
  }
  if (DWC.estado === 'pedir' && DWC.dir) {
    modal('Carpeta de DAWning', `<p>${T('DAWning tiene su carpeta «{x}», pero el navegador necesita tu permiso para volver a usarla.').replace('{x}', escHtml(DWC.dir.name))}</p>${subs}`, [
      ['Dar permiso', async () => { closeModal(); if (await dwcReabrir()) toast(T('Carpeta de DAWning: «{x}»').replace('{x}', DWC.dir.name), 4000); }, true],
      ['Elegir otra…', async () => { closeModal(); await dwcElegir(); }]
    ]);
    return;
  }
  const preNota = PRE.dir ? `<div class="note-box">${T('Tu carpeta de presets «{x}» se queda como está.').replace('{x}', escHtml(PRE.dir.name))}</div>` : '';
  const botones = [
    ['Crear la carpeta…', async () => { closeModal(); await dwcElegir(); }, true],
    ['Más tarde', () => closeModal()]
  ];
  if (primera) botones.push(['No volver a preguntar', () => {
    try { localStorage.setItem(DWC_LS, 'no'); } catch (e) { globalThis.calla?.(e) }
    closeModal(); toast(T('Puedes crearla cuando quieras en Archivo ▸ Carpeta de DAWning…'), 6000);
  }]);
  modal('Carpeta de DAWning', `
    <p>${T('DAWning guarda en una carpeta suya lo que no va dentro de un proyecto: las grabaciones temporales, tus presets y tus plantillas.')}</p>
    <p>${T('Te propongo crearla en tu carpeta <b>Música</b>. La ventana que se abre ya está en Música: acéptala sin entrar en ninguna carpeta y DAWning creará dentro <b translate=no>DAWning</b>, con estas carpetas:')}</p>
    ${subs}
    <div class="note-box">${T('¿Otro sitio? Elige la carpeta que quieras y «DAWning» se crea dentro; si eliges una que ya se llama DAWning, se usa esa.')}</div>
    ${preNota}`, botones);
}

/* CARPETA DE DAWNING · su inglés y su catalán */
Object.assign(EN, {
  'Carpeta de DAWning': 'DAWning folder',
  'Carpeta de DAWning…': 'DAWning folder…',
  'Carpeta de DAWning: «{x}»': 'DAWning folder: «{x}»',
  'Este navegador no deja elegir carpetas': 'This browser does not let you choose folders',
  'No se pudo crear la carpeta: ': 'The folder could not be created: ',
  'sin permiso para escribir en ella': 'no permission to write to it',
  'Sin permiso para la carpeta de DAWning': 'No permission for the DAWning folder',
  'DAWning para Mac no ha encontrado la carpeta en el disco: las tomas del motor nativo siguen yendo a Música ▸ DAWning ▸ Grabaciones.': 'DAWning for Mac could not find the folder on disk: takes from the native engine still go to Music ▸ DAWning ▸ Grabaciones.',
  'Las tomas del motor nativo irán a «{x}» desde la próxima vez que abras DAWning.': 'Takes from the native engine will go to «{x}» from the next time you open DAWning.',
  'Este navegador no deja elegir carpetas. Con Chrome o Edge, o con DAWning para Mac, DAWning guarda en una carpeta suya las grabaciones temporales, los presets y las plantillas.': 'This browser does not let you choose folders. With Chrome or Edge, or with DAWning for Mac, DAWning keeps temporary recordings, presets and templates in a folder of its own.',
  '<b translate=no>Grabaciones</b> — las tomas que graba DAWning para Mac con el motor nativo, hasta que las guardas en un proyecto.': '<b translate=no>Grabaciones</b> — the takes DAWning for Mac records with the native engine, until you save them in a project.',
  '<b translate=no>Temporales</b> — lo que DAWning escribe mientras trabajas y no está en ningún archivo: las tomas largas grabadas en el navegador, Consolidar, invertir, Separar stems y las copias de trabajo de los MP3, FLAC y demás comprimidos. DAWning lo limpia solo.': '<b translate=no>Temporales</b> — what DAWning writes while you work and is not in any file: long takes recorded in the browser, Consolidate, reverse, Separate stems and the working copies of MP3, FLAC and other compressed files. DAWning cleans it up by itself.',
  '<b translate=no>Presets</b> — tus presets, si no tenías ya una carpeta de presets.': '<b translate=no>Presets</b> — your presets, if you did not already have a presets folder.',
  '<b translate=no>Plantillas</b> — tus plantillas de proyecto.': '<b translate=no>Plantillas</b> — your project templates.',
  'Mostrar en el Finder': 'Show in Finder',
  'Elegir otra…': 'Choose another…',
  'La carpeta de DAWning es {x}. Dentro:': 'The DAWning folder is {x}. Inside:',
  'Elegir otra no mueve nada: lo que ya hay se queda donde está.': 'Choosing another moves nothing: what is already there stays where it is.',
  'DAWning tiene su carpeta «{x}», pero el navegador necesita tu permiso para volver a usarla.': 'DAWning has its folder «{x}», but the browser needs your permission to use it again.',
  'Dar permiso': 'Give permission',
  'Tu carpeta de presets «{x}» se queda como está.': 'Your presets folder «{x}» stays as it is.',
  'Crear la carpeta…': 'Create the folder…',
  'Más tarde': 'Later',
  'No volver a preguntar': 'Do not ask again',
  'Puedes crearla cuando quieras en Archivo ▸ Carpeta de DAWning…': 'You can create it whenever you like in File ▸ DAWning folder…',
  'DAWning guarda en una carpeta suya lo que no va dentro de un proyecto: las grabaciones temporales, tus presets y tus plantillas.': 'DAWning keeps what does not go inside a project in a folder of its own: temporary recordings, your presets and your templates.',
  'Te propongo crearla en tu carpeta <b>Música</b>. La ventana que se abre ya está en Música: acéptala sin entrar en ninguna carpeta y DAWning creará dentro <b translate=no>DAWning</b>, con estas carpetas:': 'I suggest creating it in your <b>Music</b> folder. The window that opens is already in Music: accept it without going into any folder and DAWning will create <b translate=no>DAWning</b> inside, with these folders:',
  '¿Otro sitio? Elige la carpeta que quieras y «DAWning» se crea dentro; si eliges una que ya se llama DAWning, se usa esa.': 'Somewhere else? Choose any folder and «DAWning» is created inside it; if you choose one already called DAWning, that one is used.',
  'Se guarda en «Plantillas», dentro de la carpeta de DAWning.': 'It is saved in «Plantillas», inside the DAWning folder.',
  'Al guardar, DAWning te pedirá permiso para volver a abrir su carpeta.': 'When saving, DAWning will ask your permission to open its folder again.',
  'Hay audio largo en memoria. DAWning puede leerlo del disco, desde su carpeta, y dejar la memoria libre.': 'There is long audio in memory. DAWning can read it from disk, from its folder, and free the memory.',
  'Dar permiso a «{x}»': 'Give permission to «{x}»',
});
Object.assign(CATALA, {
  'Carpeta de DAWning': 'Carpeta de DAWning',
  'Carpeta de DAWning…': 'Carpeta de DAWning…',
  'Carpeta de DAWning: «{x}»': 'Carpeta de DAWning: «{x}»',
  'Este navegador no deja elegir carpetas': 'Aquest navegador no deixa triar carpetes',
  'No se pudo crear la carpeta: ': "No s'ha pogut crear la carpeta: ",
  'sin permiso para escribir en ella': 'sense permís per escriure-hi',
  'Sin permiso para la carpeta de DAWning': 'Sense permís per a la carpeta de DAWning',
  'DAWning para Mac no ha encontrado la carpeta en el disco: las tomas del motor nativo siguen yendo a Música ▸ DAWning ▸ Grabaciones.': 'DAWning per a Mac no ha trobat la carpeta al disc: les preses del motor natiu continuen anant a Música ▸ DAWning ▸ Grabaciones.',
  'Las tomas del motor nativo irán a «{x}» desde la próxima vez que abras DAWning.': 'Les preses del motor natiu aniran a «{x}» a partir de la propera vegada que obris DAWning.',
  'Este navegador no deja elegir carpetas. Con Chrome o Edge, o con DAWning para Mac, DAWning guarda en una carpeta suya las grabaciones temporales, los presets y las plantillas.': 'Aquest navegador no deixa triar carpetes. Amb Chrome o Edge, o amb DAWning per a Mac, DAWning desa en una carpeta seva les gravacions temporals, els presets i les plantilles.',
  '<b translate=no>Grabaciones</b> — las tomas que graba DAWning para Mac con el motor nativo, hasta que las guardas en un proyecto.': '<b translate=no>Grabaciones</b> — les preses que grava DAWning per a Mac amb el motor natiu, fins que les deses en un projecte.',
  '<b translate=no>Temporales</b> — lo que DAWning escribe mientras trabajas y no está en ningún archivo: las tomas largas grabadas en el navegador, Consolidar, invertir, Separar stems y las copias de trabajo de los MP3, FLAC y demás comprimidos. DAWning lo limpia solo.': "<b translate=no>Temporales</b> — el que DAWning escriu mentre treballes i no és a cap fitxer: les preses llargues gravades al navegador, Consolidar, invertir, Separar stems i les còpies de treball dels MP3, FLAC i altres comprimits. DAWning ho neteja sol.",
  '<b translate=no>Presets</b> — tus presets, si no tenías ya una carpeta de presets.': '<b translate=no>Presets</b> — els teus presets, si no tenies ja una carpeta de presets.',
  '<b translate=no>Plantillas</b> — tus plantillas de proyecto.': '<b translate=no>Plantillas</b> — les teves plantilles de projecte.',
  'Mostrar en el Finder': 'Mostrar al Finder',
  'Elegir otra…': "Triar-ne una altra…",
  'La carpeta de DAWning es {x}. Dentro:': 'La carpeta de DAWning és {x}. A dins:',
  'Elegir otra no mueve nada: lo que ya hay se queda donde está.': "Triar-ne una altra no mou res: el que ja hi ha es queda on és.",
  'DAWning tiene su carpeta «{x}», pero el navegador necesita tu permiso para volver a usarla.': 'DAWning té la seva carpeta «{x}», però el navegador necessita el teu permís per tornar-la a fer servir.',
  'Dar permiso': 'Donar permís',
  'Tu carpeta de presets «{x}» se queda como está.': 'La teva carpeta de presets «{x}» es queda com està.',
  'Crear la carpeta…': 'Crear la carpeta…',
  'Más tarde': 'Més tard',
  'No volver a preguntar': 'No tornar a preguntar',
  'Puedes crearla cuando quieras en Archivo ▸ Carpeta de DAWning…': 'La pots crear quan vulguis a Fitxer ▸ Carpeta de DAWning…',
  'DAWning guarda en una carpeta suya lo que no va dentro de un proyecto: las grabaciones temporales, tus presets y tus plantillas.': "DAWning desa en una carpeta seva el que no va dins d'un projecte: les gravacions temporals, els teus presets i les teves plantilles.",
  'Te propongo crearla en tu carpeta <b>Música</b>. La ventana que se abre ya está en Música: acéptala sin entrar en ninguna carpeta y DAWning creará dentro <b translate=no>DAWning</b>, con estas carpetas:': "Et proposo crear-la a la teva carpeta <b>Música</b>. La finestra que s'obre ja és a Música: accepta-la sense entrar a cap carpeta i DAWning hi crearà <b translate=no>DAWning</b>, amb aquestes carpetes:",
  '¿Otro sitio? Elige la carpeta que quieras y «DAWning» se crea dentro; si eliges una que ya se llama DAWning, se usa esa.': "Un altre lloc? Tria la carpeta que vulguis i «DAWning» s'hi crea a dins; si en tries una que ja es diu DAWning, es fa servir aquesta.",
  'Se guarda en «Plantillas», dentro de la carpeta de DAWning.': 'Es desa a «Plantillas», dins de la carpeta de DAWning.',
  'Al guardar, DAWning te pedirá permiso para volver a abrir su carpeta.': 'En desar, DAWning et demanarà permís per tornar a obrir la seva carpeta.',
  'Hay audio largo en memoria. DAWning puede leerlo del disco, desde su carpeta, y dejar la memoria libre.': "Hi ha àudio llarg a la memòria. DAWning el pot llegir del disc, des de la seva carpeta, i deixar la memòria lliure.",
  'Dar permiso a «{x}»': 'Donar permís a «{x}»',
});

})(); // ── fin de los nombres propios
