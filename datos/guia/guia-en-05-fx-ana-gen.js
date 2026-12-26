  'fx-bandito': { t: 'Bandito', busca: 'fixed filter bank moog 914 bands half octave sequencer pattern steps resonance formants',
    h: `<p><b>Bandito</b> is a <b>fixed filter bank</b> after the <b>Moog 914</b>: twelve bands half an octave apart, from 125 Hz to 5.6 kHz —those on the unit's panel—, plus a <b>low pass</b> below and a <b>high pass</b> above. Each band has its slider, from <b>OFF</b> to +12 dB. With all of them at 0 dB the bank is almost flat —it ripples around ±1 dB, like the original, which was not quite flat either—; lowering some and leaving others sculpts the timbre by zones, which is what a 914 is for: taking the body out of a snare, putting a voice on the phone or pulling out a formant.</p>
   <p>Each band is a fourth-order band pass, and they alternate in polarity, as in a crossover: that way the sum of the fourteen barely ripples. <b>Resonance</b>, which the unit does not have, narrows the twelve bands, from almost an octave to little more than a whole tone: the open bank stops being flat and becomes a comb of twelve peaks.</p>
   <h3>The pattern and the sequence</h3>
   <p>The <b>PATTERN</b> is a grid of fourteen rows —the high pass at the top, the low pass at the bottom— by sixteen steps. <b>Click</b> a cell to turn it on or off, and <b>drag</b> to paint the same on the ones around it. With <b>SEQUENCE</b> on, each step lights its bands: the lit ones rise by the <b>Boost</b> and the others drop by what <b>Focus</b> says —at 100 %, they go silent—. A sweep of bands turns anything into a talking voice or an arpeggio of formants.</p>
   <ul>
     <li><b>Division</b>: how long a step lasts, from four bars to 1/32 with its triplets. <b>Steps</b>: how many it uses, from 1 to 16.</li>
     <li><b>Direction</b>: <b>FORWARD</b>, <b>REVERSE</b>, <b>ALTERNATE</b> —back and forth without repeating the ends— and <b>RANDOM</b>, which shuffles the order, but always the same way.</li>
     <li><b>Glide</b>: how long a band takes to reach its level when the step changes. At a few milliseconds, hard cuts; at hundreds, the bands blend.</li>
     <li><b>Random</b>, the one with the die, rolls the whole pattern —one band per step and sometimes two— without touching the levels, the length or the division.</li>
   </ul>
   <div class="gnota">With the project playing, the step comes from the transport position: the same beat always falls on the same step, live and when exporting, and jumping around the arrangement does not throw anything off. With the project stopped it runs free at the project tempo, so you can hear it while adjusting. The column that is playing lights up in the grid. The steps are not automated; the levels, the sequence and the rest are.</div>
   <h3>Drive</h3>
   <p><b>Drive</b> runs what comes out of the bank through one of <b>RetrAmp</b>'s preamps —the same ones, not lookalikes—, chosen with the button below: <b>CLASS A</b> (after the Neve 1073: even, fat and the one that saturates the lows most), <b>DISCRETE</b> (from the API 312: more headroom, a harder knee and odd harmonics), <b>VALVE</b> (Universal Audio's 610, in its modern voice) and <b>CONSOLE</b> (an SSL E-series channel: clean almost to the end and then hard). The knob is the gain going into the preamp, from <b>OFF</b> to +30 dB, and the preamp's output gives the same back, so turning it up changes the character and not the volume: with mix material, up to about +18 dB the level barely moves, and at +30 it drops some 2 dB, which is what the saturation eats.</p>
   <p>It sits <b>after</b> the bands and before the Mix, so what drives the preamp is what the sliders let through: with the sequence running, the bands raised by the Boost push harder than the ones lowered by Focus, and the saturation moves with the pattern. At +12 dB it reads as colour; at +24, it is distortion.</p>
   <p><b>Mix</b> blends the filtered signal with the dry one and <b>Output</b> sets the level.</p>
   <div class="gnota">The preamps work at four times the sample rate, and that delays <b>36 samples</b> —under a millisecond—, with Drive OFF too: the latency does not change with the knob and DAWning's latency compensation absorbs it. When OFF nothing is computed and what comes out is the bank as it is, delayed. Changing preamp with the project playing crossfades one into the other without jumps.</div>`,
    notas: {
      l1: 'The level of a band, from OFF to +12 dB. There are fourteen: the low pass, the twelve bands from 125 Hz to 5.6 kHz and the high pass.',
      res: 'Narrows the twelve bands, from almost an octave to little more than a whole tone. At 0, the open bank is almost flat.',
      mix: 'The filtered signal against the dry one.',
      out: 'The output level.',
      seq: 'Turns the sequence on: each step of the pattern boosts its bands and lowers the others.',
      dir: 'Which way it goes through the steps. ALTERNATE goes back and forth without repeating the ends; RANDOM shuffles the order, but always the same way.',
      div: 'How long a step lasts, from four bars to 1/32 with its triplets.',
      pasos: 'How many steps of the pattern it uses, from 1 to 16.',
      glide: 'How long a band takes to reach its level when the step changes.',
      realce: 'How much the lit bands rise on the step that is playing.',
      foco: 'How much the others drop: at 100 %, they go silent.',
      drv: 'The gain going into the preamp, from OFF to +30 dB. The preamp output gives it back, so it changes the character and not the volume.',
      dmod: 'The Drive preamp: CLASS A, DISCRETE, VALVE or CONSOLE, RetrAmp\'s.',
      s1: 'The bands lit on a step, one bit per band. There are sixteen alike, and they are painted on the PATTERN grid.'
    } },

  'fx-eqres': { t: 'EQRes', busca: 'resonance suppressor soothe resonance spectral dynamic equaliser equalizer harshness sibilance snare nasal peak threshold sharpness depth key trackspacer duck sidechain latency zero mid side ms curve sensitivity nodes solo listen delta',
   h: `<p><b>EQRes</b> looks for <b>resonances</b> —the narrow peaks that stick out of the spectrum: the harshness of a voice at 3 kHz, the ring of a snare, the note that booms in a room— and lowers them only while they sound and only by as much as they stick out. It is not an EQ set by hand: what it cuts changes from moment to moment with what comes in.</p>
   <div class="gnota"><b>As it comes, it does nothing.</b> <b>DEPTH</b> starts at 0 dB, and so the output is the input, delayed by the length of its FFT, <b>identical, sample for sample</b>. Raise the Depth and listen.</div>
   <h3>What counts as a resonance</h3>
   <p>At every moment EQRes compares each frequency with its <b>REFERENCE</b> and cuts whatever goes over the <b>THRESHOLD</b>:</p>
   <ul>
     <li><b>LOCAL</b> — the reference is what lies <b>around</b> it, leaving out the centre. A narrow peak sticks out; a whole louder region does not. This is the usual thing: what resonance suppressors do.</li>
     <li><b>CURVE</b> — the reference is a <b>pink noise</b> line —three decibels less per octave— at the average height of what lies between FROM and TO. It cuts anything above that line, narrow or wide: it pulls the spectrum towards the balance of pink noise.</li>
   </ul>
   <p><b>SHARPNESS</b>, from 0 to 10, says how narrow something has to be to count: at 0, half an octave either side; at 10, a twenty-fourth. It moves both the width of the reference and that of what is cut. <b>THRESHOLD</b> is how much it has to stick out, from 0 to 24 dB.</p>
   <p>Whatever goes over the threshold is cut according to the <b>MODE</b> —<b>SOFT</b> 0.4 dB for every dB over, <b>FIRM</b> 0.7 and <b>HARD</b> 1—, with a 4 dB knee, and never more than the <b>DEPTH</b>, from 0 to 24 dB. <b>ATTACK</b> and <b>RELEASE</b> are how long it takes to cut and to let go.</p>
   <p><b>FROM</b> and <b>TO</b> are the range it works in, from 20 Hz to 20 kHz; outside it, nothing is touched. They are moved with their knobs or by dragging the two edges of the display.</p>
   <h3>The display and the sensitivity curve</h3>
   <p>The display shows what comes in, faint and from the bottom up, and what is cut, hanging from the top edge in the colour of the effects, from 0 to 24 dB; with the two channels unlinked, the second one is dashed. Top right, the most it is cutting at that moment.</p>
   <p>The button in the corner changes the view of what comes in: <b>DETAIL</b>, the spectrum EQRes decides with, or <b>1/12 OCT</b>, the curve by twelfths of an octave explained in <b>EQFour</b>.</p>
   <p>In the middle sits the <b>sensitivity curve</b>, with <b>six nodes</b>: raising a node makes that region more sensitive —what sticks out counts for more, as if the threshold dropped there— and lowering it protects it. Between two nodes it runs in a straight line, in octaves. A node is <b>dragged</b>: sideways, the frequency; up and down, from −12 to +12 dB. <b>Clicking it without moving it solos it</b>: EQRes only works in its region —from halfway to its lower neighbour to halfway to the upper one—, and the rest is shaded; another click takes it off. <b>⌥-click</b> sets it back to 0 dB.</p>
   <h3>Stereo</h3>
   <p><b>L/R</b> works on the left and right channels; <b>M/S</b>, on the mid and the sides. <b>LINK</b>, from 0 to 100 %, goes from each channel deciding on its own to both deciding from what sounds in both: linked, they cut the same and the image does not move. <b>BALANCE</b> shifts the work towards the first channel (L or the mid, ◀) or the second (R or the sides, ▶).</p>
   <h3>The key</h3>
   <p>With a track chosen in <b>KEY</b>, EQRes also <b>ducks</b> the signal under it: at each frequency it cuts as much as the key sounds there —nothing below −50 dB, the whole <b>KEY DEPTH</b> once it goes its <b>RANGE</b> above −50 dB—, on top of what it cuts for resonances. It is the trick of making room for the voice in a music bus, or for the kick in the bass, without a fixed EQ.</p>
   <h3>The two engines</h3>
   <ul>
     <li><b>SPECTRAL</b> — the default. An FFT of <b>RESOLUTION</b> <b>FAST</b> (1024 samples), <b>MEDIUM</b> (2048) or <b>FINE</b> (4096) —twice that above 64 kHz—: resolution is fineness in frequency, and what it costs is time. Its <b>latency</b> is the whole FFT —21, 43 or 85 ms at 48 kHz— and DAWning compensates it across the mix; you notice it when playing or recording live. The attack does not go below a quarter of the FFT (5, 11 or 21 ms).</li>
     <li><b>ZERO LATENCY</b> — 32 bells in a cascade between FROM and TO, each with its own filter listening to it. It delays nothing and is fine for playing and recording, but it sees less finely: a resonance that falls between two bands is cut by both, and two overlapping bells add up their cuts. With SHARPNESS, the Q of the bells goes from 2 to 12.</li>
   </ul>
   <p>Changing engine, resolution or between L/R and M/S while playing prepares the new one, lets it start up silently and crossfades the two in 20 ms.</p>
   <h3>Output</h3>
   <p><b>MIX</b> blends what is cut with what comes in, already aligned; <b>OUTPUT</b> is the level. <b>LISTEN</b> set to <b>REMOVED</b> plays only what is being cut —the input minus the output—: it is the way to know whether it is taking away something that is not a resonance.</p>
   <div class="gnota">It costs around 4 % of a core in SPECTRAL and 6 % in ZERO LATENCY —9 % with a key—, measured at 48 kHz. In MEDIUM, it finds resonances from about 100 Hz up; lower —down to about 60 Hz— it needs the FINE resolution, because at 48 kHz each bin of a 2048-sample FFT is 23 Hz wide, more than a third of an octave at 60 Hz. With no input for two seconds, it goes to sleep.</div>`,
    notas: {
      umb: 'How much something has to stick out of its reference to be cut, from 0 to 24 dB.',
      nit: 'How narrow something has to be to count as a resonance: at 0, half an octave either side; at 10, a twenty-fourth.',
      modo: 'How much is cut for every dB over the threshold: SOFT 0.4; FIRM 0.7; HARD 1.',
      ref: 'What each frequency is compared with: LOCAL, what lies around it; CURVE, a pink noise line at the average height of the range.',
      fmin: 'Where it starts working. Below it, nothing is touched.',
      fmax: 'Where it stops working. Above it, nothing is touched.',
      prof: 'The most it cuts at a frequency, from 0 to 24 dB. At 0, the default, it does nothing.',
      atk: 'How long it takes to cut. In SPECTRAL, no less than a quarter of the FFT.',
      lib: 'How long it takes to let go.',
      est: 'L/R, on the two channels; M/S, on the mid and the sides.',
      enl: 'From each channel deciding on its own (0 %) to both deciding together (100 %).',
      equ: 'Shifts the work towards the first channel (◀, L or the mid) or the second (▶, R or the sides).',
      kd: 'The most the key ducks the signal, from 0 to 24 dB.',
      kr: 'How far above −50 dB the key has to go at a frequency to duck by the whole depth.',
      lat0: 'SPECTRAL, with the FFT and its latency; ZERO LATENCY, 32 bells in a cascade with no latency.',
      res: 'The FFT of the spectral engine: FAST (1024), MEDIUM (2048) or FINE (4096). Finer, more latency.',
      mix: 'How much of the cut signal comes out, blended with the input.',
      out: 'The output level.',
      delta: 'NORMAL, the usual; REMOVED, only what is being cut.',
      s1f: 'The frequency of a node of the sensitivity curve. It is moved on the display. There are six alike.',
      s1g: 'The gain of the node, from −12 to +12 dB: positive, more sensitive. There are six alike.',
      solo: 'Which node is soloed: EQRes only works in its region. Set and cleared by clicking the node on the display.'
    } },
  'fx-eqlibrum': { t: 'EQLin', busca: 'parametric equalizer equaliser linear phase eight bands mid side ms bell shelf high low pass notch latency pre-ringing eqlibrum',
    h: `<p><b>EQLin</b> is an <b>eight-band</b> parametric equaliser with <b>linear phase</b>, and each band can work in <b>STEREO</b>, on the <b>MID</b> or on the <b>SIDES</b>.</p>
   <h3>Linear phase</h3>
   <p>An ordinary equaliser turns the phase around each band: a bass boost moves the lows ahead of or behind the highs. This one does not: the curve becomes a <b>symmetric</b> filter, and all it does to time is delay <b>everything by the same amount</b>. That is why you can equalise a track and sum it with its original without getting a comb, or work on a drum bus without moving the transients.</p>
   <div class="gnota">What it costs: <b>latency</b>, fixed, half the filter —8191 coefficients, some 93 ms at 44.1 kHz and 85 at 48; at 88.2 and 96 kHz the filter is twice as long, so the resolution in the lows stays the same—. DAWning's latency compensation absorbs it in the mix and when exporting, but playing live with it in the chain you notice it. And <b>pre-ringing</b>: a narrow boost in the lows, being symmetric, starts sounding <i>before</i> the hit. That is what linear phase does, and it is why it is not used on everything.</div>
   <h3>The bands</h3>
   <p>The <b>curve</b> shows all eight: drag a point to move its frequency and gain, and use the <b>wheel</b> over it for its Q. Clicking a point selects its band, and its controls appear below; <b>BAND</b> also steps through them. Each band switches on and off and has its <b>type</b>: <b>BELL</b>, <b>LOW SHELF</b>, <b>HIGH SHELF</b>, <b>HIGH PASS</b> and <b>LOW PASS</b> at 12, 24 and 48 dB per octave, and <b>NOTCH</b>. Each type shows the controls it has: a notch or a pass has no gain, and the 24 and 48 dB passes have no Q either, because they are Butterworth.</p>
   <p>Each band has <b>its own colour</b>, from the red of band 1 to the purple of band 8: the point, and its own curve, filled from 0 dB, so you see what each one does on its own. On top goes the sum of them all, in the text colour —white in the dark themes and black in the light ones—, which is what you hear. In the Atari theme the eight colours are greys and what tells the bands apart is their number.</p>
   <p>The curves are the usual analogue ones evaluated as they are: a bell at 16 kHz is not squashed against the top of the spectrum as in an ordinary digital equaliser. What it cannot fully reach is something very narrow in the lows: the resolution is set by the length of the filter, and a +12 dB bell at 100 Hz with Q 8 stops at +11, and at 40 Hz with Q 18, at +4.5. For that, an ordinary equaliser.</p>
   <h3>Mid and sides</h3>
   <p>With <b>MID</b>, the band treats only what is in the centre —the sum of the two channels—; with <b>SIDES</b>, only what spreads to the sides —the difference—. That way you take lows off the sides without touching the kick and bass in the centre, or clear a voice in the centre without touching the cymbals on the sides. If any band is on the mid or the sides, the curve draws both: the mid as a solid line and the sides dashed, and the point of a band working on the mid or the sides carries the initial of its channel beside it.</p>
   <h3>The analyser</h3>
   <p>Behind the curve sits the <b>spectrum</b>, the same analyser as <b>EQFour</b>'s: on <b>POST</b>, what comes out of the equaliser —which is what you see by default—; on <b>PRE</b>, what goes in; with <b>NO SPECTRUM</b>, nothing. It is chosen in the OUTPUT section and does not change the sound. The button in the corner switches between its two views, <b>DETAIL</b> and <b>1/12 OCT</b>, explained in EQFour. On POST it arrives with EQLin's own delay, some 90 ms.</p>
   <div class="gnota">It comes with all eight bands on at 0 dB —a low shelf, six bells and a high shelf—, which is a flat curve: inserting it and not touching it only delays the signal, which comes out <b>identical, sample for sample</b>. Changing a band crossfades the old filter with the new one in some 43 ms, so it can be automated, but it is not made for fast sweeps: for that, an ordinary equaliser. It costs around 5 % of a core, and twice that while crossfading.</div>`,
    notas: {
      banda: 'Which band the controls below show. It does not change the sound; it is also chosen by clicking its point on the curve.',
      out: 'The output level.',
      spec: 'The analyser behind the curve: POST, what comes out; PRE, what goes in; or no spectrum. It does not change the sound.',
      on1: 'Turns the band on or off. There are eight bands alike.',

      t1: 'The type: BELL, LOW SHELF, HIGH SHELF, HIGH PASS and LOW PASS at 12, 24 and 48 dB per octave, or NOTCH.',
      f1: 'The band frequency, from 20 Hz to 20 kHz.',
      g1: 'The gain, from −18 to +18 dB, on the bells and shelves.',
      q1: 'How narrow it is: on the bells, the shelves, the 12 dB passes and the notch.',
      c1: 'Where it acts: STEREO, on both channels; MID, on what is in the centre; SIDES, on what spreads to the sides.'
    } },

  'fx-tuning': { t: 'Tuning', busca: 'tuner tune tuning fork note cents strobe needle reference 440 432 442 415 a bass guitar',
    h: `<p><b>Tuning</b> is a tuner. It neither touches the signal nor delays it: it goes in the chain of the track you want to tune —the guitar, the bass, the voice— and tells you which note is playing and how many cents it is off.</p>
   <p>The display shows the <b>note</b> large, with its octave; below it, the <b>deviation</b> in cents, which lights up in the family colour at ±3 cents or less; and at the top right, the <b>frequency</b> in hertz. <b>VIEW</b> chooses how the deviation reads:</p>
   <ul>
     <li><b>NEEDLE</b>: the usual one, on an arc from −50 to +50 cents.</li>
     <li><b>STROBE</b>: two bands of stripes that run to the right if the note is sharp and to the left if it is flat, faster the further off it is; in tune, they stand still. It is the view for fine tuning: one cent shows as a slow drift.</li>
     <li><b>CURVE</b>: the pitch of the last five seconds over the note lines. It is the view for a voice or an instrument with vibrato, where a needle never sits still.</li>
   </ul>
   <p><b>REFERENCE</b> is the frequency of A4, from 415 to 466 Hz: 440 from the factory, 442 or 443 with an orchestra, 415 for baroque, 432 if asked. <b>NOTES</b> on <b>CHROMATIC</b> tunes to the nearest of the twelve; on <b>SCALE</b>, to the nearest in the project's scale.</p>
   <p><b>RANGE</b>: on <b>NORMAL</b> it reads from A1 (55 Hz) to 2 kHz and looks at some 40 ms of signal. Below that —a bass guitar's low E, 41 Hz, or the B of a five-string, 31 Hz— you need <b>LOW</b>, which reads from A0 (27.5 Hz) to 500 Hz looking at some 110 ms: it responds more slowly.</p>
   <p><b>MUTE</b> cuts the output while you tune, with a 5 ms fade; the tuner keeps listening. Off, which is how it comes, the signal goes through as it is, sample for sample. A Tuning with MUTE on also silences the track when exporting.</p>
   <p>To tune an instrument before recording: an armed audio track, with its <b>monitor</b> button on and a Tuning in its chain. With MUTE, you tune without hearing yourself.</p>
   <div class="gnota">It reads one note at a time: with a chord, the reading jumps between the notes or settles on the loudest. The detector is aTuna's, YIN on the decimated signal, refined afterwards at the full rate.</div>`,
    notas: {
      ref: 'The A4 frequency the notes and cents are counted from, from 415 to 466 Hz.',
      modo: 'NORMAL reads from A1 to 2 kHz and responds in some 40 ms; LOW goes down to A0, for basses, and responds in some 110.',
      notas: 'CHROMATIC tunes to the nearest of the twelve notes; SCALE, to the nearest in the project’s scale.',
      vista: 'How the deviation reads: NEEDLE, STROBE or CURVE.',
      mute: 'Cuts the output while you tune; the tuner keeps listening. It also silences the track when exporting.'
    } },

  'fx-align': { t: 'Align', busca: 'align aligner offset phase polarity delay time drums microphones multi mic di amp room samples centimetres gcc phat sidechain',
    h: `<p><b>Align</b> moves a track in time, with sub-sample precision, and can line it up with another on its own. It is for what is recorded with more than one microphone: a drum kit with its close mics and its rooms, a guitar through the DI and through the amp, a bass by line and by mic. Two microphones at different distances from the same source are heard out of time, and summed they eat frequencies; lined up, they add.</p>
   <h3>Aligning by hand</h3>
   <p><b>DELAY</b> delays the track and <b>FINE</b> trims ±0.5 ms. Below, the total reads in three units: milliseconds, <b>samples</b> and <b>centimetres</b> —sound travels 34.3 cm in a millisecond, so a microphone 20 cm further away arrives 0.58 ms late—. <b>POLARITY</b> inverts it. <b>BETWEEN CHANNELS</b> delays the right channel —to the right— or the left one —to the left— by up to 1 ms, for a badly placed stereo pair.</p>
   <h3>Moving earlier: the RANGE</h3>
   <p>A track cannot sound before it arrives, but it can let all the others wait. <b>RANGE</b> chooses how much it can move <b>earlier</b>: <b>DELAY ONLY</b>, <b>±5 ms</b>, <b>±20 ms</b> or <b>±100 ms</b>. Align declares that latency and latency compensation delays everything else by the same amount (see <b>What an effect is</b>), so a negative DELAY really moves the track earlier. On DELAY ONLY the DELAY goes from 0 to 100 ms and the latency is the interpolator's, 32 samples; on the others, the DELAY covers ±5, ±20 or ±100 ms, at the price of that latency for the whole project while you play live.</p>
   <h3>LEARN</h3>
   <p>Choose in <b>REFERENCE</b> the track to line up with —the snare with the kick, the DI with the amp— and press <b>LEARN</b> with the song playing; if it is stopped, it starts it, and stops it when done. It compares both tracks by <b>GCC-PHAT</b>: from each stretch it keeps the phase and not the level, which is what makes it reliable with a drum kit's spill. When two measurements in a row agree, it writes the DELAY, sets FINE to zero and chooses the POLARITY, all in one undo step. If the offset does not fit in the RANGE set, it switches to the smallest one it fits in, and says so. After 10 seconds it stops: if what it has seen is not reliable, it changes nothing.</p>
   <p>The display shows the correlation between both tracks: the peak is the delay that lines them up —pointing down if the polarity has to be inverted— and the amber mark at the bottom, the one set. At the foot, what it found and the <b>confidence</b>: the peak against the rest of the curve; below 10 it does not trust it.</p>
   <div class="gnota">Changing DELAY, FINE, POLARITY or RANGE while playing fades over 20 ms, with no glissando or click. With the fraction at zero, the delay is exact, sample for sample; with a fraction, a 64-tap sinc flat up to 22 kHz. The controls are not automated: Align places a track, it does not move it while it plays.</div>
   <div class="gnota">What it does not do: correct phase by frequency —a delay and the polarity, nothing more— or move the clips: the track plays shifted, the clips stay where they are.</div>`,
    notas: {
      ret: 'How much the track is delayed; negative, how much it moves earlier. It covers what RANGE allows: from 0 to 100 ms on DELAY ONLY, or ±5, ±20 or ±100 ms.',
      fino: 'Trims the delay ±0.5 ms. The total, below, in milliseconds, samples and centimetres.',
      rango: 'How much the track can move earlier. It is the latency Align declares: compensation delays everything else by the same.',
      pol: 'Inverts the polarity. LEARN chooses it.',
      lr: 'Delays the right channel —positive— or the left one —negative— by up to 1 ms.'
    } },

  'fx-extinsert': { t: 'ExtInsert', busca: 'external insert hardware outboard unit compressor equaliser pedal spring reverb interface output input send return latency round trip measure sweep record return print capture ir impulse response cabinet speaker mic farina vamp',
    h: `<p><b>ExtInsert</b> puts an outboard unit —a compressor, an equaliser, a pedal, a spring reverb— in the middle of a track's chain, like one more effect. What reaches ExtInsert leaves through an interface output towards the unit and comes back through an input; what comes back carries on down the chain.</p>
   <h3>The routing</h3>
   <p><b>OUTPUT</b> chooses which interface output the send goes through: a single channel or a stereo pair. The menu says who already uses each channel —the master, the cue, a track with a direct output, a CVoltura, another ExtInsert—; if you choose a busy one, you can refuse or reassign it, except the master's and the cue's, which are changed in <b>Audio ▸ Outputs and cue…</b>. With a two-output interface none is free: both belong to the master. <b>INPUT</b> chooses the interface and the channel —or the pair— it comes back through; the interface is opened from that menu, which also says which channels armed tracks are already recording.</p>
   <p>The display shows the level of the <b>SEND</b> and of the <b>RETURN</b> as it arrives, so as not to clip either the converter or the unit, and below, what it is doing.</p>
   <h3>The levels</h3>
   <p><b>SEND</b> raises or lowers what goes out to the unit; <b>RETURN</b>, what comes back; <b>MIX</b> balances the dry signal against what comes back —at 100 %, only the unit—; <b>POLARITY</b> inverts what comes back.</p>
   <h3>The latency: MEASURE</h3>
   <p>What comes back arrives late: the time the interface takes to send the sound out and bring it back in, plus whatever the unit takes. <b>MEASURE</b> plays a half-second sweep through the send —turn the monitors down if the unit makes sound— and measures the <b>round trip</b> to the sample; if the unit inverts the polarity, it sets POLARITY to correct it. ExtInsert declares that latency and latency compensation delays everything else by the same amount (see <b>What an effect is</b>), so the track plays in its place and the dry signal of the MIX lines up with what comes back. <b>TRIM</b> corrects it by hand ±100 samples; the total latency reads below. The round trip changes with the buffer size and the interface: below MEASURE it says whether it has been measured this session. Switched off, ExtInsert sends nothing to the unit and the dry signal plays, with the same latency.</p>
   <h3>Exporting: RECORD RETURN</h3>
   <p>When exporting there is no unit: the file is computed faster than real time and cannot wait for the sound to go out and come back. On <b>LIVE</b>, the export renders the dry signal, and warns about it before starting. <b>RECORD RETURN</b> solves it: it plays the loop —if it is on— or the whole song, with a two-second tail for whatever dies away slowly, records what comes back as it arrives and switches to <b>RECORDED</b>. On RECORDED ExtInsert sends nothing: the recorded return plays, placed in the song, and that is also what the export renders; RETURN, MIX and POLARITY still apply to it. It asks for the latency to have been measured this session, so the recording lines up. Stopping early cancels it. If the audio drops out while it records —the computer is struggling and skips a chunk—, it says so when done: whatever was travelling through the unit at that moment comes back shifted, and it is better to record it again; MEASURE, in that case, writes nothing and asks to repeat. <b>CLEAR</b> forgets it and goes back to LIVE.</p>
   <div class="gnota">Outside the recorded stretch the dry signal plays. The recording is audio: if you change the tempo or what plays on the track, record it again.</div>
   <h3>Capturing an IR</h3>
   <p><b>CAPTURE IR</b>, next to MEASURE, takes the <b>impulse response</b> of whatever is between the OUTPUT and the INPUT: with a clean power amp, a cabinet and a mic in between, the IR of that cabinet with that mic, for <b>Vamp</b>’s CABINET. It needs the latency measured in this session. It opens a dialog with four things: the <b>sweep</b> (2, 5 or 10 s; the longer, the less noise), the <b>level</b> (from −30 to −6 dBFS: start low, the sweep plays through the speaker), the <b>repetitions</b> (1 to 4, averaged: two lower the noise by 3 dB and four by 6) and the <b>IR length</b> (100 ms to 2 s; longer if you want the room). Below, how long it takes. While it captures, the display shows how far it has got, and pressing CAPTURE IR again stops it. With the transport playing it does not capture: it stops it.</p>
   <p>The sweep is <b>exponential</b> —Farina’s, the one REW uses— and it is deconvolved with its inverse filter: that way the distortion of the power amp and the speaker lands before the impulse and stays out of the IR. From what comes back, the measured round trip is taken off, the silence in front is trimmed, a window is applied at the end and it is normalised. With the INPUT in stereo, a stereo IR comes out: two mics. It becomes an audio file of the project, <b>“IR · date and time”</b>, and a notice offers <b>Use in Vamp</b> —if there is a Vamp in the same chain, it sets it as its OWN IR, in one undo step— and <b>Save to the IR folder</b>, as a 24-bit WAV, if you have chosen one in Vamp. Nothing is written if the audio dropped out, if the return comes back clipped or if the IR does not stand out from the noise: it says so, and you try again.</p>
   <div class="gnota">REW does more: it calibrates the mic, analyses what it measured and averages positions around the room. For the IR of a cabinet with its mic, this is enough. And the chain, as always: never a line output straight into a speaker, nor an amp’s speaker output into the interface without a load box.</div>
   <div class="gnota">Chrome usually opens each input interface with two channels at most: if yours has more, the return can only come back through the first two (see <b>Audio ▸ Input diagnostics…</b>).</div>`,
    notas: {
      env: 'What goes out to the unit, from −24 to +12 dB. The display shows its level.',
      vue: 'What comes back from the unit, from −24 to +24 dB.',
      mez: 'How much of what comes back against the dry signal. At 100 %, only what comes back.',
      fase: 'Inverts what comes back. MEASURE sets it if the unit inverts the polarity.',
      aj: 'Corrects the measured round trip, ±100 samples. The total latency reads below.',
      modo: 'LIVE plays the unit; RECORDED, the recorded return, also when exporting.'
    } },

  'fx-ristle': { t: 'Gristleler', busca: 'gristleizer throbbing gristle chris carter roy gwinn tremolo ring modulation bias distortion industrial lfo',
    h: `<p><b>Gristleler</b> is a recreation of the <b>Gristleizer</b>: the circuit <b>Roy Gwinn</b> published in <i>Practical Electronics</i> in July 1975 and that <b>Chris Carter</b> built and modified for Throbbing Gristle — he brought a <i>bias</i> trimmer out to the panel that had been hidden inside. A good part of the industrial sound of the seventies and eighties was made with that box.</p>
   <p>The architecture is disappointingly simple: <b>an LFO with four shapes modulating a VCA or a filter, with distortion in the same stage</b>. The character is not there. It is in three quirks of the circuit, and those are the three that have been modelled.</p>
   <h3>1 · The modulator reaches audio rate</h3>
   <p>The original goes from one cycle every 70 seconds up to some <b>115 Hz</b>. Below that it is tremolo; crossing upwards it turns into <b>ring modulation</b> and the sound breaks into sidebands. <b>That crossing is the effect</b>, so here the rate reaches 140 Hz rather than the 20 of an ordinary LFO. Around 8 Hz the tremolo starts to break up; past 20 Hz it is ring modulation.</p>
   <div class="gnota">What it costs to get there: the saw and the square at those rates generate infinite sidebands. They are band-limited with <b>PolyBLEP</b>, which is what makes it sound dirty in the right way and not the other one. On the saw the shaping curve is applied after limiting, so the correction stops being exact — that is preferred to having no curve at all.</div>
   <h3>2 · The bias</h3>
   <p>The control Carter brought out, and the one that makes this not a tremolo with a saturator. It is a <b>DC offset inside the non-linearity</b>, not an offset at the output: that is why the distortion becomes <b>asymmetric</b> and <b>even</b> harmonics appear, which is the timbre we associate with the box. A symmetric <code>tanh</code> does not sound like this.</p>
   <div class="gnota">The bias <b>needs drive</b>: with no non-linearity there is no asymmetry to bias. And since the asymmetry depends on the signal, subtracting a fixed term is not enough — behind it there is a <b>DC blocker</b>, or the effect would put an offset into the mix.</div>
   <h3>3 · The filter has no adjustable resonance</h3>
   <p>It is fixed, and pushing the signal makes <b>two peaks</b> appear that behave like a vowel filter. Here they are two band passes in parallel, the second at <b>2.4 times</b> the first one's frequency, with fixed Q and <b>no control</b> — just as in the original, where it cannot be touched.</p>
   <h3>The order matters</h3>
   <p>Filter → VCA → non-linearity. The distortion goes <b>after</b> the VCA on purpose, because in the circuit they live in the same stage: when the modulator opens, the signal comes in hotter and <b>distorts more</b>. Placed before, the tremolo would merely raise and lower something that was already distorted, which is precisely what the box does not do.</p>
   <h3>What is not faithful, and is better</h3>
   <p><b>Tempo sync</b>. The 1975 one cannot: it runs free in hertz and that is that. A Gristleler at 1/16 with a saw wave is something that box does not give, and in a DAW it comes free. It is there knowingly.</p>
   <div class="gaviso gnota">Honesty about the likeness: this is <b>an effect with this character</b>, not a verifiable emulation. The filter's two peaks and the non-linearity's curve are a model of the described behaviour, not a measured copy of the circuit — there is no Gristleizer to compare against. Everything else in DAWning that says "measured" is; this is not, and it is not going to claim otherwise.</div>
   <div class="gnota">With <b>depth at zero</b>, <b>drive at zero</b> and the destination on <b>VCA</b> it is transparent: it does not touch a single sample. House rule.</div>`,
    notas: {
      forma: 'The modulator’s wave. Each one reads the Shape control differently.',
      shape: 'Deforms the wave without changing its family: skew on the sine and the triangle, curvature on the saw, pulse width on the square.',
      rate: 'The modulator’s rate when running free. It reaches 140 Hz: above about 20 it stops being tremolo and becomes ring modulation.',
      sync: 'TO TEMPO counts in divisions of the bar instead of hertz. The original cannot; here it can.',
      div: 'Division of the bar when synced. After the 1/16 triplet come 2, 4 and 8 bars, for slow movements.',
      depth: 'How hard the modulator bites. At 0 the effect is transparent.',
      dest: 'What it modulates: the VCA (tremolo and, at high rates, ring), the filter (sweep), or both at once.',
      freq: 'The filter’s centre. It only acts if the destination includes the filter —FILTER or BOTH—. The second peak always sits 2.4 times above it, and its resonance cannot be touched.',
      drive: 'How hard the signal is pushed against the non-linearity. At 0 there is no distortion and the bias does nothing.',
      bias: 'Offsets the signal inside the non-linearity, which becomes asymmetric and brings out even harmonics. It is the control Chris Carter brought out to the panel.',
      mix: 'Mix between the dry signal and the processed one.',
      nivel: 'The effect’s output level.'
    } },

  'fx-rta': { t: 'Spektra', busca: 'spektra rta analyser spectrum curve octave third notes fft segments waterfall sonogram spectrogram bands bars frequencies slope tilt average hold ceiling range dusking',
    h: `<p>A <b>real-time spectrum analyser</b>. It processes nothing: you insert it wherever you need to look and the signal passes through untouched. It is the same analyser as in DUSKing's meters, so what you see on a track and what you see on the album can be compared.</p>
   <h3>The eight views</h3>
   <p>Choose them in the row below the screen.</p>
   <ul>
     <li><b>Curve</b> — one line, in twelfths of an octave.</li>
     <li><b>Octaves</b> and <b>Thirds</b> — ten and thirty-one bars: the balance at a glance.</li>
     <li><b>Notes</b> — one bar per note, with the black keys dimmer. It tells you what pitch the kick, the bass or a feedback tone is at.</li>
     <li><b>FFT</b> — every line of the analysis, not added up: to find a hum or a stray tone. Here the top end falls away more than in the others, because each band has more lines in it.</li>
     <li><b>Segments</b> — columns of lights, a sixth of an octave each.</li>
     <li><b>Waterfall</b> — the curves of the last three seconds, one behind another: you see how long each region takes to die away.</li>
     <li><b>Sonogram</b> — time runs down, with the present at the top, and the level is the colour.</li>
   </ul>
   <h3>What it reads</h3>
   <p>At the top left are the view and the <b>loudest thing</b> at that moment, with its level. Move the mouse over the drawing to read the frequency, the note and the level of whatever is under it.</p>
   <p>Except in FFT, each band carries what everything inside it <b>adds up to</b>. That is why a tone reads at its true level and <b>pink noise comes out straight</b>. The bands are proportional —each takes the same fraction of an octave as the next—, like the ear: from 100 to 200 Hz there is one octave just as from 5 to 10 kHz.</p>
   <h3>Scale</h3>
   <p><b>Ceiling</b> says which level sits at the very top and <b>Range</b>, how many decibels fit down to the bottom. A single track is usually a good deal quieter than a whole mix: lowering the ceiling brings it closer.</p>
   <p>The <b>slope</b> lifts the top end and lowers the low end by 1.5 or 3 dB per octave, pivoting around 1 kHz. Music nearly always falls away towards the top: with the slope, an ordinary mix comes out more or less flat and an imbalance jumps out. The figures are still the true ones, and the waterfall and the sonogram do not use it.</p>
   <h3>Measure</h3>
   <ul>
     <li>The <b>average</b> sets how much time is gathered. With <b>No average</b> you see every hit; with <b>Full average</b>, the average of everything that has played since you pressed play, which stays in view when you stop.</li>
     <li><b>Hold</b> leaves the highest point of each band marked for one, three or ten seconds, or for good: that is how a stray peak is caught without watching.</li>
     <li>The <b>length analysed</b>, in samples: the longer it is, the more detail in the lows; the shorter, the faster it responds. The waterfall and the sonogram have their own, and Notes always uses 32,768, which is what it takes to tell one semitone from the next in the low end.</li>
   </ul>
   <p>The waterfall and the sonogram have neither average nor hold, and they stand still when you stop so that you can look at them.</p>
   <h3>Signal</h3>
   <p>You can look at both channels at once or at just one. <b>Freeze</b> stops the measurement so you can look at it at leisure, and <b>Reset</b> clears the average, the peaks, the waterfall and the sonogram.</p>
   <div class="gnota">On L + R the two channels' <b>power</b> is averaged: a mono signal reads the same as a single channel, and two channels in opposite phase do not cancel out either.</div>
   <h3>A warning about the low end</h3>
   <p>With 16,384 samples, the analysis has one line every 2.9 Hz at 48 kHz. Higher up there are plenty, but the third-octave band at 20 Hz is only 4.6 Hz wide: it rests on a couple of lines, and a very low tone that falls between two bands is shared between them and reads one or two decibels low. For the low end, Octaves, Notes and Segments are the ones that err the least.</p>
   <h3>In its own window, and as in DUSKing</h3>
   <p>Open it in its own window and the screen grows, which is how the waterfall, the notes and the sonogram look best.</p>
   <p>A new Spektra starts with whatever you have set in DUSKing's spectrum: view, scale, average, hold, slope and length. From then on each one keeps its own settings, saved with the project. Right-click the screen and <b>Set it as in DUSKing</b> copies them again.</p>
   <div class="gnota">A project saved when Spektra only had bars opens with the same bands: octaves, thirds, segments instead of sixths, or the curve. The scale becomes 0 and 72 dB, because the sum reads higher than the average it used before.</div>`,
    notas: {
      vista: 'How it is drawn: a curve, bars by octaves, thirds, notes or sixths of an octave, every line of the analysis, the waterfall of the last three seconds or the sonogram.',
      techo: 'The level at the top edge of the screen. Lower it to look closely at a quiet track.',
      rango: 'How many decibels the display spans from top to bottom. Narrow magnifies small differences.',
      cuesta: 'Lifts the top end to compensate for music’s natural roll-off, so that a balanced mix draws more or less flat. With no slope, pink noise comes out straight. It does not change the figures.',
      prom: 'How much time is gathered. With no average you see every hit; with the full one, the average since you pressed play. Not used in the waterfall or the sonogram.',
      ret: 'How long the highest point of each band stays marked. On INFINITE it is kept until you reset. Not used in the waterfall or the sonogram.',
      tramo: 'Samples analysed. Longer, more detail in the lows; shorter, it responds sooner. Notes always uses 32,768.',
      tramoT: 'Samples analysed in the waterfall and the sonogram, where when something happens usually matters more than its exact frequency.',
      canal: 'What is analysed. On L + R the two channels’ power is averaged.',
      freeze: 'Freezes what is on screen so you can look at it at leisure.'
    } },

  'fx-gonio': { t: 'VScope', busca: 'vscope goniometer vectorscope lissajous correlation phase mono stereo',
    h: `<p>The good old vectorscope. It draws the left channel against the right one <b>rotated 45°</b>, which is every goniometer's convention and what makes it read at a glance:</p>
   <ul>
     <li>What is <b>mono</b> falls on a <b>vertical</b> line.</li>
     <li>What is <b>out of phase</b> lies down <b>horizontally</b> — and that is what disappears when summing to mono.</li>
     <li>Healthy stereo draws a cloud taller than it is wide.</li>
     <li>Whatever sounds only on one side falls on its diagonal, the <b>L</b> or the <b>R</b> one.</li>
   </ul>
   <p>It is the same drawing as <b>Stereo</b> in DUSKing's meters. The cloud comes in two inks: bright for the last 50 ms, dimmer for what came just before.</p>
   <h3>Correlation</h3>
   <p>Below the diamond sits the <b>correlation meter</b>: <b>+1</b> perfect mono, <b>0</b> no relation between the channels, <b>−1</b> out of phase. It is the number to watch if your music is going to be heard on a phone speaker or in a club with the low end summed to mono. It reads in <b>green</b>, in <b>amber</b> below 0.2 and in <b>red</b> below zero.</p>
   <h3>Amplitude</h3>
   <p>On <b>AUTO</b> the drawing scales itself, so that the shape is as easy to see on a quiet track as on the master. At the top left are the <b>peak</b>, which is what tells you the level, and how many times it is enlarged. On <b>MANUAL</b>, <b>Amplitude</b> decides: at 1×, a full-scale signal touches the edge of the diamond.</p>
   <h3>The trace</h3>
   <p><b>Persistence</b> is how long the trail lasts, from 50 to 400 ms; halfway, 150. <b>Points</b> sets how dense the cloud is, and the button below chooses between loose <b>POINTS</b> and a <b>LINE</b> joining the samples. <b>Freeze</b> stops the image.</p>
   <div class="gnota">It does not touch the signal: you insert it wherever you need to look. In its own window, the diamond grows.</div>`,
    notas: {
      auto: 'On AUTO the drawing scales itself, so that the shape shows even when the signal is quiet. On MANUAL, Amplitude decides.',
      gain: 'How much the drawing is enlarged on MANUAL. At 1×, a full-scale signal touches the edge. It does not affect the sound.',
      persist: 'How long the trail lasts, from 50 to 400 ms. High shows the average shape; low, only the instant.',
      puntos: 'How many points are drawn: how dense the cloud is.',
      estilo: 'POINTS draws a cloud; LINE joins the samples and shows the trajectory of a low-frequency signal better.',
      freeze: 'Freezes what is on screen so you can look at it at leisure.'
    } },

  'fx-apan': { t: 'AutoPan', busca: 'pan panning balance autopan lfo stereo placement doppler effect pass-by car pitch distance rotary',
    h: `<p>Every channel already has a static pan, so this effect is for what the channel <b>cannot</b> do: sitting at any point of the chain —before or after another effect—, moving by itself, and choosing how it shares out.</p>
   <h3>The two modes, which are not the same</h3>
   <ul>
     <li><b>BALANCE</b> —the factory one— leaves each channel where it is and only turns the opposite one down, like the knob on a home amplifier. At the centre it is <b>exactly unity</b>, so inserting it changes nothing.</li>
     <li><b>PAN</b> sums the input to mono and <i>places</i> it in the stereo field. The position really rules, and that is why a source that was only on one side gets relocated.</li>
   </ul>
   <div class="gnota">Measured with a signal that exists only on the left channel and the control hard right: on <b>PAN</b> it goes entirely to the right side (left silent, right at −12.04 dB); on <b>BALANCE</b> it goes <b>silent</b>, because what it does is switch off the left side and there was nothing on the right. They are two different things and this is the difference, heard.</div>
   <h3>Auto-pan</h3>
   <p>It is switched on with the <b>Auto-pan</b> switch in the LFO section; off, the effect stays still at its position. It is an LFO of its own with three shapes —sine, triangle and square—, <b>synced to the tempo</b> by divisions or free in hertz, with amount and phase. The phase serves to make two tracks move in opposition without having to draw anything.</p>
   <h3>Its own pan law</h3>
   <p>The same family as the project's —0, −3 and −6 dB at the extremes— but belonging to this effect. So you can have an auto-pan that does not pump the level inside a project that uses no law, or the other way round.</p>
   <div class="gnota">Measured: with the law at 0 dB the extreme rises <b>+3.01 dB</b>; with −3 dB it stays at <b>+0.01</b> and with −6 dB at <b>−2.99</b>. And with the factory values the effect is <b>bit-for-bit transparent</b>: same signature and same peak as not inserting it.</div>
   <h3>Doppler</h3>
   <p>With the <b>Doppler</b> switch on, the position stops being a share between speakers and becomes a <b>place</b>: the source travels along a straight line that passes in front of you at <b>Distance</b> metres, and the position control —or the LFO, or automation— takes it from one end to the other of a <b>Path</b> of so many metres. Everything else comes from the physics of the route the sound takes:</p>
   <ul>
     <li><b>The pitch.</b> The sound takes as long to arrive as it takes to cover the route, and since the route changes, the delay changes: coming closer the pitch rises and moving away it falls. There is no pitch shifter: it is a delay line read faster or slower, which is what the air does. The shift is bigger the faster it goes and the closer it passes, because up close the turn from «coming at you» to «going away» is sharper.</li>
     <li><b>The level</b>, which drops with distance.</li>
     <li><b>The brightness</b>: from far away the highs are lost.</li>
     <li><b>The side</b>, which is the angle it arrives from and not the position: far off it barely moves and the crossing in front is quick.</li>
   </ul>
   <p>The speed is set by the LFO and the path: with the <b>triangle</b> it goes at a constant speed, 2 × Path × Rate metres per second —80 m at 0.12 Hz is about 70 km/h—, and with the <b>sine</b> it slows down at the ends and rushes through the centre. The <b>square</b>, which without Doppler jumps from one speaker to the other, with Doppler shoots across and leaves a trail of falling pitch. Moving the position control by hand also makes it pass, with its pitch change.</p>
   <div class="gnota">Measured with a 1 kHz sine, triangle at 0.25 Hz, a 60 m path (30 m/s) and 3 m distance: it reaches <b>1,087 Hz</b> on approach and drops to <b>913 Hz</b> moving away; the physics of a source at 30 m/s gives 1,096 and 920, and the difference is that it does not come head-on but from the side. At the centre, with Doppler on, the effect adds no delay and comes out at unity level: the delay counted is the extra over the shortest distance. So that it does not click, the pitch never goes above ×1.5 or below ×0.5, and the position is smoothed over 30 ms.</div>
   <p>With a path of half a metre to two metres, little distance and the sine, it is a <b>rotary speaker</b>: the pitch and side sway of its horn. The factory presets that use it —<b>Passing Car</b>, <b>Distant Train</b>, <b>Buzzing Fly</b>, <b>Faraway Plane</b>, <b>Bar Fly-by</b>, <b>Quarter-note Whoosh</b>, <b>Jump With A Trail</b> and the two <b>Rotary Speaker</b> ones— are starting points.</p>`,
    notas: {
      pos: 'Position or balance, from one extreme to the other. With the auto-pan on, it is the centre it oscillates around.',
      modo: 'BALANCE turns the opposite channel down without moving anything; PAN sums to mono and places the signal.',
      ley: 'This effect’s pan law: how much it attenuates at the extremes.',
      lfo: 'Switches the auto-pan on.',
      forma: 'The oscillation’s shape. The square jumps from side to side without passing through the centre; the jump takes 4 ms, just enough not to click.',
      sync: 'TO TEMPO uses divisions of the bar; FREE, hertz.',
      div: 'Division when synced: from a 1/16 triplet to 1 bar, followed by 2, 4 and 8 bars for slow movements.',
      rate: 'Rate in hertz when running free.',
      depth: 'How far from the centre the oscillation goes.',
      fase: 'The LFO’s phase offset. At 180° two tracks move in opposition.',
      doppler: 'Switches the Doppler on: the position becomes a place on a line in front of the listener, and pitch, level, brightness and side come from the route of the sound.',
      dist: 'How many metres in front of the listener the line passes. Close, the pitch change is sharp at the crossing; far, gentle and with hardly any change of side.',
      tramo: 'Metres from one end of the line to the other. With the LFO on, a longer path means more speed and more pitch change.',
      aire: 'How much the level and the highs drop with distance. At maximum, the level falls as in open air: half each time the distance doubles.'
    } },

  'fx-desphas': { t: 'Desphas', busca: 'phaser phase notches stages sweep resonance moog moogerfooger mf-103',
    h: `<p>A <b>phaser</b> with six or twelve stages, modelled on the behaviour of the <b>Moog MF-103 12-Stage Phaser</b>. It is not a copy of the circuit: it is a model of the four things that make that box sound like itself and not like any other pedal.</p>
   <h3>What a phaser does, and why the stages matter</h3>
   <p>The signal goes through a chain of <b>all-pass</b> filters: they change no frequency's level, only its phase. Summing that with the original cancels the frequencies that come out in opposition and <b>notches</b> appear. Each <b>pair</b> of stages puts one notch, so <b>12 stages give six notches and 6 give three</b>. The difference is not "more effect": it is a different comb.</p>
   <ul>
     <li><b>SWEEP</b> — where the comb sits. It covers <b>six octaves</b>, 40 Hz to 2,560 Hz, and half the MF-103's personality is there: most phasers move over two or three octaves, which is why they sound like a pedal rather than like a synth sweep.</li>
     <li><b>RESONANCE</b> — feeds the chain's output back into its input. It sharpens the notches and raises the peaks between them.</li>
     <li><b>STAGES</b> — 6 or 12.</li>
   </ul>
   <div class="gnota">The feedback deliberately stops below 0.93. With twelve all-pass stages the loop has unity gain right at each notch: reaching 1 is not "more resonant", it is an oscillator.</div>
   <h3>The LFO, which reaches audio rate</h3>
   <p>The waveform is <b>triangular</b> and is not selectable, as in the original. <b>AMOUNT</b> is the depth and <b>RATE</b> goes from <b>0.01 to 250 Hz</b>. That ceiling is deliberate: past about 20 Hz the sweep stops being heard as movement and turns into <b>modulation</b>, and the sound breaks up. That crossing is part of the instrument.</p>
   <div class="gnota">Two things the pedal cannot do and that come free here, said on purpose: the rate is on <b>one single knob</b> —the MF-103 needs a Lo/Hi switch because a potentiometer cannot span 25,000:1— and it can be <b>synced to the tempo</b> by bar divisions. It is not faithful: it is better, and you should know it.</div>
   <h3>Drive, mix and level</h3>
   <p><b>DRIVE</b> saturates the input before the chain, like the original's input stage, and is compensated so that raising it does not raise the volume: it is a colour, not a level in disguise. <b>MIX</b> at 1 gives the 50/50 sum of dry and shifted, which is what makes the deepest notches; lowering it returns to the dry signal. <b>LEVEL</b> sets the output.</p>`,
    notas: {
      stages: 'Six or twelve all-pass stages. Each pair puts one notch: twelve give six notches, six give three.',
      sweep: 'Where the comb sits, over a six-octave range (40 Hz to 2,560 Hz).',
      res: 'Feedback of the chain onto itself: it sharpens the notches and raises the peaks.',
      sync: 'TO TEMPO uses bar divisions; FREE uses hertz.',
      div: 'Bar division when it is synced. After the 1/16 triplet come 2, 4 and 8 bars, for slow movements.',
      rate: 'LFO frequency when it runs free. Past about 20 Hz it stops being a sweep and becomes modulation.',
      amt: 'How far the LFO moves the sweep.',
      drive: 'Input saturation, before the chain. Compensated: it does not raise the level.',
      mix: 'How much of the shifted signal reaches the output. At 1 it is the 50/50 sum that makes the notches.',
      out: 'The effect\u2019s output level.'
    } },
  'fx-flangelico': { t: 'Flangelico', busca: 'flanger comb delay color range filter matrix electro harmonix electric mistress',
    h: `<p>A <b>flanger</b> modelled on the <b>Electro-Harmonix Deluxe Electric Mistress</b>. Three knobs and a switch, and the switch is what sets it apart from any other flanger.</p>
   <h3>The comb</h3>
   <p>The signal is delayed by a few milliseconds and summed with the original. That cancels a series of <b>evenly spaced</b> frequencies —a comb, not a single notch as in the phaser— and moving the delay moves the whole comb.</p>
   <ul>
     <li><b>RANGE</b> — sets the <b>lower limit</b> of the sweep, not a depth centred on some midpoint. At the minimum the comb moves little and high up; opening it reaches further and further into the bass. It is the original's <i>Range</i> control and it is why the same setting serves both a metallic whisper and a jet plane.</li>
     <li><b>COLOR</b> — the regeneration. It raises the intensity of the effect and, very high, it <b>self-oscillates</b>. In the original that is documented as normal behaviour, not a fault, and it is kept here.</li>
     <li><b>RATE</b> — the sweep's speed, with tempo sync if you want it.</li>
   </ul>
   <h3>MATRIX: the switch that changes everything</h3>
   <p>On <b>MATRIX</b> the LFO is disconnected and the comb <b>freezes</b>. It stops being a flanger and becomes a <b>fixed filter matrix</b>: <b>RANGE</b> places it and <b>COLOR</b> says how much it filters. The rate stops doing anything, exactly as on the pedal. That is where the bell-like timbres and fixed formants that made the box famous come from.</p>
   <div class="gnota">The delay is read with <b>four-point Hermite</b> interpolation, not linear. On a comb that moves, linear interpolation is a treble filter whose cutoff changes with the fractional part of the delay, and that is heard as a sweep that fades out as it goes.</div>
   <div class="gnota">What has been added to the original, said on purpose: <b>MIX</b> and <b>LEVEL</b> —the pedal has a fixed mix—, a stereo <b>WIDTH</b> that offsets the LFO between the two channels (the Deluxe is mono; the Stereo Electric Mistress is not) and tempo sync.</div>`,
    notas: {
      matrix: 'SWEEP moves the comb with the LFO; MATRIX freezes it into a fixed filter matrix.',
      range: 'Lower limit of the sweep: how far the comb reaches into the bass. On MATRIX, where it stays.',
      color: 'Regeneration. It raises the intensity and, very high, it self-oscillates. On MATRIX, how much it filters.',
      sync: 'TO TEMPO uses bar divisions; FREE uses hertz.',
      div: 'Bar division when it is synced. After the 1/16 triplet come 2, 4 and 8 bars, for slow movements.',
      rate: 'Sweep frequency when it runs free. On MATRIX it does nothing, as in the original.',
      ancho: 'LFO offset between the two channels. At 180\u00b0 the comb crosses from one side to the other.',
      mix: 'How much of the comb reaches the output. At 1 it is the 50/50 sum of dry and delayed.',
      out: 'The effect\u2019s output level.'
    } },
  'fx-chompwand': { t: 'Chompwand', busca: 'chompwand chompler chompi tape wand magic reverb delay ping-pong warble lofi dj filter compressor tape',
    h: `<p><b>Chompwand</b> is <b>Chompler</b>'s effects chain on its own, to run any track through the colour of the CHOMPI's <b>TAPE</b> firmware: the DJ <b>FILTER</b> with its <b>RESONANCE</b>, <b>LO-FI</b>, <b>WARBLE</b>, a 16-bit <b>ping-pong delay</b>, the Rings <b>reverb</b> and the final compressor, in that order. The controls are Chompler's and do the same: Chompler's article goes through them one by one.</p>
   <p><b>WAND</b> moves the reverb and the delay feedback at once, from dry to a cloud; with <b>SPLIT</b>, left of the middle is delay only and right of it reverb only. <b>TIME</b> is the delay time, from 9 ms to 2 seconds, and how long the reverb is.</p>
   <p><b>INPUT</b>, in front of everything, is how hard the track is pushed into the chain. The saturation clips softly even with LO-FI at 0, as on the device: with a high INPUT you hear it, and with a low INPUT the chain stays clean. <b>VOLUME</b> sets the level back at the output.</p>
   <div class="gnota">The delay and the reverb live inside the chain, with no separate mix: with the WAND at 0 they are silent. The filter in the middle, OFF, leaves the signal untouched.</div>`,
    notas: chmpNotasSuelto(true, 'wand') },
  'fx-chomploop': { t: 'Chomploop', busca: 'chomploop chompler chompi tape looper loop dub record varispeed bar tape',
    h: `<p><b>Chomploop</b> is <b>Chompler</b>'s looper on its own, to loop whatever plays on any track: a 16-bit tape that records, repeats and dubs over, <b>on the bar</b>. The buttons and controls are Chompler's and do the same: Chompler's article goes through them.</p>
   <p><b>STATE</b> —<b>STOP</b>, <b>PLAY</b>, <b>DUB</b> and <b>REC</b>— changes at the next barline and can be automated. <b>REC</b> starts a take of the bars in <b>LENGTH</b> and plays it when it is done; <b>DUB</b> adds on top; <b>STOP</b> stops it like a tape. <b>VARISPEED</b> is the tape speed, which goes through zero to turn round, and <b>DUB</b> level is how much of the loop is kept on each pass that is dubbed.</p>
   <p>In <b>OUTPUT</b>, <b>LEVEL</b> is the loop's, and the switch decides what happens to the track: <b>WITH DRY</b> lets it through and adds the loop; <b>LOOP ONLY</b> removes it, but the looper still hears it, so you can record without it being heard.</p>
   <div class="gnota">Like Chompler's, it lives with the transport: pressing play starts it empty and stopping empties it, so what is exported is what is heard. A STATE change that arrives up to 150 ms late counts for the barline that just went by.</div>`,
    notas: chmpNotasSuelto(true, 'loop') },

  'fx-bflux': { t: 'BeatFlux', busca: 'beat repeat stutter glitch grid division probability seed gate reverse pitch capture tempo sync transport offset groove swing',
   h:`<p>A <b>beat repeater</b>: every so many beats BeatFlux keeps the slice that has just played and throws it back over what comes next. That is where stutter, glitch and those bars that seem to skip on purpose come from.</p>
   <h3>An effect that knows where it is</h3>
   <p>The other synced effects —<b>Dalai</b>, <b>Gristleler</b>, <b>AutoPan</b>, <b>Desphas</b>, <b>Flangelico</b>— run <b>free</b> from a BPM figure: they are told how fast to go, but not where in the bar they are, so their phase starts wherever it happens to. For an LFO that goes unnoticed. Here it does not: a repeater that cuts «roughly» on the beat is no use at all.</p>
   <p>BeatFlux, instead, gets the <b>transport anchor</b> from the engine —<i>beat B falls at instant T, and there a beat lasts S seconds</i>— on play, on stop and at every tempo change. With it, it works out its position using <b>its own sample clock</b>, which is the audio's own clock, and the cut lands <b>on</b> the beat, not near it.</p>
   <div class="gnota">It only repeats with the transport <b>running</b>. Stopped, it does not know where it is, so it lets the signal through untouched; and on stop it discards what it captured, so the next pass starts recording afresh.</div>
   <h3>Slots are counted, not triggered</h3>
   <p>The grid is numbered from the project's <b>beat zero</b>: with <b>DIVISION</b> at 1/8, slot 40 is always the same place in the song. Slots are grouped <b>REPEATS</b> at a time, and the first of each group is the one that <b>records</b> —playing live while it does— with the rest coming out of what was recorded.</p>
   <p>Counting instead of triggering has a consequence you feel while working: <b>moving the playhead does not shift the pattern</b>. Jump to bar 17 and the slot there is the slot that belonged there, holding the same place in its group. A repeater with a counter of its own would have started from zero and given a different pattern every time you clicked somewhere else.</p>
   <h3>PROBABILITY and SEED: randomness you can export</h3>
   <p><b>PROBABILITY</b> decides which groups repeat and which let the signal through clean; it is what turns a mechanical stutter into something that breathes. But real randomness —a <i>die roll</i>— would be <b>the worst possible failure in a DAW</b>: what you export would not be what you hear, because every pass would give another pattern.</p>
   <p>Here randomness is a <b>function of position</b>. The deciding number is computed from the <b>slot index</b>, so the same slot always decides the same thing: live, on export, and tomorrow. <b>SEED</b> shifts the whole pattern —it is the «give me another one» control— without making it unpredictable: each seed is a different fixed pattern.</p>
   <div class="gnota">What gets recorded is recorded <b>always</b>, repeating or not. That way raising PROBABILITY halfway through a group does not have to wait for the next slot to have something to repeat.</div>
   <h3>The three controls that give it character</h3>
   <p><b>GATE</b> shortens each repeat: at 100 % they play whole and back to back, and lowering it opens the gaps. It is the control that turns the loop into a rhythm. <b>DIRECTION</b> reads them backwards. <b>PITCH</b> moves each pass up or down by a <b>cumulative</b> number of semitones: at −2, the second repeat falls two semitones, the third four, and there is the collapsing stutter. Upwards the read runs off the end of the slice early and what is left is silence, which is right: holding the last sample would be a click.</p>
   <div class="gnota"><b>MIX</b> lives in REPEAT rather than in an output section because here it is not a taste control: at <b>zero nothing repeats</b> and the signal passes through untouched. It is the effect's switch without taking it out of the chain, and it is the obvious target for a <b>LeFou</b> or an automation lane.</div>
   <div class="gnota">The capture lives in a <b>buffer of its own</b> that nothing overwrites while it repeats, so the repeat count has no physical limit. The buffer covers two beats down to 15 BPM: below that the repeat comes out clipped short.</div>
   <h3>OFFSET and GROOVE</h3>
   <p><b>OFFSET</b> moves the whole grid by <b>0 to 15 sixteenths</b>, like the Offset of a beat repeater: with DIVISION at 1/4 and OFFSET at 2/16, slots start on the eighth after each beat, and what gets captured is the offbeat instead of the hit. With DIVISION at 1/16 it picks which sixteenth of the group is the one that records.</p>
   <p><b>GROOVE</b>, <b>STRAIGHT</b> or <b>TO GROOVE</b>, as on the generating devices. At <b>TO GROOVE</b> the slot grid is made uneven just like the project’s: a slot that starts on an odd step starts late, the same as a note in a clip, and divisions finer than the groove step are shared out in proportion. <b>Triplet</b> divisions stay straight, as in EuclidBeats. With the groove at <b>Straight</b> nothing changes.</p>
   <div class="gnota">With groove the slots no longer measure the same, and the repeat is <b>not stretched</b>: it plays at its own speed from the start of its slot. If the slot is shorter than what was captured, it is cut; if it is longer, silence follows. Stretching it would put it out of tune. GATE belongs to the slot that is playing.</div>`,
   notas: {
     div: 'The size of the slice that gets captured, in note values. It is also the size of each repeat.',
     rep: 'How many slots make a group. The first records and plays live; the rest come from the buffer.',
     desp: 'Moves the whole grid, by 0 to 15 sixteenths.',
     grv: 'STRAIGHT, or TO GROOVE: the slot grid is made uneven like the project’s. Triplet divisions stay straight.',
     gate: 'How much of each repeat sounds before it cuts. At 100 % they run back to back; lower it and gaps appear.',
     prob: 'What proportion of groups repeat. Not a die roll: position decides it, so what you export is what you hear.',
     sem: 'Shifts the whole random pattern. Each seed is a different FIXED pattern, not a more random one.',
     rev: 'Reads the repeats from end to start.',
     pitch: 'Semitones each pass moves, accumulating. Upwards the pass ends early and the rest is silence.',
     mix: 'How much of the repeated signal comes out. At zero nothing repeats and the signal passes untouched.'
   } },

  'fx-glitch': { t: 'Glitcheler', busca: 'glitch glitcheler circuit bent broken buffer stutter repeater skipping cd tape stop reverse varispeed decimate bits bitcrush dropouts destroy saturate clip dj filter vinyl crackle freeze deja vu quantize grid jitter free macro micro bend break silence hits ratchet seed probability pitch spread pan panning stereo scatter',
   h: `<p>A <b>buffer broken on purpose</b>. Glitcheler keeps recording the last minute of whatever comes in and gives it back the way a failing machine would: a skipping CD, a tape grinding to a halt, a program that hangs mid-note.</p>
   <div class="gnota">By default it <b>does not change the sound</b>: with REPEATS at 1 and BEND, BREAK and CORRUPT at zero, what comes out is what goes in, sample for sample. Start by raising REPEATS or BREAK.</div>
   <h3>Slots and slices</h3>
   <p><b>TIME</b> cuts the song into <b>slots</b> of one note value, from <b>4/1</b> —four whole notes— to <b>1/64</b>. <b>REPEATS</b> cuts each slot into equal slices, up to sixteen. In a slot that glitches, the <b>first slice plays live</b> while it records and the rest <b>read it again</b>: the classic stutter, with no delay at all. With TIME at 1/4 and REPEATS at 4, every beat becomes four identical sixteenths.</p>
   <p><b>PROBABILITY</b> decides which slots glitch; the rest let the signal through. As in BeatFlux, it is not a die roll: the <b>slot number</b>, counted from the start of the project, decides it together with the <b>SEED</b>. What you export is what you hear, and moving the playhead does not change the pattern. The <b>Roll</b> button picks another seed and leaves the controls alone.</p>
   <h3>QUANTIZE: from the grid to free time</h3>
   <p>With <b>QUANTIZE</b> at 100 % the slots start on the bar grid. Lower it and each slot moves at random —up to half a TIME either way with the control at zero— and its slices move with it. At zero there is no audible grid any more: the cuts land where they land and each slot lasts whatever is left between its two edges, although on average they still arrive at the rate of TIME. In between, the cuts drift around the beat without losing it.</p>
   <div class="gnota">The drift also comes from the slot number: the same QUANTIZE and the same SEED give the same cuts every time.</div>
   <p><b>WINDOW</b> is the crossfade at every change: when one slice gives way to another, the outgoing one keeps sounding while the incoming one rises, for that percentage of the slice. At the default 2 % it does not click; at zero the cut is hard and clicks, which is sometimes the point.</p>
   <h3>MACRO and MICRO</h3>
   <p>In <b>MACRO</b> you set an intensity and Glitcheler decides what to do in each slice:</p>
   <ul>
     <li><b>BEND</b> — a little, and now and then it reads backwards; more, and it changes speed —up to two octaves up or down— and sometimes slows down like a stopping tape, or starts from standstill.</li>
     <li><b>BREAK</b> — a little, and now and then it jumps to another slice that has already played or adds repeats, double or four times the ones set; more, and it jumps anywhere in the last minute, drops in silences —up to 90 % of a slice— and hands out <b>HITS</b>. It is the scratched CD.</li>
   </ul>
   <p>In <b>MICRO</b> you drive it by hand: <b>VARISPEED</b> is the reading speed in semitones, three octaves either way, and <b>DIRECTION</b> reads backwards; <b>SLICE</b> chooses which already-played slice repeats —at zero the first one, which is the stutter; fully up the one just before, which makes the slot lurch forward—; <b>SILENCE</b> mutes the end of every slice, and <b>HITS</b> splits each repeat into two, three or four faster hits.</p>
   <p><b>PITCH</b> works in both: each repeat goes up or down that many semitones <b>over the previous one</b>, so at −2 the fourth repeat is already six down. A slice that plays faster runs out sooner and starts again.</p>
   <div class="gnota">What has not played yet cannot be read backwards. When the first slice of a slot has to be bent —reversed or at another speed—, it reads the slice just before. With REPEATS at 1 and DIRECTION on REVERSE, every slot sounds like the previous one turned around.</div>
   <h3>DÉJÀ VU</h3>
   <p>Randomness, which normally never repeats, can become a pattern. With <b>DÉJÀ VU</b>, each slot copies what the slot <b>LOOP</b> slots back decided —whether it glitched, how it bent, where it broke, how far it drifted—, with the probability the control sets. At zero, everything is new; in the middle, a pattern that repeats and changes now and then; at 100 %, an exact loop of LOOP slots.</p>
   <h3>FREEZE</h3>
   <p><b>FROZEN</b> stops recording and loops the last slot: what comes in is no longer heard through the part that comes out of the buffer, and everything else keeps working on the frozen material without spoiling it. With a grid it goes in and out at the edge of the next slot; without one —QUANTIZE at zero or the transport stopped—, at once. Freezing needs at least one slot recorded.</p>
   <h3>CORRUPT</h3>
   <p>It sits at the end of what is read, before the MIX. <b>AMOUNT</b> is <b>bipolar</b>: in the centre it does nothing, and each side does something different, which the control shows.</p>
   <ul>
     <li><b>DECIMATE</b> — to the left it cuts the <b>bits</b>, from 16 down to 3; to the right it cuts the <b>sample rate</b>, dividing it by up to 48 with no filter: the folding is the sound.</li>
     <li><b>DROPOUTS</b> — random gaps: to the left, <b>few and long</b>; to the right, <b>many and short</b>.</li>
     <li><b>DESTROY</b> — to the left it <b>saturates</b> softly; to the right it <b>clips</b> hard. It is digital and not oversampled: the clipping aliases, and that is part of the sound.</li>
     <li><b>DJ FILTER</b> — to the left it closes a <b>low-pass</b> and to the right it opens a <b>high-pass</b>, with resonance. It is Chompler’s.</li>
     <li><b>VINYL</b> — to the left, <b>crackle</b>; to the right, a <b>worn</b> record: no lows or highs, hiss, the odd pop and a platter that does not spin true.</li>
   </ul>
   <div class="gnota">Dropouts, crackle and hiss also come from the position in the bar and not from a die roll: two exports give the same result.</div>
   <p><b>SPREAD</b> does not depend on the type: it scatters the glitches across the <b>stereo field</b>. Each slice that comes out of the buffer —and each hit of a slice with HITS— lands at a random spot in the pan, further from the centre the higher the control; what plays live stays in the centre, so you hear the glitch fly off and come back. It is constant-power: a slice gets neither louder nor quieter when it moves to one side. At zero it moves nothing. The spot also comes from the slot and the SEED, and with DÉJÀ VU it repeats along with everything else.</p>
   <h3>OUTPUT</h3>
   <p><b>MIX</b> balances the clean input against what comes out of the buffer. At one everything goes through Glitcheler —which, with nothing set, is the input itself—; at zero the signal passes untouched. <b>WIDTH</b> narrows or widens the stereo of what comes out of the buffer, from mono to double. <b>STEREO</b> on <b>UNIQUE</b> makes each channel decide on its own what it bends and what it breaks in MACRO; the slots and the probability are the same on both.</p>
   <h3>The display</h3>
   <p>The thin line is <b>now</b>; to its left, the waveform of what has been recorded. The current slot is framed, shaded if it glitches, with a mark per slice. The thick line is what is <b>playing</b>: touching now, the live input; apart from it, what is being read from the buffer. When frozen, the loop is boxed. At the bottom, what it is doing —LIVE, the slice playing or FROZEN— and the TIME with the QUANTIZE.</p>
   <h3>With and without the transport</h3>
   <p>With the transport running the slots follow the bar, as in BeatFlux. <b>Stopped, it keeps working</b>, with its own clock at the last tempo, so it is good for a live input. Pressing play empties the buffer, so that a playback and an export from the same point read the same material.</p>
   <div class="gnota">The buffer holds <b>one minute</b> of stereo at the project’s sample rate: about 23 MB per instance at 48 kHz. Glitcheler adds no latency.</div>`,
   notas: {
     div: 'The length of each slot, as a note value: from 4/1 to 1/64.',
     rep: 'How many slices each slot is cut into. The first plays live and the rest repeat it. At 1 it does not cut.',
     cuant: 'How tightly slots stick to the grid. At 100 %, on the bar; at zero, free, drifting up to half a TIME.',
     win: 'The crossfade at every slice change, as a percentage of the slice. At zero, a hard cut.',
     frz: 'RECORDS, or FROZEN: stops recording and loops the last slot. With a grid it switches at the slot edge.',
     prob: 'What proportion of slots glitch. Position decides it, not a die roll: what you export is what you hear.',
     sem: 'Changes the whole random pattern. Each seed is a different FIXED pattern.',
     dv: 'How much each slot copies what the slot LOOP slots back decided. At 100 %, an exact loop.',
     dvl: 'How many slots the DÉJÀ VU loop lasts.',
     modo: 'MACRO: BEND and BREAK are intensities and Glitcheler decides. MICRO: you drive it by hand.',
     bend: 'In MACRO: reverses, speed changes of up to two octaves and tape stops, more and more often.',
     brk: 'In MACRO: jumps to another slice or into the last minute, extra repeats, silences and hits.',
     vari: 'In MICRO: the reading speed of what repeats, in semitones.',
     trav: 'In MICRO: which already-played slice repeats. At zero the first; fully up, the one just before.',
     sil: 'In MICRO: how much of the end of each slice is muted.',
     rev: 'In MICRO: reads what repeats from end to start.',
     rat: 'How many hits each repeat is split into. In MACRO, BREAK hands them out up to this number.',
     tono: 'Semitones each repeat moves up or down over the previous one.',
     cor: 'What CORRUPT spoils: DECIMATE, DROPOUTS, DESTROY, DJ FILTER or VINYL.',
     corA: 'Bipolar: in the centre it does nothing and each side does something different, which the control shows.',
     disp: 'Scatters the glitches across the stereo: each slice from the buffer, and each hit, to a random spot in the pan. At zero, centred.',
     mix: 'Between the clean input and what comes out of the buffer. At zero the signal passes untouched.',
     anch: 'The stereo of what comes out of the buffer: at zero, mono; at 200 %, twice as wide.',
     estm: 'SHARED, or UNIQUE: each channel decides on its own what it bends and breaks in MACRO.'
   } },

  'fx-ws01': { t: 'Uranus', busca: 'waveshaper transfer table korg 01/w ws01/w ws01 odd even harmonics bias drive distortion',
    h: `<p>A <b>waveshaper driven by a transfer table</b>: twelve curves, and whatever comes in comes out converted by the curve that is selected. It is <b>Modulor</b>'s <b>WAVESHAPER</b> pulled out into a standalone effect, so it can sit anywhere in any chain instead of belonging to one voice.</p>
   <h3>What a transfer table is</h3>
   <p>It is not a saturator with a shape control. A saturator has ONE curve —an S— and the control decides how hard you push into it. Here the curve is <b>chosen</b>, and it may rise and fall several times: each sample's value goes in along one axis and what comes out is <b>whatever the curve says at that point</b>. A curve that rises and falls twice turns a sine into something with twice the cycles; one that does it ten times, into a comb of harmonics.</p>
   <p>The idea is the <b>Korg 01/W</b>'s WaveShaper (1991), which carried sixty of these tables —single-cycle waves used as a function— with the level governed by an envelope of its own. That is where its sound came from: odd harmonics by the handful, very close to a Casio VZ. Here there are <b>twelve</b>, with the 01/W's names because that is where the idea comes from and with <b>our own curves</b>: Korg's have never been published. The switch in the WAVESHAPER section steps from one to the next on each click: SINE, DOUBLE SINE, 2 CYCLE, 10 CYCLE, RESONANT, PARABOLA, COMB, INTEGERS, INVERTER, SUPER SQR, SOFT CURVE and WURLY.</p>
   <h3>The two controls that decide where it is read</h3>
   <p><b>DRIVE</b> is <b>how much of the table gets travelled</b>. With little, only the middle of the curve is read, which in most of them is nearly a straight line, and that is why the effect comes in discreetly; at full it is travelled end to end and its character comes out. It is exactly what the <b>level</b> of the sample decided on the machine, and that is why the envelope does not have to be invented: any <b>LeFou</b> or <b>ModMax</b> on the track points at Drive and that is that.</p>
   <p><b>BIAS</b> is <b>where you go in</b>. Offsetting the signal before a non-linearity is <b>what makes the even harmonics</b> —here, in a folder's symmetry or a rectifier's bias, it is always the same thing— and it also moves the whole timbre, because every stretch of the table is a different curve. Measured with a sine and SUPER SQR: at the centre the second harmonic sits 91 dB below the third, and with bias at 72 % it comes up to 3.</p>
   <div class="gnota">With <b>zero</b> in, <b>zero</b> comes out, even with the bias off centre. It sounds obvious and it is not: a curve read off centre returns a constant value even with nothing coming in, and the DC blocker turns that into a <b>thump</b> on the way in and on the way out. The table read at the bias is subtracted exactly, instead of hoping a high pass will clean it up, just as in Modulor's effect.</div>
   <div class="gnota">There is <b>no oversampling</b>, and that is deliberate. With 10 CYCLE the curve puts harmonics far above Nyquist and what folds back <b>is part of the sound of this</b>, just as in Modulor and just as on the machine. If clean is what you want, the place for it is Drive: with little there is nothing to fold.</div>
   <div class="gnota">It is <b>the same</b> effect as the one in <b>BouncingGrooves</b>, the house's other application, not a similar one: the same twelve tables and the same controls with the same ranges sound identical sample for sample, so a setting carries over from one to the other as it is.</div>`,
    notas: {
      tab: 'Which of the twelve curves converts the signal. Changing it is a jump in timbre, not an adjustment: it can be automated.',
      drive: 'How much of the table gets travelled. With little only its middle is read —nearly straight— and at full the curve\u2019s character comes out. It is the natural destination for an envelope or an LFO.',
      bias: 'Where the table is entered. Off centre it brings out the EVEN harmonics and changes the whole timbre, because every stretch of the curve is a different one.',
      out: 'Level of the processed signal, before mixing it with the dry. The curves do not leave the signal at the level it came in at.',
      mix: 'How much of the processed signal comes out. At zero the signal passes untouched, bit for bit.'
    } },

  'fx-mycrush': { t: 'MyCrush', busca: 'bitcrusher bits quantize decimate sample rate akai s950 aliasing dither truncate sampler twelve bits',
    h: `<p>A <b>bit and sample-rate reducer</b> with the character of the <b>S950</b>. It is the same colour the fluxing engine's <b>S950</b> algorithm gives audio clips —see <b>The fluxing engine</b>—, but as a device: it goes on an instrument, on a bus or anywhere in a chain, it can be automated, and it brings what the algorithm lacks.</p>
   <h3>The order matters, and it is a converter's order</h3>
   <ol>
     <li>It <b>holds the sample</b> at the <b>SAMPLE RATE</b> you set, and it does it <b>with no filter in front</b>, so it folds: a 1 kHz tone sampled at 3 kHz throws a partner at 2 kHz, measured 4.7 dB below the original. That folding <b>is</b> the effect. Filtering first would remove it and this would stop sounding like an eighties sampler.</li>
     <li>It <b>quantizes</b> to the <b>BITS</b> you ask for. The S950 is twelve linear bits, and twelve is where this starts.</li>
     <li>It <b>filters</b> at the output. And here is the fact that changes the design: the S950 does not carry just any lowpass, it carries a <b>switched-capacitor filter of 36 dB per octave that tracks the sample rate</b>, and what its display calls «bandwidth» is the sample rate <b>divided by 2.5</b>, not by two. At 19.2 kHz of bandwidth the machine is sampling at 48. That is why the filter here is <b>six poles</b> —measured, almost 38 dB per octave— and why <b>TO THE RATE</b> ties the <b>CUTOFF</b> to that same rule: it cannot go past the rate divided by 2.5, and the knob lowers it from there. On <b>FREE</b> the cutoff goes wherever you put it.</li>
   </ol>
   <h3>What has been added to it, said on purpose</h3>
   <ul>
     <li><b>DRIVE</b> before the quantizer, compensated after it. Pushing the signal against a ladder of fixed steps changes <b>how many</b> steps it travels: at 6 bits, with the drive at −12 dB the signal uses 440 distinct values; at 0 dB, 1,572; at +12 dB, 2,632. Since it is compensated at the output, it is a <b>grain</b> control and not a volume in disguise. Very high it also clips against full scale, which is what any drive does.</li>
     <li><b>DITHER</b>: TPDF noise of one step before quantizing, and it is the opposite of the crunch. Measured with a tail that dies away, at 5 bits: <b>without</b> dither the tail does not die away, it goes in jumps and then falls silent at once —digital silence, a single value—; <b>with</b> dither it turns into hiss and the whole tail comes down. A bitcrusher without dither only knows how to do one thing.</li>
     <li><b>TRUNCATE</b> as well as <b>ROUND</b>. Rounding spreads the error to both sides of zero; truncating always throws it downwards and adds a component correlated with the signal, harsher, which is what cheap converters do. Measured at 4 bits, truncating leaves a bias of −0.072: exactly half a step.</li>
     <li><b>MIX</b> and <b>LEVEL</b>, which the machine does not have because it is a sampler and not an effect.</li>
   </ul>
   <div class="gnota"><b>RESONANCE</b> is applied only to the first of the filter's three sections. Spread over all three, the same knob value would give a peak three times as high and the knob would stop meaning what it means in every other DAWning filter.</div>
   <div class="gnota">With <b>MIX</b> at zero the device is transparent sample by sample: the difference against not having it there is exactly zero, not «small».</div>
   <div class="gnota">At <b>1 bit</b> there are no steps left, only the <b>sign</b>: two values, no dead zone, and there ROUND and TRUNCATE do the same thing because there is no error to push to one side or the other. It is the most extreme setting of the knob and it sounds like it.</div>
   <div class="gnota">Below <b>4 bits</b> the step is so large that anything not reaching half a step <b>stays at zero</b> —at 2 bits, everything below −12 dBFS—. It is not broken: that is what four levels means, and zero has to exist so that silence stays silence. That is what the other two knobs are for: <b>DRIVE</b> pushes the signal against the ladder and <b>DITHER</b> lifts it out of the dead zone by turning it into hiss.</div>`,
    notas: {
      qmode: 'ROUND spreads the quantization error to both sides of zero; TRUNCATE always throws it downwards and sounds harsher.',
      bits: 'Resolution of the quantizer. The S950 is 12 linear bits. At 1 bit only the sign is left.',
      drive: 'Push against the ladder of steps, compensated at the output: it changes the grain, not the volume. Very high it also clips.',
      dither: 'Noise of one step before quantizing. It turns the crunch of dying tails into hiss and lets them come down whole.',
      track: 'TO THE RATE ties the cutoff to the S950 rule —the rate divided by 2.5—; FREE leaves it where you put it.',
      srate: 'Rate at which the sample is held. There is no filter in front: lower it and it folds.',
      cut: 'Cutoff of the six-pole output filter. On TO THE RATE it cannot go past the ceiling the rate sets.',
      res: 'Resonance of the filter’s first section.',
      mix: 'How much of the crunch reaches the output. At 0 the device is transparent.',
      out: 'Output level of the effect.'
    } },

  'fx-lufs': { t: 'LoudIX', busca: 'loudix lufs loudness ebu r128 bs.1770 itu lra range dynamics true peak dbtp streaming spotify apple youtube meter integrated momentary short-term normalisation',
    h: `<p><b>LoudIX</b> measures <b>loudness</b> the way the platforms and the broadcasters measure it: in <b>LUFS</b>, following ITU-R BS.1770 and EBU R128. It does not touch the signal: you insert it wherever you need to measure, and where it makes most sense is at the end of the master.</p>
   <h3>The figures</h3>
   <ul>
     <li><b>Integrated</b> — the whole song since measuring started, with the standard’s two gates: whatever is below −70 LUFS does not count, and neither does whatever is 10 LU below the average. It is the figure the platforms compare.</li>
     <li><b>Short-term</b> — the last 3 s. It is the one to watch while mixing.</li>
     <li><b>Momentary</b> — the last 400 ms. It is the one that moves with every hit.</li>
     <li><b>LRA range</b> — how much the loudness varies across the track, in LU: the distance between the 10th and 95th percentiles of the short-term loudness, silences left out. Little is a squashed track; a lot, one with plenty of dynamics.</li>
     <li><b>True peak</b> — the highest peak, searched for BETWEEN the samples too (oversampled ×4; ×2 at 88.2 and 96 kHz): it is the one that can clip when converted to MP3 or AAC. It turns red above −1 dBTP, which is what the platforms ask for.</li>
     <li><b>Time</b> — how long it has been measuring.</li>
   </ul>
   <h3>When it starts measuring</h3>
   <p>The integrated loudness, the LRA and the true peak go back to zero when you <b>press play from stopped</b> and with the <b>RESET</b> button. With the transport stopped they keep the last measurement —when the song ends, the figure is still there—, while the momentary and short-term loudness keep measuring whatever comes in. Touching the chain while the track plays resets nothing.</p>
   <h3>The target</h3>
   <p>The drop-down picks the loudness you are aiming at: <b>STREAMING −14</b> (Spotify, YouTube, Tidal), <b>APPLE −16</b>, <b>EBU R128 −23</b> (radio and television in Europe), <b>ATSC A/85 −24</b> (television in the US) and <b>CLUB −8</b>. The integrated figure turns <b>green</b> within 1 LU of the target, <b>red</b> when it goes over and <b>amber</b> when it falls short. The bars —M and S— and the history of the last 30 s —the thin line is the momentary and the thick one the short-term— are centred on it, from 18 LU below to 9 above, and whatever goes over the target is painted red. Both screens share one scale, so the target line sits at the same height in each, and the seconds run along the foot of the history. In its own window, both grow.</p>
   <div class="gnota">A platform turns down a track that goes over its target and, almost always, does not turn up one that falls short: mixing at −8 for streaming is handing the volume over to normalisation and keeping only the compression. CLUB is not a standard: it is what a dance-floor track usually measures.</div>
   <div class="gnota">Measured with the EBU Tech 3341 and 3342 signals: a 1 kHz sine at −23 dBFS on both channels reads <b>−23.0 LUFS</b> in all three figures, at 44.1 kHz too; the sequence with silence at −72, stretches at −36 and the body at −23 reads <b>−23.0 LUFS</b> integrated —both gates do their job—; −20 and −30 dBFS back to back give an LRA of <b>10.0 LU</b>; and a sine at fs/4 whose samples sit 3 dB below its peak gives the true peak with <b>0.11 dB</b> of error.</div>`,
    notas: {
      obj: 'The integrated loudness you are aiming at: STREAMING −14, APPLE −16, EBU R128 −23, ATSC A/85 −24 or CLUB −8. It colours the integrated figure and centres the bars and the history.'
    } },

  'fx-oscope': { t: 'OSCope', busca: 'oscilloscope waveform display measure trigger xy',
    h: `<p>An oscilloscope to <i>see</i> the signal. It does not modify it: you insert it wherever you need to look.</p>
   <p>The screen has a graticule ten divisions wide, and <b>Time</b> says how much each one is worth: at 5 ms per division you see 50 ms of signal. <b>Amplitude</b> stretches the trace vertically. The screen's read-out gives the time per division and the amplitude, the <b>peak</b> and the <b>RMS</b> in dBFS, and an estimate of the <b>frequency</b> when the signal is periodic. In its own window, the screen grows.</p>
   <p>The <b>trigger</b> searches backwards from the middle of the buffer for a crossing of the <b>Level</b>, rising or falling, so the wave stays still on screen instead of sliding; an amber line marks that level. On <b>FREE</b> it searches for nothing and the wave runs.</p>
   <p>Three modes: <b>MONO</b> draws the left channel; <b>L + R</b> overlays both, the left one in the device's colour and the right one in cyan; and <b>X / Y</b> paints the left one horizontally against the right one vertically. In X / Y, a mono signal is a <b>diagonal</b> rising to the right, two channels in opposite phase give the other diagonal, and a circle is two channels a quarter of a cycle apart. To judge the stereo of a mix, <b>VScope</b> reads better, showing the same thing rotated.</p>
   <div class="gnota">While no signal comes in it draws only the zero line, at a few frames per second; as soon as something comes in it is back to its normal rate.</div>`,
    notas: {
      time: 'Time per division; the screen spans ten. Fewer milliseconds, more zoom on the waveform.',
      gain: 'Vertical amplification of the trace.',
      trig: 'Trigger on the rising or the falling edge, or FREE, with no trigger: the wave runs.',
      level: 'The level it triggers at. An amber line marks it on screen.',
      mode: 'MONO draws the left channel · L + R overlays both · X / Y paints one against the other: a mono signal is a diagonal.',
      persist: 'The trace’s persistence, like a tube’s phosphor. It lets you see the variation.',
      freeze: 'Freezes the image so you can examine it at leisure.'
    } },

  'fx-marps': { t: 'Mars', busca: 'warps marps mutable cross modulation ring vocoder xor fold',
    h: `<p>An emulation of the <b>Mutable Instruments Warps</b>: a cross-modulator between the incoming signal and an internal carrier. It is an effect of transformation, not of ornament.</p>
   <h3>The seven stages</h3>
   <p>The <b>drop-down</b> in the MODULATION section picks one of seven: <b>XFADE</b> (mix), <b>FOLD</b>, <b>ANALOGUE RING</b> (with a diode model), <b>DIGITAL RING</b>, <b>XOR</b> (over 16 bits), <b>COMPARATOR</b> and <b>VOCODER</b>.</p>
   <div class="gnota">The drop-down <b>jumps</b> from one stage to the next: there is no morph between them, so you cannot stop halfway —FOLD at 40% of DIGITAL RING, say—. The engine does understand the in-between values: if the saved value falls between two stages, their morph sounds and the drop-down shows the nearest stage.</div>
   <p>The cross is computed at six times the sample rate and brought back down with a 48-coefficient polyphase FIR: without that, these operations —XOR and the comparator above all— generate alias everywhere.</p>
   <h3>The FOLD curve</h3>
   <p>The folding comes from a <b>2048-point</b> table with linear interpolation: three sine lobes turning into saturation towards the extremes. It is a <b>reconstruction</b> of the module's curve, not a copy of its table: a classic sine folder, nearly linear with small signals and folding more the more the amplitude grows.</p>
   <h3>The carrier</h3>
   <p>It can be <b>internal</b> —four waveforms, at a fixed frequency or <b>following the pitch</b> of what comes in, which is what makes the effect sound in tune with the music instead of like a constant hum— or <b>external</b>: the drop-down in the CARRIER section —on <b>INTERNAL</b> by default— chooses another track or a return, and it is that signal that crosses with this one. That is the original module's main use: crossing two real things, a voice against a pad, a snare against a bass.</p>
   <p>With a track chosen, the shape, the follow and the frequency stop being used: there is no oscillator to govern. The carrier level still applies, and with the same law as with the internal one.</p>
   <p>The internal carrier's frequency goes down to <b>0.01 Hz</b> —one cycle every hundred seconds—. Below the audible range it stops being a tone and becomes a slow modulation: a folder that breathes, a ring that pulses, a comparator that opens and closes over a whole track. That is almost six decades of travel, so the control is logarithmic.</p>`,
    notas: {
      alg: 'Picks one of the seven cross-modulation stages. No morph between them: it jumps from one to the next.',
      tim: 'Timbre: each algorithm’s internal parameter. On FOLD it is the amount of folding, on the comparator the threshold, and so on.',
      lvl1: 'The level the signal enters the modulator at, with its saturation. It sets how much it saturates, not how loud it gets: with the factory levels the modulated signal comes out at roughly the input level.',
      lvl2: 'The carrier’s level.',
      mix: 'Proportion between the dry signal and the modulated one. The dry one carries the same delay as the modulated one —7 samples, those of the oversampling—, so mixing them does not comb-filter.',
      shape: 'Waveform of the internal carrier. No effect with an external carrier.',
      follow: 'FIXED holds the control’s frequency; FOLLOWS PITCH tunes it to what comes in. No effect with an external carrier.',
      freq: 'The carrier’s frequency when fixed. From 0.01 Hz to 8 kHz: below the audible range it is a slow modulation, not a tone.',
      fine: 'Fine adjustment of the carrier, in cents.',
      out: 'Output gain.'
    } },

  'gen-que-son': { t: 'What a generator is', busca: 'generator generators family cyan category create material loop ai artificial intelligence loop kreaitor loopai stable audio ripper slice tongen noise sweep markov harmoclip harmonize automid transcribe aioneshot hit kit drumvaluta drumxchanger replace hits',
    h: `<p>A <b>generator</b> neither processes the signal nor moves controls: it <b>creates new material</b> and leaves it on its track, as if you had recorded it. It goes in the audio chain like the effects —the only chain every track has—, but it only does something when asked, so its place in the chain makes no difference and while it is not used it costs nothing. The exception is TonGen, which also plays live.</p>
   <p>It has its own group in the browser and its own colour, <b style="color:var(--fam-gen)">cyan</b>: in the browser, on the chain slot, on the mixer strip and on the panel. Add it with a right click on the strip —<b>Add generator</b>— or by dragging it from the browser.</p>
   <ul>
     <li><b>Loop Kreaitor</b> — an audio loop from a sentence, generated on your computer —in the browser or, on a Mac, with Loop Kreaitor for Mac— by an artificial-intelligence model and placed at the project’s tempo and key.</li>
     <li><b>Ripper</b> — slices an audio clip at its hits and leaves it on a MIDI track as a Trashpler and a clip that plays it back, to edit it note by note.</li>
     <li><b>TonGen</b> — coloured noises, waveforms, impulses and sweeps, playing live and dumped to an audio clip. It is the only one that sounds while it is in place.</li>
     <li><b>Markov</b> — learns from some MIDI clips, or from a .mid, and writes a new one in their style.</li>
     <li><b>HarmoClip</b> — reads a melody and writes its chords, its bass or both.</li>
     <li><b>AutoMid</b> — listens to an audio clip and writes it as MIDI: the notes, with Basic Pitch, or the kick, snare and hi-hat of a drum part.</li>
     <li><b>Kit Kreaitor</b> — a hit, or a whole kit, from a description, with Stable Audio: to the instrument’s pad and to the browser.</li>
     <li><b>DrumValuta</b> — swaps the hits of a recorded drum part for samples, and they play on the same track on playback, with the original underneath or muted: five pads —kick, snare, hi-hat, cymbals and toms— that listen to the parts separated with DrumSep, or one that listens to the mix. It can be sent to a MIDI clip with a Drammar.</li>
   </ul>`},

  'fx-loopai': { t: 'Loop Kreaitor', busca: 'kreaitor loop kreaitor loopai loop ai artificial intelligence generate prompt text stable audio model webgpu drums bass pad generator small medium mac mlx engine style styles lora underfit train material strength uninstall remove',
    h: `<p>You write what you want the loop to be —“Deep techno drum loop, punchy kick”—, press <b>Generate</b> and a few seconds later you are hearing it with the song, looping, at the project’s tempo; if you like it, <b>Dump</b> puts it on the track. The audio is made by <b>Stable Audio 3</b>, by Stability AI, trained on licensed music, and it is computed <b>on your computer</b>: nothing is sent to any server.</p>
   <p>There are two model sizes. <b>Small</b> runs inside the browser, on any computer. <b>Medium</b>, bigger and with more quality, runs on a Mac with an Apple chip with <b>Loop Kreaitor for Mac</b>, a small program that DAWning installs. And Medium can be taught your own sound: a <b>style</b>.</p>
   <p>The panel has four sections: <b>REQUEST</b>, what is asked for; <b>RESULT</b>, the last loop; <b>ENGINE</b>, which model and where it is computed; and <b>STYLE</b>, the style and its strength.</p>
   <p>It goes on an <b>audio track</b> —also on a group or a Drum Aux, which carry audio clips—. On a MIDI track, a return or the master it has nowhere to put the loop, and it says so.</p>
   <h3>The request</h3>
   <p>The <b>description</b> is written <b>in English</b>, the only language the model understands: the instrument, the style, the character. <b>Examples…</b> puts in one to start from. <b>⌘ Return</b> in the description generates without reaching for the button.</p>
   <p>Added to the description, when switched on, are the project’s <b>tempo</b> —WITH TEMPO, “124 BPM”— and <b>scale</b> —WITH SCALE, “D minor”—, both read where the clip is going to land. Underneath you see what is going to be asked for: the bars, the tempo, the scale and the seconds. It asks for the bars plus <b>one spare</b>, which is what lets the loop start on its first hit.</p>
   <h3>Audition and dump</h3>
   <p>What is generated <b>is not placed on its own</b>. When it is done it starts playing <b>with the song</b>: it comes in at the next bar —the Launcher’s launch point— through the Loop Kreaitor’s track, with its effects, at the project’s tempo and key, as if it were already on it; if the transport is stopped, it starts it. While it plays, that track’s arrangement is silent; when the audition stops —<b>Audition</b> again, also at the next bar— or the transport stops, it comes back. <b>Another</b> generates another one and, when it is done, replaces the one playing. Only the last one is kept.</p>
   <p><b>Dump</b> puts it on the track, as one undo step:</p>
   <ul>
     <li>With the <b>Arrangement</b> in front, at the <b>playhead</b>’s bar; if there is already a clip there, at the <b>first free bar</b> after it where it fits whole.</li>
     <li>With the <b>Launcher</b> in front, in one of the track’s slots: the selected one if it is free, otherwise the first free one; if there are none left, in a new scene. If it was being auditioned, it <b>keeps playing without a break</b>, now as that slot’s clip. On an empty slot, the right-click menu also has <b>Generate with Loop Kreaitor</b>, and what comes out is dumped right there.</li>
   </ul>
   <p>Audition and Dump can be put on a controller with MIDI mapping, like Generate: that is the way to pull out loops on the fly.</p>
   <h3>What it does with what comes out</h3>
   <ul>
     <li><b>Tempo.</b> The model gets close to the tempo it was asked for, within one per cent or less when there are hits to mark it, but it does not nail it, and over four bars you hear that. Loop Kreaitor <b>measures</b> the loop’s tempo and the clip comes out with <b>flux</b> from that tempo to the project’s, so it sits on the grid. If the audio has no pulse that can be measured —a pad, some echoes—, the tempo asked for is taken as good.</li>
     <li><b>The start.</b> The loop starts on its <b>first hit</b>, not at the start of the file, and lasts the bars asked for.</li>
     <li><b>The key.</b> The model does not always respect the scale: a pad asked for in D minor can come out in G minor. The scale cannot be changed afterwards, but the tonic can: with <b>TRANSPOSE</b>, the clip is transposed by whatever it takes for its tonic to be the project’s —or its relative, if one is major and the other minor: a loop in F major is already in D minor—, provided more notes then fall inside the scale. Nothing without a clear pitch —drums— is transposed, nothing that is already in the scale, nor anything with the project in Chromatic. <b>AS IS</b> leaves it as it comes, and switching it also changes the last loop, whether it is being heard or has been dumped.</li>
     <li><b>Level.</b> It comes out loud, often above 0 dBFS. The <b>clip gain</b> brings it to −1 dBFS peak; the audio itself is not touched.</li>
   </ul>
   <p>The clip is an audio clip like any other: it can be trimmed, moved, edited in the audio editor and saved with the project. It is named after the description.</p>
   <h3>Result</h3>
   <p>The waveform of the last loop and what was done with it: the measured tempo, the key it plays in and whether it was transposed, the seed, the model, the engine and the style if it has one, and whether it has been dumped and where. <b>Audition</b>, <b>Dump</b> and <b>Another</b>, as described above; each one comes out different: the seed is random.</p>
   <h3>Engine</h3>
   <ul>
     <li><b>Automatic</b> picks the best one available: with Small, Loop Kreaitor for Mac if it has already been seen running on this computer, otherwise WebGPU and otherwise the CPU; with Medium, always Loop Kreaitor for Mac.</li>
     <li><b>WebGPU</b> uses the graphics card: about three and a half seconds for every ten of audio on a recent laptop. The description is always read on the CPU —on the graphics card the model misreads it—, which adds a second.</li>
     <li><b>CPU (WebAssembly)</b> works anywhere, but it is much slower: minutes per loop.</li>
     <li><b>Mac</b> is <b>Loop Kreaitor for Mac</b>, below.</li>
     <li><b>Native</b> only appears when DAWning runs inside an application that brings its own engine.</li>
   </ul>
   <div class="gnota">In the browser, the first time <b>683 MB</b> are downloaded from Hugging Face and ONNX Runtime from cdn.jsdelivr.net, so it needs a connection and a while. After that the model stays stored in the browser —where the Split stems one is stored too— and loads in a couple of seconds. <b>Forget the model</b> deletes it.</div>
   <h3>Small and Medium · Loop Kreaitor for Mac</h3>
   <p>The switch in ENGINE picks the <b>model</b>. <b>SMALL</b> is the usual one: it runs in the browser or on the Mac. <b>MEDIUM</b> is Stability’s big model —1.4 billion parameters, three times the Small—, with more quality, and it only runs in <b>Loop Kreaitor for Mac</b>: it does not fit in the browser.</p>
   <p><b>Loop Kreaitor for Mac</b> is a small program that runs Stable Audio 3 on the Mac’s graphics chip with <b>MLX</b>, Stability AI’s official engine for Apple chips: the Small without the browser’s 4-bit compression, and the Medium. It stays running with the session and DAWning finds it on its own; with it, Automatic prefers it for Small too. Measured by Stability on the slowest Mac with an Apple chip, an 8 GB M1: Medium makes ten seconds of audio in about five; newer chips, two to three times faster.</p>
   <p><b>Loop Kreaitor for Mac…</b> opens the dialog that installs it. A web page cannot install programs, so DAWning <b>makes the installer</b> —with the program inside— and it is opened in Terminal with a line the dialog lets you copy. The installer checks the Mac, sets up its own Python, downloads Stability’s code from GitHub and the chosen models from Hugging Face —Medium, 5.2 GB; Small, 1.7 GB; no account needed— and leaves it starting with the session. If the model is missing when generating, it is downloaded then, with its progress. Everything stays on the computer, and only DAWning, from this computer, can talk to it.</p>
   <div class="gnota">It needs a Mac with an Apple chip —M1 or later— and macOS 13.5 or later. With 8 GB of memory Medium works, but it is loaded and released for each loop.</div>
   <p><b>Memory.</b> The model stays loaded between one loop and the next —Medium takes about 5 GB— so the next one comes out straight away, and it is released by itself after 15 minutes unused. To give the memory back sooner, <b>Loop Kreaitor for Mac… ▸ State ▸ Release from memory</b>: State says which model is loaded and how much it takes, and the next loop loads it again, which takes a few seconds. Running the installer again replaces the program and reuses what is downloaded: the models are not downloaded again or duplicated.</p>
   <p><b>Where it is and how to remove it.</b> It is not an app with an icon: it is a program with no window. It lives in <code>~/Library/Application Support/DAWning/LoopAI</code>, and the models in the Hugging Face cache, <code>~/.cache/huggingface/hub</code> —both folders hidden: in the Finder, ⌘⇧G and the path—. To remove it, <b>Loop Kreaitor for Mac… ▸ Where it is and how to remove it</b> gives the Terminal line: it stops the program, removes its start and asks whether to delete the models too and, if there are any, your material and your styles: whatever is not deleted is kept in Documents, in “LoopAI - material y estilos”. Then <b>Forget Loop Kreaitor for Mac</b> makes DAWning stop looking for it. DAWning stays the same, with Small in the browser.</p>
   <h3>Styles · LoRA</h3>
   <p>A <b>style</b> is a fine-tune of Medium on your own material —a LoRA, in the jargon—: you ask for the same as always and it comes out with the sound of what you taught it. It is trained with <b>Underfit</b>, the Dadabots dashboard, which the Loop Kreaitor for Mac installer leaves on the Mac if <b>Styles</b> is ticked (about 6 GB more: Medium’s base model, the audio encoder and Underfit with its Python). For training, Dadabots recommends 16 GB of memory or more.</p>
   <p><b>Styles…</b>, in the STYLE section, opens its dialog. In <b>Training material</b> you gather what it will learn, in a <b>set</b>: the project’s <b>selected clips</b> —their content, as in Consolidate—, a <b>whole track</b> or the master, cut into whole bars of about 30 seconds, the <b>Launcher</b> clips —all of them, one scene’s or the selected ones, one pass of each—, or an <b>audio folder</b> on the Mac. Each file carries a <b>description</b> in English, with the project’s tempo and key written the way Loop Kreaitor asks for them; if a file in a folder has a .txt with its name next to it, that is its description. The Launcher ones start it with their <b>track’s name</b>, so it is worth making it say what it holds —“slap bass”, “dub chords”—: it is the way to gather many examples at once, each with what it is. Dadabots advises ten minutes at least, and thirty or more is better, of <b>a single style</b>.</p>
   <p>In <b>Train in Underfit</b>, <b>Open Underfit</b> starts it and opens it in the browser. There: <b>+ Dataset</b> with the set’s folder (the dialog lets you copy it) and the sa3-medium model; then <b>+ Finetune</b> with DoRA-rows, rank 16 and about 10,000 steps. It trains for hours, even if DAWning is closed, and every 1000 steps it saves a style, which shows up by itself in DAWning. The good one is usually where the loss starts to drop: past that, it learns the material by heart.</p>
   <p>In the <b>STYLE</b> section you pick one —or none— and its <b>STRENGTH</b>: at 0 it is the usual Medium, at 100 % the style as it is, and above that it exaggerates it. Only with <b>MEDIUM</b> and in Loop Kreaitor for Mac; the first time with a style, or when changing it, the Mac takes a few seconds more to load it. The result summary says which style it came out with.</p>
   <div class="gnota">The models are released under the <b>Stability AI Community License</b>: what they generate belongs to whoever generates it, and commercial use is free below one million dollars of annual revenue.</div>`,
    notas: {
      desc: 'What the loop is like, in English: the instrument, the style, the character. The tempo and the scale are added on their own.',
      comp: 'How many bars the loop lasts. One more is asked for as a margin so it can start on the first hit.',
      conT: 'Whether the project’s tempo —at the place where the clip lands— goes into the request. Without it the model chooses, and the flux brings it to the project’s anyway.',
      conE: 'Whether the project’s scale goes into the request. In Chromatic none is asked for.',
      tono: 'TRANSPOSE brings the loop’s tonic to the project’s if it plays in another; AS IS leaves it as it comes. Switching it also changes the last loop.',
      mod: 'SMALL runs in the browser or in Loop Kreaitor for Mac; MEDIUM, the big model, only in Loop Kreaitor for Mac.',
      est: 'A style trained in Underfit with your material; None, the usual Medium. Only with MEDIUM in Loop Kreaitor for Mac.',
      fza: 'How much style: at 0 the usual Medium, at 100 % the style as it is; above that, exaggerated.'
    } },

  'fx-ripper': { t: 'Ripper', busca: 'ripper slice slicer slicing cut hits transients rex break loop slices trashpler midi remix generator',
    h: `<p><b>Ripper</b> slices an audio clip at its hits and turns it into an instrument and a MIDI clip: on a MIDI track it leaves a <b>Trashpler</b> in SLICES mode with the clip’s audio and a <b>MIDI clip</b> with one note per slice, where each hit fell. Freshly sliced it sounds like the original; from there the loop is edited note by note —reorder the hits, remove one, repeat it, play it from the keyboard— and it follows any tempo change without stretching the audio.</p>
   <p>It goes on the clip’s <b>audio</b> track —also on a group or a Drum Aux—. It slices the <b>selected</b> clip if it belongs to that track, in the arrangement or in the Launcher; if not, the one under the playhead, and if not, the first. What it slices is the clip as it sounds —with its flux, its transposition and its gain, at the project’s tempo— but <b>without the track’s effects</b>: its content, the intro and one turn of the loop.</p>
   <h3>The slices</h3>
   <p>The panel has two sections. <b>SLICES</b> shows the clip’s waveform with a line at each cut, which move as you touch the controls. <b>TRANSIENTS</b> cuts where the signal suddenly rises, and the <b>Sensitivity</b> decides how many hits it sees; <b>GRID</b> splits it into 4, 8, 16 or 32 equal slices (<b>Divisions</b>). The cuts are Trashpler’s with the same controls —it is the same calculation—, and at most 64. <b>Trigger</b> is copied to the Trashpler: in ONE SHOT each slice plays whole even if the note is shorter; in GATE, only as long as the note lasts.</p>
   <p>The notes start at <b>C2</b>: the first slice is C2, the second C#2, and so on.</p>
   <h3>The destination</h3>
   <p>In <b>DESTINATION</b> you choose where the Trashpler and the clip go: a <b>new MIDI track</b>, created below the source track, or one of the existing MIDI tracks. If it already has a Trashpler, its sample and its cuts are replaced and the rest of its controls stay as they were; if it has no instrument, one is added; if it has another one, Ripper asks before replacing it. The new track stays as the destination, so slicing again replaces what was there instead of opening another track.</p>
   <p><b>SLICE</b> puts the MIDI clip where the source clip starts —or, if that is taken, at the first free bar from there— with the same loop turns; if the source is in the Launcher, in the same scene or a free slot. If the last thing this Ripper sliced is still on the destination and came from the same clip, it is replaced in place. It is one undo step.</p>
   <p>A new Trashpler comes out at 0 dB, so the loop plays at the original’s level. The original clip is not touched: to hear only the sliced version, mute its track or the clip.</p>
   <h3>Remix</h3>
   <p>The <b>Remix</b> is the probability that each hit plays another slice at random; the hits do not move, what plays on each one changes. It applies when slicing and with <b>Remix</b>, which rolls the dice again on the last clip without slicing again. The seed of the last roll is shown below.</p>`,
    notas: {
      tModo: 'TRANSIENTS cuts at the hits; GRID, into equal parts.',
      tSens: 'How many hits TRANSIENTS sees: higher, more slices.',
      tDiv: 'Into how many equal parts GRID cuts.',
      tRep: 'ONE SHOT: each slice plays whole. GATE: only while the note lasts. Copied to the Trashpler.',
      mez: 'Probability that a hit plays another slice at random. At 0, the loop as it is.',
      dst: 'A new MIDI track, below the source one, or one of the existing ones.'
    } },

  'fx-tongen': { t: 'TonGen', busca: 'tongen generator signal test noise white pink brown red blue violet dust crackle sine triangle saw square pulse impulses sweep riser tone calibrate measure dump clip',
    h: `<p><b>TonGen</b> generates test signals: coloured <b>noises</b>, <b>waveforms</b> at the frequency you want, <b>impulses</b> and <b>sweeps</b>. It sounds <b>live</b> while it is in the chain —to measure an effect, tune a resonance or have a noise bed— and <b>DUMP</b> puts what it plays into an audio clip on its track: a riser, a noise bed, a reference tone.</p>
   <p>It is the only generator that touches the signal: it goes in the chain of an audio track, a group or a Drum Aux, and whatever comes after it hears it. While it is on it costs what a simple synth does; off, nothing.</p>
   <h3>The signal</h3>
   <p>In <b>SIGNAL</b> you choose the type and, next to it, only its controls appear.</p>
   <ul>
     <li><b>Noises.</b> <b>WHITE</b>, the same energy at every frequency; <b>PINK</b>, the same per octave —the one for calibrating a mix or a room—; <b>BROWN</b>, falling 6 dB per octave, low like a rumble; <b>BLUE</b>, rising 3 dB per octave, and <b>VIOLET</b>, 6. <b>DUST</b> is loose random clicks, like a record’s, with its <b>Density</b> per second. In <b>MONO</b> both channels carry the same noise; in <b>STEREO</b>, a different one each.</li>
     <li><b>Waveforms.</b> <b>SINE</b>, <b>TRIANGLE</b>, <b>SAW</b> and <b>SQUARE</b>, at the <b>Frequency</b>, which also reads as the nearest note and how far off it is in cents. The square has its <b>Width</b>: at 50 % it is square; narrower, a pulse. Saw and square are alias-free.</li>
     <li><b>Measuring.</b> <b>IMPULSES</b>: a one-sample click at the chosen <b>Rate</b>, to hear a reverb’s tail or a delay’s echoes. <b>SWEEP</b>: a sine going from <b>From</b> to <b>To</b>, in a straight line (LINEAR) or evenly per octave (LOG), and starting again. Its length is in <b>SECONDS</b> or in <b>BARS</b>; in bars, with the transport running, it starts on the bar lines.</li>
   </ul>
   <h3>The output</h3>
   <p>The <b>Level</b> is in dBFS. For the waveforms and the sweep it is their peak; the noises come out with the same power as a sine at that level —their peak sits higher, 5 to 14 dB depending on the colour—; DUST and IMPULSES, with their peak. Nothing goes over 0 dBFS: whatever reaches it is clipped, which at the default level, −24, does not happen. <b>ADD</b> adds the signal to what reaches the track; <b>REPLACE</b> puts it in its place. <b>ALWAYS</b> also plays with the transport stopped; <b>ON PLAY</b>, only while it plays.</p>
   <h3>Dump</h3>
   <p><b>DUMP</b> puts the signal into an audio clip on the same track, from the playhead’s bar —with the Launcher in front, in a slot—, with the number of bars in the menu next to it. With SWEEP, the clip is one whole sweep starting with the clip, so a riser ends where the clip ends. The clip is computed on its own —it carries nothing else on the track nor the effects after it— and is at the project’s tempo, without flux. Afterwards, turn TonGen off to hear only the clip. It is one undo step.</p>`,
    notas: {
      tipo: 'Noises, waveforms, impulses or sweep.',
      f: 'The waveform’s frequency; it also reads as a note.',
      pw: 'Only on SQUARE: at 50 %, square; narrower, a pulse.',
      den: 'Only on DUST: clicks per second, on average.',
      tasa: 'Only on IMPULSES: how many per second.',
      f1: 'Where the sweep starts.', f2: 'Where the sweep ends.',
      curva: 'LINEAR, in a straight line; LOG, the same time in every octave.',
      sinc: 'The sweep’s length, in seconds or in bars.',
      seg: 'How long one sweep lasts, in seconds.', cmp: 'How long one sweep lasts, in bars.',
      est: 'MONO, the same noise in both channels; STEREO, a different one in each.',
      niv: 'The peak of the waveforms; the noises, with the power of a sine at that level.',
      ent: 'ADD to what reaches the track or REPLACE it.',
      cuando: 'ALWAYS, also when stopped; ON PLAY, only with the transport running.',
      vcmp: 'How many bars DUMP leaves. With SWEEP, one whole sweep.'
    } },

  'fx-markov': { t: 'Markov', busca: 'markov chain generate generative style learn clips midi variation melody chords order seed mid',
    h: `<p><b>Markov</b> listens to some MIDI clips and writes a new one <b>in their style</b>: the same pitches, the same chords and the same rhythms, but in another order. It goes in the chain of a <b>MIDI track</b> and leaves the clip there.</p>
   <h3>What it learns from</h3>
   <p>In <b>LEARN</b>, <b>CLIPS</b> learns from the selected MIDI clips on its track —in the arrangement or in the Launcher— or, if none is selected, from all of its clips; <b>.MID</b>, from a file loaded with <b>Load .mid…</b> (drums on channel 10 do not count, and five thousand notes at most). Below it reads how many clips and notes it learns from. Clips Markov wrote are not learned.</p>
   <h3>How it writes</h3>
   <p>Every time something starts to play —a single note or a chord— is a step. Markov chooses the next one by looking at the ones before: what came after that in what it learned. It keeps two counts apart, one for <b>what plays</b> and one for <b>when and how long</b>, so a phrase can come out with another one’s rhythm. The <b>Order</b> is how many steps back it looks: with 1 it invents more; with 4 it almost copies whole phrases. If what came before is not in what it learned, it looks at fewer.</p>
   <p><b>Scale</b>: AS IS leaves the pitches as learned; TO SCALE brings them to the project’s scale.</p>
   <p><b>GENERATE</b> writes a looping clip of the chosen bars at the playhead’s bar —with the Launcher in front, in a slot—. Each time another one comes out, with another seed, and it <b>replaces the last one</b> if it is still where it was left: you can press it until you like it and, to keep it, move it or duplicate it. It is one undo step.</p>`,
    notas: {
      fte: 'CLIPS, the selected ones on the track or all; .MID, the loaded file.',
      mid: 'The loaded .mid.',
      ord: 'How many steps back it looks: 1 invents more; 4 stays very close.',
      scl: 'AS IS, the learned pitches; TO SCALE, the project’s scale.',
      vcmp: 'How many bars it writes.'
    } },

  'fx-harmoclip': { t: 'HarmoClip', busca: 'harmoclip harmonize harmony accompaniment chords bass melody progression key triads sevenths suspended voicing generator',
    h: `<p><b>HarmoClip</b> reads a melody and writes its <b>accompaniment</b>: the <b>CHORDS</b>, the <b>BASS</b> or <b>BOTH</b>, each on the MIDI track you choose. It goes in the chain of the melody’s MIDI track and reads its selected clip —in the arrangement or in the Launcher—, the one under the playhead or the first.</p>
   <h3>The harmony</h3>
   <p>The key is the project’s; if the project is in Chromatic, the one the melody plays in. The chords come from the scale, stacked in thirds on each degree: <b>TRIADS</b>, <b>SEVENTHS</b> or <b>SUSPENDED</b> (sus2 and sus4). <b>Changes</b> says how often it changes: EVERY 2 BARS, PER BAR or PER HALF bar. They are all chosen at once: each chord by the melody notes that fall in its stretch —more the long ones and those that start with it—, and the move from one to the next by the usual links: a fifth down, a neighbouring degree, and starting and ending on the tonic.</p>
   <p>With the <b>Variation</b> at 0 the same melody always gets the same harmony; raising it, each HARMONIZE tries another one. Below it reads the key and the last progression.</p>
   <h3>The voices</h3>
   <p>The chords are linked with the smallest possible movement, around the <b>Height</b>. <b>CLOSED</b> plays them together; <b>OPEN</b> drops the second voice from the top an octave. The <b>Bass</b> plays each chord’s root at its <b>Bass height</b>: LONG, one note per chord; BEATS, one per beat; OCTAVES, eighths alternating the root and its octave.</p>
   <h3>Where it goes</h3>
   <p>In <b>DESTINATION</b> you choose what it writes and where each part goes: a <b>new MIDI track</b> —below the melody, with a house Bassic: “Warm Pad” for the chords and “Minimoog-Style Bass” for the bass— or an existing MIDI track, with whatever instrument it has. A new track stays as the destination. If chords and bass go to the same track, they come out in one clip.</p>
   <p><b>HARMONIZE</b> puts each clip where the melody starts, with the same loop —in the Launcher, in the same scene—, and replaces the last one it wrote if it is still where it was left. It is one undo step.</p>`,
    notas: {
      que: 'CHORDS, BASS or BOTH.',
      ritmo: 'How often the chord changes: every two bars, per bar or per half bar.',
      voc: 'TRIADS, SEVENTHS or SUSPENDED (sus2 and sus4).',
      var: 'At 0, always the same harmony; higher, a different one each time.',
      voz: 'CLOSED, the voices together; OPEN, the second from the top an octave lower.',
      oct: 'Which note the chords sit around.',
      bpat: 'LONG, one note per chord; BEATS, one per beat; OCTAVES, eighths with the octave.',
      boct: 'The bass’s octave.',
      dstA: 'The chords’ track: a new one or an existing one.',
      dstB: 'The bass’s track: a new one or an existing one.'
    } },
  'fx-automid': { t: 'AutoMid', busca: 'automid audio to midi transcribe transcription convert notes basic pitch spotify melody chords drums kick snare hihat hits quantize generator voice singer singing whistle swiftf0 vibrato glissando pitch bend curves tuning',
    h: `<p><b>AutoMid</b> listens to an audio clip and writes what it hears as a <b>MIDI clip</b>, on a MIDI track: the notes of a melody, some chords or a bass line in <b>TONAL</b> mode, the kick, snare and hi-hat of a drum part in <b>DRUMS</b> mode, or the melody of a voice, with its pitch curves, in <b>VOICE</b> mode.</p>
   <p>It goes on the clip’s <b>audio</b> track —also on a group or a Drum Aux—. It reads the <b>selected</b> clip if it belongs to that track, in the arrangement or in the Launcher; if not, the one under the playhead, and if not, the first. What it listens to is the clip as it sounds —with its flux, its transpose and its gain, at the project tempo— but <b>without the track’s effects</b>: its content, the intro and one turn of the loop.</p>
   <h3>TONAL</h3>
   <p>The notes come from <b>Basic Pitch</b>, Spotify’s model, which hears several at once —chords, not only melodies— on any pitched instrument. The model is inside DAWning; it is run by ONNX Runtime, which is downloaded the first time (a connection is needed). A half-minute clip takes one or two seconds.</p>
   <p><b>Onsets</b> decides when a note starts: higher, fewer notes split in two; lower, more repeated notes. <b>Confidence</b> is how sure the model must be that a note is playing: lower, more notes, false ones too. <b>Shortest</b> drops notes that last less. <b>Lowest</b> and <b>Highest</b> leave out whatever falls outside that range, which is the most useful way to drop stray harmonics and the bass of a mix. Each note’s velocity comes from how loud its pitch plays at the attack: the loudest one in the clip comes out at 127 and the rest below it, in proportion.</p>
   <h3>VOICE</h3>
   <p>For a single voice: sung, whistled, a wind instrument or a bass playing one note at a time. The pitch is followed by <b>SwiftF0</b>, a small model that lives inside DAWning and is run by the same ONNX Runtime; a minute of voice is listened to in under a second. The notes come out of that curve: <b>vibrato</b> and small detunings do not split them, a <b>glissando</b> does not leave stray notes along the way, and two syllables in a row at the same pitch come out as two notes if the level drops between them.</p>
   <p><b>Voice</b> is how sure the model must be that there is a voice: higher, whispers and a reverb tail too. <b>Stability</b> is how much it costs to change note: higher, fewer and longer notes; lower, it follows every ornament. <b>Onsets</b> is how much the level has to drop between two syllables for the same note to repeat: higher, fewer split notes. <b>Shortest</b>, <b>Lowest</b> and <b>Highest</b>, as in TONAL. Each note’s velocity comes from the level of its attack, against the loudest one in the clip.</p>
   <p>With <b>WITH CURVES</b>, each note carries its <b>pitch bend</b> curve, the per-note expression one: how far the voice moves away from the note —the vibrato, the scoop from below, the falling end—, with the destination instrument’s MPE range. An instrument that follows it plays with the same tuning as the voice, and the curve is shown and edited in the <b>Pitch bend</b> lane of the MIDI editor. With <b>NO CURVES</b>, just the notes.</p>
   <h3>DRUMS</h3>
   <p>It finds the hits and shares each one between <b>kick</b>, <b>snare</b> and <b>hi-hat</b> by how its energy spreads from low to high; a hit can be two at once, kick and hi-hat. Each one has its <b>sensitivity</b> —higher, it hears quieter hits— and its <b>Note</b>, the one it writes: by default the General MIDI ones, C2, D2 and F#2, which play kick, snare and hi-hat on BasicBeat, Drammar and almost any drum machine. Claps count as snare; cymbals and the open hi-hat, as hi-hat; toms fall on kick or snare depending on how low they are. A hi-hat that plays together with the snare can be lost.</p>
   <p>The display shows the clip’s waveform and, on top, what would come out —the notes by pitch, with the pitch curve it heard in VOICE, or three rows: hi-hat at the top, snare and kick—, which changes as soon as a knob moves. The clip is listened to on its own when the panel opens if it lasts a minute or less; a longer one waits for TRANSCRIBE.</p>
   <h3>Quantize</h3>
   <p>FREE leaves each note where it plays. <b>1/16</b>, <b>1/8</b> and <b>1/4</b> move the start of each note to that grid —and in TONAL and VOICE the end too, one step at least—.</p>
   <h3>The destination</h3>
   <p>In <b>DESTINATION</b> you choose where the clip goes: a <b>new MIDI track</b>, created below the source one with a house instrument —Surgeon’s “DX Electric Piano” in TONAL, BasicBeat in DRUMS, Surgeon’s “Sync-Style Lead” in VOICE—, or one of the existing MIDI tracks, with whatever instrument it has; if it has none, it gets the house one. Each mode has its own destination, and the new track stays as that mode’s destination.</p>
   <p><b>TRANSCRIBE</b> leaves the clip where the source clip starts —or, if that is taken, at the first free bar from there— with the same loop turns; if the source is in the Launcher, in the same scene or in a free slot. If the last thing this AutoMid transcribed is still on the destination and came from the same clip, it is replaced in place: you can turn the knobs and transcribe again until it comes out right. It is one undo step.</p>`,
    notas: {
      modo: 'TONAL, pitched notes with Basic Pitch; DRUMS, kick, snare and hi-hat; VOICE, the melody of a voice with SwiftF0.',
      q: 'FREE, where it plays; 1/16, 1/8 or 1/4, to that grid.',
      ata: 'When a note starts: higher, fewer split notes.',
      nta: 'How sure the model must be: lower, more notes.',
      dmin: 'Notes shorter than this, out.',
      grv: 'The lowest note it writes.',
      agu: 'The highest note it writes.',
      sG: 'How many kicks it hears: higher, the quiet ones too.',
      sM: 'How many snares it hears: higher, the quiet ones too.',
      sA: 'How many hi-hats it hears: higher, the quiet ones too.',
      nG: 'The kick’s note.', nM: 'The snare’s note.', nA: 'The hi-hat’s note.',
      dstT: 'Where the TONAL notes go: a new MIDI track or an existing one.',
      dstB: 'Where the drums go: a new MIDI track or an existing one.',
      vzs: 'How sure it must be that there is a voice: higher, whispers too.',
      vze: 'How much it costs to change note: higher, fewer and longer notes.',
      vza: 'How much the level drops between two syllables to repeat a note: higher, fewer split notes.',
      vzc: 'WITH CURVES, each note carries the voice’s pitch bend; NO CURVES, just the notes.',
      dstV: 'Where the VOICE notes go: a new MIDI track or an existing one.'
    } },
  'fx-drumx': { t: 'DrumValuta', busca: 'drumvaluta drumxchanger drum replacer replace swap change hits drums kick snare hi-hat cymbals toms samples pads drammar double fatten layers threshold spacing decay filter bleed generator parts separate analyse drumsep live drum midi ai',
    h: `<p><b>DrumValuta</b> swaps the hits of a recorded drum part for other samples, and plays them itself: it goes on the drum clip’s track, finds its hits and, on playback, plays on each one —in its place and with its strength— the sample on its pad. Changing a sample is heard on the next hit. The original can keep playing underneath —to fatten a kick or a snare— or be muted.</p>
   <p>It goes on the clip’s <b>audio</b> track —also on a group or a Drum Aux—. It plays on every clip of its track whose hits are saved, in the arrangement and in the Launcher, with their loop turns; copies of the same clip —the same audio, with the same front trim and the same flux— share the hits, so a loop repeated across the arrangement is analysed once. To analyse, it reads the <b>selected</b> clip if it belongs to that track; if not, the one under the playhead, and if not, the first. What it listens to is the clip as it sounds —with its flux, its transpose and its gain, at the project tempo— but <b>without the track’s effects</b>.</p>
   <h3>The two modes</h3>
   <p>On <b>DRUMS</b> it has five pads —<b>KICK</b>, <b>SNARE</b>, <b>HI-HAT</b>, <b>CYMBALS</b> and <b>TOMS</b>—, and each one listens to that part of the drums, separated with <b>DrumSep</b>, the model of <b>Separate drums</b>: the kick in the kick, the snare in the snare, without what bleeds in. The hi-hat and the cymbals come from the same DrumSep part —the cymbals one, which carries the hi-hat, the crash and the ride— and are split by how they decay: a hit that falls 18 dB before the <b>Decay</b> (150 ms by default) belongs to the hi-hat, and one that lasts longer, to the cymbals. A long open hi-hat can end up in CYMBALS: that is what raising the Decay is for. It is in PAD with the hi-hat or the cymbals selected, and it belongs to both.</p>
   <p>On <b>ONE DRUM</b> it has a single pad, which listens to the clip’s <b>mix</b>: for a single-mic track —a kick, a snare— that does not need separating.</p>
   <h3>The pads</h3>
   <p>Each pad plays a sample with its <b>Note</b> —the General MIDI one it will have if it goes to MIDI—, its <b>Level</b> and its <b>Pitch</b>, and plays if it is <b>ON</b>; when OFF, it does not. Putting a sample on a pad switches it on. A pad without a sample of its own plays the Drammar kit’s sound for its note. A sample of its own is dropped on the pad or next to its buttons —an audio file from the desktop, one from the browser or a Launcher clip— or chosen with <b>Load…</b>. <b>From the original</b> puts on the pad the loudest hit of what it listens to —its part or the mix— as it sounds —without the detection filters—, from its start to the next hit or two seconds at most, with a fade at the end, and also leaves it in the browser. <b>Remove</b> takes the pad back to the kit. With <b>+ Layer</b> a pad carries several samples, as in Drammar: what is dropped goes to the last one, and on each hit one is chosen <b>BY VELOCITY</b> or <b>ROUND ROBIN</b>. Clicking a pad selects it and plays it, with its level and its pitch, through the cue.</p>
   <p>Inside, the samples are played by a Drammar, with its default envelope and Sensitivity. Two pads with the same note cannot sound different: the first one plays, and a warning shows below the pads.</p>
   <h3>Separating and analysing</h3>
   <p><b>SEPARATE</b>, in OUTPUT, separates the clip —as DrumValuta listens to it— into its four parts and saves its hits. It takes as long as Separate drums: on the CPU, about 20 seconds for every 40 of audio, with the interface frozen while it computes, and a short clip, the same as 40 seconds. It uses the engine chosen in the Separate drums dialog —Automatic is the CPU— and the first time it downloads the model (335 MB), which can also be loaded from disk in that dialog. If it is going to download it or take more than a minute, it asks first; while it separates, the same button cancels. Below it you can read on how many of the track’s clips it plays.</p>
   <p>What is saved with the project are each clip’s <b>hits</b>, not the parts: when it is opened again it plays without separating again, and Threshold, Spacing, Decay, Dynamics, Offset and Quantize keep working. The parts stay in memory while the page is open and the clip does not change; without them, the filters cannot be applied again until it is separated again —a warning says so— and the display shows only the saved hits. If what the clip plays changes —its front trim, its flux, or the tempo on a clip without flux—, its hits no longer fit and it has to be separated again.</p>
   <p>On ONE DRUM the button is <b>ANALYSE</b>: there is nothing to separate, and it reads the clip’s mix. A clip of a minute or less is analysed on its own when the panel opens.</p>
   <div class="gnota">DrumSep is made for drums on their own. If the drums are inside a mix, take them out first with Separate stems and put DrumValuta on the drums track.</div>
   <h3>Detection</h3>
   <p>A <b>hit</b> is a jump: the peak level of the last 12 ms, at least twice —6 dB more— that of the 12 ms before. <b>Threshold</b> and <b>Spacing</b> belong to each pad —they are in PAD, next to its Level and its Pitch—: Threshold leaves out the hits that do not reach that many decibels below the loudest of what the pad listens to, and Spacing is the least there must be between two: of two closer together, the louder one stays. The hit starts where the waveform, as it sounds, goes over 10 % of its peak: less than a millisecond from the attack, also with the filters on.</p>
   <p><b>High pass</b> and <b>Low pass</b> filter what is listened to, not what plays. With the low pass at 150 Hz, a kick stops hearing the hi-hat that bleeds into it; with the high pass at 1 kHz, a snare stops hearing the kick. Both are fourth-order —24 dB per octave— and zero-phase: they do not move the hits. They belong to all the pads, and with the parts separated they are hardly needed.</p>
   <p>The display shows the waveform of what the selected pad listens to —its part or the mix, with the filters and scaled to its loudest hit—, the threshold as two lines and one line per hit, fainter the quieter it is; it changes as soon as a control moves.</p>
   <h3>Feel</h3>
   <p>Each hit comes out with its strength. With <b>Dynamics</b> at 100 %, the sample plays at the amplitude of the original hit —a hit 6 dB below the loudest, 6 dB below— down to 16.5 dB below; with less Dynamics the differences narrow, and at 0 every hit plays equally loud. <b>Offset</b> moves every hit earlier or later by up to 20 ms: for a sample with a slow attack, or to play slightly ahead of the original. <b>Quantize</b> on FREE leaves each hit where it plays; on <b>1/16</b>, <b>1/8</b> or <b>1/4</b> it moves it to that grid, and Offset comes after.</p>
   <h3>Output</h3>
   <p>On <b>LIVE</b>, DrumValuta plays the pads on playback and on export; when OFF it plays nothing. With <b>Original</b> on <b>AUDIBLE</b> the clip keeps playing with the new part on top; on <b>MUTED</b> it is muted inside DrumValuta —the clip is not touched, and switching the device off brings it back—. <b>Samples</b> raises or lowers everything the pads play, and can be automated. A muted clip does not play, nor do its hits.</p>
   <h3>To MIDI</h3>
   <p><b>TO MIDI</b> writes the clip’s hits on a <b>MIDI clip</b> and the pads’ samples on a <b>Drammar</b>, on another track, to play them note by note. In <b>TO MIDI</b> you choose where they go: a <b>new MIDI track</b>, created below the source one, or one of the existing MIDI tracks. If it has a Drammar, it keeps it; if it has another instrument, it asks before changing it, and if it has none, it gets one. On the Drammar, the pad for the note of each pad that plays gets its sample —or the kit’s, with its tuning—, its layers, its level and its pitch; the rest stays as it was. The clip goes where the source clip starts —or, if that is taken, at the first free bar from there— with the same loop turns; if the source is in the Launcher, in the same scene or in a free slot. If the last thing this DrumValuta sent is still on the destination and came from the same clip, it is replaced in place. If the clip is not separated or analysed, it does that first. So that both do not play, DrumValuta is left <b>OFF</b>. It is one undo step.</p>`,
    notas: Object.assign(dxNotasGuia(true), {
      modo: 'DRUMS, five pads that listen to the parts separated with DrumSep; ONE DRUM, one that listens to the mix.',
      cp: 'How long a hi-hat hit takes to fall 18 dB: anything that lasts longer belongs to the cymbals.',
      hp: 'What it does not hear at the bottom: takes the kick out of a snare.',
      lp: 'What it does not hear at the top: takes the hi-hat out of a kick.',
      din: 'How closely each hit’s strength follows the original’s.',
      desp: 'Moves every hit earlier or later.',
      q: 'FREE, where it plays; 1/16, 1/8 or 1/4, to that grid.',
      vivo: 'LIVE, plays the pads on playback; OFF, it does not.',
      orig: 'AUDIBLE, the original keeps playing; MUTED, it is muted inside DrumValuta.',
      vol: 'The level of everything the pads play.',
      dst: 'Where the Drammar and the clip go when sent to MIDI: a new MIDI track or an existing one.'
    }) },
  'fx-aioneshot': { t: 'Kit Kreaitor', busca: 'kit kreaitor creator aioneshot one shot hit hits sample kit drums kick snare hi-hat clap stab ai artificial intelligence generate prompt text stable audio small medium mac pad drammar chompler trashpler cubbi browser generator takes',
    h: `<p><b>Kit Kreaitor</b> makes a <b>single hit</b> —a kick, a snare, a clap, a bass stab— from a written description, with <b>Stable Audio 3</b>, Loop Kreaitor’s model, and puts it on the <b>chosen pad</b> of the track’s instrument <b>and in the browser</b>, as one more audio file. It also makes a whole <b>kit</b> at once.</p>
    <p>It goes on a track with <b>Drammar</b>, <b>Chompler</b> or <b>Trashpler</b>. The place is the chosen pad in Drammar; in Chompler, the slot in view in CUBBI or the JAMMI sample; in Trashpler, its sample. Below the takes you can read where it will go.</p>
    <h3>Asking</h3>
    <p>Describe it in <b>English</b>, which is what the model understands: “Punchy techno kick drum”, “Crisp dry snare”, “Deep synth bass stab”. Kit Kreaitor adds “one shot” unless it already says so. With <b>PITCH</b> on <b>PROJECT</b> it also adds the bar’s key and mode (“D minor”): in anything with pitch —a bass, a chord, a tom— the hit comes out on that note, and a kick or a hi-hat do not change. <b>AS IS</b> adds nothing; in Chromatic no note is asked for either. <b>Duration</b> is what the model is asked for: a kick or a snare fit in one or two seconds; a crash or an open hi-hat need more. Below the description you can read the whole request.</p>
    <h3>The takes</h3>
    <p><b>Generate</b> makes <b>four takes</b>, each with a different seed, and each appears as soon as it is ready. Clicking one plays it —through the cue bus, like the browser— and chooses it. <b>PLACE</b> puts the chosen one on its place and in the browser, in one undo step; pressing Generate again replaces all four.</p>
    <p>Every take comes out <b>trimmed</b>: if the model gave nothing —sometimes it comes out almost silent— it is asked again with another seed; it is cut from the attack; if a second hit follows —a clap that repeats— it is cut before it; it gets a fade at the end and the peak is set to −1 dBFS.</p>
    <h3>A kit</h3>
    <p><b>Generate kit</b> makes one hit for each pad with the description as a shared <b>style</b> —“Dusty lo-fi vinyl drums”, “Classic 909 drum machine”— and each pad’s name: the sixteen of the <b>bank in view</b> in Drammar, or the <b>fifteen slots</b> of Chompler in CUBBI (kick, snare, hi-hats, clap, toms, cymbals and percussion). Each kind of hit is asked for with its own length, and only the pitched ones —toms and congas— carry the project’s note. When it finishes they are all placed at once, in one undo step, and each goes to the browser too; those that come out silent stay as they were. Cancelling halfway places nothing. Trashpler and Chompler in JAMMI have a single sample: they do not make kits.</p>
    <h3>Where it runs</h3>
    <p>With <b>Model</b> on <b>AUTOMATIC</b> it uses <b>Medium</b> in <b>Loop Kreaitor for Mac</b> if it is running on the computer and otherwise <b>Small</b> in the browser, with the engine Loop Kreaitor has chosen. <b>SMALL</b> and <b>MEDIUM</b> fix it; Medium only runs on the Mac. With Medium each hit takes a few seconds, and a sixteen-pad kit, under a minute. It shares the engine with Loop Kreaitor: while one generates, the other waits.</p>
    <p>The <b>Loop Kreaitor for Mac…</b> button, in REQUEST, is the same one as in Loop Kreaitor ▸ ENGINE: it explains how to install the program, lets you download Small and Medium, and shows how it is and how to remove it. Next to it you can read whether it is running and whether the model that would be used is downloaded or will be downloaded the first time.</p>
    <div class="gnota">The models are released under the <b>Stability AI community licence</b>: what they generate belongs to whoever generates it, and commercial use is free below one million dollars of yearly revenue.</div>`,
    notas: {
      desc: 'What the hit is like, in English; in a kit, the shared style. “One shot” and the note are added on their own.',
      seg: 'How many seconds are asked for. The hit is then cut to what sounds.',
      tono: 'PROJECT adds the bar’s key and mode to the request; AS IS, nothing.',
      mod: 'AUTOMATIC: Medium in Loop Kreaitor for Mac if it is there, otherwise Small in the browser. SMALL and MEDIUM fix it.'
    } },

