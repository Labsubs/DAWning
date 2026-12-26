  'mfx-que-son': { t: 'What a MIDI device is', busca: 'midi device midi effect notes chain before instrument transform generate clip record what is',
    h: `<p>A <b>MIDI device</b> does not touch the sound: it touches the <b>notes</b>, before they reach the instrument. It transposes, arpeggiates, builds chords, pulls sequences out of nothing. What comes out of it is another list of notes, and that is the one that sounds.</p>
   <h3>The eighteen</h3>
   <p>In the browser they come in two groups: <b>Utilities</b>, which change the notes they receive, and <b>Sequencers</b>, which put notes in time —they arpeggiate, program or generate rhythms and melodies—.</p>
   <h3>Utilities</h3>
   <ul>
     <li><b>Chordie</b> — adds up to eight more voices to each note and turns it into a chord.</li>
     <li><b>Entropy</b> — changes the pitch of notes at random, or drops some.</li>
     <li><b>MIDI Scout</b> — changes nothing: it shows what passes through it, for diagnosis.</li>
     <li><b>NoteLungo</b> — changes the length: fixes it to a note value, shortens or lengthens it.</li>
     <li><b>Notecho</b> — repeats every note in tempo-synced echoes that fade and can climb or fall through the scale.</li>
     <li><b>PdMIDI</b> — a Pure Data patch that does with the notes whatever the patch says.</li>
     <li><b>Pitchie</b> — transposes.</li>
     <li><b>Scaler</b> — fits the notes into a scale and moves them by its degrees.</li>
     <li><b>Velour</b> — controls the velocity: fixes it, bends it, compresses it or draws it at random.</li>
   </ul>
   <h3>Sequencers</h3>
   <ul>
     <li><b>ARPeg</b> — arpeggiator: turns chords into single notes in time.</li>
     <li><b>AuralBeats</b> — a four-voice rhythm sequencer whose voices come out of a ratio; with an irrational one, the pattern never repeats.</li>
     <li><b>AuralStep</b> — a four-voice melody sequencer: one ratio says when each voice plays and another which note, in the project’s key.</li>
     <li><b>EuclidBeats</b> — an eight-part euclidean sequencer, each part with its own drum machine pad, shown as concentric rings.</li>
     <li><b>GridBeats</b> — an eight-row step sequencer, for programming rhythms.</li>
     <li><b>SQStep</b> — a melodic step sequencer, one note per step, in the manner of the Korg SQ1.</li>
     <li><b>ReichStep</b> — an eight-voice phasing sequencer: the same pattern out of phase, as in <i>Clapping Music</i>.</li>
     <li><b>TBStep</b> — a step sequencer in the manner of the TB-303, with accent and slide.</li>
     <li><b>TuringStep</b> — a generative sequencer: a sequence that repeats or keeps mutating.</li>
   </ul>
   <h3>Its own chain, and only on MIDI tracks</h3>
   <p>It is the only class of device with a chain <b>separate</b> from the audio one, and the only one that exists <b>only on MIDI tracks</b>: on an audio track there are no notes to transform, and on a return or the master there are none either. On the <b>Devices</b> tab they sit furthest left, ahead of the instrument, which is the order in which they work.</p>
   <p>They chain: each one takes the previous one's list of notes and gives back another. An <b>ARPeg</b> after a <b>Chordie</b> arpeggiates the chord Chordie has just built; the other way round, Chordie would build a chord on every note of the arpeggio. That is two different pieces of music out of the same two devices, which is why they can be reordered like the audio ones. The <b>switch</b> in its header skips one without removing it, and <kbd>⌫</kbd> with it selected deletes it along with its lanes.</p>
   <h3>They have no node</h3>
   <p>A MIDI device <b>never goes through the audio thread</b>. The engine hands it a copy of its parameters on every segment it schedules and it answers with notes, and two things follow from that: its controls <b>automate</b> like any other device's, and a MIDI device <b>cannot be a modulator</b> —with no node there is nowhere to write to another device from—, which is why modulators live in the audio chain and not here.</p>
   <h3>The clip is untouched</h3>
   <p>What they transform is what <b>sounds</b>, not what is written: the clip keeps its notes and the MIDI editor shows them as they are. Remove the device and the track is back to what it was. And <b>recording</b> from the keyboard writes down what <b>you</b> play, not what the device made of it — otherwise recording with an arpeggiator on would leave the arpeggio written into the clip and arpeggiated again on playback.</p>
   <h3>What you play, too</h3>
   <p>The notes that reach the track from a <b>MIDI keyboard</b> —or from the Push pads— go through the same chain: an <b>ARPeg</b> arpeggiates what you hold down, a <b>Chordie</b> builds the chord on every key and a <b>Pitchie</b> transposes it. With the transport running, the arpeggio falls on the project grid and follows the groove; stopped, it runs at the project tempo and its first step sounds as soon as you press —a few milliseconds later, just enough to gather the notes of the chord—. The ones that generate and the <b>MIDI Scout</b> do not act on what you play: what they generate already plays with the transport, and the Monitor already shows what arrives from the keyboard.</p>
   <p>What you play and what the clips play go through the chain separately: with a clip playing and the keyboard at the same time, an arpeggiator makes two arpeggios. When you release a key, the arpeggio may still play the step that fell in the next hundredths of a second, which was already scheduled. <b>Stop</b> releases what <b>Hold</b> is holding, and starting or stopping the transport with keys held plays the chord again from that moment.</p>
   <p><b>Velour</b>, <b>NoteLungo</b>, <b>Entropy</b> and <b>Scaler</b> also act on what you play. With a Length set, <b>NoteLungo</b> makes each key sound for that note value even if you keep it held; without one, the note lasts as long as the key does. With a <b>Notecho</b>, the echoes of a key keep sounding after you let go of it.</p>
   <h3>The ones that generate</h3>
   <p>Eight need nothing coming in: <b>AuralBeats</b>, <b>AuralStep</b>, <b>EuclidBeats</b>, <b>SQStep</b>, <b>ReichStep</b>, <b>TBStep</b>, <b>TuringStep</b> and <b>GridBeats</b> <b>generate</b> notes on their own and <b>add</b> them to whatever comes in, so a track without a single clip sounds. If the project has no clips, <b>exporting</b> renders eight bars, so that what they generate can be heard. All eight have <b>Dump to clip</b>, which turns what they are playing into an editable MIDI clip.</p>
   <h3>And they go out over MIDI too</h3>
   <p>They sit ahead of the instrument, whichever it is. If the track has no instrument and plays an <b>external device</b>, what reaches the cable is the notes <b>already transformed</b>: the arpeggio, the chord and the sequence go out just as they would sound inside. It is described under <b>External MIDI instruments</b>.</p>` },

  'mfx-monitor': { t: 'MIDI Scout', busca: 'midi monitor monitor midi events note on off velocity aftertouch pressure control cc pitch bend diagnostics',
    h: `<p>It modifies nothing: it shows what passes through it. It is the MIDI chain's diagnostic tool — to find out whether the keyboard really sends what you think, on which channel, and with what values.</p>
   <h3>What it logs</h3>
   <ul>
     <li><b>Note on</b> and <b>note off</b>, with the note by name and number and its velocity.</li>
     <li><b>Pressure</b>: channel aftertouch and polyphonic aftertouch, which are two different messages and are told apart here.</li>
     <li><b>Control</b> (CC), with the controller's name when it is one of the well-known ones —modulation, sustain, expression, brightness…—.</li>
     <li><b>Pitch bend</b>, with its 14-bit value centred on zero, from −8192 to +8191.</li>
     <li><b>Others</b>: program change and the rest of the channel and system messages. It ships off. The <b>MIDI clock</b> —clock, start, stop, continue and song position— does not arrive here: DAWning's clock picks it up, as described in <b>The MIDI menu</b>.</li>
   </ul>
   <h3>Where each event comes from</h3>
   <p>Each line carries its number, the position, the message type, the channel, the note or controller and the value. The last column says the source: <b>ext</b> is the external MIDI port, <b>clip</b> is the arrangement's notes as they come out of whatever MIDI devices sit <i>earlier</i> in the chain, and <b>key</b> is the MIDI editor's keyboard. Putting one monitor before and another after an arpeggiator shows exactly what goes in and what comes out.</p>
   <p>What arrives through the external port goes to the first <b>armed</b> MIDI track or, if none is armed, to the selected one: the monitor has to be on that track to see it. And a message you have <b>mapped</b> to a control is kept by that control, so it reaches neither the track nor the monitor.</p>
   <p>The arrangement's events are logged with their position in <b>bar.beat.division</b>; the ones arriving live, with the playhead's position at that moment. The arrangement's notes are scheduled ahead of time, so the list runs slightly ahead of what you hear.</p>
   <h3>The filters are on input</h3>
   <p>What you switch off is not stored, not merely hidden: switching Control off while you move the modulation wheel leaves the list clean instead of filling it with lines you would then have to search through. The last 300 lines are kept: the counter on the header says how many there are and <b>CLEAR</b> empties the list. The <b>Channel</b> control lets a single channel through, or all of them on ALL, and <b>PAUSE</b> freezes the list: while it is PAUSED nothing is logged.</p>
   <div class="gnota">The MIDI input plays <b>notes</b> and understands <i>all notes off</i> and <i>all sound off</i>, which are the panic key on many controllers. Channel pressure, the pitch wheel and CCs 1 and 11 are used live only by the <b>Mixtronium</b>; the other controls move a control only if you map them, as <b>The MIDI menu</b> describes. The monitor sees them, and serves to check that your controller is sending them.</div>
   <div class="gnota">Every note sounding live is noted by <b>input, channel and pitch</b>: the same key on two channels, or two keyboards playing the same note at once, do not tread on each other, and a second <i>note on</i> over a voice that is still alive closes it before opening the new one. None is left sounding until you press Stop.</div>`,
    notas: {
      notas: 'Logs note on and note off.',
      cc: 'Logs control changes (CC).',
      at: 'Logs pressure, both channel and polyphonic.',
      bend: 'Logs the pitch wheel.',
      otros: 'Logs program change and the rest of the channel and system messages. Off by default. The MIDI clock does not arrive here.',
      canal: 'Filters by MIDI channel. On ALL it does not filter.',
      pausa: 'Freezes the list without clearing it, so you can read it at leisure. What arrives while PAUSED is not logged.'
    } },

  'mfx-velour': { t: 'Velour', busca: 'velour velocity dynamics curve compress expand range fixed chance humanize keyboard notes',
    h: `<p>It touches only the <b>velocity</b> of the notes —how hard or soft they are played— before they reach the instrument: it fixes it, bends it, compresses or expands it, fits it into a range or adds a little chance. It does not touch when a note starts, how long it lasts or its pitch. With everything in place, the notes pass through as they are.</p>
   <h3>What each thing does, in this order</h3>
   <ol>
     <li><b>Fixed</b> — above 0, every note comes out at that velocity, however it arrives. At OFF, each note keeps its own.</li>
     <li><b>Drive</b> — a curve. With positive values the middle velocities rise towards the loud end; with negative ones they sink towards the soft end. 1 and 127 stay where they are.</li>
     <li><b>Dynamics</b> — positive compresses: it brings all velocities towards the middle, and at the extreme makes them almost equal. Negative expands: it pushes soft ones away from loud ones.</li>
     <li><b>Min</b> and <b>Max</b> — the output range. They do not clip: they rescale the whole input range to fit between the two, so two different velocities stay different. The order does not matter: the lower of the two is the floor.</li>
     <li><b>Chance</b> — how far each note moves up or down, at random; at 100 %, up to about 63 velocity points. The <b>Seed</b> decides it together with the note's position, so the same stretch sounds the same every time you play it and what you export is what you hear.</li>
   </ol>
   <p>It also acts on what you play on a keyboard. A key's velocity is decided when you press it, so what Velour does is heard from the first note.</p>`,
    notas: {
      fija: 'A fixed velocity for every note. At OFF each note keeps its own.',
      drive: 'The velocity curve: positive raises it towards the loud end, negative towards the soft end. 1 and 127 do not move.',
      din: 'Positive compresses velocities towards the middle; negative expands them, pushing soft away from loud.',
      piso: 'The softest velocity that can come out. It rescales the whole range, it does not clip it.',
      techo: 'The loudest velocity that can come out.',
      azar: 'How much each note varies, at random, up or down. At 100 %, up to about 63 points.',
      seed: 'Seed of the chance: the same seed always gives the same result.'
    } },

  'mfx-notelungo': { t: 'NoteLungo', busca: 'notelungo length duration note length gate staccato legato overlap figure long short notes',
    h: `<p>It touches only the <b>length</b> of the notes: it fixes it to a note value, shortens or lengthens it in proportion, or adds or takes away time. It does not touch when a note starts, its pitch or its velocity. With everything in place, the notes pass through as they are.</p>
   <h3>The three controls, in this order</h3>
   <ol>
     <li><b>Length</b> — ORIGINAL leaves the length of each note. With a note value —from 1/32 to a whole note, 1/1— every note lasts that, however it arrives.</li>
     <li><b>Gate</b> — multiplies the above, from 5 to 400 %. At 50 %, each note lasts half as long: staccato.</li>
     <li><b>Add</b> — adds or takes away thirty-seconds of a beat, from −16 to +16 (up to two beats). Positive makes notes overlap the next one, which is how you get a legato; negative shortens them by the same amount whatever their length. It never goes below an audible minimum.</li>
   </ol>
   <p>With a keyboard, without a Length the key sounds as long as you hold it down: Gate and Add do not touch it, because nobody knows how long it will last. With a Length set, the key sounds for that note value, whether you let go before or after.</p>`,
    notas: {
      lon: 'A fixed length for every note, from 1/32 to a whole note. ORIGINAL leaves each one as it is.',
      gate: 'Multiplies the length, from 5 to 400 %.',
      suma: 'Adds or takes away thirty-seconds of a beat from the length. Positive makes notes overlap.'
    } },

  'mfx-notecho': { t: 'Notecho', busca: 'notecho note echo repeat repeats delay midi feedback degrees scale dub bounce',
    h: `<p>It repeats every note it receives at a note value of the tempo, like a delay that repeats the <b>note</b> instead of the sound: the instrument plays each echo again, with its attack, which is why it can sound at another pitch or go through the next device in the chain.</p>
   <h3>The controls</h3>
   <ul>
     <li><b>Time</b> — how often an echo sounds, as a note value: from 1/32 to a whole note, with triplets (T) and dotted values (.). It follows the project tempo.</li>
     <li><b>Echoes</b> — how many times the note repeats, from 1 to 16.</li>
     <li><b>Feedback</b> — how much velocity each echo keeps from the one before. At 60 %, a note at 100 gives echoes at 60, 36 and 22; at 100 % they are all equally loud. An echo that drops below 1 no longer sounds, and neither do the ones after it.</li>
     <li><b>Degrees</b> — how many degrees of the <b>project scale</b> each echo rises (or falls, when negative) from the one before. With the Chromatic scale a degree is a semitone; with a seven-note scale, 7 is an octave. A note outside the scale keeps its accidental. An echo that would go off the MIDI keyboard does not sound.</li>
     <li><b>Original</b> — ON plays the incoming note and its echoes; OFF, only the echoes, so everything that passes through shifts by one note value.</li>
   </ul>
   <h3>How long an echo lasts</h3>
   <p>As long as the note, up to 95 % of the note value: that way an echo never steps on the next one. With <b>Degrees</b> at 0 the echoes land on the same key, and the original note gets that limit too: a whole note with eighth echoes sounds like a long eighth followed by its echoes. The same goes for a keyboard: the key sounds for that note value even if you keep it held. With Degrees other than 0 each echo lands on another key and the original lasts as long as it lasts.</p>
   <h3>With the clip, the loop and the keyboard</h3>
   <p>The echo comes from each note, not from what played before, so what you hear is what gets exported. The echoes of a clip's last notes sound after the clip ends. With a keyboard, the echoes go on after you let go of the key; <b>Stop</b> cuts them.</p>
   <div class="gnota">Before an <b>ARPeg</b>, the arpeggiator sees the echoes as incoming notes; after it, it repeats each step of the arpeggio. Before <b>Chordie</b>, each echo becomes a chord.</div>`,
    notas: {
      tiempo: 'How often an echo sounds, from 1/32 to a whole note, with triplets and dotted values.',
      rep: 'How many echoes each note gives, from 1 to 16.',
      fb: 'The velocity each echo keeps from the one before. At 100 %, all equally loud.',
      gr: 'Degrees of the project scale each echo rises or falls. With Chromatic, semitones.',
      seco: 'ON plays the note and its echoes; OFF, only the echoes.'
    } },
  'mfx-entropy': { t: 'Entropy', busca: 'entropy random chance probability pitch skip drop notes seed scale draw chaos',
    h: `<p>It spoils the notes at random, with the probabilities you set: each note can <b>change pitch</b> or <b>get lost</b>. With Probability and Skip at 0, the notes pass through as they are.</p>
   <h3>The pitch</h3>
   <p><b>Probability</b> is the percentage of notes that change; <b>Range</b>, how many semitones they can move at most; <b>Direction</b> decides whether they go up, down or either way. With <b>Scale</b> on PROJECT SCALE, the new note is fitted into the key of the top bar; on FREE it lands wherever it lands. A note that would leave 0…127 stays as it was.</p>
   <h3>The draw</h3>
   <p><b>Skip</b> is the percentage of notes that are dropped, which leaves gaps in a pattern. Each decision is drawn separately: a note that is not skipped may or may not change pitch. The <b>Seed</b> gives another version.</p>
   <p>It is not new chance on every pass: it depends on the note's position in the song and the Seed. The same stretch sounds the same every time —also with the project loop, and on export—. A clip that repeats in a loop draws again on every repeat, because its notes land elsewhere in the song; and for another version of everything, change the Seed.</p>`,
    notas: {
      prob: 'Percentage of notes that change pitch.',
      rango: 'The most semitones a note can move.',
      signo: 'UP, DOWN or BOTH: which way the chosen notes move.',
      escala: 'PROJECT SCALE fits the new note into the scale of the top bar; FREE leaves it wherever it lands.',
      omite: 'Percentage of notes that are dropped. It leaves gaps in the pattern.',
      seed: 'Seed of the draw: the same seed always gives the same result.'
    } },

  'mfx-scaler': { t: 'Scaler', busca: 'scaler scale quantize fit key root degrees diatonic transpose minor major pentatonic blues mode',
    h: `<p>It fits every note into a <b>scale</b>. By default it is on Chromatic, which has all twelve semitones, so it changes nothing until you choose another.</p>
   <h3>The scale</h3>
   <p><b>Source</b>: OWN uses the <b>Scale</b> and the <b>Root</b> you set here —twelve scales, the ones in the top bar—; PROJECT follows the scale and root of the top bar, and then Scale and Root do nothing and are not shown.</p>
   <h3>What happens to a note that is not in the scale</h3>
   <p><b>Rounding</b>: NEAREST goes to the closest degree (on a tie, the lower one), DOWN to the one below and UP to the one above. <b>Out of scale</b>: SNAP fits it as Rounding says; REMOVE drops it, leaving only the notes that were already in the scale.</p>
   <h3>Degrees</h3>
   <p>After fitting, it moves each note that many <b>scale degrees</b> up or down (from −14 to +14): 2 degrees is a third, 4 a fifth and, in a seven-note scale, 7 is an octave. It is a diatonic transposition: the note never leaves the scale. A note that ends up outside 0…127 is lost.</p>`,
    notas: {
      seguir: 'OWN uses the scale and root of this device; PROJECT follows the ones in the top bar.',
      esc: 'The scale the notes are fitted into. Chromatic changes nothing.',
      ton: 'First note of the scale.',
      red: 'Where a note that is not in the scale goes: to the nearest degree, the one below or the one above.',
      fuera: 'SNAP fits the notes that are not in the scale; REMOVE drops them.',
      gr: 'Moves each note that many scale degrees. 2 is a third, 4 a fifth.'
    } },

  'mfx-pitch': { t: 'Pitchie', busca: 'pitch transpose midi semitones fold range',
    h: `<p>Transposes the notes before they reach the instrument. Since it is a MIDI device and not an audio one, it does not alter the timbre: it is as if you had played different keys.</p>
   <p>It is placed before the instrument in the MIDI track's chain.</p>
   <p><b>Semitones</b> moves every note, up to three octaves up or down. A note that falls outside the MIDI range —below 0 or above 127— is lost with <b>Fold</b> on NO; with <b>TO RANGE</b> it is moved up or down an octave at a time until it fits, so it keeps sounding with the same name.</p>`,
    notas: {
      st: 'How many semitones it transposes. Three octaves in each direction.',
      fold: 'TO RANGE brings back into the useful register the notes the transposition has pushed outside, instead of losing them.'
    } },

  'mfx-pdmidi': { t: 'PdMIDI', busca: 'pure data pd midi effect arpeggiator euclidean note echo chords octave humanize notein noteout patch',
    h: `<p><b>PdMIDI</b> is a <b>MIDI effect</b> made from a <b>Pure Data</b> patch: the same Pd as PdFX, PdSynth and PdDrums, but without audio, running on the main thread in step with the scheduler. So it adds no latency: what the patch sends out plays in its place, as precise as one Pd tick (64 samples).</p>
   <h3>The patch</h3><ul>
   <li><b>The name</b>, when pressed, opens the factory ones. <b>Generators</b>: <b>Arpeggio</b> (up, down or random through what is playing, at the division you choose) and <b>Euclid</b> (a Euclidean rhythm that plays what is playing). <b>Transformers</b>: <b>Note Echo</b> (repeats that fade and can be transposed), <b>Chords</b> (six chords from each note), <b>Octaver</b> and <b>Humanize</b> (random timing and velocity).</li>
   <li><b>LOAD</b> opens a <code>.pd</code> of yours. What comes in and what goes out:<br>
   — each note, to <code>[notein]</code> and to <code>[r dw.in]</code> as the list <code>pitch velocity duration-in-ms</code>;<br>
   — what the patch sends to <code>[s dw.out]</code> in that same form, or to <code>[noteout]</code>, comes out as a note;<br>
   — <code>[r dw.s16]</code> counts the project's sixteenths (0, 1, 2…) and <code>[r dw.tempo]</code> brings the tempo.</li>
   <li>Macros, as in PdFX: a comment <code>dw.pN Name min max unit curve default</code> and an <code>[r dw.pN]</code>.</li>
   <li>In DAWning for Mac, <b>EDIT</b> opens it in desktop Pd to change it while it plays, as in PdFX. With the song stopped the window responds, but the patch does not move on: it only runs while the song plays.</li>
   <li><b>VIEW</b> opens it in a window to see it and play its controls, as in PdFX; with the song stopped the window responds too, and the patch moves on when the song plays.</li></ul>
   <div class="gnota">The patch lives from one scheduler window to the next. If playback jumps —a loop, a change of tempo or of patch—, it starts with a new Pd. With EDIT open, only another patch changes it: a jump, a loop or a tempo change carry on with the same Pd, and whatever the patch had pending stays pending. With no patch, notes pass through unchanged.</div>` },
  'mfx-arpeg': { t: 'ARPeg', busca: 'arpeggiator arpeggio chord hold octaves gate',
    h: `<p>Turns the chords it receives into a sequence of single notes. With <b>Hold</b>, the chord keeps arpeggiating after you release the keys, which is what lets you change harmony with one hand.</p>
   <p>What comes out is the arpeggio <b>instead</b> of what goes in: the chord's notes do not sound as well. Without Hold, the arpeggio lasts as long as the keys are held. With Hold, the whole chord is kept —including notes released before the others— until another one arrives, and notes that start almost together (within a tenth of a beat) count as the same chord. Each new chord starts the run from its beginning: with UP, on the lowest note; with DOWN, on the highest.</p>
   <h3>The modes</h3>
   <ul>
     <li><b>UP</b> and <b>DOWN</b> — from the lowest note to the highest, or the other way round, and back to the start.</li>
     <li><b>UP-DOWN</b> and <b>DOWN-UP</b> — out and back without repeating the ends.</li>
     <li><b>RANDOM</b> — each step draws a note from the chord. The <b>Seed</b> decides the draw: the same seed always gives the same sequence.</li>
     <li><b>CHORD</b> — does not arpeggiate: it repeats the whole chord in time, which is good for stabs and for pumping pads.</li>
   </ul>
   <p><b>Step</b> is how long each note of the arpeggio lasts: 1/4, 1/8, 1/8T, 1/16, 1/16T or 1/32; by default, 1/16. With <b>Octaves</b> above 1, the run repeats the chord an octave higher each time, and anything that would go past note 127 does not sound. The notes' velocity is that of the loudest note in the chord, scaled by <b>Velocity</b>.</p>`,
    notas: {
      mode: 'The order in which it walks the chord’s notes. CHORD plays them all together in time.',
      rate: 'Each step’s length, as a division of the bar. It follows the project’s tempo.',
      oct: 'How many octaves it covers before starting over.',
      gate: 'Each note’s length relative to the step. Below 1 they are detached; above, overlapped.',
      vel: 'Scales the velocity of the generated notes.',
      hold: 'With HOLD, the arpeggio continues after the keys are released until another chord arrives.',
      grv: 'TO GROOVE takes the project\u2019s global swing \u2014the Groove control in the top bar\u2014 instead of playing straight. Everything that follows the groove lands on the same displaced grid.',
      seed: 'Seed for RANDOM mode. The same seed always gives the same sequence, so a result you like can be reproduced.'
    } },

  'mfx-chord': { t: 'Chordie', busca: 'chord chords voices semitones intervals harmony offset',
    h: `<p>Turns every note it receives into a chord. <b>Eight voices</b>, and for each you decide <b>how many semitones</b> it sits from the note played and <b>at what velocity</b> it sounds. The original note always sounds.</p>
   <h3>How the panel reads</h3>
   <p>Each voice is one cell: the <b>semitone</b> knob on top and right below it its <b>velocity</b>, in a box you type the number into. Cells go two per column, so the eight voices fit in four columns. It runs from 0 to 200&nbsp;% of the velocity played, and the box behaves like any other number in DAWning: you type it, you drag it vertically and a double click returns it to 100&nbsp;%.</p>
   <h3>Why intervals and not a list of chords</h3>
   <p>A selector of types —MAJOR, MINOR, SEVENTH— is quicker to use and far poorer: it only knows how to make the chords someone put in the list. Writing the intervals gives you those and also the ones that were not there: a cluster, a fifth with the ninth on top, two octaves and a seventh. And above all, <b>each voice can be automated separately</b>: a voice that comes in on the chorus and leaves afterwards cannot be done with a type selector.</p>
   <p>The usual recipes, in case they help as a starting point:</p>
   <ul>
     <li><b>Major</b> 4 · 7 — <b>minor</b> 3 · 7 — <b>diminished</b> 3 · 6</li>
     <li><b>Dominant seventh</b> 4 · 7 · 10 — <b>major 7</b> 4 · 7 · 11 — <b>minor 7</b> 3 · 7 · 10</li>
     <li><b>Sus4</b> 5 · 7 — <b>add9</b> 4 · 7 · 14 — <b>fifths</b> 7 · 12</li>
     <li><b>Octaves</b> −12 · 12, which thickens without touching the harmony</li>
   </ul>
   <div class="gnota">An offset of <b>0 leaves the voice silent</b>, not in unison. The note you played always sounds already, so doubling it at the same pitch thickens nothing and instead brings its note-off forward. With all eight at zero the effect is transparent: inserting it and touching nothing does not change the sound.</div>
   <h3>Snapping to the scale</h3>
   <p>With <b>Snap</b> on, each voice falls to the nearest degree of the project's scale <i>after</i> being offset. That turns a set of fixed intervals into something that follows the harmony: set 4 and 7 and over the second degree of a minor scale it will not sound major, it will sound what the scale asks for. It is the way to get a diatonic chord without giving up writing the intervals.</p>
   <div class="gnota">If two voices end up at the same pitch —+12 and +11 snapped to the scale, say—, the repeated one is discarded: two identical notes at once are not a fatter chord, they are a note-off arriving early.</div>
   <div class="gnota">Like every MIDI device in DAWning, it is a pure function of what comes in: it accumulates no state and never looks at the clock, so looping, jumping the cursor and exporting all give exactly the same.</div>`,
    notas: {
      s1: 'Semitones voice 1 sits from the note played. At 0 the voice does not sound.',
      v1: 'Voice 1’s velocity, as a percentage of the one you played.',
      s2: 'Semitones voice 2 sits from the note played. At 0 the voice does not sound.',
      v2: 'Voice 2’s velocity, as a percentage of the one you played.',
      s3: 'Semitones voice 3 sits from the note played. At 0 the voice does not sound.',
      v3: 'Voice 3’s velocity, as a percentage of the one you played.',
      s4: 'Semitones voice 4 sits from the note played. At 0 the voice does not sound.',
      v4: 'Voice 4’s velocity, as a percentage of the one you played.',
      s5: 'Semitones voice 5 sits from the note played. At 0 the voice does not sound.',
      v5: 'Voice 5’s velocity, as a percentage of the one you played.',
      s6: 'Semitones voice 6 sits from the note played. At 0 the voice does not sound.',
      v6: 'Voice 6’s velocity, as a percentage of the one you played.',
      s7: 'Semitones voice 7 sits from the note played. At 0 the voice does not sound.',
      v7: 'Voice 7’s velocity, as a percentage of the one you played.',
      s8: 'Semitones voice 8 sits from the note played. At 0 the voice does not sound.',
      v8: 'Voice 8’s velocity, as a percentage of the one you played.',
      scl: 'Takes each voice to the nearest degree of the project’s scale, after offsetting it. It turns fixed intervals into harmony that follows the scale.'
    } },

  'mfx-minisq': { t: 'SQStep', busca: 'minisq step sequencer sq1 korg sliders pitch cv tie legato octave dice random ping pong alternate scale quantize dump clip',
    h: `<p>A <b>step sequencer</b> in the manner of the <b>Korg SQ1</b>: a row of sliders, one per step, each with a button underneath saying whether that step sounds. It needs no MIDI input, it generates on its own and is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <p>It is <b>GridBeats</b>' melodic brother. That one programs the rhythm of fixed notes; this one programs the <b>notes</b>, one per step, by hand. At the factory it comes with eight steps on and the pitches in a ramp: put it in and a rising arpeggio already sounds.</p>
   <h3>The column</h3>
   <p>Each step is three things, top to bottom: its <b>number</b>, the <b>slider</b> that sets its pitch and the <b>state button</b>, which moves to the next state with each click; a double click returns it to ON.</p>
   <p>After the steps come three sections: <b>SEQUENCE</b> —<b>Steps</b>, <b>Step</b> and <b>Direction</b>—, <b>PITCH</b> —<b>Root</b>, <b>Octave</b>, <b>Range</b> and <b>Scale</b>— and <b>VOICE</b> —<b>Gate</b>, <b>Velocity</b>, <b>Groove</b> and the <b>Dump to clip</b> button—.</p>
   <p>Under the slider you get the <b>note</b> that will sound, not the internal number. Changing <b>Root</b>, <b>Octave</b>, <b>Range</b> or <b>Scale</b> rewrites all sixteen names at once: you see the transposition before pressing play.</p>
   <div class="gnota">The pitch is stored as a number from <b>0 to 1</b> —the slider's travel, which is the SQ1's CV— and not in semitones. That is why moving <b>Range</b> opens or closes the whole phrase instead of wrecking it, and why setting the project scale retunes it without touching a single slider.</div>
   <h3>The three states</h3>
   <ul>
     <li><b>OFF</b> — the step keeps quiet. It still takes its turn: the cycle does not get shorter.</li>
     <li><b>ON</b> — attacks a new note.</li>
     <li><b>TIED</b> — <b>does not attack</b>: it stretches the note already sounding so it covers this step too. That is the tie, and it is what turns a row of equal notes into a phrase that breathes.</li>
   </ul>
   <div class="gnota">A chain of ties is covered <b>whole</b> and the <b>Gate</b> only trims the last step: if it bit into every one, the tie would leave gaps and be the exact opposite of what it is. And if all sixteen were TIED nothing would sound, which is the consistent thing: a tie needs a note in front of it.</div>
   <h3>Hits within a step</h3>
   <p>With <kbd>⇧</kbd> held, each click on the state button changes its number of <b>hits</b>: 1 → 2 → 3 → 4 → 1, and the button is drawn split into that many pieces. The step is divided into equal parts and each one attacks the same note —what drum machines call a <i>ratchet</i>—. On a step that is OFF or TIED, <kbd>⇧</kbd> + click sets it to ON with one hit.</p>
   <div class="gnota">Each hit lasts its piece times the <b>Gate</b>, and if TIED steps follow, the last one stretches to cover them. Setting the step to TIED or OFF gives it back its single hit, and so does a double click. With <b>TO GROOVE</b> the hits are spread inside the step as it sounds with the swing, and what you dump to a clip sounds the same.</div>
   <h3>Which way it goes</h3>
   <p><b>Direction</b> has the SQ1's four:</p>
   <ul>
     <li><b>FORWARD</b> and <b>BACKWARD</b>, the same row read one way or the other.</li>
     <li><b>ALTERNATE</b> — out and back <b>without repeating the ends</b>, like an arpeggiator: with eight steps the cycle is fourteen, not sixteen.</li>
     <li><b>RANDOM</b> — it shuffles the order, but <b>deterministically</b>: the draw hangs off the step number, so the same sequence sounds the same every time it comes round and what you export is exactly what you hear. It is not "something different each time", it is a fixed path that only changes if you change the steps.</li>
   </ul>
   <div class="gnota">The tie looks ahead <b>in playing order</b>, not in row order: with BACKWARD or ALTERNATE, "the next step" is not the one beside it. The panel's <b>playhead</b> follows the same path, so the column that lights up is always the one sounding.</div>
   <h3>How many steps</h3>
   <p><b>Steps</b> sets the length of the cycle, from 1 to 16. The ones left outside are still there —shown dimmed— and come back exactly as they were if you lengthen it: shortening deletes nothing.</p>
   <p><b>Step</b> is how long each one lasts, from <b>4 bars</b> to <b>1/32</b>: 4, 2 and 1 bar, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T and 1/32. By default, <b>1/16</b>. With bar-long steps SQStep stops being an arpeggio and becomes a <b>progression</b>: sixteen steps of 1 bar are sixteen bars with a note each, and with ties, notes that last several.</p>
   <p>Steps are counted from the <b>start of the arrangement</b>, not from each bar. With a cycle of 6 or 7 in 4/4 that is precisely what you want: the pattern drifts against the bar and the two line up again several bars later.</p>
   <div class="gnota">A SQStep bar is the time signature the project <b>starts</b> with: in 4/4, four quarter notes, and in 3/4, three. If the project changes time signature later on, SQStep's grid is not rebuilt at every change: it keeps counting from the start, just like the steps.</div>
   <h3>The dice</h3>
   <p>It sits in the title of the <b>STEPS</b> section, on the right. It rolls the <b>pitches</b> and the <b>states</b> of all sixteen steps, and does <b>not</b> touch the length, the direction or the tuning: you set those. And every step comes out with a single hit. If a roll comes out well it stays, and if not you roll again; <kbd>⌘Z</kbd> brings back the previous one.</p>
   <div class="gnota">The roll is <b>not uniform</b>, and that is the difference between a phrase and a machine gun: three steps out of four sound, and one in six of those is tied to the previous one. Splitting evenly between the three states would leave a third silences and a third ties, which is not music.</div>
   <div class="gnota">It rolls all <b>sixteen</b> and not only the ones that fit inside the length, so that lengthening the cycle afterwards finds a sequence and not silence.</div>
   <h3>Dump to clip</h3>
   <p>As in GridBeats and TuringStep: it turns the sequence into a real MIDI clip, from the playhead, ready to edit by hand. The length is not "one bar" but the point where the cycle and the bar line up again —with seven sixteenth steps in 4/4, seven bars—, so that the looping clip sounds like what you were hearing. With ALTERNATE it counts the long cycle, out and back. If that point is beyond 32 bars, the clip is cut there.</p>
   <div class="gnota">What you dump and what you heard are the same sequence. The notes are written <b>straight</b>, and the clip adds the groove as it plays, like any clip: with TO GROOVE it sounds the same as before dumping, and without it the clip follows the project’s groove even though the SQStep was straight.</div>`,
    notas: {
      len: 'How many steps the cycle lasts, from 1 to 16. The ones left outside go dim and come back if you lengthen it.',
      paso: 'How long each step lasts, from 4 bars to 1/32; 1/16 by default. The same ten divisions as LeFou and the modulation matrices.',
      dir: 'Which way it runs through the cycle. ALTERNATE goes out and back without repeating the ends; RANDOM shuffles the order using the step number, so it sounds the same every time.',
      root: 'The note of the step with its slider all the way down.',
      oct: 'Transposes the whole sequence by octaves. It does not move the sliders: only the note they produce.',
      range: 'How many octaves a slider\u2019s travel covers. This is what opens or closes the phrase without redrawing it.',
      scl: 'With PROJECT SCALE, each step lands on the nearest degree of the scale in the top bar. Changing the scale up there retunes the sequence without touching a slider.',
      gate: 'How much of the step the note lasts. Above 1 the notes overlap. In a chain of ties it only trims the last step.',
      vel: 'Velocity of every note.',
      grv: 'TO GROOVE takes the project\u2019s global swing \u2014the Groove control in the top bar\u2014 instead of playing straight. It changes no note: only when each one sounds.',
      a1: 'The step\u2019s pitch, from 0 to 1 \u2014the slider\u2019s travel\u2014 which Root, Octave, Range and Scale turn into a note. There are sixteen identical ones.',
      s1: 'The step\u2019s state: OFF keeps quiet, ON attacks and TIED stretches the previous note without attacking again. There are sixteen identical ones, and you PRESS to move from one to the next.',
      r1: 'How many hits the step gives, 1 to 4: it is split into equal parts and each one attacks. You change it with ⇧ + click on the state button. There are sixteen identical ones.'
    } },

  'inst-tb303': { t: '3O3', busca: '3o3 tb303 tb-303 303 open303 robin schmidt acid bass bassline roland sequencer steps accent slide tie cutoff resonance env mod decay devil fish tbstep dump clip groove scale',
    h: `<p>A <b>TB-303</b>: the engine of <b>Open303</b>, Robin Schmidt’s free emulation, with its sixteen-step sequencer inside. Monophonic, like the hardware: one note at a time, and what gives it its character is not a knob but how notes are chained —<b>accent</b> and <b>slide</b>—.</p>
   <h3>The sound</h3>
   <ul>
     <li><b>Shape</b> — from the 303’s saw to its square, blended. The hardware had a switch; here it can sit in between.</li>
     <li><b>Tuning</b> — the frequency of A4, from 400 to 480 Hz.</li>
     <li><b>Cutoff</b>, <b>Resonance</b>, <b>Env. mod</b> and <b>Decay</b> — the filter and the envelope that opens it on each note. Decay applies to notes without accent; accented ones always decay in 200 ms, as on the 303.</li>
     <li><b>Filter</b> — <b>303</b>, Open303’s 303 filter (the four-pole ladder with a high-pass in the feedback, which takes resonance away in the lows); <b>18 dB</b> and <b>24 dB</b>, the four-pole ladder taken from its third or fourth stage.</li>
     <li><b>Accent</b> — how much accented notes raise the volume and the filter.</li>
     <li><b>Slide</b> — how long the pitch takes to reach the new note when sliding: the time constant, 60 ms by default.</li>
     <li><b>Volume</b> — from −60 to 0 dB.</li>
   </ul>
   <h3>The sequencer</h3>
   <p>With <b>Sequencer</b> ON, 3O3 plays its steps with the transport —it is <b>TBStep</b>’s, with the same STEPS, SEQUENCE and NOTES sections; see its article— and <b>ignores the notes in its track’s clips</b>: a 303 plays one note and both at once would not be heard. With it OFF its sections disappear and it is played over MIDI like any instrument. When inserted, it starts ON with a line in C.</p>
   <p>The live keyboard always sounds, with the sequencer on or off. And the steps are automated like any knob of the instrument.</p>
   <h3>Playing it over MIDI</h3>
   <p>The same as Open303 understands: a note with <b>velocity 100 or more</b> is accented, and a note that <b>starts before the previous one is released</b> slides to it without retriggering. A note sliding to the same pitch is a tie. The pitch wheel moves ±2 semitones.</p>
   <h3>Dump to clip</h3>
   <p>Writes the sequence into a looping MIDI clip from the playhead —on 3O3’s track, with accents as velocity and slides as overlapping notes— and <b>turns the sequencer off</b>, so the clip sounds. What is dumped sounds the same as what was playing.</p>
   <div class="gnota">The engine is Open303 ported by hand and checked against the compiled original: with the same notes the output is the same, except for two things that were fixed. Two equal overlapping notes no longer cut when the first is released, and going back to a held note respects the Tuning. It costs around 2 % of a core and, when silent, nothing. TB-303 is a Roland trademark; this is not a Roland product.</div>`,
    notas: tbsNotasGuia('en', true) },
  'mfx-tbstep': { t: 'TBStep', busca: 'tbstep tb303 tb-303 303 sequencer steps acid accent slide tie rest octave note dice alternate scale groove dump clip 3o3',
    h: `<p>The <b>TB-303</b> sequencer as a MIDI device: sixteen steps with what the hardware had per step —note, octave, rest, note or tie, accent and slide—. It is the same one <b>3O3</b> carries inside; here it plays any instrument on the track. It needs no MIDI input: it is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <h3>The steps</h3>
   <p>Each column is a step. From top to bottom:</p>
   <ul>
     <li><b>Note</b> — the slider, from C to C; below it reads the note that sounds, with root, octave and scale applied.</li>
     <li><b>Oct.</b> — a click goes up an octave, <kbd>⇧</kbd> + click goes down; from −2 to +2.</li>
     <li><b>Step</b> — REST, NOTE or TIE. A tied step does not attack: it lengthens the note before.</li>
     <li><b>Accent</b> — the note comes out with the accent velocity.</li>
     <li><b>Slide</b> — the note lasts until just after the next one starts, so the instrument slides instead of attacking again. Only if the next step sounds; on a tie, the last step’s slide counts.</li>
   </ul>
   <p>Double-click returns each cell to its default. Steps beyond the length are dimmed, and while playing the step that sounds lights up. The dice rolls the sixteen steps —mostly root, fifth and octave, with some rests, ties, accents and slides— without touching the length.</p>
   <h3>Sequence and notes</h3>
   <ul>
     <li><b>Step</b> — how long each step lasts, from 4 bars to 1/32; by default 1/16, like the 303.</li>
     <li><b>Direction</b> — FORWARD, REVERSE, ALTERNATE (back and forth without repeating the ends) or RANDOM (a rolled order, always the same).</li>
     <li><b>Steps</b> — the loop length, from 1 to 16.</li>
     <li><b>Root</b> and <b>Octave</b> — the note of a step set to C and the transposition of the whole sequence.</li>
     <li><b>Scale</b> — CHROMATIC or PROJECT SCALE: each note falls on the nearest degree of the scale in the top bar.</li>
     <li><b>Groove</b> — STRAIGHT or WITH GROOVE, with the project swing.</li>
     <li><b>Gate</b> — how much of the step a note that does not slide lasts; by default, half.</li>
     <li><b>Velocity</b> and <b>Accent vel.</b> — that of normal notes, 1 to 99, and of accented ones, 100 to 127. So any instrument hears the accent as louder, and 3O3 as an accent.</li>
   </ul>
   <h3>Dump to clip</h3>
   <p>Turns the sequence into a looping MIDI clip from the playhead: one loop, lengthened until it closes with the bar (with ALTERNATE, there and back), up to 32 bars. Notes are written straight; the clip adds the groove when it plays.</p>`,
    notas: tbsNotasGuia('en', false) },
  'mfx-euclidbeats': { t: 'EuclidBeats', busca: 'euclidbeats euclidean toussaint bjorklund step sequencer pulses rings circles drum machine parts offset shift rotate accents polymeter polyrhythm tresillo cinquillo dice dump clip groove',
    h: `<p>A sequencer of <b>euclidean</b> rhythms: each part spreads a number of hits over a number of steps as evenly as possible. Three hits in eight steps give the Cuban tresillo; five in eight, the cinquillo; four in sixteen, a four-on-the-floor kick. Many traditional rhythms around the world are euclidean, and two numbers write them. It needs no MIDI input: it generates on its own and is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <h3>The rings</h3>
   <p>The <b>eight parts</b> are shown as <b>concentric rings</b>: part 1 is the outermost and part 8 the innermost. Each ring has its steps around it, starting at the top and going clockwise: hits in the family colour; accents larger and in another colour; empty steps as small dots. While playing, the step sounding on each ring lights up. The selected part has its ring outlined, the polygon joining its hits and the turning hand; in the centre, its number and its count of hits and steps. <b>Clicking a ring</b> selects its part. A muted part is dimmed.</p>
   <h3>The parts</h3>
   <p>Each row of <b>PARTS</b> is a part: its number —clicking it selects it—, the <b>drum machine pad</b> it plays, <b>M</b> (mute) and its count. With a drum machine on the track, each part’s pad is chosen in <b>AUTO</b> by name —kick, snare, hi-hat, clap, tom, rim, open hi-hat and cowbell or cymbal—, and the drop-down lets you pick any other pad of the kit. Without a drum machine, you pick a note. By default the first three play: kick on the beat, snare on 2 and 4 and off-beat hi-hat; the other five start muted with textbook euclidean rhythms.</p>
   <h3>The selected part</h3>
   <ul>
     <li><b>Steps</b> — how many steps the ring has, from 1 to 32.</li>
     <li><b>Pulses</b> — how many hits it spreads over them. Never more than the steps.</li>
     <li><b>Offset</b> — rotates the pattern to the right by this many steps, wrapping around at Steps. It is what turns the same distribution into different rhythms: E(2,16) shifted four steps is the snare on 2 and 4.</li>
     <li><b>Accents</b> — how many of the hits are accented, also spread euclidean-style but <b>among the hits</b>: an accent always falls on a hit. Accents add to the velocity whatever <b>Accent</b> says, in SETTINGS.</li>
     <li><b>Vel.</b> — the velocity of the part’s hits.</li>
     <li><b>Resolution</b> — how long each step lasts, from 4 bars to 1/32; by default, 1/16.</li>
   </ul>
   <p>The dice in the header rolls the selected part’s pulses, offset and accents; <kbd>⌘Z</kbd> brings back the previous roll.</p>
   <div class="gnota">Each part has its own Steps and Resolution, so two parts of different lengths —a 16-step kick and a 12-step percussion, or one part in 1/8T against another in 1/16— make a <b>polymeter</b> that drifts against the bar and lines up again later. Steps are counted from the start of the arrangement: what plays is the same wherever you start playback.</div>
   <h3>Settings</h3>
   <p><b>Gate</b> is each note’s length as a fraction of its part’s step; <b>Accent</b>, how much accents add, from +0 to +60; <b>Groove</b>, STRAIGHT or TO GROOVE, which takes the project’s global swing. Parts in triplets always play straight: their steps do not fall on the grid of pairs the groove makes uneven.</p>
   <h3>Dump to clip</h3>
   <p>Turns what the eight parts play into a looped MIDI clip, from the playhead, with one note per pad. The drop-down chooses how much: <b>LOOP</b> —how long all the sounding parts take to start over together, rounded to bars; the line below says it— or <b>1, 2, 4, 8 or 16 bars</b>. If the cycle is longer than 64 bars, it is cut there with a warning. The clip starts on step 1 of every part.</p>
   <div class="gnota">What is dumped and what was playing are the same calculation. Notes are written <b>straight</b>, and the clip gets the groove when it plays, like any clip.</div>`,
    notas: ebNotasGuia('en') },
  'mfx-reichier': { t: 'ReichStep', busca: 'reichier reichstep phasing steve reich clapping music pattern phase unison voices claps step sequencer sections advance shift lock dice random dump clip groove beats polyrhythm',
    h: `<p>A <b>phasing</b> sequencer, the technique Steve Reich used for <i>Clapping Music</i>: several voices play the <b>same pattern</b>; one repeats it unchanged and the others <b>move ahead or fall behind</b> a few steps every so many repetitions, until, after several sections, they line up again. One pattern gives you rhythmic figures nobody wrote. It needs no MIDI input: it generates on its own and <b>adds</b> its notes to whatever comes from the clip or the keyboard.</p>
   <h3>The voices</h3>
   <p>There are <b>eight</b>, one row each: the <b>sound</b>, <b>M</b> (mute), <b>FIX</b>, <b>PAT</b>, three fields —<b>SHFT</b>, <b>ADV.</b> and <b>VEL</b>—, the dice and the sixteen pattern cells. With a drum machine on the track, each voice’s sound is picked in AUTO by name —kick, snare, hi-hat, claps, tom, rim, open hi-hat and cowbell or cymbal—; you can choose another pad from the drop-down. At the factory voices 1 and 2 sound, with the pattern of the score.</p>
   <p><b>Voice 1</b> is the master: its pattern is the one you write and it <b>never shifts</b>. The others <b>inherit</b> it (with <b>PAT</b> on, the factory setting) or have their own (with PAT off: it starts from a copy of voice 1’s and is edited separately). With <b>FIX</b> a voice stays still while the others drift, which is what a pulse hi-hat does on top of moving claps.</p>
   <h3>The pattern</h3>
   <p>The cells are the steps of the pattern and have three states, which change with each click: <b>hit</b>, <b>accent</b> and <b>silent</b>. An accent raises that hit’s velocity. On linked voices the cells are read-only: edit them on voice 1. The ones outside <b>Steps</b> are still there, dimmed, and come back when you lengthen it.</p>
   <p>Each row marks the cell that is sounding right now. Since every voice reads the same pattern with different shifts, the marks sit on different cells: you <b>see</b> the phasing, not just hear it.</p>
   <h3>The phase shift</h3>
   <p><b>Steps</b> is the pattern length, from 2 to 16; 12 at the factory. <b>Repetitions</b> is how many times it repeats before the voices shift: one <b>section</b>. <b>SHFT</b> is how many steps a voice starts shifted, and <b>ADV.</b> how many more steps it shifts <b>in each section</b>, from −4 to +4. With the factory values voice 2 moves one step ahead every twelve repetitions and lines up with voice 1 again after twelve sections.</p>
   <p>A voice lines up with itself again after <i>Steps</i> ÷ gcd(<i>Steps</i>, <i>ADV.</i>) sections; with an advance of 0, or a multiple of the length, it never moves. The line under the knobs says when all the sounding voices line up again.</p>
   <div class="gnota">The calculation is done on the step each note falls on, counted from the start, and keeps nothing from one moment to the next. That is why what you hear is the same wherever you start playback.</div>
   <h3>Step and Start</h3>
   <p><b>Step</b> is how long each step lasts, from 4 bars to 1/32; 1/8 at the factory, which are the twelve eighth notes of the score. <b>Start</b> is the bar where it begins to sound. Sections are counted from there: it always starts in unison, and nothing sounds before it.</p>
   <div class="gnota">A pattern of twelve eighth notes lasts a bar and a half of 4/4: it sounds the same, but the repetitions do not fall on the bar lines. In 6/4 or 12/8 they do.</div>
   <h3>The dice</h3>
   <p>The one on each row rolls the pattern that voice reads —on a linked voice, voice 1’s—. It puts hits on between half and three quarters of the steps, one in five with an accent; never a pattern that is full, has a single hit or is periodic —one that repeats itself rotated, like X.X.X.X., gives few figures when it phases—. <b>PATTERN</b> rolls voice 1’s and <b>SHIFT</b> rolls the shift and advance of the voices that are not locked. <kbd>⌘Z</kbd> brings back the previous roll.</p>
   <h3>Dump to clip</h3>
   <p>Turns what it plays into a MIDI clip, from the playhead, with one note per pad. What gets dumped is chosen with the drop-down beside it:</p>
   <ul>
     <li><b>CYCLE</b> — the time it takes the whole set to start over, rounded to bars so the looping clip lands on the bar line. With the factory values, twelve sections.</li>
     <li><b>PIECE</b> — the cycle plus one more section, the one that returns to unison, like the score: thirteen sections. It does not loop.</li>
     <li><b>SECTIONS</b> — as many as you ask for, from 1 to 32. It does not loop either.</li>
   </ul>
   <p>The clip always starts at section 0, in unison, whatever bar you dump it at. Anything over 8192 steps is cut.</p>
   <div class="gnota">What is dumped and what you were hearing come from the same calculation. The notes are written <b>straight</b>, and the clip applies the groove as it plays, like any clip. With <b>TO GROOVE</b> it sounds the same as before dumping.</div>`,
    notas: {
      len: 'How many steps the pattern lasts, from 2 to 16. The ones left out are dimmed and come back when you lengthen it.',
      rep: 'How many times the pattern repeats before the voices shift: the length of a section.',
      paso: 'How long each step lasts, from 4 bars to 1/32; 1/8 at the factory. The same ten divisions as SQStep.',
      ini: 'The bar where it starts sounding, counted from the start of the arrangement. Sections are counted from there.',
      gate: 'Each note’s length, as a fraction of the step. On percussion it makes no difference; with a tuned instrument it does.',
      grv: 'STRAIGHT plays on the grid. TO GROOVE takes the project’s global swing —the Groove control in the top bar—: all the voices land on the same displaced grid.',
      m1: 'Silences voice 1 without touching its settings. There are eight identical voices: it is the M button on its row.',
      o1: 'Steps the voice starts shifted. On voice 1 it does not change what you hear: it is the master. There are eight identical ones, in the SHFT fields.',
      v1: 'Velocity of the voice’s hits; an accent adds 25. There are eight identical ones, in the VEL fields.'
    } },
  'mfx-beatcells': { t: 'GridBeats', busca: 'beatcells step sequencer grid drum machine channel rack pattern accent swing polyrhythm dice random roll mute',
    h: `<p>An eight-row <b>step sequencer</b>: each row chooses what it plays and is programmed by switching cells on. It needs no MIDI input, it generates on its own and is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <h3>The rows</h3>
   <p>The drop-down on the left says <b>what</b> that row plays. The first four come with a basic rhythm and the other four empty. If the track holds a drum machine, its pads come out by name: <b>Drammar</b>'s forty-seven with their General MIDI name —or the name of the sample you loaded into them—, the eight of <b>FMDrums</b>, the twelve of <b>PeakDrums</b>, the sixteen of <b>SPSDrums</b> and the seven of <b>LXRDrums</b> with whatever name they have, and the twelve slots of <b>BasicBeat</b> with those of the current kit. If there is a melodic instrument or none at all, the <b>chromatic</b> keyboard comes out, from C1 to C7. Changing instrument changes the list by itself, and the section title says so on the right: <b>INSTRUMENT PADS</b> or <b>CHROMATIC</b>.</p>
   <div class="gnota">If the saved destination does not exist in the kit currently loaded —GM's open hi-hat, for instance, is not among FMDrums' eight parts— the drop-down shows it as <b>outside the kit</b> rather than keeping quiet: the row will not sound until you choose another.</div>
   <h3>The cells</h3>
   <p>Each cell has <b>three states</b>: clicking once turns it on, clicking again <b>accents</b> it —it comes out with the <b>Accent</b> velocity instead of the <b>Velocity</b> one— and the third click turns it off. You can <b>drag</b> to paint several in a row: the first click decides the value and the cells you pass over copy it.</p>
   <h3>Hits within a step</h3>
   <p>With <kbd>⇧</kbd> held, each click on a cell changes its number of <b>hits</b>: it goes 1 → 2 → 3 → 4 → 1, and the cell is drawn split into that many pieces. The step is divided into equal parts and each one fires —what drum machines call a <i>ratchet</i>—, with the cell's velocity: an accented one gives all its hits accented. On a cell that is off, <kbd>⇧</kbd> + click turns it on with one hit, and <kbd>⇧</kbd> + drag spreads the same number over the cells you pass.</p>
   <div class="gnota">Turning a cell off gives it back its single hit. The <b>Gate</b> trims each hit, not the whole step. With <b>TO GROOVE</b> the hits are spread inside the step as it sounds with the swing: further apart in the one that stretches and closer in the one that shrinks. And what you dump to a clip sounds the same.</div>
   <h3>The two buttons on each row</h3>
   <p>After the destination come the row's <b>steps</b> —a number from 1 to 16, described below— and two identical buttons: <b>M</b> silences the row without deleting anything —it comes back exactly as it was— and the <b>dice</b> rolls it a new pattern.</p>
   <p>The dice belongs <b>to the row</b>: it does not touch its destination, its length, its mute or any of the other seven, and every cell comes out with a single hit. If a roll comes out well it stays, and if not you roll again; <kbd>⌘Z</kbd> brings back the previous one.</p>
   <div class="gnota">The roll is <b>not uniform</b>, and that is the difference between a pattern and confetti: <b>beats</b> land more easily than eighths and those more than sixteenths, and accents land mostly on the beats. Measured over two hundred rolls: <b>29 %</b> density, <b>49 %</b> of the hits on the beats —flat chance would give 25— and <b>26 %</b> on the odd sixteenths, which would be 50. No row comes out empty: if the roll leaves nothing inside its length, a hit goes on the one.</div>
   <div class="gnota">It rolls all <b>sixteen</b> cells and not only the ones that fit inside the length, so that lengthening the row afterwards finds a pattern and not silence.</div>
   <h3>Length per row, which is the interesting part</h3>
   <p>The step is <b>always a sixteenth</b> and sixteen of them fit, but each row decides how many it uses. With all of them at 16 you have an ordinary 4/4 bar; setting the hi-hat to <b>12</b> and the rest to 16, the hi-hat drifts against the bar and the two things line up again every three bars. That is polyrhythm, and here it comes from changing a number.</p>
   <div class="gnota">Steps are counted from the <b>start of the arrangement</b>, not from each bar: if they restarted every bar, a row of 12 would never get to drift. Shortening a row <b>does not delete</b> the steps that fall outside: they go dark on screen and come back if you lengthen it. With the transport running, each row lights the cell that is sounding, each on its own step.</div>
   <h3>Dump to clip</h3>
   <p>As in TuringStep and in EuclidBeats: it turns the pattern into a real MIDI clip, from the playhead. The length is not "one bar" but the point where every row and the bar line up again —with a row of 12 in 4/4, three bars—, so that the looping clip sounds like what you were hearing; if that point is beyond 32 bars, the clip is cut there. What you dump is exactly what was sounding: the notes are written straight and the clip adds the groove as it plays. The button sits in <b>SETTINGS</b>, below <b>Velocity</b>, <b>Accent</b>, <b>Gate</b> and <b>Groove</b>.</p>`,
    notas: {
      vel: 'Velocity of the steps that are on.',
      acc: 'Velocity of accented steps —the second click on the cell—.',
      gate: 'Each note’s length, as a fraction of the step. On percussion it makes no difference; with a tuned instrument it does.',
      grv: 'STRAIGHT plays on the grid. TO GROOVE takes the project\u2019s global swing \u2014the Groove control in the top bar\u2014: everything that follows the groove lands on the same displaced grid.'
    } },

  'mfx-auralbeats': { t: 'AuralBeats', busca: 'rhythm sequencer fibonacci golden phi ratio irrational sturmian word letter polymeter polyrhythm phase shift kit drum pad dump clip generative dice random',
    h: `<p>A four-voice <b>rhythm sequencer</b> that is not programmed cell by cell: each voice comes out of a <b>ratio</b>. It needs no MIDI input, it generates on its own and is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <h3>How the rhythm comes out</h3>
   <p>Each voice reads a word of two letters, <b>A</b> and <b>B</b>, spread as evenly as they can be, and the <b>density</b> says what share of the letters are B. With the density at 0.382 —the ratio <b>φ</b>— out comes the Fibonacci word. The voice plays when it reads its letter, and it reads a letter every so many steps. The step is always a sixteenth.</p>
   <p>What sets this sequencer apart is the ratio. With <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> or <b>π</b>, which are irrational, the pattern <b>never repeats</b>: it sounds orderly, because the letters are as evenly spread as they can be, but it never starts over. With <b>3/8</b> or <b>1/4</b> it is a loop again, of eight or four letters. The density knob moves in thousandths, so a loose value is a loop too: 0.375 is 3/8 and repeats every eight letters; 0.382 repeats every five hundred.</p>
   <h3>The voices</h3>
   <p>Four come from the factory: a <b>kick</b> that reads every quarter note and is silent on the rare letter, a <b>hi-hat</b> in sixteenths, <b>claps</b> that read every three steps and a <b>percussion</b> voice that reads every two, shifted by one. Each row carries, from left to right:</p>
   <ul>
     <li><b>SOUND</b> — what the voice plays.</li>
     <li><b>RATIO</b> — the ratio, by name. If you have moved the density knob somewhere else, it says <b>free</b>.</li>
     <li><b>LETTER</b> — <b>A</b> or <b>B</b>. On B the voice plays as often as the density says; on A, the rest of the time.</li>
     <li><b>READS</b> — every how many steps it reads a letter, from <b>÷1</b> to <b>÷8</b>.</li>
     <li><b>DENS.</b>, <b>PHASE</b>, <b>SHIFT</b> and <b>VEL</b> — the density, where it starts reading, how many steps it is delayed and the velocity of its hits.</li>
     <li><b>M</b> — silences it without touching its settings.</li>
     <li>The <b>dice</b> — a new random rhythm for that voice.</li>
     <li><b>STEPS</b> — the sixteen steps that are sounding, with the playhead over them. With the transport stopped, the ones that will sound from the playhead.</li>
     <li><b>PERIOD</b> — every how many steps the voice repeats, or <b>∞</b> if it does not.</li>
   </ul>
   <h3>The track's drum machine</h3>
   <p>AuralBeats looks at the track's instrument and the <b>VOICES</b> title says which it is on the right: <b>Drammar</b>, <b>FMDrums</b>, <b>PeakDrums</b>, <b>SPSDrums</b>, <b>LXRDrums</b> or <b>BasicBeat</b>, or <b>CHROMATIC</b> if what is there is not a drum machine. The <b>SOUND</b> drop-down offers its pads by name —with no drum machine, the keyboard from C1 to C7— so you choose which sound each voice plays.</p>
   <p>The first option is <b>AUTO</b>, which is the one set from the factory: the voice looks for its pad by <b>name</b> —the kick, the closed hi-hat, the claps and the tom— and shows it alongside. Changing drum machine, or kit in BasicBeat, changes what the AUTO voices play without touching anything else. With no drum machine, AUTO plays those four's General MIDI notes: 36, 42, 39 and 45.</p>
   <div class="gnota">A sound chosen by hand stays when you change kit. If it does not exist in the new one, the drop-down shows it as <b>outside the kit</b>.</div>
   <h3>Reading a letter: polymeters</h3>
   <p>With each voice reading at its own rate, polymeters come out of the same logic: the factory claps read every three sixteenths and run against a four-beat bar. A voice's <b>PERIOD</b> already counts its reading: 1/4 read every three steps repeats every twelve.</p>
   <h3>Phase and shift</h3>
   <p>With the same ratio and another <b>phase</b> you get another reading of the same pattern, similar but not the same: it is useful for making two voices resemble each other without ever coinciding. <b>SHIFT</b> delays the whole reading, from 0 to 15 steps.</p>
   <div class="gnota">Steps are counted from the <b>start of the arrangement</b>, as in GridBeats, and not from where you start playing: a bar always sounds the same, however you get to it.</div>
   <h3>The dice</h3>
   <p>Each row's dice draws a <b>new rhythm</b> for that voice: the ratio —always one of the named ones—, the letter, the reading, the phase and the shift. The sound, the velocity and the mute stay as they were, and the other three voices are not touched. It never draws a voice that hardly plays: on average, it plays at least once every sixteen steps. If you do not like what came out, undo brings it back.</p>
   <h3>SETTINGS</h3>
   <p><b>Gate</b> is each note's length and <b>Groove</b> decides whether AuralBeats follows the project's groove —<b>TO GROOVE</b>— or plays on the grid —<b>STRAIGHT</b>—. Below, a line says every how many steps all the voices that are sounding line up again, or that they never do.</p>
   <h3>Dump to clip</h3>
   <p>It turns what it plays into a real MIDI clip, from the playhead. If the whole repeats, the clip lasts until its cycle and the bar line up again, so that the looping clip sounds like what you were hearing; if that is beyond 32 bars, it is cut there. If it does not repeat, there is no right length: you choose it in the drop-down next to it, from 1 to 32 bars, which only appears then. The notes are written straight and the clip adds the groove as it plays.</p>`,
    notas: abNotasGuia(true) },

  'mfx-auralseq': { t: 'AuralStep', busca: 'auralseq sequencer melody melodies notes fibonacci golden phi ratio irrational rotation walk contour scale degrees tonic tie legato bass countermelody dump clip generative',
    h: `<p>A four-voice <b>melody sequencer</b> that is not written note by note: each voice comes out of <b>two ratios</b>, one saying <b>when</b> it plays and the other <b>which note</b> it plays. It is <b>AuralBeats</b>’ melodic sibling. It needs no MIDI input, it generates on its own and is <b>added</b> to whatever comes from the clip or the keyboard.</p>
   <h3>When it plays</h3>
   <p>Exactly like an AuralBeats voice: it reads a word of two letters, <b>A</b> and <b>B</b>, spread as evenly as they can be, and plays when it reads its letter. <b>RHYTHM</b> is the share of B letters, by name; <b>LETTER</b>, <b>READS</b>, <b>DENS.</b>, <b>PHASE</b> and <b>SHIFT</b> do the same as there. With <b>φ</b>, <b>φ⁴</b>, <b>√2</b>, <b>1/e</b> or <b>π</b> the rhythm never repeats; with <b>3/8</b> or <b>1/4</b> it does. The step is a sixteenth.</p>
   <h3>Which note it plays</h3>
   <p>The second ratio, <b>PITCH</b>, is read by <b>note number</b>: the first note the voice plays, the second, the third… Each voice chooses in <b>MODE</b> how the note comes out:</p>
   <ul>
     <li><b>ROTATION</b> — spreads the notes evenly over the range, like going round a circle in steps of that ratio. With an irrational one it never repeats, and between one note and the next there are only two or three different leaps, which is what makes it sound orderly; with 3/8 it is an eight-note arpeggio going round.</li>
     <li><b>WALK</b> — that ratio’s word draws the contour: it starts going up a degree on each B and down one on each A, and on reaching an edge of the range it bounces and the roles swap, so it travels back and forth from end to end. It sounds like scales going up and down with ornaments. With a range of 2, it alternates between the two degrees.</li>
   </ul>
   <p><b>RANGE</b> is how many degrees the voice can travel, from 1 to 24, and <b>OCT.</b> the octave it starts in: the control shows that octave’s tonic. Each voice’s first note is always the tonic.</p>
   <h3>The project’s key</h3>
   <p>The notes are <b>degrees</b> of the key in the top bar —the tonic and the mode—, not semitones corrected afterwards: a voice cannot leave the key, and changing the key changes what all four play without touching the device. That is with the <b>PROJECT SCALE</b> button, in SETTINGS, as it comes. On <b>CHROMATIC</b> a degree is a semitone, counted from the top bar’s tonic: the same as setting the Chromatic scale in the bar, but only for this device. The <b>VOICES</b> title says on the right which key they are following. The <b>transposition track</b> affects them just as it affects a clip.</p>
   <h3>The voices</h3>
   <p>Four come from the factory: a <b>melody</b> that rotates by φ over an octave, a <b>countermelody</b> that walks by 1/e, reading every two steps and shifted, a tied <b>bass</b> that plays almost every quarter note with an eight-note arpeggio, and a high <b>ornament</b> that plays little —with π— and walks by φ⁴ over seven degrees. Each row carries, from left to right:</p>
   <ul>
     <li><b>RHYTHM</b>, <b>LETTER</b>, <b>READS</b>, <b>DENS.</b>, <b>PHASE</b> and <b>SHIFT</b> — when it plays.</li>
     <li><b>MODE</b>, <b>PITCH</b>, <b>RANGE</b> and <b>OCT.</b> — which note it plays.</li>
     <li><b>VEL</b> — its notes’ velocity.</li>
     <li><b>L</b> — the tie. <b>M</b> — silences it without touching its settings.</li>
     <li>The <b>dice</b> — a new random rhythm and pitch.</li>
     <li><b>CONTOUR</b> — the sixteen steps that are sounding, with the playhead over them: each note carries a bar as tall as its degree within the range and its name on top. With the transport stopped, the ones that will sound from the playhead.</li>
     <li><b>PERIOD</b> — every how many steps the whole voice repeats, rhythm and notes, or <b>∞</b> if it does not.</li>
   </ul>
   <h3>Tie</h3>
   <p>With the <b>L</b> on, each note of the voice lasts until the next one sounds: a line with no gaps, like the MIDI editor’s <b>Legato</b>. Off, the note lasts whatever the <b>Gate</b> says.</p>
   <h3>The dice</h3>
   <p>Each row’s dice draws a new <b>rhythm</b> —like AuralBeats’: the ratio, the letter, the reading, the phase and the shift, and never a voice that hardly plays— and a new <b>pitch</b>: the mode and the ratio, always one of the named ones. The range, the octave, the velocity, the tie and the mute stay, and the other voices are not touched. If you do not like what came out, undo brings it back.</p>
   <div class="gnota">Steps and notes are counted from the <b>start of the arrangement</b>, and not from where you start playing: a bar always sounds the same, however you get to it.</div>
   <h3>SETTINGS</h3>
   <p><b>Gate</b> is the length of the notes of the voices without tie and <b>Groove</b> decides whether AuralStep follows the project's groove —<b>TO GROOVE</b>— or plays on the grid —<b>STRAIGHT</b>—. Below, a line says every how many steps all the voices that are sounding line up again, or that they never do. And under <b>Dump to clip</b>, a button says whether the voices follow the scale in the top bar —<b>PROJECT SCALE</b>— or play chromatically —<b>CHROMATIC</b>—.</p>
   <h3>Dump to clip</h3>
   <p>It turns what it plays into a real MIDI clip, from the playhead. If the whole repeats, the clip lasts until its cycle and the bar line up again, so that the looping clip sounds like what you were hearing; if that is beyond 32 bars, it is cut there. If it does not repeat, you choose the length in the drop-down next to it, from 1 to 32 bars, which only appears then. The notes are written straight and the clip adds the groove as it plays. A tied note that would run past the end of the clip is cut there, like any note in a looping clip.</p>`,
    notas: aqNotasGuia(true) },

  'mfx-turing': { t: 'TuringStep', busca: 'turing maschina turing machine generative sequencer random lock shift register',
    h: `<p>A generative sequencer based on Music Thing's <b>Turing machine</b>: a shift register that turns on itself and out of which the notes come. It needs no MIDI input, it generates the sequence on its own.</p>
   <h3>The control that explains it all</h3>
   <p><b>Mutation</b> decides the probability of a bit changing on each turn:</p>
   <ul>
     <li><b>At the minimum</b>, the sequence repeats identically forever.</li>
     <li><b>At the maximum</b>, it changes entirely every turn: pure randomness.</li>
     <li><b>In the middle</b> is where the fun is: a recognisable sequence that drifts little by little.</li>
   </ul>
   <h3>Lock</h3>
   <p><b>LOCKED</b> freezes the last notes —as many as <b>Steps</b> says— and stops mutating, whatever Mutation is set to. It is how a pattern that came out well is kept.</p>
   <div class="gnota">It is deterministic: the same configuration gives the same sequence, so what you export is what you hear.</div>
   <h3>Dump to clip</h3>
   <p>The machine is a generator: what it plays exists only while it sounds, and there is nothing to edit. The <b>Dump to clip</b> button —next to the Groove switch— turns it into a real MIDI clip, with its notes, ready to transpose, quantize or touch up by hand, just as GridBeats, SQStep and EuclidBeats do.</p>
   <p>It dumps what is sounding <b>from the playhead</b>, not from the start of the project: with mutation set the sequence changes on every turn, so what you want to keep is what you are hearing now. The length is the <b>Steps</b> loop rounded up to whole bars, and the clip comes out looping.</p>
   <div class="gnota">With <b>Lock</b> on, what you dump is exactly the loop that repeats, turn after turn. Without the lock, the dump is a snapshot of that particular span, which is also useful: it is the way to keep a turn that came out well before mutation takes it away.</div>
   <div class="gnota">What is dumped and what you heard are the same sequence, note for note. If the machine plays nothing in that span —with <b>Density</b> very low, for instance—, no clip is created.</div>`,
    notas: {
      len: 'The register’s length in steps. It is also how many notes the lock freezes.',
      prob: 'Probability of mutation per turn. At the minimum it repeats the same; at the maximum it is pure random; in the middle it drifts.',
      lock: 'LOCKED freezes the last notes and stops mutating.',
      rate: 'Each step’s length, as a division of the bar.',
      root: 'The lowest note it can generate.',
      range: 'How many octaves above the root it can reach.',
      scl: 'CHROMATIC uses all twelve semitones; PROJECT SCALE snaps each note to the scale in the top bar.',
      dens: 'The proportion of steps that sound. Lowering it opens silences in the pattern.',
      gate: 'Each note’s length relative to the step.',
      vel: 'The notes’ base velocity.',
      vrnd: 'How much random variation is added to the velocity. It takes the stiffness out.',
      grv: 'TO GROOVE takes the project\u2019s global swing \u2014the Groove control in the top bar\u2014 instead of playing straight. Everything that follows the groove lands on the same displaced grid.',
      seed: 'The generator’s seed. The same seed and the same settings always give the same sequence, so a pattern that comes out well can be recovered by changing the number and coming back.'
    } },

  'fx-cadena': { t: 'The Devices tab and its panels', busca: 'tab view devices chain panel horizontal scroll wheel order reorder drag header instrument effect midi modulator bypass swap replace change add device move copy duplicate another channel other track option alt select highlight remove delete backspace',
    h: `<p>The <b>Devices</b> tab is the same one for all four classes of device —the <b>instrument</b>, the <b>audio effects</b>, the <b>MIDI devices</b> and the <b>modulators</b>—, which is why it lives here and not inside any one of them. It shows, from left to right and in the order the signal goes through them, the <b>MIDI devices</b>, the <b>instrument</b> and the <b>audio effects</b>, with the modulators, the analysers and the generators in the same row as the effects. On a MIDI track with no instrument, its place is taken by a slot that says how to put one in. They are added by <b>dragging them from the browser onto the strip itself</b>, with a <b>right click</b> on it —<b>Add effect</b>, <b>Add analyser</b>, <b>Add modulator</b> and <b>Add generator</b>, and on a MIDI track also <b>Add instrument</b> or <b>Change instrument</b>— or by dropping them on the track or on its mixer channel.</p>
   <h3>Dropping into the tab, and where</h3>
   <p>Dragging a device from the browser <b>onto the strip</b> puts it <b>where you drop it</b>, not at the end. As you pass over, an <b>amber bar</b> appears on the edge it is about to enter through, and which edge that is depends on whether the cursor falls left or right of the centre of the panel underneath: drop it between the compressor and the reverb and there it stays. That is the difference from dropping it on a track or on a mixer strip, where there is no "between two" to choose and the device always goes to the tail.</p>
   <p>It works the same with the <b>Arrangement</b> in front and with the <b>Mixer</b>, because the Devices view is the same one in both. And it keeps working with the mixer in its own window: the tab stays in the main one, which is where the drag comes from.</p>
   <div class="gnota">Each class goes to <b>its own</b> list even when dropped on top of another: a <b>MIDI device</b> enters the MIDI chain, an <b>audio effect</b> the audio one, and an <b>instrument</b> replaces whatever was there —there is no position to choose, so what gets marked is its whole panel—. And what has no place on that channel, such as an instrument on the master, is neither marked nor accepted: the gesture carries on instead of being swallowed by a handler that does nothing.</div>
   <h3>Selecting a device, and removing it</h3>
   <p>Clicking anywhere on a panel —its header, a knob, a button— <b>selects</b> that device: its panel is framed in its family's colour and its header takes a deeper tint. It works for all of them: the instrument or drum machine, the MIDI devices, the effects, the modulators, the analysers and the generators. With one selected, <kbd>⌫</kbd> <b>removes it from the chain</b>, along with its automation lanes, just like <b>Delete</b> in the right-click menu on its panel, and <kbd>⌘Z</kbd> brings it back. Clicking outside the Devices view —a clip, a track, the mixer— deselects it, so <kbd>⌫</kbd> goes back to deleting whatever it deleted before. With a knob focused from the keyboard, <kbd>⌫</kbd> still returns that knob to its factory value.</p>
   <p>A device you have just added —from the browser onto a track, a mixer strip or the strip itself, or with the right click— comes in already selected, and the detail panel opens on <b>Devices</b>, on the channel it went into.</p>
   <h3>Changing the order</h3>
   <p>A device is moved by <b>dragging it by its header</b> —the band with its name— left or right, and it lands where you drop it. The <b>same amber bar</b> as when dropping something from the browser appears on the edge it is about to enter through. You take it by the header and not by the whole panel on purpose: there are knobs inside, and dragging a knob turns it.</p>
   <p>It can also be moved from the <b>right click on the panel</b> —<b>Move earlier</b> and <b>Move later</b>—, which is the mouse-free route: the context menu opens with the keyboard's menu key. And dragging the <b>chip in the mixer strip</b> still works, doing the same from the other side. An <b>instrument</b> is not reordered: there is one, and it always sits between the MIDI devices and the effects.</p>
   <h3>Taking it to another channel, or copying it</h3>
   <p>With the same gesture, a device can be taken <b>to another channel</b>: drag it by its header out of the Devices view and drop it on another track's <b>header</b> or <b>lane</b> in the Arrangement, or on another <b>mixer strip</b>; the target channel is marked meanwhile. From the mixer it is the same: the chip in a strip is dragged to another strip —on top of a chip it goes beside it; on an empty spot, at the end— or to the <b>Devices</b> tab of the channel being shown, where it goes in at the amber bar. It travels with all its settings, its preset and its automation lanes, which move with it.</p>
   <p>Holding <kbd>⌥</kbd> when dropping <b>copies</b> it instead of moving it: the original stays where it was and the new one is born with the same settings, without automation lanes. It also works within the same chain, to duplicate it where you drop it. Each gesture is one <kbd>⌘Z</kbd> step.</p>
   <div class="gnota">Each class goes to its own list: a <b>MIDI device</b> only goes onto a MIDI track. A <b>sidechain</b> that was listening to the target channel is released, because it would trigger itself. A modulator only moves controls on its own channel: one taken elsewhere, or one that was moving the device that leaves, keeps those destinations marked with ⚠, as when deleting it. The <b>instrument</b> does not travel: it is changed with <b>Change instrument</b>.</div>
   <h3>Swapping a device for another</h3>
   <p>The <b>right click on the panel</b> also brings <b>Swap for</b>, with the ones of its own class: an effect for another effect, a modulator for another modulator, and the same with analysers, generators and MIDI devices. The one in place comes out ticked. The new one goes <b>in the same place</b> in the chain, with its factory values; the one leaving takes its settings, its preset and its automation lanes with it, as when deleting it, and <kbd>⌘Z</kbd> brings it back. What belongs to the place stays: the <b>sidechain</b>, if the new one has one, and between LeFou, ModMax, Stepper and PeakMod the eight <b>routes</b>, with their destination, amount and multiplier.</p>
   <div class="gnota">A modulator or a Randomer that was moving a control of the one leaving keeps that destination marked with ⚠, as when deleting it: it needs another one. The <b>instrument</b> is changed with <b>Change instrument</b>, in the same menu.</div>
   <h3>Taking it out to its window</h3>
   <p>The <b>right button on the panel</b> ▸ <b>Open its window</b> takes it out to a floating window, or opens the plugin's own. While it is out, its place stays here, with <b>Bring it here</b>. It is the same one a click on the device in the mixer opens (see <b>The mixer</b>).</p>
   <h3>Scrolling the tab</h3>
   <p>The large instruments —Raids, Surgeon, Drammar— and the Stripe are <b>wider than the window</b>, and that is fine: the strip scrolls horizontally. The <b>mouse wheel</b> walks it directly, without having to press anything; over a knob the wheel still belongs to the knob, which is what you expect. <kbd>⇧</kbd>+wheel works too, because the browser does that itself.</p>
   <h3>A panel's header</h3>
   <p>The band at the top of each panel carries the family <b>icon</b> and the device's <b>name</b>, and —on everything that is not the instrument— a <b>switch</b> on the right: slid to the right the device sounds; to the left it is <b>bypassed</b>, without removing it or losing its settings. It is one more control as far as automation goes: its lane is called <b>On</b>, it is drawn and recorded like any other, and the switch follows it while playing. To <b>delete</b> the device, select it and press <kbd>⌫</kbd>, or use <b>Delete</b> in the right-click menu on its panel; its automation lanes go with it. That same band is where the device is dragged from to move it. If a <b>preset</b> has been loaded into it, its name follows the device’s, and right-clicking the panel saves and loads them (see <b>Presets</b>).</p>
   <div class="gnota">Every device fits whole in height with the detail open: none of them asks to be scrolled vertically. The one that sets the ceiling is <b>Raids</b>, and whatever goes inside a section is measured against it.</div>` },

  'bitacora': { t: 'Log', busca: 'log history steps branch branches go back how it was made replay sessions agent versions',
    h: `<p>The <b>log</b> records <b>every step</b> of the project since it was created: what changed, when, and who did it, you or an agent. It is saved <b>with the project</b>, so it is still there when you close it and open it another day, and it has no hundred-step limit like undo.</p>
   <p>Open it from <b>Edit</b> ▸ <b>Log…</b>: a floating panel you move by dragging its header.</p>
   <h3>Going back to a step</h3>
   <ul>
     <li>The <b>bar</b> runs through every step of the branch, from the beginning to the present. Below it, each work <b>session</b> is a stretch; hover it to see its day, how long it lasted and how many steps it has.</li>
     <li>A click on a step in the list, or the <b>⏮ ◀ ▶ ⏭</b> buttons, put the project back as it was then. Undo is left alone.</li>
     <li><b>Back to the present</b> leaves it as it was before you looked.</li>
   </ul>
   <h3>Watching how it was made</h3>
   <p><b>▶▶</b> replays the log step by step, at 1, 5 or 20 steps per second. With <b>With sound</b> ticked, the song plays while it builds up.</p>
   <h3>Branches</h3>
   <p>If you change something while looking at a past step, the log opens a <b>branch</b> from there and what you do goes on in it: the earlier path is not lost. <b>Branch here</b> does the same without changing anything. The menu at the top switches between branches, and <b>⋯</b> ▸ <b>Rename branch…</b> names one.</p>
   <h3>How much space it takes</h3>
   <p>Each step only stores what changed, so a log of months takes little room. The audio any step used keeps being saved with the project so you can go back to it. <b>⋯</b> ▸ <b>Clear the log…</b> starts it again from the project as it is now and lets that audio go, and <b>Stop logging</b> turns it off on this computer.</p>
   <p>An agent reads it with the <b>bitacora</b> order: the steps filtered by date, text and author, going to a step, back to the present or opening a branch.</p>` },
  'diario': { t: 'Catch-up', busca: 'catch-up catch up diary session summary what did i do where i left off pending note next time card markdown agent',
    h: `<p>The <b>catch-up</b> tells what you did each time you worked on the project, in a short entry per session: the day, how long it lasted, how many steps you took (and how many the agent took), where you spent most time, what you touched in each place and the last thing you did. DAWning writes it on its own from the <b>log</b>, so there is nothing to do to have it. The log records every step so you can go back to it; the catch-up sums it up so you know where you left off.</p>
   <p>Open it from <b>Edit</b> ▸ <b>Catch-up…</b>. A session goes in from ten steps or five minutes of work: opening a project and looking at it leaves no entry.</p>
   <h3>Each entry</h3>
   <ul>
     <li><b>Pending</b>: what was left half done. Tracks still soloed or muted, devices you touched a lot that are off, and your note.</li>
     <li><b>What next time?</b>: a note of yours, saved with the project.</li>
     <li><b>▶</b> plays eight bars around the clips you touched most, <b>as they sounded that day</b>, even if the song is different today. It takes as long as rendering them.</li>
     <li><b>Go there</b> selects the track you spent most time on and puts the playhead on that stretch. <b>Log</b> opens the log at the last step of that session.</li>
   </ul>
   <h3>When the project opens</h3>
   <p>A card appears at the bottom with the last session and the first thing left pending, with <b>Go there</b> and <b>Open the catch-up</b>. It closes on its own after 20 seconds. <b>Card on open</b>, in the catch-up, turns it off.</p>
   <p><b>Export as Markdown…</b> downloads it whole as text. An agent reads it with the <b>diario</b> order, and can rewrite an entry or leave a note.</p>` },
  'recetas': { t: 'Recipes', busca: 'recipe recipes text copy paste share forum chain settings sound channel mix dwn1 llm agent write by hand',
    h: `<p>A <b>recipe</b> is a sound written as <b>text</b>: a device, a whole channel or the project mix. It reads like a list of ingredients, it can be pasted into a message or a forum, changed by hand or asked of an agent, and DAWning builds it again.</p>
   <h3>Copy a recipe</h3>
   <ul>
     <li><b>A device</b>: right click on its panel ▸ <b>Copy as recipe…</b></li>
     <li><b>A channel</b>: track menu ▸ <b>Recipe</b> ▸ <b>Copy as recipe…</b>: it carries its MIDI devices, its instrument, its effects and its mix.</li>
     <li><b>The whole mix</b>: <b>Audio</b> ▸ <b>Recipes</b> ▸ <b>Copy the mix as a recipe…</b>: every track, the returns and the master.</li>
   </ul>
   <p>A window opens with the text and a <b>Copy</b> button. The text is in the interface language and only carries the controls that are <b>not at their default value</b>:</p>
   <pre>DAWning recipe · Bass

MIDI track «Bass»
Instrument: Obi — Cutoff: 1200 Hz
Audio effects:
1. Compress — Model: FET · Threshold: −18 dB
2. Cadena
   Branch 1 «Low» — Volume: −3 dB
      1. Mycrush
Channel — Volume: −4.5 dB · Pan: −20 · Send A: 25 %

dwn1:H4sIAAAA…</pre>
   <p>The last line, <b>dwn1</b>, carries the exact settings of everything —also what is not written, such as the state of a plugin or the pads of a drum machine—. You do not need to understand it.</p>
   <h3>Paste a recipe</h3>
   <ul>
     <li>On a track or on a device: <b>Paste recipe…</b>. A <b>whole track</b> replaces the instrument, the effects and the mix of that channel; <b>loose devices</b> are added at the end of its chain.</li>
     <li>In <b>Audio</b> ▸ <b>Recipes</b> ▸ <b>Paste recipe…</b>, each track in the recipe goes to the project track <b>with the same name</b>; the ones that are not there are skipped.</li>
   </ul>
   <p>If the text has not been touched, the dwn1 line is built and you get exactly what was copied. If something was changed, the <b>text</b> rules: device, control and option names are understood in Spanish, English and Catalan, values go in panel units («1200 Hz», «10 ms», «LOW PASS») and comma or point are the same. What is not understood is listed below, line by line, and the rest is built anyway. Pasting is <b>one undo step</b>.</p>
   <div class="gnota">Without the dwn1 line a plugin cannot be built: it only travels with it. A recipe carries no clips, no automation and not the track that triggers a sidechain.</div>` },
  'comparar-ab': { t: 'Compare A/B', busca: 'compare a/b ab a b two settings toggle copy keep comparison try version plugin device header',
    h: `<p>Every device can hold <b>two sets of settings</b>, <b>A</b> and <b>B</b>, so you can hear which sounds better by switching from one to the other with a click. It works on instruments, drum machines, effects, MIDI devices, modulators and plugins.</p>
   <h3>Start comparing</h3>
   <p>On the top strip of each panel, on the right, is the <b>A/B</b> button. Pressing it stores the settings that are playing as <b>A</b> and the device carries on in <b>B</b>, which starts out as a copy: nothing you hear changes. Whatever you change from then on is B.</p>
   <p>While comparing, the button fills with the family colour and shows the letter that is playing. <b>Each click switches to the other one</b>, instantly and without cutting the sound.</p>
   <h3>Copy and keep one</h3>
   <p><b>Right click</b> on the button, or on the panel:</p>
   <ul>
     <li><b>Copy A to B</b> (or B to A) — what is playing also goes to the other one, to keep trying from there.</li>
     <li><b>Keep A</b> or <b>Keep B</b> — the device keeps that one and stops comparing. The other one is lost.</li>
   </ul>
   <p>Each step is <b>one undo step</b>: <kbd>⌘Z</kbd> undoes a switch, a copy or keeping one. Both letters are saved with the project.</p>
   <div class="gnota">What belongs to the track rather than the sound does not change when switching: a pad’s sample, the track a device listens to or a sampler’s folder stay as they are, as when loading a preset. A plugin compares its whole state, including what you change in its window. A Chain has no button: each device inside has its own.</div>` },
  'presets': { t: 'Presets', busca: 'preset presets save load bank factory folder dawnpreset settings sound kit pattern category defaults',
    h: `<p>A <b>preset</b> is a device’s settings with a name: a synthesizer’s, a drum machine kit, a mixing chain in a Stripe, a GridBeats pattern, a LeFou shape. All five classes of the chain have them —<b>instruments</b>, <b>drum machines</b>, <b>effects</b>, <b>MIDI devices</b> and <b>modulators</b>— and they work the same in all of them. What is saved is one device, not everything a track carries. To save several together, put them in a <b>Chain</b>, which is saved whole —branches, macros and everything inside— as its own preset (see <b>What a Chain is</b>).</p>
   <h3>Factory presets</h3>
   <p>DAWning comes with a bank of <b>factory presets</b> per device, sorted by <b>category</b>:</p>
   <ul>
     <li><b>Synthesizers</b>: basses, leads, pads, keys, organs, brass, strings, plucks, stabs —short rave, techno, house, minimal and dub chords, many of them from a single key—, bells, percussion, textures, drones and experimental. There are recreations of classic sounds —the drum and bass Reese, the acid line, the TX81Z bass, the FM electric piano, the CS-80 brass, the Hoover— and sounds that only each instrument makes.</li>
     <li><b>Drum machines</b>: a preset is a whole kit, by style.</li>
     <li><b>Effects</b>: mixing ones by source —vocals, guitars, basses, synths, drums, keys, bus and master— and space, echoes, modulation, distortion, lo-fi and rhythm.</li>
     <li><b>MIDI devices</b>: idiomatic patterns and sequences for each genre, and chords for each style.</li>
     <li><b>Modulators</b>: shapes and rates.</li>
   </ul>
   <p>Instrument and drum machine presets sit at the same loudness, about −20 LUFS in their test: stepping from one to the next, the level does not jump. Mixing effect presets leave the loudness where it was, with their output compensated, so you can compare them with the effect off. <b>Master</b> ones do not: their job is to raise it.</p>
   <div class="gnota">Dynamics effects —compressors, gates, maximizers— are set for a track that peaks around <b>−6 dBFS</b>. With a louder or quieter one, move the threshold. The melodic sequencers —SQStep, AuralStep, TuringStep— are meant with a <b>scale</b> set in the bar: with Chromatic they play consecutive semitones.</div>
   <h3>Loading a preset</h3>
   <ul>
     <li><b>The device header</b> has its preset selector: the name of the loaded one —or <b>No preset</b>— between two arrows. The <b>◀ ▶</b> arrows step to the previous and the next, factory ones first in the order of their categories and then your own; with none loaded, ▶ loads the first. Clicking the name opens the drop-down with everything: the factory ones by category, with the loaded preset’s one open, and below <b>My presets</b>, <b>Save preset…</b> and <b>Reset to defaults</b>. On narrow panels a long name is cut short and reads in full on hover.</li>
     <li><b>Right-click the device’s panel</b>: <b>Factory presets</b> and <b>My presets</b> open the list, by category, with a mark on the one that is loaded. With many presets, the list is an <b>accordion</b>: one header per kind of sound —basses, pads, strings…— showing how many it holds, and opening one closes the one that was open. At first, the one of the loaded preset is open. With only a few, they are all in view, with their categories as titles.</li>
     <li><b>The browser</b>, in the <b>Presets</b> group: one row per device that unfolds; if it has many, inside they go by category, also as an accordion. A preset is dragged like a device —onto a track, its mixer strip or the chain, wherever it is dropped— and the device goes in with the preset on; a double-click puts it on the selected track. The search box finds presets by their name, their category and the device’s name. Hovering over a factory one tells you what it is.</li>
   </ul>
   <p>Loading a preset is <b>one undo step</b>: <kbd>⌘Z</kbd> puts the device back as it was. The device is still the same one, so its <b>automation lanes</b> and <b>MIDI mappings</b> still point at its controls. With the transport running, the change sounds at once. The loaded preset’s name shows in the <b>header’s selector</b>; turning a control does not remove it, because it says where the sound came from. <b>Reset to defaults</b>, in the same menu, leaves the device as freshly inserted.</p>
   <h3>Saving your own</h3>
   <p><b>Save preset…</b>, on the panel’s right-click menu, asks for a <b>name</b> and a <b>category</b>: one of the factory ones or whatever you type. The first time you choose the <b>folder</b> where you will keep all your presets, and DAWning remembers it. Inside it makes a subfolder per device —<b>Raids</b>, <b>Stripe</b>…— and in each one a <b>.dawnpreset</b> file per preset, which can be copied, handed to someone else or kept in git. If there is already one with that name, it asks before replacing it.</p>
   <p>When you open DAWning again, the browser usually asks for permission for the folder again, and only grants it on a click: <b>Reopen</b> shows in <b>My presets</b> and in the browser group. From the same menu you change folder, reread it —if you copied files from outside— and load a loose <b>.dawnpreset</b> that is not in it. Presets are deleted in the folder, like any file. In a browser that cannot choose folders, saving downloads the file.</p>
   <h3>What does not travel in a preset</h3>
   <ul>
     <li>Whatever points to something else in the project: the <b>sidechain</b> of a compressor or a filter, the <b>MIDI track</b> aTuna and Gospelia listen to, the <b>samples</b> of a sampler or of the pads, the instrument loaded in Romplakt and Vamp’s <b>own IRs</b>. On loading, they stay as they were.</li>
     <li>A <b>modulator’s destinations</b> and <b>Randomer</b>’s target are saved by type and control —“the Filtr’s Cutoff”— and on loading they are looked for in the channel: the first device of that type. If there is none, the route is left empty. Factory ones carry no destinations: the modulator keeps the ones it has.</li>
   </ul>
   <div class="gnota">A preset from another version of DAWning opens with this one: it goes through the same as an old project, and controls that did not exist come up at their factory value.</div>` },

  'fx-que-son': { t: 'What an audio effect is', busca: 'effect audio chain insert order bypass latency send return what is',
    h: `<p>An <b>audio effect</b> processes the signal that goes through it. It is inserted in a channel's <b>chain</b> and treats whatever reaches it from the one before, so the <b>order matters</b>: saturation after a filter does not sound like the filter after the saturation.</p>
   <h3>Where there is an audio chain</h3>
   <p>On <b>every</b> channel: audio tracks, MIDI tracks, group tracks, <b>returns</b> and the <b>master</b>. It is the only chain that exists everywhere —the MIDI-effect one is only on MIDI tracks— and that is why <b>modulators</b>, which do not even touch the signal, live here too.</p>
   <p>An effect on a track is an <b>insert</b> and treats everything going through it. An effect on a <b>return</b> is shared by the tracks sending to it, which is how you put one reverb on half the mix. Both places are the same list of devices and the same effects: what changes is who feeds them.</p>
   <h3>Where the signal goes</h3>
   <p>Inside a channel the path is always the same: <b>the input</b> —the flux engine on an audio track, the instrument on a MIDI one— <b>→ the effects, in their order → the enabler</b>, which is what mute and solo switch off, <b>→ the PRE sends → pan → fader → the POST sends → the bus</b>.</p>
   <div class="gnota">On the <b>Devices</b> tab that reads left to right: first the MIDI devices if there are any, then the instrument, then the audio effects.</div>
   <h3>ON/OFF is a bypass, not an unplugging</h3>
   <p>The <b>ON/OFF</b> button on the header <b>bypasses</b> the device without removing it: its settings stay and come back the moment you switch it on. Inside, every effect is <b>always wired in</b>, with a dry path in parallel, and switching it on or off is <b>crossfading two gains</b> over 6 ms. Which is why it does not click and why nothing has to be rewired.</p>
   <div class="gnota">An effect that is off <b>still computes</b> —what it does not do is reach the output—, so switching it off saves no CPU: removing it does. And removing it takes its <b>automation lanes</b> with it.</div>
   <p><b>Reordering</b> does rewire the whole chain, which is why it is a one-off action and not something you do while playing every couple of bars.</p>
   <h3>Latency and compensation</h3>
   <p>The browser processes the whole graph in 128-sample blocks <b>in lockstep</b>, so putting a filter, a compressor and a reverb one after another adds <b>zero</b> samples of delay. Only what <b>decides</b> to delay does, to do its job:</p>
   <ul>
     <li><b>Limitor</b>, by its <i>look-ahead</i>: 5 ms by default, up to 20;</li>
     <li><b>Saturn</b>, by whatever the browser's oversampling takes —in Chrome, 192 samples, about 4 ms—, which DAWning measures at startup;</li>
     <li><b>Mars</b>, 7 samples —0.15 ms— because of its ×6 oversampling;</li>
     <li><b>Gristleler</b> and <b>Desphas</b>, 37 samples —0.8 ms— because of the ×8 oversampling of their saturation;</li>
     <li>the <b>Stripe</b>, whatever it has switched in: 36 samples with a preamp, another 36 with the compressor on FET or OPTO and 37 with the drive up —109 with everything, 2.3 ms—; on CLEAN, with BUS and with the drive at zero, nothing;</li>
     <li><b>Compress</b>, 36 samples —0.75 ms— on FET and OPTICAL, which run at ×4; on CLEAN, nothing;</li>
     <li><b>Filtr</b>, 36 samples —0.75 ms—, because its analog models run at ×4;</li>
     <li><b>RetrAmp</b>, 36 samples —0.75 ms—, the same in its four preamps, which run at ×4;</li>
     <li><b>TapeLab</b>, about 6 ms: the ×4 oversampling of its tape, the loss filter and the centre of the wow line.</li>
   </ul>
   <p>DAWning <b>compensates</b> that latency across the whole mix: it delays whatever is faster until everything arrives together. A track with a Limitor and one without sound aligned; a <b>group</b> waits for the slowest of its members; a <b>return</b> receives every send at once, PRE or POST; the <b>master</b> receives tracks, groups and returns at once; and a <b>sidechain</b> reaches its compressor at the same time as the signal it compresses.</p>
   <div class="gnota">Switching a device off with <b>ON/OFF</b> does not remove its latency: its dry path carries the same delay, so bypassing never shifts the track. What does change it is switching in or out what delays —the Limitor's <i>look-ahead</i>, the Stripe's preamp, compressor and drive, Compress's model—, and then the mix rearranges itself without rebuilding anything: the other tracks' delays <b>glide</b> into place, never straying more than half a percent from their speed —between 30 ms and half a second, depending on how much it changes—. There is no jump; at most a few cents of detuning while it lasts.</div>
   <p>Everything that depends on the clock takes it into account. A control's <b>automation</b> lands when the sound reaches that device, and the fader's when it reaches the fader. The <b>metronome</b>, <b>recording</b>, <b>MIDI output</b> and <b>export</b> use the total latency, which is shown in <b>Audio settings</b>.</p>
   <div class="gnota">Compensating has a price: the whole mix sounds as late as its slowest path. With a 20 ms Limitor on a track, everything is 20 ms later, including what you monitor live while recording. To play with the lowest latency, keep limiters on the master or lower their <i>look-ahead</i> while you record.</div>
   <div class="gnota">One case cannot be aligned: a channel sidechained from something it feeds itself —two tracks triggering each other, or a track triggered by a return— when there is latency in between, because each side would have to arrive before the other. DAWning warns about it when it builds the mix and leaves that sidechain unaligned.</div>
   <h3>Every control automates and modulates</h3>
   <p>Any parameter of any effect has an <b>automation lane</b> and can be the <b>destination</b> of a modulator: the same table, the same keys and the same writer. And they all know how to build themselves on <b>any</b> audio context, which is why <b>exporting</b> gives you exactly the chain you were listening to and not a separate version of it.</p>` },

  'fx-strip': { t: 'Stripe', busca: 'channel strip labstrip eq compressor drive gate punch sidechain preamp',
    h: `<p>A complete console channel in a single device: input with preamp and filters, transient shaping, a four-band EQ, a compressor with three models and a drive stage. It is meant to go first on every track and to solve 80 % of what is needed without chaining five things.</p>
   <h3>The internal order</h3>
   <p><b>Phase and preamp → pass filters → Shape → EQ → Compressor → Drive → Output.</b> The panel follows that order left to right in five sections: <b>INPUT</b> —with the phase and preamp buttons in its title—, <b>SHAPE</b>, <b>EQ</b>, <b>COMPRESSOR</b> and <b>DRIVE · OUTPUT</b>, which carries the channel's input and output meters beside it.</p>
   <h3>The preamp</h3>
   <p>The preamp button, in the INPUT title next to the phase one, chooses the first thing in the channel: <b>CLEAN</b>, a colourless gain, or one of <b>RetrAmp</b>'s four preamps: <b>CLASS A</b>, <b>DISCRETE</b>, <b>VALVE</b> and <b>CONSOLE</b>. Everything else works on what comes out of it —the filters, Shape, the EQ, the compressor and the drive—, and the phase is applied ahead of it, to what comes in.</p>
   <p>With a preamp in, the <b>Input</b> knob reads <b>Gain</b>: it is the preamp's. It raises the level just as in CLEAN —with a tone at −18 dBFS RMS, what the knob says to within two hundredths of a dB up to +18; the VALVE, from +12 on, somewhat less, because it is already compressing— and it also drives the preamp, which gets dirtier the further it goes. Going from CLEAN to a preamp without touching the knob leaves the level where it was, apart from what the preamp compresses when driven: what changes is the colour. The level is brought back with the channel's <b>Output</b>, as on a console.</p>
   <p>What each preamp sounds like, how it saturates and which unit it comes from is told in the <b>RetrAmp</b> article. Here the VALVE runs with its Level at 0 dB and its MODERN voice, so Gain drives both valves at once: with that same tone, <b>0.3 %</b> distortion at +6 dB, mostly second harmonic; <b>1.8 %</b> at +12, second and third level, and <b>10 %</b> at +18, by then odd. The round colour of the first valve alone and the CLASSIC voice are in RetrAmp.</p>
   <div class="gnota">The Stripe only delays what it has switched in: <b>36 samples</b> —0.75 ms at 48 kHz— with a preamp, another 36 with the compressor on <b>FET</b> or <b>OPTO</b>, which run at ×4, and <b>37</b> with the drive up. CLEAN, BUS and the drive at zero delay nothing. Latency compensation evens it out across the mix, also when it changes while playing: the other tracks glide into place. Inside the channel nothing jumps: a new preamp runs <b>30 ms</b> unheard and crossfades with the outgoing one in <b>20 ms</b>, and switching the compressor or the drive on or off also crossfades in 20 ms.</div>
   <div class="gnota">A preamp that is not in costs nothing: CLEAN adds no load, and a preamp costs somewhat less than the drive turned up.</div>
   <h3>The equalizer display</h3>
   <p>It is the same as <b>EQFour</b>'s. Above it sit the EQ buttons: on/off, <b>MODERN</b> or <b>VINTAGE</b>, the spectrum one and the type —<b>SHELF</b> or <b>BELL</b>— of the low and high bands. The four points are <b>dragged</b>: horizontally they move the frequency and vertically the gain, and the knobs follow the drag. <b>Double click</b> on a point flattens it. With the EQ OFF they do not drag.</p>
   <p>Each band has <b>its own colour</b>: its point and its own curve, filled from 0 dB, to see what each one does on its own —with VINTAGE, a bell's curve already comes out narrower as the gain rises—. On top goes the sum of all of them, in the text colour, which is what you hear. In the Atari theme the colours are greys and what tells the bands apart is their number.</p>
   <p>The spectrum analyser behind it looks at what <b>enters</b> the channel —<b>PRE</b>— or what <b>leaves</b> it, after all the processing —<b>POST</b>—, or is switched off with <b>NO SPECTRUM</b>.</p>
   <p>The button in the corner of the display switches the spectrum view between <b>DETAIL</b> and <b>1/12 OCT</b>, as in <b>EQFour</b>, where both are explained.</p>
   <h3>The analyser, and why there are two</h3>
   <p>An FFT spreads its points over <b>equally spaced</b> frequencies, and the EQ display is <b>logarithmic</b>: every octave takes the same width on screen, but the 20-40 Hz one is twenty hertz wide and the 10-20 kHz one is ten thousand. With a single window, the lowest octave would be drawn with <b>two values spread over seventy-two pixels</b>. That is not fixed by drawing better: there is no more data to draw.</p>
   <p>The only way to get more points down low is a longer window, and a longer window responds more slowly. It is a trade that cannot be dodged, so the analyser uses <b>two windows</b> and each region is drawn with the one that suits it:</p>
   <ul>
     <li><b>Below 1 kHz</b> — a 683 ms window, <b>1.46 Hz</b> per point. The 20-40 Hz octave goes from two values to <b>fourteen</b>, and the delay does not matter because bass does not move fast.</li>
     <li><b>Above it</b> — an 85 ms window, <b>11.7 Hz</b> per point. There are points to spare there —above 1.2 kHz there is more than one per pixel— and what matters is that it responds.</li>
   </ul>
   <div class="gnota">Measured with two sines at <b>60 and 66 Hz</b>: with the short window they are <b>one single peak</b> at 58.6 Hz; with the long one they are <b>two</b>, at 60.1 and 65.9.</div>
   <div class="gnota">What is <b>not</b> fixed, and is worth knowing: for the 20-40 Hz octave to have one point per pixel you would need points <b>0.19 Hz</b> apart, that is a five-and-a-half second window. That is no longer an analyser, it is a photograph. What you have is seven times the bass resolution, not infinite resolution.</div>
   <div class="gnota">Pixels left between two measured points are <b>interpolated</b>, not filled by repeating the last one. Repeating draws steps, and a step reads as a change in level that is not there.</div>
   <div class="gnota">There is a <b>DC blocker</b> on the drive’s output, a one-pole at 5 Hz. Asymmetric saturation —the thing that gives the valve-like 2nd harmonic, which is the whole point of the knob— produces real DC, and that DC depends on the signal. It cannot be heard, but it eats the master limiter’s headroom and shows up on any honest meter. The blocker only acts with the drive up; at 20 Hz it costs <b>0.25 dB</b>, and the harmonics are left exactly where they were.</div>
   <h3>Shape</h3>
   <p><b>Punch</b> and <b>Sustain</b> are a transient shaper: the first accentuates or softens the attack, the second the tail. They are bipolar, so they also serve to <i>take</i> punch away or to dry out a snare that rings too long. The <b>gate</b> cuts below the threshold.</p>
   <h3>The three compressors</h3>
   <p>The model button, in the section's title, chooses between <b>FET</b>, <b>OPTO</b> and <b>BUS</b>, and each one shows <b>only its own controls</b>: switching it redraws the panel with the chosen model's, each always in the same place. What belongs to all three does not move: the on/off, <b>Parallel</b> —at the bottom of the first column—, the sidechain with its <b>Trigger</b>, the curve and the <b>GR</b> meter.</p>
   <ul>
     <li><b>FET</b> — Compress's FET, in the manner of the 1176: a feedback compressor with a fixed threshold. <b>Input</b> drives the signal into it —turning it up compresses harder and dirtier— and <b>Output</b> restores the level: it is this model's makeup. In the second column, <b>Attack</b> (20 µs to 0.8 ms) and <b>Release</b> (50 ms to 1.1 s), and above, where BUS has the detector, <b>RATIO</b>: 4:1, 8:1, 12:1, 20:1 and <b>ALL</b>. With the factory settings, a mix at −18 dBFS RMS is compressed by about 3.5 dB on average.</li>
     <li><b>OPTO</b> — Compress's OPTICAL, in the manner of the LA-2A: it has no threshold, ratio, attack or release, because the optical cell sets them. <b>Peak Reduction</b> says how hard the cell is driven and <b>Gain</b> restores the level —this model's makeup—; above, <b>COMPRESS</b> or <b>LIMIT</b>. It attacks in about 10 ms and lets go in two stages: half of the reduction is gone in about 70 ms and the rest takes one to several seconds. With the factory Peak Reduction, 45, the same mix gets about 3.5 dB on average.</li>
     <li><b>BUS</b> — the glue for the master and for groups, with the usual controls: <b>Threshold</b>, <b>Ratio</b> and <b>Parallel</b> in the first column, <b>Attack</b>, <b>Release</b> and <b>Makeup</b> in the second, and the <b>Detector</b>, <b>PEAK</b> or <b>RMS</b>, above. It does what the knobs say, with a 6 dB knee.</li>
   </ul>
   <p>FET and OPTO <b>are Compress's models</b>, the same code. What each control does, the knee of each ratio, the release memory and the distortion they add are told in the <b>Compress</b> article; what changes here is what the channel puts around them: the parallel mix, the sidechain and the meter. Both are feedback compressors —the detector hears the cell's output—, and <b>Trigger</b> is their detector's high pass.</p>
   <p><b>Parallel</b> mixes the uncompressed signal with the compressed one, which is New York compression without setting up a send. Each model's makeup —<b>Makeup</b>, <b>Output</b> or <b>Gain</b>— raises both paths.</p>
   <p>Next to the knobs, the <b>transfer curve</b> draws input against output from −60 to 0 dBFS, with the makeup and the parallel mix applied. On BUS it comes from the law of its knobs, with a dashed line at the threshold. On FET and OPTO it is not a formula: it is the model itself <b>playing</b> —a 1 kHz tone rising in 2 dB steps, measuring what comes out—, so it shows the real knee and saturation, and the dashed line marks where the reduction reaches 1 dB. It is recomputed when a control moves. The <b>GR</b> meter says how much is really being reduced, parallel mix already included.</p>
   <div class="gnota">Switching models while playing does not click: the incoming one starts with no reduction and the two crossfade in <b>20 ms</b>. A model's settings are kept while another one plays.</div>
   <h3>Sidechain</h3>
   <p>The drop-down in the COMPRESSOR section chooses <b>which track triggers</b> this channel's compressor. With <b>INTERNAL TRIGGER</b> it is triggered by its own signal, which is the usual thing; with a track chosen, what decides how much is reduced is <i>that</i> signal while what gets compressed is still the one here. Since the Stripe goes first on every channel, this is where the bass is really ducked against the kick without chaining another device.</p>
   <p>The trigger is taken <b>before the fader</b> of the source track: raising or lowering its volume does not change the ducking. Muting it does switch it off — with no source there is no trigger.</p>
   <p>The <b>Trigger</b> control is a high pass on the detection signal, not on what you hear, and it serves in both cases. With an external source it narrows which part of the kick triggers. <b>With no source</b> it is the classic sidechain filter: raising it to 200–300 Hz stops the material's own low end from pumping the whole channel. At the minimum it is off and the detector is the usual one.</p>
   <div class="gnota">The trigger signal is summed to mono, filtered and only then rectified, in that order: filtering the absolute value would not be a trigger filter but removing the DC from the envelope, which is a different thing.</div>`,
    notas: {
      pre: 'The first thing in the channel: CLEAN, a colourless gain, or one of RetrAmp\'s four preamps —CLASS A, DISCRETE, VALVE and CONSOLE—. With a preamp, the Input knob is its Gain. Switching it while playing does not click: they crossfade in 20 ms.',
      gain: 'Input gain, before everything else. This is where you set the level the rest of the chain is hit with. With a preamp it reads Gain: it raises the level just the same and also drives the preamp.',
      phase: 'Inverts the polarity of what comes in, ahead of the preamp. For two mics on the same instrument cancelling each other out.',
      hp: 'High-pass filter. Removes rumble and handling noise before it reaches the compressor.',
      lp: 'Low-pass filter. Trims the air when there is too much hiss.',
      gate: 'Noise gate: below this level the signal closes. At the minimum it is off.',
      punch: 'Shapes the attack. Positive accentuates it, negative softens it.',
      sustain: 'Shapes the tail. Positive lengthens the body, negative dries out the room.',
      eqOn: 'Enables or bypasses the whole EQ section.',
      eqChar: 'MODERN leaves the Q where the knob says; VINTAGE narrows it as the gain rises, like classic console equalizers. It only affects the bells: the shelves are the same in both.',
      lowG: 'Low gain.',
      lowF: 'Frequency of the low band.',
      lowBell: 'SHELF lifts everything below it; BELL acts only around the frequency.',
      lmG: 'Low-mid gain. This is the mud band, between 200 and 500 Hz.',
      lmF: 'Low-mid frequency.',
      lmQ: 'Width of the low-mid bell. High Q = surgical cut.',
      hmG: 'High-mid gain, where presence lives and so does harshness.',
      hmF: 'High-mid frequency.',
      hmQ: 'Width of the high-mid bell.',
      hiG: 'High gain.',
      hiF: 'Frequency of the high band.',
      hiBell: 'SHELF opens all the air above; BELL focuses one zone.',
      compOn: 'Enables or bypasses the compressor.',
      model: 'FET, in the manner of the 1176, and OPTO, in the manner of the LA-2A, are Compress\'s models; BUS is the channel compressor for gluing a mix. Each one shows only its own controls.',
      thr: 'BUS only. Threshold: above this level it starts compressing.',
      ratio: 'BUS only. How much of what goes past the threshold is reduced. 4:1 is general purpose; above 10:1 it is limiting.',
      atk: 'BUS only. How long it takes to react. Slow attacks let the hit through and keep the punch.',
      rel: 'BUS only. How long it takes to let go. Too fast pumps; too slow flattens.',
      par: 'Mixes uncompressed signal with the compressed one: parallel compression without setting up a send. It works on all three models, and each one\'s makeup —Makeup, Output or Gain— raises both paths.',
      makeup: 'BUS only. Recovers the level lost to compression. On FET the Output does it and on OPTO the Gain.',
      det: 'BUS only. PEAK responds to transients; RMS measures energy over a 10 ms window and is closer to how loudness is perceived: it is the bus mode.',
      scHp: 'High pass on the signal that triggers the compressor, not on what you hear, on all three models. With an external source it narrows which part of it triggers; with no source it is the classic sidechain filter, the one that stops the low end from pumping the whole channel. On BUS, at the minimum it is off.',
      fIn: 'FET only. Drives the signal into a fixed threshold: at 0 dB and ratio 4:1 it sits at −15 dBFS peak. Turning it up compresses harder and dirtier, and it drives the external key too.',
      fOut: 'FET only. Restores the level: it is this model\'s makeup, for the dry path of the parallel mix too. It sits before the output stage, so set very high it saturates as well.',
      fAtk: 'FET only. The time to two thirds of the reduction at ratio 4:1, from 20 µs to 0.8 ms. Higher ratios are faster.',
      fRel: 'FET only. The recovery after an isolated hit, from 50 ms to 1.1 s. After a sustained passage it takes about twice as long, which keeps it from pumping.',
      fRat: 'FET only. 4:1, 8:1, 12:1, 20:1 or ALL, the four buttons pressed. Each ratio raises the threshold —6 dB from 4:1 to 20:1— and hardens the knee; ALL raises it another 4.5 dB, flattens the curve and makes the distortion soar.',
      oRed: 'OPTO only. How hard the cell is driven: it moves threshold and amount together. At 45 a mix at −18 dBFS RMS gets about 3.5 dB on average; at 0 it does not compress.',
      oGan: 'OPTO only. The output level, to make up what the reduction takes: it is this model\'s makeup, for the dry path of the parallel mix too. It does not change how it compresses.',
      oLim: 'OPTO only. On COMPRESS the ratio is around 3:1. LIMIT feeds a little of the input into the sidechain: with light reduction it sounds the same, with heavy reduction the output stays almost flat, 16:1 at 20 dB of reduction.',      drive: 'Amount of output saturation. It adds harmonics and density. The stage works at eight times the sample rate, so the harmonics it generates do not fold back into the audible band.',
      dchar: 'The drive’s character: from soft and even to harder and odd.',
      out: 'Output gain of the whole channel.',
      spec: 'What the display\'s spectrum analyser looks at: NO SPECTRUM switches it off, POST looks at what leaves the channel and PRE at what enters it. Turning it on creates its two analysis windows; off it costs nothing.'
    } },

  'fx-dublay': { t: 'Dublay', busca: 'tape echo space echo roland re-201 heads spring reverb wow flutter saturation dub self oscillation',
   h:`<p>A <b>tape echo</b> built the way the <b>Roland RE-201 Space Echo</b> (1974) was: <b>one</b> tape and <b>three</b> fixed taps. Everything that separates it from a delay comes out of that.</p>
   <p>The panel has three sections. <b>TAPE</b> carries the time, <b>INTENSITY</b> and <b>WOW</b>, with the <b>HEADS</b> and sync buttons underneath: on <b>FREE</b> the time is the <b>TIME</b> knob, in milliseconds, and on <b>TO TEMPO</b> that knob gives way to a <b>DIVISION</b> drop-down, from one bar to 1/32 with the 1/8 and 1/16 triplets. The second, <b>COLOR</b>, holds the loop's two tone controls, <b>LOWS</b> and <b>HIGHS</b>, with <b>TAPE</b> —how hard the tape saturates— and <b>SPRING</b>. The third, <b>OUTPUT</b>, carries <b>MIX</b> and <b>LEVEL</b>.</p>
   <h3>Three heads, one time control</h3>
   <p>On the machine the heads are <b>bolted where they are</b> and what moves is the <b>motor speed</b>: that is why the time control moves all three taps at once and <b>keeps the shape</b>. Same here. Dublay's proportions are <b>1 : 1.86 : 2.76</b>, and what matters is not the figures but that they are <b>not whole multiples</b>: 1, 2 and 3 would give a triplet, and what you want is a pattern that sounds played.</p>
   <p><b>HEADS</b> picks which ones sound: the seven combinations that exist with three taps. Measured with a click and the time at 200 ms, the taps land at <b>200</b>, <b>372</b> and <b>552</b> ms, which is the proportion exactly.</p>
   <div class="gnota">Three independent time controls would be <b>a different device</b>, and a worse one: change tempo and you would have to line all three up again, losing the shape on the way. One control and three proportions is what makes this playable.</div>
   <h3>Time moves like a motor, not like a number</h3>
   <p>Turning up a digital delay's time control <b>cuts</b> the tail and starts another. Here the read point <b>slides</b> towards the new place and whatever is sounding <b>goes out of tune on the way</b>, which is what a capstan does as it speeds up. It is half the sound of the thing, and it is why a tape echo's time control gets played rather than set.</p>
   <h3>The feedback goes through tape, not through a wire</h3>
   <p>Inside the loop, in this order: tape <b>saturation</b>, the two <b>tone</b> controls, the high pass and low pass that give it its band —tape reaches neither the bottom nor the top— and the <b>wow and flutter</b>. That is why the tail does not fade: it <b>falls apart</b>. Round by round it dirties up and loses top until it turns into mud, and that is the whole reason this box is still in use fifty years on.</p>
   <p><b>INTENSITY</b> reaches <b>self-oscillation</b>: fully up, the loop multiplies by more than one and the tape feeds itself. Measured at 100 %: three and a half seconds after the click the energy <b>has not dropped</b> (−28.7 dB at the start, −27.2 at the end); at half intensity, by then there is <b>−132 dB</b> left, which is nothing. A sensible ceiling at 0.95 would have been a delay with a tape drawn on it.</p>
   <div class="gnota"><b>WOW</b> is two modulations at once: a slow big one —0.62 Hz, the wow— and a fast small one —7.3 Hz, the flutter. They run as a <b>fraction of the delay</b> and not in milliseconds: in milliseconds the same setting would give a huge vibrato on short times and nothing on long ones.</div>
   <div class="gnota">The delay is read with <b>linear interpolation</b>, and here that is the right choice. In <b>Resonix</b> it was rejected precisely because it is a treble filter that shifts with the fractional part; on a moving tape that <b>is what actually happens</b> —gap loss— and besides, an allpass in a modulated line throws off transients as it moves.</div>
   <h3>The SPRING is not a room</h3>
   <p>The RE-201's reverb is a <b>spring</b>, and a spring is a <b>dispersive</b> line —the top arrives before the bottom— with a very narrow band. Here it is four chained allpasses of <b>mutually prime</b> lengths inside a short loop, with a high pass and a low pass. That is where the boing comes from, and that metallic colour that sounds like no convolution reverb.</p>
   <p>The spring hangs off <b>the input and the echoes at once</b>. Off the input, as on the machine, so it can be used <b>without opening a single head</b>; and off the echoes, which is what fills the gap from one repeat to the next and keeps the tail from sounding like loose dots.</p>
   <div class="gnota">What has <b>not</b> been copied, deliberately: the selector on the machine has <b>twelve positions</b> mixing heads and spring in fixed combinations. Here the heads go on one side and the spring on the other, with its own control. It is the same thing and it also allows combinations the original does not have — spring full up over all three heads, say.</div>
   <div class="gnota">On <b>TO TEMPO</b>, the first tap lands on the chosen division and the other two wherever the proportion puts them. Measured: 1/4 at 120 BPM, first tap at <b>500 ms</b> exactly.</div>`,
    notas: {
     modo: 'Which heads sound. The seven combinations that exist with three taps; the numbers are the taps, shortest to longest.',
     sync: 'TO TEMPO ties the first tap to a bar division; FREE leaves it in milliseconds.',
     div: 'Bar division of the first tap when it is synced.',
     ms: 'Time of the first tap. The other two follow it at 1.86 and 2.76.',
     fb: 'How much goes back to the tape. Fully up it self-oscillates, which is half the fun of the box.',
     wow: 'Wow and flutter: the motor being unsteady. It runs as a fraction of the delay, so one setting works on short and long times alike.',
     grave: 'Low end inside the loop. It applies on every round trip, so a little goes a long way.',
     agudo: 'Top end inside the loop. Take it down and the tail dies into mud; take it up and it turns shrill.',
     sat: 'How hard the signal is pushed into the tape. It squashes the peaks and leaves quiet signals as they are, so it does not change what INTENSITY means: with saturation fully up the tape runs away at the same point as without it.',
     rev: 'How much spring. Not a room: a narrow-band dispersive line, with its boing. It hangs off the input as well as the echoes, so it sounds even with no head open.',
     mix: 'How much of the processed signal comes out. At zero the signal passes untouched, bit for bit.',
     out: 'Level of the processed signal, before it is mixed with the dry.'
   } },

  'fx-brigadier': { t: 'Brigadier', busca: 'brigadier analog delay echo bucket brigade bbd moog moogerfooger mf-104z mf-104 mf-104m big briar compander feedback self oscillation external loop ring filter lfo chorus vibrato slapback dub split stereo depth width',
    h: `<p>A <b>bucket-brigade analog delay</b> built the way the <b>Moog MF-104Z</b> is: the signal goes through a chain of <b>4096 capacitors</b> —the buckets, the <i>bucket brigade</i>— that pass it from one to the next at the pace of a clock, between two lowpass filters and a compander. It is not a delay line with a filter after it: it is that circuit, piece by piece, and what separates a bucket echo from a digital one comes out of it.</p>
   <p>The panel has four sections. <b>DELAY</b> carries the three controls you play —<b>Time</b>, <b>Feedback</b> and <b>Mix</b>— with the range button —<b>SHORT</b>, <b>LONG</b> or <b>SPLIT</b>— and the <b>FREE</b>/<b>TO TEMPO</b> one; on SPLIT, the <b>Depth</b> too. <b>LOOP</b> picks the way the feedback comes back. <b>LFO</b> moves the time. And <b>LEVELS</b> carries the <b>Drive</b>, the <b>Output</b> and a display with the two lights of the original, the time and the clock.</p>
   <h3>The time moves the clock</h3>
   <p>The delay is 4096 clock ticks: the <b>Time</b> control does not move a read point, it changes the <b>clock speed</b>. That is why, turning it with echoes sounding, what is inside the buckets <b>stretches or shrinks and changes pitch</b> for a moment —from 300 to 150 ms, an octave up while it empties—, and why the long echo is <b>dark</b>: at 500 ms the clock runs at 8.2 kHz and the buckets cannot carry anything above half of it. The input and output filters follow the clock, with a ceiling of 6 kHz on SHORT and 3.5 kHz on LONG.</p>
   <p><b>SHORT</b> goes from 50 to 500 ms. <b>LONG</b> is the same control times two, from 100 to 1000 ms, with the clock at half speed. The control is <b>linear</b> in time, like the original’s, and the display says the real time and how fast the clock runs. Measured with tones at −18 dBFS, what the echo keeps: at 50 ms, −1.3 dB at 4 kHz; at 300 ms, −0.6 dB at 2 kHz and −4.3 at 4 kHz; at 1000 ms, −1.8 dB at 1 kHz and −21 at 2 kHz. And the echo lands on time: at 50, 300, 500 and 1000 ms within 0.05 ms, measured by correlation with noise.</p>
   <p>With <b>TO TEMPO</b> the Time control gives way to a drop-down of note values, from a half note to a thirty-second with dotted and triplet values. If the value does not fit in the range it is taken <b>at half or double</b>, which still lands on the grid: a half note at 120 BPM is 1000 ms, which on SHORT sounds at 500. The display says which one it ended up as.</p>
   <h3>SPLIT: short on one side, long on the other</h3>
   <p>On <b>SPLIT</b> <b>two bucket lines sound at once</b>, each one whole —its buckets, its filters, its compander and its loop—, like two units with the same time, one on each range. The <b>SHORT</b> one, with the time of the control, comes out on the <b>left</b>; the <b>LONG</b> one, at <b>twice</b> that, on the <b>right</b>: with the control at 250 ms, an echo at 250 on one side and another at 500 on the other. TO TEMPO works the same way: the note value settles in SHORT and its double goes to the other side —an eighth and a quarter, a quarter and a half note—. The Time control shows both figures, and the display both times and both clocks.</p>
   <p>Both repeat with the same <b>Feedback</b>, so the right one does it half as many times per second and, with the clock at half speed and the LONG ceiling, it is <b>darker</b>: with the control at 300 ms, what the echo keeps at 2 kHz is −0.6 dB on the left and −3.7 on the right, and at 4 kHz, −4.3 and −33. The LFO moves both —the long one, twice the milliseconds, as on LONG—, and the loop carries a single ring modulator and a single ladder for both, each with its own state. On entering SPLIT, the long line starts empty.</p>
   <p><b>Depth</b>, which only appears on SPLIT, opens the two lines out from the centre. At <b>0</b> both sound in the centre, each at the level of the echo on the other ranges; at <b>100 %</b>, the short one fully left and the long one fully right, with nothing of either on the other side. The spread is at <b>constant power</b>: a line sounds as loud wherever it is, and alone on its side it rises 3 dB. At 50 %, each line is at +2.3 dB on its side and −5.3 on the other.</p>
   <p>Eight of the <b>factory presets</b> are on SPLIT: <b>Eighth and quarter</b> and <b>Two-sided dub</b> in Echoes, <b>Wide slapback</b> for vocals, <b>Dotted on both sides</b> for guitars, <b>Wide sixteenths</b> for drums, <b>Quarter and half</b> —at half Depth— for synths, <b>Open chorus</b> and <b>Crossed tremolo</b>, with the RING in the loop. With two lines the wet signal weighs more, so they carry the Output between 0 and −4.5 dB to sound level with what comes in.</p>
   <h3>Feedback, from 0 to 10</h3>
   <p><b>Feedback</b> and <b>Mix</b> go from 0 to 10, as on the original’s panel. At <b>8</b> the echoes <b>sustain</b>; above 8 they grow until the buckets saturate and stay there, getting dirtier. Measured with a 440 Hz burst and the time at 300 ms, how much each repeat drops: at 4, 6 dB; at 6, 2.5 dB; at 8, a tenth. At 10 the echoes rise to just under 0 dBFS peak and stay there.</p>
   <p>The noise of the buckets comes back too: with feedback at 10 and <b>nothing at the input</b>, in about twenty seconds it grows into a hum you can play. It is the basis of the original manual’s “AIRSHOW” setting, which also feeds it the clicks of a square-wave LFO through the input. Below 8 the noise stays under −100 dBFS.</p>
   <p>Each pass goes through the filters and the buckets again, so the tail does not repeat: it <b>darkens</b> pass after pass.</p>
   <h3>The mix</h3>
   <p>From <b>0 to 5</b> the echo comes up and the direct signal stays full; from <b>5 to 10</b> the echo stays full and the direct signal goes down. At 5 both are at full level, and at 10 only the echo sounds. At 0 the signal passes untouched.</p>
   <h3>The compander, the noise and the Drive</h3>
   <p>Before the buckets the signal is <b>compressed</b> 2:1 and after them it is <b>expanded</b> 1:2, as the original does with an NE570: that keeps the noise of the buckets below what is playing, but it <b>breathes</b> with it. Both detectors look at the compressed signal, one on each side of the buckets, which is why one undoes what the other does, also on an attack.</p>
   <p>The buckets saturate when the charge does not fit in a capacitor, and that happens at the clock, tick by tick: what it generates folds as on the original, and no oversampling is needed. The <b>Drive</b> decides how hard they are pushed; at low level the echo comes out the same with any Drive, and the direct signal does not change: the control is about character, not volume. Measured at 1 kHz with Drive at 0 dB: at −12 dBFS, 0.6 % distortion; at −6, 1.2 %; at 0 dBFS, 4 %.</p>
   <p>The <b>INPUT</b> light shows the peak after the Drive, with the original’s colours: <b>pale green</b> from −40 dBFS, <b>green</b> from −24, <b>yellow-green</b> from −12, <b>yellow-red</b> from −6 and <b>red</b> from −1. In the yellows the colour is barely heard; in red it is. The original’s manual sums it up in one rule: yellow most of the time and red only on the peaks.</p>
   <h3>The loop</h3>
   <p>With <b>INTERNAL</b> what comes back is the output of the buckets, as with INT. LOOP. With <b>RING</b> or <b>FILTER</b> it comes back after going through a processor, as when a pedal goes into the original’s EXT. LOOP, and each repeat changes timbre or pitch:</p>
   <ul>
     <li><b>RING</b> — a ring modulator in the manner of the MF-102, with its <b>Frequency</b>, from 0.6 Hz to 4 kHz, and its <b>Amount</b>. On every pass the spectrum shifts again: the echoes drift away from the note. Below about 10 Hz it is a tremolo that changes from one repeat to the next.</li>
     <li><b>FILTER</b> — a four-pole lowpass Moog ladder, Filtr’s, with its <b>Cutoff</b> and <b>Resonance</b>: every pass loses what is above the cutoff. With resonance the ladder loses lows, as the real one does, and from about 9 it whistles on its own.</li>
   </ul>
   <p><b>Loop gain</b> sets what comes back from the processor, as LOOP GAIN does, and the <b>LOOP</b> light shows it with the same colours as INPUT: set it so it stays in the yellows. With INTERNAL it does nothing and is not shown, and the light goes off. Feedback at 8 is still a gain of 1.</p>
   <h3>The LFO</h3>
   <p>The <b>MF-104M</b>’s: six shapes —<b>SINE</b>, <b>TRIANGLE</b>, <b>SAW ↑</b>, <b>SAW ↓</b>, <b>SQUARE</b> and <b>RANDOM</b>, a new value on every cycle—, from 0.05 to 50 Hz or <b>SYNC</b> to a division of the bar. It adds <b>milliseconds</b> to the time, as a control voltage would: <b>Amount</b> at 10 % is ±2.5 ms on SHORT —a chorus, with a short time— and at 100 %, ±250 ms; on LONG, double, and on SPLIT, the long line too. Measured with a 500 Hz tone and the LFO on sine at 1 Hz and 10 %: the echo goes up and down ±1.3 %, about 23 cents. With square and random the clock jumps, and the pitch with it.</p>
   <h3>Settings from the original’s manual</h3>
   <ul>
     <li><b>Slapback</b>: Time at minimum, Feedback at 0, Mix at 5.</li>
     <li><b>Dub</b>: Time between 250 and 300 ms, Feedback between 7 and 9, Mix at 5; play the Feedback.</li>
     <li><b>Rhythmic echoes</b>: LONG, TO TEMPO on a quarter note, Feedback at 6.</li>
     <li><b>Echoes with chorus</b>: 150 ms, Feedback at 7, the LFO on slow RANDOM or on SINE at 0.5 Hz with a low Amount.</li>
     <li><b>Neptune’s Canyon</b>: RING at 240 Hz, Time between 200 and 300 ms, Mix at 10, Feedback between 6 and 8 depending on the Loop gain.</li>
   </ul>
   <p>Four of them are among the <b>factory presets</b>: <b>Manual dub</b>, <b>Long quarter notes</b>, <b>Chorused echoes</b> and <b>Neptune's canyon</b>. And AIRSHOW, as <b>Airshow</b>: Feedback at 10 and a square wave that makes the time jump, which here does not come in through the input.</p>
   <div class="gnota">It is <b>mono inside</b>, like the original: the buckets get the sum of both channels and, on SHORT and LONG, the echo comes out the same on both; on SPLIT, each line on its side, according to the Depth. The direct signal stays stereo. It does not delay the direct signal, so there is no latency to compensate. It costs about <b>1 %</b> of a core, and twice that with very short times and the FILTER in the loop; on SPLIT, from one and a half times to nearly twice as much. With nothing reaching it, and Feedback up to 8, it stops after two seconds.</div>`,
    notas: brgNotas(true) },
  'fx-cloudverb': { t: 'CloudVerb', busca: 'cloudverb clouds beads mutable instruments mi gillet reverb dattorro griesinger tank freeze pre-delay granular 12 bit 16 bit',
    h: `<p>The reverbs of two <b>Mutable Instruments</b> modules, <b>Clouds</b> and <b>Beads</b>, in one effect: the <b>MODEL</b> switch picks which one sounds. It is the modules' code, ported: with the same settings it gives, sample for sample, the same as the original.</p>
   <p>The panel has four sections. <b>TANK</b> holds the <b>MODEL</b> and the three reverb controls —<b>Time</b>, <b>Damping</b> and <b>Diffusion</b>—. <b>PRE-DELAY</b>, the silence before it, <b>FREE</b> or <b>TO TEMPO</b>. <b>MODULATION</b>, the <b>Depth</b> and <b>Frequency</b> of the LFOs that sway the tail. And <b>OUTPUT</b>, the <b>Mix</b>, <b>Width</b>, <b>Output</b> and the <b>FREEZE</b> button.</p>
   <h3>One topology, two reverbs</h3>
   <p>Both are the Griesinger topology Jon Dattorro published: the input, in <b>mono</b> —the sum of both channels—, goes through four allpasses that diffuse it and into a loop of <b>two branches</b> feeding each other; each branch carries a delay, a lowpass, two allpasses and another delay, and each gives one side of the output, which is why a mono input comes out in stereo. An LFO «smears» the first allpass and sways the long delays, which takes away the metallic ring of a still tail. What makes them sound different is in the details:</p>
   <ul>
     <li><b>CLOUDS</b> runs at <b>32 kHz</b>, like the module, so its tail goes no higher than about 15 kHz: it is the darker one. It stores what goes round in <b>12-bit</b> integers with headroom up to ±8, that is with a grain of 1/4096 and almost never clipping. Its lines are the short ones —a smaller room— and only the left branch sways, and a lot.</li>
     <li><b>BEADS</b> runs at <b>48 kHz</b> with <b>16 bits</b>: fine grain and a ceiling at ±1. Because of that ceiling it has the module's limiter in front, which here only lowers what goes into the reverb: the dry signal is left alone. Its lines are a third longer —a larger room— and both branches sway, less than in Clouds.</li>
   </ul>
   <p>With the project at another rate, each model keeps running at its own, with one conversion in and one out. Measured, the tail lasts the same and sounds just as loud at 44.1, 48 or 96 kHz. The reverberated signal arrives about 2 ms later (1.5 in BEADS), and that is taken off the Pre-delay; BEADS with the project at 48 kHz converts nothing. <b>The dry signal is never delayed</b>: CloudVerb has no latency to compensate.</p>
   <h3>The controls</h3>
   <p><b>Time</b> is the loop feedback, from 0 to 99 %: more means a longer tail. It is not in seconds because the same value lasts differently in the two models —their lines are not the same length— and that is part of the choice. Measured with Damping at 10 %, with Time at 30, 60 and 90 % the CLOUDS tail lasts 0.9, 1.1 and 1.5 s, and the BEADS one 1.2, 1.8 and 3.7 s. <b>Damping</b> is what the loop lowpass takes away on every pass: at 0 the tail stays bright and, raising it, it darkens as it falls. <b>Diffusion</b> is the allpass coefficient: low lets the first echoes be heard on their own and high blends them into a cloud.</p>
   <p>The <b>Mix</b> follows each module's law. In CLOUDS it is a straight crossfade from dry to wet. In BEADS what goes into the reverb rises fast at the start of the travel, the dry falls slowly at first and fast at the end, and what goes in drops a little with Time so that a long tail does not sound louder. With Mix at 0 the input comes out untouched; at 100 %, only the reverb.</p>
   <p>The factory values are each module's with its reverb control at half travel. Switching MODEL from the panel moves the controls that are still as they came to the other model's, and those already touched stay where they are. Double-click restores the CLOUDS ones.</p>
   <p><b>Width</b> goes from mono, at 0, to the two loop branches each on its own side, at 100 % —the default—, and on up to 200 %, with twice the difference between the two sides. Only that difference changes: the sum of the two sides, which is what you hear in mono, does not move at any Width. Above 100 % the tail sounds more open and also louder in stereo —about 4 dB at 200 %—, and the two sides start working against each other (the correlation of the wet signal turns negative): for opening up a return or a pad, not for a vocal that has to hold the centre. <b>Output</b> is the gain of everything, dry and wet together.</p>
   <h3>Pre-delay and modulation</h3>
   <p>The <b>Pre-delay</b> goes up to 250 ms. <b>TO TEMPO</b> swaps the control for a drop-down of note values, from an eighth to a sixty-fourth with triplets and one dotted value; a value that does not fit in 250 ms is halved, and halved again if needed.</p>
   <p><b>Depth</b> is how much the two LFOs sway the loop, as a percentage of what they do in the module: at 100 %, as there; at 0, a still tail that lets the tank's resonances through; above, a tail that goes further out of tune, because the loop's long delays swing further (the smearing at the input, on the other hand, does not go beyond what fits in its line: in BEADS, little more than 100 %). <b>Frequency</b> is that of the first LFO, from 0.05 to 5 Hz —0.5 in both modules—; the second always runs at 60 %. It can be moved while playing: the wave does not jump.</p>
   <h3>Freeze and switching models</h3>
   <p><b>FREEZE</b> closes the reverb input and makes the loop <b>lossless</b>: feedback at 1 and the lowpass open. What was inside keeps sounding, and what arrives meanwhile does not get in; the dry signal still passes. So that the tail does not eat itself, while frozen what goes round is rounded instead of truncated as the module does: measured, after ten seconds it is about 2.5 dB below where it was in CLOUDS and 4 in BEADS. What little is lost is treble: every swaying read interpolates between two samples, and in BEADS both branches sway, so the frozen tail darkens slowly. With Depth at 0 nothing sways and nothing is lost.</p>
   <p><b>Switching models does not cut</b>: the incoming one starts empty, the outgoing one stops receiving and its tail dies away on its own, sounding along with the new one. Once silent, it is emptied and stops computing.</p>
   <div class="gnota">Its natural place, like any reverb's, is a <b>return channel</b>, with Mix at 100 % and the tracks sending to it. On a channel, the factory Mix is the module's at half travel: 26 % in CLOUDS and 22.5 % in BEADS.</div>
   <div class="gnota">It costs about <b>3 %</b> of a core with BEADS and the project at 48 kHz, and between <b>4 and 5 %</b> when there is conversion; while both sound after a model switch, the sum. With nothing reaching it and the tail gone, it stops.</div>
   <p>It comes with <b>eighteen factory presets</b>: four 100 % wet returns in Space —one per model, one with Width at 180 % and one with the pre-delay in eighth notes—; inserts for vocals, guitars, synths, keys, drums, bass and bus, with the Mix kept low; a tail that drifts out of tune in Modulation, a worn-out tape in Lo-fi and, in Creative, a tank with no Diffusion and <b>About to freeze</b>, the longest BEADS tail with Width at 200 %, for pressing FREEZE on top. They all come out at the level of the input, and none of them comes frozen.</p>
   <div class="gnota"><b>Where it comes from.</b> The two reverbs, their engine and the Beads limiter are the modules' code, by Émilie Gillet, under the MIT licence; the conversion to each one's rate, the Pre-delay, modulation as a control, FREEZE, Width and the separate controls are DAWning's. In the module, the reverb is moved by a single control that carries mix, time and tone at once.</div>`,
    notas: cvNotas(true) },

  'fx-modalic': { t: 'Modalic', busca: 'modalic elements mutable instruments mi gillet resonator modal string strings karplus chord sympathetic resonant filter tuned body bell plate marimba reverb space freeze midi note',
    h: `<p>The <b>Elements resonator</b>, from <b>Mutable Instruments</b>, as an effect: what comes in sets a <b>tuned body</b> ringing —52 modes, a string or five strings in a chord— instead of the module’s exciters, as its external inputs do. A drum kit through Modalic plays a marimba; a voice, a bell; a guitar, sympathetic strings. It is the same code as <b>Elemental</b>, with its reverb after it.</p>
   <p>Unlike <b>Resonix</b>, which is a bank of combs —feedback delays, one per note—, Modalic is a physical model: the modes of a bar or a plate do not fall on the harmonic series, and they sound like an object.</p>
   <h3>Resonator</h3>
   <p>Elemental’s three models, with their four controls (see “Elemental”): <b>MODAL</b>, where <b>Geometry</b> goes from string to bar, plate and bell; <b>STRING</b>, where it is the <b>Spread</b>; and <b>STRINGS</b>, where it picks the <b>Chord</b> of the five. <b>Brightness</b>, <b>Decay time</b> and <b>Position</b> do the same as there. OMINOUS is not here: it has no resonator.</p>
   <h3>Note</h3>
   <p>The resonator is always tuned to a note, and <b>Mode</b> says where it comes from:</p>
   <ul>
     <li><b>CONTROL</b> — the one on the <b>Note</b> control, from C0 to C8; C3 at the factory.</li>
     <li><b>MIDI</b> — the one from a <b>MIDI track</b>, picked in the drop-down: the last one sounding rules, and when it is released the resonator stays on it, without going quiet. Before the first one, the control’s note sounds. The track needs no instrument, and the notes arrive after its MIDI devices, as in aTuna: an ARPeg on that track keeps moving the resonator.</li>
   </ul>
   <p><b>Fine</b> tunes both, in cents.</p>
   <h3>Input</h3>
   <p>What comes in is summed to <b>mono</b>, as on the module, and goes out in stereo. The switch says where it goes in:</p>
   <ul>
     <li><b>STRIKE</b> — like Elements’ STRIKE input: straight to the resonator. What arrives hits it as it is, and attacks are heard as hits.</li>
     <li><b>BLOW</b> — like the BLOW input: it first goes through the blow diffuser, which smears it. Attacks soften and what comes out sounds like air inside the body.</li>
   </ul>
   <p><b>Gain</b> raises or lowers what comes in, from −24 to +24 dB, before the resonator. The resonator has the module’s soft limiter at its output: with a lot of Gain it saturates instead of clipping.</p>
   <h3>Space and output</h3>
   <p><b>Space</b>, <b>FROZEN</b> and <b>Unit</b> are Elemental’s: up to 5 % the left output is what comes in, without the resonator, and the right one the resonator; then stereo and, from 60 %, the module’s reverb. <b>Mix</b> goes from dry, at 0, to only what comes out of the module, at 100 % —the factory setting—, and <b>Output</b> is the final level, from −24 to +12 dB.</p>
   <div class="gnota">The engine runs at <b>32 kHz</b>, like the module, and with the project at another rate the conversion there and back takes time: <b>116 samples</b> at 44.1 kHz, <b>125</b> at 48 kHz and <b>249</b> at 96 kHz, about 2.6 ms. Latency compensation recovers it on playback and export, and the dry signal is delayed by the same amount, so Mix does not comb filter. At 32 kHz there is no latency.</div>
   <div class="gnota">It costs about <b>3 %</b> of a core when there is conversion, and half that with the project at 32 kHz. With nothing coming in, not frozen and what was sounding already gone, it stops.</div>
   <p>It comes with <b>twelve factory presets</b>: a tuned kit and a ghost marimba for drums; a sound box for guitars, a bell for voices, a sympathetic string and a blow through the tube for synths, and a resonant bass; in Creative, sympathetic strings in a chord and a fifths drone; a metal plate and the module’s room in Space; and a dull resonator in Lo-fi.</p>
   <div class="gnota"><b>Where it comes from.</b> The resonator, the inputs, the limiter and the reverb are the code of Elements, by Émilie Gillet, under the MIT licence, compiled to WebAssembly. The note from a MIDI track, Gain, Mix, the compensation of the conversion and Unit as a control are DAWning’s.</div>`,
    notas: {
      mdl: 'The resonator: MODAL, STRING or STRINGS.',
      geo: 'MODAL: from string to bar, plate and bell. STRING: the dispersion. STRINGS: the chord.',
      bri: 'How much the high modes ring.',
      amo: 'How long the resonator lasts: higher, longer.',
      pos: 'Where the resonator is excited: which modes sound loudest.',
      modo: 'Where the note comes from: CONTROL, the Note control’s; MIDI, the last one sounding on a MIDI track.',
      mtr: 'In MIDI mode, the track whose notes tune the resonator. It needs no instrument.',
      nota: 'The resonator’s note in CONTROL mode, from C0 to C8.',
      fino: 'Fine tuning, in cents.',
      ent: 'Where the signal goes in: STRIKE, straight to the resonator; BLOW, through the diffuser, which softens attacks.',
      gin: 'Gain of what comes in, before the resonator, from −24 to +24 dB.',
      spc: 'The module’s SPACE: what comes in on the left at the very bottom, then stereo and, from 60 %, the reverb.',
      frz: 'FROZEN: the reverb rings forever and nothing else gets in.',
      uni: 'The device’s serial number: five small differences from one module to another.',
      mix: 'From dry, at 0, to only what comes out of the module, at 100 %.',
      out: 'Level at the device output, from −24 to +12 dB. At 0 dB nothing changes.'
    } },

  'fx-atuna': { t: 'aTuna', busca: 'atuna autotune auto-tune pitch correction tuning voice singer robot scale psola yin midi melodyne',
    h: `<p>Pitch correction for vocals: it hears the note being sung and takes it to the nearest one the scale allows —or to the ones playing on a MIDI track—. Very fast is the robotic effect of so many songs; slow, a tuning nobody notices.</p>
   <h3>How it works</h3>
   <p>Two parts. A <b>detector</b> that measures the voice's frequency every 2.7 ms, and a <b>shifter</b> that cuts the voice into grains two periods long and sticks them back together at the spacing of the new period. Each grain keeps its spectrum, so the <b>formants</b> —the timbre of the voice— do not move: raising the voice does not turn it into a chipmunk.</p>
   <div class="gnota">It works on <b>a single voice</b>: a choir, a guitar playing chords or a mix have no pitch to measure. Consonants and silences go through as they are, and with no correction what comes out is exactly what goes in, delayed.</div>
   <div class="gnota">It has <b>40 ms of latency</b>, and latency compensation wins them back on playback and on export: the corrected voice lands in time with the rest. Singing through it while recording, on the other hand, is heard with that delay.</div>
   <h3>NOTE</h3>
   <p>The display shows, large, the note the voice is going to and, below, the one being sung and how many cents it is off —the needle on the ±50 ruler—. <b>Mode</b> chooses where the allowed notes come from: <b>SCALE</b> or <b>MIDI</b>.</p>
   <h3>SCALE</h3>
   <p>With <b>PROJECT</b>, aTuna corrects to the scale in the top bar and follows it if it changes. With <b>OWN</b> two drop-downs appear, the <b>root</b> and the <b>scale</b>, for this aTuna only. In <b>Chromatic</b> all twelve notes count: it corrects the tuning without choosing notes.</p>
   <p>The <b>FREE</b> / <b>TRANSPOSE</b> switch decides whether the voice follows the <b>transpose track</b>. The track only moves MIDI; with <b>TRANSPOSE</b>, aTuna moves the voice too: as many steps as the track says at each moment, fitted to the scale just like the notes. That way a transposed chorus goes up with the voice in it. Out of the box it is on <b>FREE</b>.</p>
   <h3>MIDI</h3>
   <p>In <b>MIDI</b> mode you choose a <b>MIDI track</b>, and the notes playing on it at each moment are the only ones allowed, in any octave: with a held chord, the voice goes to the nearest chord note; with a melody, to the melody's note. It is the way to force an exact line. The track needs no instrument —it can be a notes-only track—, and the notes arrive after its MIDI devices and the transposition track: an ARPeg or a Chordie on that track has its say too.</p>
   <div class="gnota">While no note is playing on the track, aTuna <b>does not correct</b>: the voice goes through as sung, and the display says so.</div>
   <h3>CORRECTION</h3>
   <ul>
     <li><b>Speed</b> — how long it takes to reach the note, from 0 to 400 ms. At <b>zero</b> it jumps straight there: the robotic effect, with no vibrato or slides. Around 50–100 ms it corrects without being noticed, and from 200 up vibrato and slides come through almost whole.</li>
     <li><b>Humanize</b> — lengthens Speed on <b>long notes</b>, up to five times once a note has been held for a quarter of a second: short notes are corrected fast and long ones keep their vibrato. With Speed at zero it does nothing.</li>
     <li><b>Transpose</b> — moves the corrected voice from −12 to +12 semitones. An octave up or down it still sounds like the same person, because the formants do not move; far from the original voice, the level drops a little.</li>
     <li><b>Voice</b> — where the detector looks: <b>LOW</b>, from 70 to 600 Hz; <b>HIGH</b>, from 110 to 1000. Choosing well keeps it from mistaking a note for its octave.</li>
   </ul>
   <div class="gnota">The chosen note <b>does not jump</b> because of a half-sung pitch: it holds until the voice moves more than two thirds of a semitone away from it. A voice singing right between two notes stays on one.</div>`,
    notas: {
      modo: 'Where the allowed notes come from: SCALE, the project\'s or its own; MIDI, the ones playing on a MIDI track.',
      mtr: 'In MIDI mode, the track whose notes say which notes the voice goes to. It needs no instrument.',
      esc: 'PROJECT corrects to the scale in the top bar and follows it; OWN lets you choose root and scale for this aTuna.',
      ton: 'The root of its own scale.',
      escl: 'Its own scale. In Chromatic all twelve notes count.',
      tsp: 'FREE leaves the voice where it is; TRANSPOSE moves it with the transpose track, fitted to the scale like the notes. Only in SCALE mode.',
      vel: 'How long it takes to reach the note: at zero, at once —the robotic effect—; slowly, it lets vibrato through.',
      hum: 'Lengthens Speed on long notes, up to five times: short notes are corrected fast and long ones keep their vibrato.',
      tr: 'Moves the corrected voice from −12 to +12 semitones, without moving the formants.',
      rango: 'Where the detector looks for the voice: LOW, from 70 to 600 Hz; HIGH, from 110 to 1000.',
      out: 'Level at the device’s output, from −24 to +12 dB. At 0 dB it changes nothing.'
    } },
  'fx-gospelia': { t: 'Gospelia', busca: 'gospelia harmonizer harmony choir voices thirds fifths double doubling voice singer psola yin midi scale',
    h: `<p>A harmonizer for vocals: from the voice being sung it draws up to <b>four more voices</b>, each at its own interval, with its own level, pan and tuning. The voices follow the singer —their vibrato, their slides, their tuning— at the distance they are asked for, and the scale decides that distance note by note, as a choir would sing it.</p>
   <p>Out of the box two sound: a <b>third above</b>, on the left, and a <b>fifth above</b>, on the right. The third below and the octave are set and switched off.</p>
   <h3>How it works</h3>
   <p>With the same detector and the same shifter as <b>aTuna</b>. The detector measures the note every 2.7 ms; each voice cuts the original voice into grains two periods long and sticks them back together at the spacing of its note. The <b>formants</b> stay where they were, so a third above still sounds like the same person.</p>
   <div class="gnota">It works on <b>a single input voice</b>: a choir or a guitar playing chords have no note to measure. Consonants and silences <b>are not harmonized</b>: each voice opens when there is a note and closes when there is not, and the unvoiced parts sound only through the original voice.</div>
   <div class="gnota">It has <b>40 ms of latency</b>, and latency compensation recovers them on playback and export: the voices land in time with the rest. Singing through it while recording, on the other hand, is heard with that delay.</div>
   <h3>NOTE</h3>
   <p>The display shows the note being sung at the top and, below, the one of each of the four voices; a dash, the ones that are silent. <b>Mode</b> chooses where the notes come from: <b>SCALE</b> or <b>MIDI</b>.</p>
   <h3>SCALE</h3>
   <p>Intervals are counted in <b>degrees</b> of the scale. First the scale note nearest to what is sung is found, and from it the voice goes up or down: in C major, a third above a C is an E —major— and above a D is an F —minor—. That way the voices never leave the scale.</p>
   <p>With <b>PROJECT</b> it uses the scale in the top bar, and follows it if it changes. With <b>OWN</b> two drop-downs appear, the <b>root</b> and the <b>scale</b>, only for this Gospelia. In <b>Chromatic</b> there are no degrees to count and the intervals are fixed: the third, major; the fourth and the fifth, perfect; the sixth and the seventh, major.</p>
   <p>With <b>TRANSPOSE</b> instead of <b>FREE</b>, the intervals are counted from the note moved by the <b>transpose track</b>: the voices go with the transposed harmony. The original voice does not move —it goes out as it is—; to move it, put an <b>aTuna</b> with TRANSPOSE in front and leave Gospelia on FREE, or the voices would move twice.</p>
   <h3>MIDI</h3>
   <p>In <b>MIDI</b> mode you choose a <b>MIDI track</b>, and the notes playing on it are the voices, from low to high: the lowest sings in <b>VOICE 1</b>, the next in <b>VOICE 2</b>, and so on up to four, in the octave they are played in. A chord held on the track is a choir singing that chord, whatever the voice does. The <b>Interval</b> is not shown: the track says the note. The track needs no instrument, and the notes arrive after its MIDI devices: a Chordie on it has a say too.</p>
   <div class="gnota">The voices with no note are silent: with two notes on the track, 1 and 2 sing. With none, only the original voice sounds.</div>
   <h3>VOICE 1 to VOICE 4</h3>
   <ul>
     <li><b>Interval</b> — from an <b>octave below</b> to one <b>above</b>, in degrees: "3rd ↑" is the third above that the scale asks for. <b>UNISON</b>, with a little Detune, doubles the voice.</li>
     <li><b>Level</b> — from −40 to +6 dB; all the way down, <b>OFF</b>, and the voice is not computed. A voice far from the original sounds a few decibels lower: bring it up by ear.</li>
     <li><b>Pan</b> — where the voice sounds, from left to right.</li>
     <li><b>Detune</b> — up to half a semitone up or down, in cents. A few, in opposite directions on each voice, thicken the choir.</li>
   </ul>
   <h3>CHOIR</h3>
   <ul>
     <li><b>Humanize</b> — each voice comes in a few milliseconds late —up to 9, 15, 21 and 12— and its tuning drifts slowly, up to ±12 cents. It is what tells four singers from one voice copied four times. At zero, the voices are exact.</li>
     <li><b>Formants</b> — from −6 to +6 semitones, moves the <b>timbre</b> of the four voices without moving their note: up they sound lighter and brighter; down, darker and bigger. It keeps the voices from sounding like the same throat. All the way down they lose a few decibels.</li>
     <li><b>Mix</b> — at <b>half</b>, the original voice and the voices at full. Lower, the voices go; higher, the original goes, and at 100 % only the voices sound.</li>
     <li><b>Voice</b> — where the detector looks: <b>LOW</b>, from 70 to 600 Hz; <b>HIGH</b>, from 110 to 1000.</li>
   </ul>`,
    notas: {
      modo: 'Where the voices take their notes from: SCALE, at an interval from what is sung; MIDI, the notes playing on a MIDI track.',
      mtr: 'In MIDI mode, the track whose notes the voices sing: the lowest, voice 1. It needs no instrument.',
      esc: 'PROJECT counts the intervals in the scale in the top bar and follows it; OWN lets you choose root and scale for this Gospelia.',
      ton: 'The root of the own scale.',
      escl: 'The own scale. In Chromatic the intervals are fixed: the third, major; the fifth, perfect.',
      tsp: 'With TRANSPOSE, the intervals are counted from the note the transpose track moves. The original voice does not move.',
      i1: 'How far from what is sung voice 1 goes, in scale degrees, from an octave below to one above. UNISON with a little Detune doubles it.',
      n1: 'The level of voice 1. All the way down, OFF: the voice is silent.',
      pn1: 'Where voice 1 sounds, from left to right.',
      d1: 'Detunes voice 1 by up to half a semitone, in cents. A few thicken the choir.',
      i2: 'How far from what is sung voice 2 goes, in scale degrees, from an octave below to one above. UNISON with a little Detune doubles it.',
      n2: 'The level of voice 2. All the way down, OFF: the voice is silent.',
      pn2: 'Where voice 2 sounds, from left to right.',
      d2: 'Detunes voice 2 by up to half a semitone, in cents. A few thicken the choir.',
      i3: 'How far from what is sung voice 3 goes, in scale degrees, from an octave below to one above. UNISON with a little Detune doubles it.',
      n3: 'The level of voice 3. All the way down, OFF: the voice is silent.',
      pn3: 'Where voice 3 sounds, from left to right.',
      d3: 'Detunes voice 3 by up to half a semitone, in cents. A few thicken the choir.',
      i4: 'How far from what is sung voice 4 goes, in scale degrees, from an octave below to one above. UNISON with a little Detune doubles it.',
      n4: 'The level of voice 4. All the way down, OFF: the voice is silent.',
      pn4: 'Where voice 4 sounds, from left to right.',
      d4: 'Detunes voice 4 by up to half a semitone, in cents. A few thicken the choir.',
      hum: 'Each voice comes in a few milliseconds late and its tuning drifts slowly, like four different singers.',
      fmt: 'Moves the timbre of the voices without moving their note: up, lighter and brighter; down, darker and bigger.',
      mez: 'At half, the original voice and the voices at full. Lower, only the original; higher, only the voices.',
      rango: 'Where the detector looks for the voice: LOW, from 70 to 600 Hz; HIGH, from 110 to 1000.'
    } },
  'fx-varipitch': { t: 'VariPitch', busca: 'varipitch varishift pitch shifter transpose octave formants psola voice phase vocoder doubler width feedback staircase glide',
    h: `<p><b>VariPitch</b> raises or lowers the pitch of whatever goes through it without changing its length: up to two octaves up or down with <b>Pitch</b>, and in cents with <b>Fine</b>. It has three ways of doing it, each for a different job.</p>
    <h3>The three modes</h3>
    <p><b>VOICE</b> is the engine of aTuna and Gospelia: it finds the period of the voice and cuts it into two-period grains that it glues back closer together or further apart. With a single voice —sung, spoken, an instrument playing one note at a time— it is the one that sounds best, and with <b>Formants</b> the timbre does not move with the note. What has no pitch —a consonant, a noise— goes through unmoved. With a chord or a mix there is no period to find and it sounds bad. It delays 40 ms. <b>Voice</b> says where it looks: LOW, from 70 to 600 Hz; HIGH, from 110 to 1000.</p>
    <p><b>GENERAL</b>, the default, works on anything: two heads read the signal at the speed of the pitch and take turns with a crossfade, and each turn starts where the waveform matches the one that is leaving. It delays about 14 ms. With big jumps you hear the grain; the formants go up and down with the note.</p>
    <p><b>PRECISE</b> is a phase vocoder: it takes each frequency to its new place. For chords, pads and mixes when latency does not matter —2048 samples, about 46 ms—; attacks get a little blurred. It has <b>Formants</b>, like VOICE.</p>
    <p>Changing mode while playing crossfades from one to the other in 20 ms, and the mix’s latency compensation adjusts itself.</p>
    <h3>The rest</h3>
    <p><b>Width</b> detunes the left down and the right up, half each: with a few cents it is the classic doubler, which widens a voice. <b>Glide</b> makes changes of Pitch and Fine arrive in a straight line, in that time, instead of jumping: automated, a glissando.</p>
    <p><b>Formants</b> moves the timbre without moving the note: at 0 it stays where it was; up, lighter and smaller; down, darker and bigger. Raising the Pitch and lowering the Formants by the same amount gives a higher voice that does not sound like a chipmunk.</p>
    <p><b>Feedback</b> sends the output back to the input after a <b>Delay</b>, and each pass moves again: with Pitch at +12, a staircase of octaves going up. There is a soft limiter in the loop.</p>
    <p><b>Mix</b>: at half, the original signal and the shifted one at full; at the top, only the shifted one —the default—; at the bottom, only the original. The original is delayed as much as the shifted one, so they can be mixed without combing.</p>`,
    notas: {
      modo: 'VOICE, for a single voice, with formants (40 ms); GENERAL, for anything (14 ms); PRECISE, phase vocoder for chords and mixes (46 ms).',
      st: 'How many semitones it goes up or down, up to two octaves.',
      fino: 'Fine tuning, in cents.',
      ancho: 'Detunes the left down and the right up, half each: the doubler.',
      gl: 'How long changes of Pitch and Fine take to arrive. At 0, straight away.',
      fmt: 'Moves the timbre without moving the note. At 0, it stays where it was. In VOICE and PRECISE.',
      rango: 'In VOICE, where the detector looks: LOW, from 70 to 600 Hz; HIGH, from 110 to 1000.',
      fb: 'How much of the output goes back to the input: each pass moves again.',
      ret: 'How long the feedback takes to come back.',
      mez: 'At half, the original and the shifted one at full. At the top, only the shifted one.'
    } },
  'fx-fluxova': { t: 'Fluxova', busca: 'frequency shifter bode moog 1630 sideband hilbert barberpole spiral ring modulation inharmonic bell metallic beating',
   h:`<p>A <b>frequency shifter</b>, built on the idea of <b>Harald Bode</b>'s, which Moog made as the <b>1630</b>. It does not change the pitch: it <b>adds the same number of hertz to the whole spectrum</b>. A 220 Hz A with its harmonics at 440, 660 and 880, shifted 100 Hz up, comes out at 320, 540, 760 and 980, which are no longer harmonics of anything: the note stops being a note and sounds like a bell, like metal or like a badly tuned radio.</p>
   <p>The panel has three sections: <b>SHIFT</b> —<b>FREQUENCY</b> and <b>FINE</b>, which add up, <b>DIRECTION</b> and the <b>×1</b>/<b>×10</b> and <b>SAME</b>/<b>MIRROR</b> buttons—, <b>FEEDBACK</b> —<b>FEEDBACK</b> and <b>DELAY</b>— and <b>OUTPUT</b>: <b>MIX</b> and <b>LEVEL</b>.</p>
   <h3>A few hertz or a lot</h3>
   <p>It is the same control for two effects that sound nothing alike. With a shift <b>smaller than the distance between two harmonics</b> —tenths of a hertz up to a few— the timbre barely changes and what you hear is <b>beating</b>: a phase sweep that always moves the same way, like a phaser that never turns back. Mixed with the dry signal it is a wide, strange chorus. With <b>tens or hundreds</b> of hertz the harmonic series breaks and the inharmonic arrives.</p>
   <p>That is why there are two controls: <b>FREQUENCY</b> goes from −500 to +500 Hz and <b>FINE</b> from −20 to +20, and what gets shifted is the sum. The <b>×10</b> button multiplies FREQUENCY by ten, up to ±5 kHz, for large shifts; FINE is not multiplied. With a single ±5 kHz control you cannot land on 0.3 Hz.</p>
   <p>By default Fluxova <b>does not shift</b>: FREQUENCY is at 0 Hz and DIRECTION in the centre, so what you hear when you insert it is the signal as it is, through the network's filters. It starts to be heard as soon as FREQUENCY moves.</p>
   <h3>UP, DOWN and BOTH</h3>
   <p>The shifter puts out two signals: the spectrum moved <b>up</b> and the spectrum moved <b>down</b>. <b>DIRECTION</b> mixes them, like the 1630's control between its two outputs: fully right you get only <b>UP</b>, fully left only <b>DOWN</b>, and in between the control tells you how much goes which way. In the centre, which is where it sits by default, <b>BOTH</b>: the two sidebands come out at once, each 6 dB down, and that is exactly <b>ring modulation</b>.</p>
   <p>A negative <b>FREQUENCY</b> reverses the direction: −100 Hz with the control on UP shifts down 100 Hz. That way a LeFou or an automation lane sweeps from down to up through zero.</p>
   <div class="gnota">Shifting a frequency down by more than it is worth makes it <b>go through zero and come back</b> on the other side: 100 Hz shifted 300 Hz down comes out at 200 Hz. Every shifter does this, and it is part of how it sounds in the low end.</div>
   <h3>How the unwanted sideband goes quiet</h3>
   <p>The signal is split into two copies <b>90°</b> apart across the whole band, and these are multiplied by a cosine and a sine of the shift: adding or subtracting them cancels one of the two sidebands. Everything depends on those 90° being real, and for that there are two chains of eight allpass filters whose phase difference strays from 90° by at most <b>0.032°</b> between 20 Hz and 20 kHz, at 44.1, 48, 88.2 or 96 kHz.</p>
   <div class="gnota">Measured with a 1 kHz sine shifted 100 Hz: what had to go quiet, at 900 Hz, sits <b>87 dB</b> below the shifted signal. With a 40 Hz sine shifted 20 Hz, <b>71 dB</b>. Below about 10 Hz the phase difference drifts away from 90° and the other sideband starts to show again; there is nothing to shift down there.</div>
   <div class="gnota">Those filters <b>delay the low end by a few milliseconds</b> —about 5 ms at 100 Hz, half of one at 1 kHz—. It is not a latency, because it is not the same for every frequency, but the dispersion of any shifter built this way: that is why it is not part of latency compensation.</div>
   <h3>FEEDBACK: the spiral</h3>
   <p><b>FEEDBACK</b> sends the shifted signal back to the input through a <b>DELAY</b> of 1 ms to 1 s, and every pass is shifted again: a 1 kHz sine shifted 100 Hz up comes out at 1100, its echo at 1200, the next at 1300, each one quieter. It is the staircase that climbs —or falls— forever, the <b>barberpole</b> effect. With short delays the passes merge into a continuous sweep; with long ones you hear each echo one step higher.</p>
   <div class="gnota">Measured with the loop at 60 % and 50 ms: each pass is <b>4.4 dB</b> quieter than the one before, which is what the control says. It goes up to 95 %, and inside the loop there is a safety limit that normal signals never reach.</div>
   <h3>MIRROR</h3>
   <p>With the button on <b>MIRROR</b>, the right channel is shifted the <b>opposite</b> way from the left: with 100 Hz up, the left goes up 100 Hz and the right goes down 100. With a few hertz it is beating that swings from side to side; with a lot, two different spectra, one on each speaker. On <b>SAME</b>, both go the same way.</p>
   <div class="gnota">With <b>MIX</b> at zero the signal passes untouched, bit for bit. The effect costs about <b>2 %</b> of a core per instance.</div>`,
    notas: {
     hz: 'The shift, in hertz. It is added to the whole spectrum, so the harmonic series breaks. Negative reverses the direction. With ×10, ten times as much.',
     x10: 'Multiplies FREQUENCY by ten, up to ±5 kHz. FINE is not multiplied.',
     fino: 'Added to FREQUENCY. With tenths of a hertz or a few hertz the effect is slow beating that never turns back.',
     sent: 'Mixes the two outputs: UP, DOWN or, in the centre, BOTH, which is ring modulation.',
     est: 'SAME shifts both channels the same way; MIRROR shifts the right one the opposite way.',
     fb: 'How much of the shifted signal goes back to the input. Every pass is shifted again: the barberpole spiral.',
     ret: 'How long each feedback pass takes. Short, a continuous sweep; long, echoes that climb step by step.',
     mix: 'How much of the processed signal comes out. At zero the signal passes untouched, bit for bit.',
     out: 'Level of the processed signal, before it is mixed with the dry.'
   } },

  'fx-eq4': { t: 'EQFour', busca: 'eq4 equalizer eq four bands shelf bell display spectrum analyser high low pass',
    h: `<p>The <b>Stripe</b>'s equalizer, on its own. Four bands, two pass filters and the same display with its spectrum analyser, but placed wherever you need it instead of coming tied to a whole channel.</p>
   <h3>What it has</h3>
   <ul>
     <li><b>Four bands.</b> Low and high switchable between <b>SHELF</b> and <b>BELL</b> —as a bell, with a fixed width—, and two mids as bells with their own <b>Q</b>. The ranges overlap on purpose: the low band reaches 500 Hz and the low-mid starts at 60, so two bands can work on the same area.</li>
     <li><b>High pass and low pass</b>, at <b>24 dB per octave</b> —two biquads each— and bypassed at the ends of their travel, so leaving them open costs nothing.</li>
     <li><b>MODERN or VINTAGE character.</b> MODERN leaves the Q where the knob says; VINTAGE <b>narrows it as the gain rises</b>, like classic console equalizers, so a large boost comes out <b>narrower</b> than the number suggests. It only affects the bells: the shelves are the same in both.</li>
     <li><b>Level</b> at the output, to put back what the equalizer took away or added.</li>
   </ul>
   <p>Everything sits in one section, <b>EQ</b>: in its title, the buttons —on/off, character, spectrum and the type of the low and high bands—; below, the display; then the knobs of the four bands, and <b>High pass</b>, <b>Low pass</b> and <b>Level</b>.</p>
   <h3>The display</h3>
   <p>The four points are <b>dragged</b>: horizontally they move the frequency and vertically the gain, and the knobs follow the drag. <b>Double click</b> on a point flattens it. With the EQ OFF they do not drag. Behind it runs the analyser, which can be set to <b>POST</b> —what leaves the equalizer— or <b>PRE</b> —what enters it— or switched off.</p>
   <p>Each band has <b>its own colour</b>: its point and its own curve, filled from 0 dB, to see what each one does on its own —with VINTAGE, a bell's curve already comes out narrower as the gain rises—. On top goes the sum of all of them, in the text colour, which is what you hear. In the Atari theme the colours are greys and what tells the bands apart is their number.</p>
   <h3>The two spectrum views</h3>
   <p>The button in the bottom left corner of the display chooses how the spectrum is drawn:</p>
   <ul>
     <li><b>DETAIL</b> — the loudest point of each column, with a thin line that holds the peaks. It is the one for hunting a resonance.</li>
     <li><b>1/12 OCT</b> — a curve with what each <b>twelfth of an octave</b> adds up to. A tone reads at its level at any frequency and pink noise comes out straight, so it is the one for judging the balance between lows and highs.</li>
   </ul>
   <p><b>Right-clicking</b> the display also chooses the view and, in 1/12 OCT, the <b>speed</b> —fast, normal or slow— and the <b>slope</b>, which lifts the highs and lowers the lows by 1.5 or 3 dB per octave around 1 kHz. What you choose applies to <b>Stripe</b>, <b>EQFour</b>, <b>EQLin</b>, <b>EQDyn</b> and <b>EQRes</b> at once, and is remembered when you open DAWning again. It changes neither the sound nor the project. Both run from −90 to 0 dBFS.</p>
   <div class="gnota">In DETAIL, the analyser is <b>two windows</b>, not one: 32768 samples below 1 kHz —1.46 Hz per point— and 4096 above. An FFT spreads its points at evenly spaced frequencies and this display is logarithmic, so with a single window the octave from 20 to 40 Hz would be drawn with <b>two values spread over 72 pixels</b>. With both, fourteen. What you pay is response: the long window takes 683 ms and the short one 85.</div>
   <div class="gnota">The curve is computed with the <b>same RBJ coefficients</b> the DSP applies, evaluating the magnitude of the real response rather than an approximation — and with the same cascade, including the two biquads of each pass filter. What you see is what you hear.</div>
   <div class="gnota"><b>It is the same equalizer as the Stripe's</b>, not a similar one: they share the parameter table and the two functions that compute the coefficients in the worklet. Measured with white noise at the same settings, the difference between inserting an EQFour and using the Stripe's EQ section is <b>0.00 dB</b>.</div>`,
    notas: {
      eqOn: 'Bypasses the four bands. The pass filters keep working: they belong to the signal, not to the equalizer.',
      eqChar: 'MODERN is clean and surgical; VINTAGE narrows the Q as the gain rises, like classic console equalizers.',
      hp: 'High pass at 24 dB/oct. Bypassed at the bottom of its travel.',
      lp: 'Low pass at 24 dB/oct. Bypassed at the top of its travel.',
      lowG: 'Gain of the low band.',
      lowF: 'Frequency of the low band.',
      lowBell: 'SHELF lifts or lowers everything below; BELL acts only around the frequency.',
      lmG: 'Gain of the low-mid bell.',
      lmF: 'Centre of the low-mid bell.',
      lmQ: 'Width of the low-mid bell. A high Q narrows it and serves to remove one particular resonance.',
      hmG: 'Gain of the high-mid bell.',
      hmF: 'Centre of the high-mid bell.',
      hmQ: 'Width of the high-mid bell.',
      hiG: 'Gain of the high band.',
      hiF: 'Frequency of the high band.',
      hiBell: 'SHELF lifts or lowers everything above; BELL acts only around the frequency.',
      out: 'Output level, to compensate what the equalizer took away or added.',
      spec: 'Spectrum analyser over the display: off, POST —what comes out— or PRE —what goes in—.'
    } },

  'fx-tapelab': { t: 'TapeLab', busca: 'tapelab chow tape reel to reel analogue hysteresis jiles atherton bias saturation drive loss speed ips spacing thickness gap azimuth head bump wow flutter degrade hiss chew compression emphasis tone',
    h: `<p>A whole <b>tape machine</b>: what happens to sound when it is recorded to magnetic tape and read back. It starts from <b>CHOW Tape</b>, by <b>Jatin Chowdhury</b>, and from his 2019 paper on physically modelling a reel-to-reel recorder, a Sony TC-260.</p>
   <p>The signal goes through eight sections, in this order: <b>INPUT</b> → <b>EMPHASIS</b> (the pre-emphasis) → <b>COMPRESSION</b> → <b>TAPE</b> → <b>EMPHASIS</b> again (the de-emphasis) → <b>CHEW</b> → <b>DEGRADE</b> → <b>WOW & FLUTTER</b> → <b>LOSS</b> → output and mix with the dry signal.</p>
   <p>On the panel they come in another order, left to right: <b>INPUT</b> —which also carries <b>Output</b> and <b>Mix</b>—, <b>TAPE</b>, <b>EMPHASIS</b>, <b>COMPRESSION</b>, <b>LOSS</b>, <b>WOW & FLUTTER</b>, <b>DEGRADE</b> and <b>CHEW</b>. Compression, wow and flutter, degrade and chew start at zero, which is having them off; <b>LOSS</b> has its own on button, because any position of its knobs colours the sound.</p>
   <h3>The tape</h3>
   <p>The heart is <b>hysteresis</b>: the tape’s magnetisation does not follow the head’s field in a straight line but with a loop, and that loop is what gives the “warm” sound. It is worked out with the <b>Jiles-Atherton</b> equation, solved sample by sample with fourth-order Runge-Kutta, at <b>×4</b>, as the paper describes.</p>
   <ul>
     <li><b>Drive</b> — how hard the loop is pushed: from ×0.25 to ×4 in small signal, and the curve with it. It is not a volume, though it raises the level.</li>
     <li><b>Saturation</b> — where it saturates: higher, the ceiling drops and it distorts sooner.</li>
     <li><b>Bias</b> — what the bias current does in a machine: narrow the loop and straighten it. With little bias the loop opens and the <b>dead zone</b> appears: the quietest part is lost on its way through zero, and a soft sine comes out stepped. With plenty of bias the tape is clean until it saturates.</li>
   </ul>
   <div class="gnota">In the machine the bias is a 55 kHz carrier added to the signal, and the paper simulates it that way, at ×16. Here the carrier is not added: the knob moves directly what it achieves, the width of the loop and how much of it is reversible. The sound is that of the dead zone and of the closed loop without paying for ×16.</div>
   <h3>Emphasis and compression</h3>
   <p><b>EMPHASIS</b> is a pair of emphasis filters, one before the tape and one after, that undo each other exactly: with clean tape, <b>Lows</b> and <b>Highs</b> change nothing. What they change is <b>which part of the sound saturates</b>: raising the highs before the tape and lowering them after is distorting the highs and leaving the lows clean. <b>Frequency</b> is the crossover between the two halves.</p>
   <p><b>COMPRESSION</b> flattens what goes to the tape: from −<b>Amount</b> dB it squeezes 3:1 with a soft knee, with its <b>Attack</b> and <b>Release</b>. At zero it does nothing.</p>
   <h3>Loss</h3>
   <p>Reading the tape loses highs for three reasons that depend on the <b>speed</b> —the <b>Tape speed</b> knob, in inches per second—, because what counts is the wavelength written on the tape: the <b>Spacing</b> between tape and head, the tape’s <b>Thickness</b> and the playback head’s <b>Gap</b>. They are Bertram’s formulas as used in the paper, turned into a filter that is recalculated when a knob moves. At 30 ips the tape is nearly transparent; at 3.75, dark. With them comes the <b>head bump</b>, a 3 dB lift in the lows that rises with speed —at 15 ips, around 76 Hz—, and <b>Azimuth</b>: a tilted head reads one channel before the other, and the stereo widens.</p>
   <h3>Wow, flutter, degrade and chew</h3>
   <p><b>WOW & FLUTTER</b> are the speed changes of the transport: <b>Wow</b> is slow —half a hertz— and <b>Flutter</b> fast and with harmonics, like a capstan’s; each has its own rate, <b>Wow rate</b> and <b>Flutter rate</b>. <b>Variance</b> keeps the wow from always being the same and <b>Drift</b> moves it slowly, without repeating.</p>
   <p><b>DEGRADE</b> is an old tape: with <b>Depth</b> and <b>Amount</b> it loses highs, drops a little and the <b>hiss</b> comes in; <b>Variance</b> makes the level tremble and <b>Envelope</b> ties the hiss to the signal, so it falls silent in the gaps. <b>CHEW</b> is a crumpled tape: in patches it loses highs and level, as much as its <b>Depth</b> says. <b>Frequency</b> says how often and <b>Variance</b> how disordered. Both draw from a fixed seed: they repeat on every pass and in the export.</p>
   <div class="gnota">TapeLab <b>delays</b> the signal: the tape’s oversampling, the loss filter and the centre of the wow line, about 6 ms in all. It is fixed, even when the sections are at zero, and latency compensation takes it off: the track lands in its place. The dry signal goes through an equal line, so <b>Mix</b> does not comb.</div>
   <div class="gaviso gnota">Written from the paper, not from the code. CHOW Tape is free software under the <b>GPL-3.0</b> licence, and copying its code into DAWning would force all of DAWning to be published under that licence. What is here was written from what is <b>published</b> —Chowdhury’s DAFx-19 paper and the work it rests on— and, for what the paper does not cover —compression, degrade, chew, emphasis and the shape of wow and flutter—, from the behaviour its manual describes, with a design of our own. It does not sound identical to CHOW Tape and does not claim to.</div>`,
    notas: {
      inG: 'Level at the input. It decides how hard the tape works: more input, more saturation.',
      outG: 'Level at the tape’s output, before mixing it with the dry signal.',
      mix: 'How much of the tape comes out. The dry signal is delayed as much as the tape, so mixing does not comb.',
      drive: 'How hard the hysteresis loop is pushed: from ×0.25 to ×4 in small signal, and the curve with it.',
      sat: 'Where the tape saturates. Higher, a lower ceiling and distortion sooner.',
      bias: 'The machine’s bias: it narrows the loop. With little you get the dead zone —quiet material is lost through zero—; with plenty, the tape is clean until it saturates.',
      bass: 'Lows of the pre-emphasis. The de-emphasis gives them back after the tape: what changes is how much they saturate.',
      treble: 'Highs of the pre-emphasis. Raising them distorts the highs more; the de-emphasis restores the level.',
      tfreq: 'The crossover between the lows and the highs of the emphasis.',
      camt: 'Where compression starts: from −Amount dB, 3:1 with a soft knee. At zero it does nothing.',
      catk: 'How long the compression takes to squeeze.',
      crel: 'How long the compression takes to let go.',
      lOn: 'Turns on the playback losses: spacing, thickness, gap, head bump and azimuth.',
      speed: 'Tape speed, in inches per second. The usual ones are 3.75, 7.5, 15 and 30: the slower, the darker, and the lower the head bump.',
      spacing: 'Spacing between tape and head, in microns. It is the loss that darkens most.',
      thick: 'Tape thickness, in microns. Thicker, fewer highs.',
      gap: 'Gap of the playback head, in microns. Wide, it loses highs and puts an edge on the very top.',
      azim: 'Tilt of the head. Tilted, one channel is read before the other and the stereo widens.',
      fdep: 'How much flutter: the fast tremble of the transport.',
      frate: 'Flutter rate.',
      wdep: 'How much wow: the slow undulation of the speed.',
      wrate: 'Wow rate.',
      wvar: 'Makes the wow depth change over time.',
      wdrift: 'Slow, non-repeating shift of the speed, on top of the wow.',
      ddep: 'Depth of the wear: with Amount, how many highs are lost and how much hiss sounds.',
      damt: 'Amount of wear, the age of the tape. With Depth at zero it does nothing.',
      dvar: 'Makes the level of the worn tape tremble.',
      denv: 'Ties the hiss to the signal: at full it falls silent in the gaps.',
      cdep: 'How hard the chew bites: highs and level lost in each crumpled patch. At zero there is no chew.',
      cfreq: 'How often there is a crumpled patch: from one every few seconds to several a second.',
      cvar: 'How disordered the crumpled patches are.'
    } },

  'fx-retramp': { t: 'RetrAmp', busca: 'retramp preamp preamplifier mic microphone gain output level phase polarity high pass low cut neve 1073 api 312 universal audio 610 ssl 4000 console class a discrete valve tube voice modern classic transformer iron saturation colour harmonics',
    h: `<p>A <b>mic preamp</b> with four models: what happens to sound when it enters the desk through a channel’s gain. It does not equalise or compress: it gives <b>level</b> and, when pushed, <b>colour</b> —harmonics, lows that thicken, a ceiling that rounds off or cuts—. Each model is a different machine inside and sounds different, above all when it is driven.</p>
   <p>The panel shows only what does something with the model in place. <b>PREAMP</b> carries the <b>MODEL</b> button —<b>CLASS A</b>, <b>DISCRETE</b>, <b>VALVE</b> or <b>CONSOLE</b>—, the <b>phase</b> button and the <b>Gain</b> and <b>Output</b> controls, which work for all four; <b>VALVE</b>, which only appears with that model, carries <b>Voice</b> and <b>Level</b>; and <b>HIGH PASS</b>, its switch. The model can be changed with the transport running: the incoming one runs for 30 ms unheard and the two crossfade in 20 ms, with no click.</p>
   <h3>Gain and output</h3>
   <p><b>Gain</b> (−12 to +30 dB) drives the preamp and <b>raises the level</b>, as on the unit: there is no automatic compensation. <b>Output</b> (−24 to +12 dB), clean and after everything, is what brings it back. With Gain at 0 dB and a track at −18 dBFS RMS —the house 0 VU— all four leave the level where it was, within half a decibel, and barely colour: to hear a model’s character, raise Gain and lower Output by the same amount. Music carries its peaks some 15 dB above the RMS, so from +12 dB on the peaks already reach the clipping region.</p>
   <h3>CLASS A</h3>
   <p>In the manner of the <b>Neve 1073</b>: two iron transformers and single-transistor class A amplifiers. At 0 VU it is almost transparent —0.001 % distortion at 1 kHz— except in the lows, which carry a touch of second harmonic. As Gain goes up, distortion rises gently, second and third together, and the low end thickens before the rest: at +24 dBu a 40 Hz note comes out with three times the distortion of a 1 kHz one. It clips around +28 dBu, round and rich in even harmonics. 0.3 dB down at 20 kHz, 3 dB down around 7 Hz. The input transformer sees the signal before the gain: a very hot bass track already saturates it.</p>
   <h3>DISCRETE</h3>
   <p>In the manner of the <b>API 312</b>: a discrete op-amp with a class AB output and an output transformer. It has more headroom than the others —it clips at +31 dBu—, a harder knee and odd harmonics. At very low levels it leaves a trace of grit —at −16 dBu the distortion is six times that at 0 VU— that disappears as the level rises. Gentle top roll-off: 1 dB down at 20 kHz.</p>
   <h3>VALVE</h3>
   <p>In the manner of the <b>Universal Audio 610</b>, the valve preamp of Bill Putnam’s consoles: two valves with a transformer on each side. It gives a round second harmonic, lows that thicken as it is pushed and a slightly closed top. It has two gains, one ahead of each valve, and the colour depends on which one is pushed: that is why it is the only one with its own section.</p>
   <ul>
     <li><b>Gain</b> is here the unit’s gain switch, made continuous: besides raising the level it removes feedback from the first valve, so each dB up is dirtier than the last. At 0 dB and −18 dBFS RMS the distortion is about 0.06 %; at +6 dB, 0.3 %; at +12 dB, close to 2 %.</li>
     <li><b>Level</b> (−30 to +20 dB) is the gain between the two valves. Turned up, it drives the second valve, which saturates harder and with odd harmonics. For the colour of the first valve, raise Gain and lower Level by the same amount: the output stays put and the sound gets thicker and rounder —at +12 and −12, 0.3 %, nearly all second harmonic—.</li>
     <li><b>Voice</b>: <b>MODERN</b> is the 610 of the rack preamps; <b>CLASSIC</b>, the original console module, darker on top —about 2.5 dB less at 15 kHz—, with nearly three times the distortion at nominal level and lows that saturate sooner.</li>
   </ul>
   <p>The transformers saturate from the bottom: with Gain at +10, a 30 Hz tone comes out two and a half times as distorted as a 1 kHz tone at the same level. 1 dB down at 20 Hz and 0.5 dB down at 20 kHz.</p>
   <h3>CONSOLE</h3>
   <p>In the manner of the line input of an <b>SSL E-series</b> channel: all integrated circuits, no transformer. No colour until clipping —0.01 % 3 dB below it— and then an almost hard clip, around +27 dBu, with odd harmonics only. Flat lows, +0.2 dB at 20 kHz.</p>
   <h3>High pass and phase</h3>
   <p>The <b>HIGH PASS</b> has the 1073’s positions: <b>OFF</b>, 50, 80, 160 and 300 Hz. It is two-pole —12 dB per octave— and is 3 dB down right at the chosen frequency. It sits <b>after</b> the preamp, as on the unit: the lows coming in still drive the iron, and the filter removes the rumble that comes out. To keep them from reaching the preamp, the filter has to go before it, in another device —<b>Filtr</b> or <b>EQFour</b>—.</p>
   <p>The <b>phase</b> button —<b>Ø</b> normal, <b>⦵</b> inverted— flips the polarity, for two mics on the same instrument cancelling each other out. It sits at the end, so inverted is exactly the same output with the sign flipped. Switching the high pass in or out and flipping the phase fade over 10 ms: they do not click while playing.</p>
   <div class="gnota">RetrAmp <b>delays</b> the signal by 36 samples —0.75 ms—: the four preamps run at ×4 so as not to alias, and all four take the same time. It is fixed, whatever the model, and latency compensation takes it off: the track lands in its place.</div>`,
    notas: {
      mod: 'Chooses the preamp: CLASS A, in the manner of the Neve 1073; DISCRETE, of the API 312; VALVE, of the Universal Audio 610; CONSOLE, of an SSL E-series channel. Changing it while playing does not click.',
      gan: 'How hard the preamp is driven. It also raises the level, as on the unit, and Output brings it back. At 0 dB and 0 VU, the normal operating point: the same level and very little colour.',
      sal: 'Clean level at the preamp’s output. It is what brings back what Gain raised.',
      fase: 'Flips the polarity of what comes out: Ø normal, ⦵ inverted. The change fades over 10 ms.',
      hp: 'A 12 dB per octave high pass after the preamp, with the 1073’s positions: OFF, 50, 80, 160 and 300 Hz.',
      niv: 'VALVE only: the gain between its two valves. Up, it dirties the second valve, which is harder; with Gain up and Level down the colour is the first valve’s, rounder.',
      voz: 'VALVE only: MODERN is the 610 of the rack preamps; CLASSIC, the original console module, darker and dirtier.'
    } },

  'fx-jupiter': { t: 'Jupiter', busca: 'jupiter multiband distortion bands crossovers crossover linkwitz riley saturation saturn retramp uranus mycrush preamp waveshaper bitcrusher bits sample rate solo display',
    h: `<p>A <b>multiband distortion</b>: it splits the signal into <b>four bands</b> and each one goes through its own distortion, chosen from those of <b>Saturn</b>, <b>RetrAmp</b>, <b>Uranus</b> and <b>MyCrush</b>. What goes together in a full-band distortion is pulled apart here: the lows thicken through a preamp without the highs getting dirty, and the highs break up through a bitcrusher without the lows losing body.</p>
   <p>The panel has six sections: <b>CROSSOVERS</b>, with the three cutoff controls and the display; <b>BAND 1</b> to <b>BAND 4</b>, each with the effect it carries in its title; and <b>OUTPUT</b>, with the overall <b>Mix</b> and <b>Output</b>.</p>
   <h3>The crossovers</h3>
   <p><b>Crossover 1</b>, <b>Crossover 2</b> and <b>Crossover 3</b> say where one band ends and the next begins; by default at 120 Hz, 1 kHz and 6 kHz. They also move by <b>dragging the lines on the display</b>, and the control follows the line. On the display each band has its colour and a bar with the peak of what comes out of it. A line does not pass its neighbour: two crossovers always stay at least 5 % apart.</p>
   <p>They are <b>fourth-order Linkwitz-Riley</b> crossovers with their allpasses, those of <b>EQDyn</b>’s MULTIBAND section: with all four bands clean, the sum is the input, flat in magnitude from 20 Hz to 20 kHz. Flat in magnitude, not in phase: like any multiband, it delays the lows relative to the highs. The dry part of the Mix goes through the same phase, so a half mix does not notch.</p>
   <h3>Each band, its distortion</h3>
   <p>Each band’s dropdown holds the twenty-three types in four groups, and each one sounds <b>as it does on its effect</b>:</p>
   <ul>
     <li><b>Saturn</b> — its four curves, SOFT, TAPE, HARD and FOLD, oversampled ×4. <b>Drive</b> and <b>Output</b>. The harmonics are Saturn’s, within a hundredth of a decibel.</li>
     <li><b>RetrAmp</b> — its five preamps: CLASS A, DISCRETE, the valve with both voices —MODERN VALVE and CLASSIC VALVE— and CONSOLE. <b>Gain</b> and <b>Output</b>, and on the two valves, also the <b>Level</b> between them. The same samples as in RetrAmp.</li>
     <li><b>Uranus</b> — its twelve tables, with <b>Drive</b>, <b>Bias</b> and <b>Level</b>. The same samples as in Uranus, and without oversampling, as there.</li>
     <li><b>MyCrush</b> — ROUND or TRUNCATE, with <b>Bits</b>, <b>Sample rate</b> and <b>Level</b>. The output filter follows the sample rate with the cutoff fully open; there is no Drive or Dither. With that, the same samples as in MyCrush.</li>
   </ul>
   <h3>Each band’s controls</h3>
   <p>The first two change name with the family —<b>Drive</b>; <b>Gain</b> and <b>Level</b>; <b>Drive</b> and <b>Bias</b>; <b>Bits</b> and <b>Sample rate</b>—, with their effect’s figures, and the one a family lacks is hidden. The third is the level of what comes out of the distortion: <b>Output</b> on Saturn and RetrAmp, as there, and <b>Level</b> on the other two. The fourth is the band’s <b>Mix</b>, between what goes into it, clean, and the distorted signal.</p>
   <p>When the <b>family</b> changes, the first two go back to the new family’s defaults: 30 % of Drive is not 30 % of Bits. Within the same family they stay where they were. Changing type while playing does not click: the incoming one runs for 30 ms unheard and the two crossfade in 20 ms, each with its own controls.</p>
   <p>In the automation lane the first two are called <b>Control 1</b> and <b>Control 2</b> and work in percent, because the same curve serves any type. If the type is automated from one family to another, the controls are left alone: they are read with the new family’s meaning.</p>
   <h3>SOLO</h3>
   <p>The <b>SOLO</b> button in each band’s title lets only the bands that have it on sound, without the dry part of the Mix: to hear what goes into each one and place the crossovers by ear. It switches on and off in 10 ms, with no click, and on the display the bands that are not sounding dim.</p>
   <h3>Default</h3>
   <p>Freshly inserted it already distorts, a little: the lows through the <b>CLASS A</b> preamp with Gain at +9 dB, the mids through Saturn’s <b>TAPE</b> curve, the upper mids through Uranus’s <b>SOFT CURVE</b> and the highs through <b>MyCrush</b> at twelve bits and 40 kHz. Measured with two sines at −12 dBFS, the harmonics sit at 0.1 % at 80 Hz and 0.5 % at 2.5 kHz; with pink noise from −27 to −9 dBFS the level stays where it was, within half a decibel. For more colour on a band, raise its first control and lower its level.</p>
   <div class="gnota">Jupiter <b>delays</b> the signal by 36 samples —0.75 ms—, whatever each band carries: Saturn and RetrAmp oversample ×4 and take that long, and Uranus and MyCrush, which do not oversample, get their band through a line with the same delay. So the four add up aligned in any combination, and latency compensation takes it off: the track lands in its place.</div>
   <div class="gnota">Each band costs what its effect costs, and all four always run. By default, about <b>8 %</b> of a core per instance; with the four RetrAmp preamps, the most expensive, twice that; with four Uranus, less than half. When nothing reaches it, it stops after a second.</div>`,
    notas: jupNotas(true) },


  'fx-vamp': { t: 'Vamp', busca: 'vamp amp amplifier guitar bass cabinet cab speaker cone ir impulse response convolution jester dyne darwins cat brutal emerald vintage 30 greenback sm57 rew room eq wizard measure sweep capture extinsert preamp valve tube triode tone stack bass middle treble lows mids highs volume presence depth gate noise fender bassman marshall jcm800 soldano high gain distortion clean length high pass low pass second ir two mics blend a/b delay polarity phase comb folder my folder',
    h: `<p>A <b>guitar amp</b> with its <b>cabinet</b>: a modelled valve preamp, tone stack and power stage, and behind them the cabinet, which is an <b>impulse response</b> —an <b>IR</b>—. It carries twenty-one by <b>Jester Dyne Productions</b> inside, and loads your own.</p>
   <p>Why the amp is not an IR as well: an IR keeps what is <b>linear</b> in what was measured —the EQ of a cabinet with its mic and its room—, and an amp that distorts is not linear: its tone changes with how hard you play. An IR of a whole amp only keeps its EQ at one setting, without its distortion. That is why the cabinet is an IR and the amp is modelled. With the model on <b>CABINET ONLY</b>, Vamp is an IR loader and nothing else: to put behind a real amp recorded through a line out, a pedal, <b>Saturn</b> or <b>RetrAmp</b>.</p>
   <p>The panel has <b>PREAMP</b> —the model button, <b>Gain</b> and <b>Gate</b>—, <b>TONE STACK</b> —<b>Lows</b>, <b>Mids</b> and <b>Highs</b>—, <b>POWER</b> —<b>Volume</b>, <b>Presence</b> and <b>Depth</b>—, <b>CABINET</b>, <b>SECOND IR</b> and <b>OUTPUT</b>. With CABINET ONLY there is no amp, and the preamp keeps only its button; with the second IR off, so does its section.</p>
   <h3>The four models</h3>
   <ul>
     <li><b>CABINET ONLY</b> — no amp: the input goes straight to the cabinet.</li>
     <li><b>AMERICAN</b> — in the manner of a <b>Fender Bassman 5F6-A</b> or a Twin: two triodes with plenty of headroom, Fender’s tone stack and two 6L6 with a valve rectifier, which sag when you play hard. Clean with body; it breaks up late, and mostly in the power stage.</li>
     <li><b>BRITISH</b> — in the manner of a <b>Marshall JCM800 2203</b>: three cascaded triodes, the second without a cathode capacitor —less bass and more asymmetric—, Marshall’s stack and two EL34. From a clean with bite to rock.</li>
     <li><b>MODERN</b> — high gain: four triodes with a high-pass between stages that tightens the lows before they saturate, the stack after the preamp and a firm power stage that barely sags. What the Brutal IRs were made for.</li>
   </ul>
   <p>Changing model while playing does not click: the incoming one runs for 30 ms unheard and the two fade over 20 ms. The three amps share the same controls, which stay where they were.</p>
   <h3>Preamp, tone and power</h3>
   <p><b>Gain</b> (0 to 10) drives the preamp: it says <b>how much it saturates</b>, not how loud it is. After the preamp the level is evened out, rising only 0.4 dB per step —4 dB from 0 to 10, which is expected—, so what reaches the power stage barely changes with it. The <b>Gate</b> sits before everything, as on any pedalboard: with lots of gain, the pickup noise rises with the preamp. It is the <b>Stripe</b>’s —6 dB of hysteresis, 1 ms attack and 120 ms release— and at −80 dB it is off.</p>
   <p><b>Lows</b>, <b>Mids</b> and <b>Highs</b> are the <b>tone stack</b> of valve amps, the one with three pots and three capacitors that Fender, Marshall and nearly everyone use, with each model’s components. It is not an equaliser: the three controls interact, and with all three at 5 there is already a dip in the mids, which is part of the sound. With all three at 0 it goes very quiet, as on the amp. The curve, faint, is on the cabinet display.</p>
   <p><b>Volume</b> (0 to 10) drives the <b>power stage</b>, push-pull —odd harmonics—, with <b>power supply sag</b>: when you play hard the ceiling drops and comes back within a tenth of a second, more in the AMERICAN and almost not at all in the MODERN. The output is fully compensated: Volume says how much the power stage saturates, not how loud it is. <b>Presence</b> lifts the highs around 4 kHz and <b>Depth</b> the lows around 100 Hz, up to 9 dB each, at the input of the power stage: besides equalising, they push that region towards saturation, which is what they do on an amp.</p>
   <p>The default is a lightly driven <b>BRITISH</b> —Gain 3, Volume 4— with <b>16 · Nacho Guacamole</b>: freshly inserted, it sounds like an amp. Measured with a guitar at −18 dBFS RMS, it comes out at the level it goes in, and with Gain and Volume at their extremes it moves between −1.2 and +2.8 dB.</p>
   <h3>The cabinet</h3>
   <p><b>SOURCE</b> chooses between <b>FACTORY</b> and <b>OWN</b>, and both are remembered: you compare yours with a factory one in one click. Below, the dropdown with the twenty-one —or your IR’s name—, its speaker and its mic, and <b>Load IR…</b>. Beside them, <b>Length</b>, <b>High pass</b> and <b>Low pass</b>, and the display.</p>
   <ul>
     <li><b>Length</b> (10 to 1000 ms) cuts the IR, with a 2 ms fade. Short tightens and removes room; long keeps the room of an IR measured in one. The factory ones last 200 ms or less, so above that they do not change.</li>
     <li><b>High pass</b> (20 to 300 Hz) and <b>Low pass</b> (2 to 20 kHz) come after the cabinet, at 12 dB per octave. At their end stop they are <b>OFF</b> and the signal does not go through them. The usual with a guitar IR: 80 Hz and 7 kHz.</li>
     <li><b>The display</b> draws the cabinet <b>as it sounds</b> —the IR with its Length and both filters, and with the second IR on, the sum of the two—, from 20 Hz to 20 kHz, with 0 dB at its maximum between 80 Hz and 8 kHz. Below, faint, the model’s tone stack with its controls.</li>
   </ul>
   <p>All IRs sound <b>equally loud</b>: when it is prepared, each one gets the gain with which pink noise, weighted with the loudness K filter, sounds the same through it as without it. So changing IR —or loading one that arrives at any level— does not move the volume: measured with pink noise, the twenty-one land within 0.05 dB. Changing IR while playing fades over 30 ms, with no click, and it can be automated too: in steps, and each step fades.</p>
   <h3>The twenty-one factory IRs</h3>
   <p>They were recorded by <b>Bastian Karschewski</b> —<b>Jester Dyne Productions</b>— and gathered by <b>Darwin’s Cat</b> in its IR editor. They are <b>CC0</b>: free for any use. They are stored at 48 kHz and resampled automatically to the project’s rate.</p>
   <ul>
     <li><b>Jester’s Brutal Pack</b> (01 to 15) — a modified Behringer BG412S 4×12, top speakers only: <b>Celestion Vintage 30</b>, <b>Celestion Rockdriver Junior</b> and <b>Eminence DV-77</b>, with a <b>Shure SM57</b>, a <b>Sennheiser e606</b> or a <b>Pyle PDMIC75</b>, and five two-mic blends. Semi-live room. What comes after the first 200 ms is noise floor and not room, so they are kept to 200 ms.</li>
     <li><b>Jester’s Emerald Pack</b> (16 to 21) — a 1998 <b>Marshall 1960AX</b> with 25 W <b>Celestion Greenbacks</b>, the upper or the lower left speaker, with an SM57 or an e606. Dry room.</li>
   </ul>
   <table class="gtab prosa">
     <tr><th>IR</th><th>Speaker</th><th>Mic</th></tr>
     <tr><td translate="no">01 · Cookie Monster</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">02 · Darth Genocider</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">03 · Kitten Slayer</td><td>Rockdriver Jr</td><td>e606</td></tr>
     <tr><td translate="no">04 · Kaijū Tamer</td><td>Rockdriver Jr + DV-77</td><td>e606 + SM57</td></tr>
     <tr><td translate="no">05 · Iceburn Suicide</td><td>Rockdriver Jr + Vintage 30</td><td>e606 + PDMIC75</td></tr>
     <tr><td translate="no">06 · Vertical Lip Stabber</td><td>DV-77 + Vintage 30</td><td>SM57 + SM57</td></tr>
     <tr><td translate="no">07 · Manslaughter Joe</td><td>Vintage 30 + DV-77</td><td>PDMIC75 + SM57</td></tr>
     <tr><td translate="no">08 · Big Bubba</td><td>Rockdriver Jr + Vintage 30</td><td>e606 + SM57</td></tr>
     <tr><td translate="no">09 · Devils Cunnilingus</td><td>Vintage 30</td><td>PDMIC75</td></tr>
     <tr><td translate="no">10 · October 32th</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">11 · Wumbo</td><td>Rockdriver Jr</td><td>SM57</td></tr>
     <tr><td translate="no">12 · World Collider</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">13 · Cannibal Choir</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">14 · Cathode Ray Fleshburn</td><td>Vintage 30</td><td>SM57</td></tr>
     <tr><td translate="no">15 · Impaler Jim</td><td>DV-77</td><td>SM57</td></tr>
     <tr><td translate="no">16 · Nacho Guacamole</td><td>Greenback, upper left</td><td>SM57</td></tr>
     <tr><td translate="no">17 · Pickle Punisher</td><td>Greenback, upper left</td><td>SM57</td></tr>
     <tr><td translate="no">18 · Wasabi Warrior</td><td>Greenback, upper left</td><td>SM57</td></tr>
     <tr><td translate="no">19 · Pesto Paladin</td><td>Greenback, upper left</td><td>e606</td></tr>
     <tr><td translate="no">20 · Don Spinacio</td><td>Greenback, lower left</td><td>SM57</td></tr>
     <tr><td translate="no">21 · Kill Dill</td><td>Greenback, lower left</td><td>e606</td></tr>
   </table>
   <p>The names are the author’s and are not translated. In the dropdown they are grouped as in Darwin’s Cat: the single-mic Brutal ones by speaker, the two-mic ones together, and the Emerald ones.</p>
   <h3>Your own IRs</h3>
   <p><b>Load IR…</b> opens the usual menu: the project’s audio files by name —including a return recorded with <b>ExtInsert</b>—, <b>From disk…</b> and the <b>IR folder</b>. Or <b>drop</b> a WAV or AIFF anywhere on the CABINET section, from the desktop or from the browser. The one you choose becomes the <b>OWN</b> IR, in one undo step. To any IR, factory or yours, Vamp does this before it plays, without asking:</p>
   <ul>
     <li><b>It trims the silence in front</b>: it starts 0.2 ms before the first sample that rises above −60 dB below the peak. This is really needed: REW, without a window, exports with the peak one second after the start, and that would be a second of delay.</li>
     <li><b>It evens out its level</b> with the others, as above.</li>
     <li><b>It resamples it</b> to the project’s rate if it arrives at another, with the same response up to 18 kHz —within a tenth of a decibel where the IR sounds—.</li>
     <li><b>Mono or stereo</b>: a one-channel IR sounds the same on both; a two-channel one —two mics, or two positions— gives each channel its own, and that is what opens up the amp, which is mono, into stereo.</li>
   </ul>
   <p>It is <b>saved with the project</b>, like any audio file. <b>Presets do not carry it</b>: loading one with SOURCE on OWN leaves the instance’s own IR as it was. The same goes for the second IR’s.</p>
   <h3>The IR folder</h3>
   <p>If you keep your IRs in a folder —those of a pack, those you measure with REW—, choose it once with <b>Load IR… ▸ IR folder…</b> and DAWning remembers it. Its WAV and AIFF files appear in the dropdown, after the factory ones: the top-level ones in the <b>My folder</b> group, and one group per subfolder, down to three levels. With SOURCE on OWN, your IR’s name is also a dropdown with the folder: you go from one to another without going back to FACTORY. So that the dropdown does not go on forever, the first 400 get in.</p>
   <p>Choosing one <b>copies it into the project</b>, like any audio file, and leaves it as OWN: the project does not depend on the folder, which is only where you choose from. If it was already in the project —same name and same size—, it is not copied again. The folder belongs to <b>this computer and this browser</b>, not to the project: opened elsewhere, the project sounds the same —its IRs are inside— and the folder is the one there. Chrome asks again for permission to read it in each session, and the dropdown and the menu offer <b>Reopen the IR folder</b>. Safari and Firefox cannot choose folders, and the menu says so.</p>
   <h3>The second IR</h3>
   <p>The <b>SECOND IR</b> section blends another IR with the CABINET’s: two mics on the same speaker, or two cabinets. Off —as it comes— nothing of it is built and Vamp sounds with one; on, it has the same as the CABINET —the <b>SOURCE</b>, factory or yours, <b>Load IR…</b> and its <b>Length</b>— and three controls to put them together:</p>
   <ul>
     <li><b>A/B</b> shares between the two at constant power: <b>100/0</b> is only the CABINET’s, <b>0/100</b> only the second, and in the middle, <b>50/50</b>, each one sounds 3 dB lower. The IRs are equally loud already, and what the sum gains by the two being alike —two mics on the same speaker add almost in phase— is taken off: Vamp measures the sum with pink noise, like each IR’s level, and lowers what is left over, so moving A/B does not change the volume (factory 16 and 19 in the middle, they come down 2.8 dB). It only lowers: with B POLARITY inverted, what cancels sounds quieter. With B DELAY automated, the sum is worked out with the knob’s value.</li>
     <li><b>Delay B</b> (0 to 2 ms) delays the second by fractions of a sample: what separates two mics at different distances from the cone —a millisecond is 34 cm—. Blended, it makes a comb; turning it, you look for the two in phase, or for the comb on purpose. At half a sample it loses a little top —half a decibel at 5 kHz—; at a whole sample, or at zero, it is exact.</li>
     <li><b>Polarity B</b> turns the second upside down. Two mics out of phase cancel in the lows: of NORMAL and INVERTED, keep the one that sounds fuller.</li>
   </ul>
   <p>Out of the box the second is <b>19 · Pesto Paladin</b>: the same Greenback as 16, with an e606 next to the SM57. The CABINET’s <b>High pass</b> and <b>Low pass</b> come after both, and its display draws the sum as it sounds, with its share, its delay and its polarity. Changing IR in either fades the same way, over 30 ms.</p>
   <h3>Making an IR with REW</h3>
   <p><b>REW</b> —<b>Room EQ Wizard</b>, by John Mulcahy— is free, for Mac, Windows and Linux, at <a href="https://www.roomeqwizard.com/" target="_blank" rel="noopener">roomeqwizard.com</a>. It measures with a sine sweep and deconvolves it, which is exactly what a cabinet IR needs, and exports it as WAV.</p>
   <ol>
     <li><b>The chain</b>: an output of your interface → a <b>clean power amp</b> —solid state, or an amp’s return input— → the <b>cabinet</b> → the <b>mic</b> → its preamp → an input of the interface. <b>Never</b> a line output straight into a speaker, nor an amp’s speaker output into the interface without a load box.</li>
     <li>In REW’s preferences, the soundcard: your interface, at 48 kHz.</li>
     <li><b>Measure</b>: <b>Start Freq</b> 20 Hz, <b>End Freq</b> 20,000 Hz, <b>Length</b> 256k —the default—, the <b>Level</b> starting low —the default is −12 dBFS— and <b>Check Levels</b>, which plays a few seconds of pink noise and warns if the input is too low or clipping. Then <b>Start</b>. <b>Repetitions</b> averages several sweeps, to lower the noise.</li>
     <li>With the IR windows (<b>IR Windows</b>), the left one short and the right one 200 to 500 ms, or more if you want the room.</li>
     <li>Menu <b>File ▸ Export ▸ Export impulse response as WAV</b>: at 48 kHz, in 24 bits or Float, with <b>Normalise</b> and applying the window. If you do not apply it, Vamp trims the front anyway.</li>
     <li>In Vamp, <b>Load IR…</b>, or drop the WAV on the CABINET.</li>
   </ol>
   <p>Without leaving DAWning, <b>ExtInsert</b> does the same: <b>CAPTURE IR</b> plays the sweep through an interface output and records what comes back through an input, with the same method, and leaves it in the project ready for the CABINET (see <b>ExtInsert</b>). REW does more —it calibrates the mic, analyses what it measured, averages positions around the room—; for a cabinet IR, either will do.</p>
   <p>The same works for the response of a <b>whole amp at a clean setting</b>, with its cabinet and mic, on CABINET ONLY: it will be its EQ, not its distortion. And <b>Darwin’s Cat</b>’s IR editor —where the factory ones come from— can trim, make mono or filter an IR before loading it, although Vamp already does what is needed.</p>
   <h3>Mix and output</h3>
   <p><b>Mix</b> balances the cabinet against the <b>input as it is</b>, in stereo and delayed as much as the amp: at 0 % exactly what goes in comes out. <b>Output</b> is the level of everything, at the end.</p>
   <div class="gnota">Vamp <b>delays</b> the signal by 36 samples —0.75 ms at 48 kHz—: the amp runs oversampled ×4 so as not to alias, and with CABINET ONLY the input goes through a line with the same delay. It is fixed, and latency compensation accounts for it. The cabinet adds nothing.</div>
   <div class="gnota">Measured while exporting, the default costs around <b>9 %</b> of a core per instance, and the amp is nearly all of it: with CABINET ONLY, under 3 %. The second IR, when on, adds about 1 %. Inside, everything is mono up to the cabinet: a stereo input is summed to mono.</div>`,
    notas: vampNotas(true) },

  'fx-eqdyn': { t: 'EQDyn', busca: 'dynamic eq multiband compressor crossover linkwitz riley allpass de-esser threshold ratio band range bell shelf curve response display',
   h:`<p><b>Two devices in one</b>, and not to save room: a dynamic EQ and a multiband compressor share everything that costs anything —four bands with their own threshold, ratio, attack and release— and differ only in <b>where</b> the resulting gain is applied.</p>
   <h3>DYNAMIC: four filters that move on their own</h3>
   <p>Each band is a <b>bell</b> —or a shelf, on the first and the last— whose gain does not sit still: it moves with the level <b>of that same band</b>. The control that decides it is <b>RANGE</b>, and it is the one to understand: it says <b>how far</b> the band can move and <b>in which direction</b>.</p>
   <ul>
     <li><b>Negative range</b> — the band <b>cuts</b> when things get loud. This is the de-esser, the bus that muddies up only in the choruses, the snare that hits too hard at 3 kHz twice a bar.</li>
     <li><b>Positive range</b> — the band <b>lifts</b> when things get loud. Upward dynamics: give a voice its body back only when it really sings, and leave it alone when it whispers.</li>
   </ul>
   <p>The movement is <b>whatever goes over the THRESHOLD divided by the RATIO</b>, and never more than the range. With range at zero the band does nothing, whatever the other controls say.</p>
   <div class="gnota"><b>Below the threshold, EQDyn does not touch the signal, not even in the last bit.</b> That is not a figure of speech: with the gain effectively at zero <b>no filter is built at all</b> and the sample comes out as it went in. A 0 dB bell is not quite flat in single precision, and «almost transparent» in a device that will live on a bus is not transparent. Measured: <b>exactly zero</b> difference over a second of signal.</div>
   <h3>MULTIBAND: three crossovers and a compressor in each piece</h3>
   <p>The signal is <b>split into four</b> with <b>fourth-order Linkwitz-Riley</b> crossovers, each piece gets a full compressor, and then they are summed again. This is the tool for body: squeeze the low end without touching the top, hold a whole drum bus with one device.</p>
   <p>The three crossovers are the frequencies of bands 2, 3 and 4. If they cross over each other —the upper one below the lower one— they push apart by 5 % on their own: two crossed crossovers are not an odd setting, they are a band of negative width.</p>
   <div class="gnota"><b>The allpasses are not decoration.</b> A tree of three crossovers leaves every band with a different phase —the bottom one has been through one crossover and the top one through three— and summing them opens notches of several decibels right at the crossings. Band 1 also goes through the allpass of crossovers 2 and 3, and band 2 through the one at crossover 3. Measured with ratio 1 on all four bands, tone by tone: <b>0.000 dB</b> of deviation across seventeen frequencies between 30 Hz and 17 kHz. And the <b>dry</b> signal of the MIX goes through the allpasses of all three crossovers: it arrives in phase with the processed one and the sum stays flat at any mix, where without them the two would cancel at the crossings.</div>
   <div class="gnota">Flat in <b>magnitude</b>, not in phase, and there is no fixing that: a multiband delays the low end relative to the top. That is what really makes it expensive on a master, and it is why DYNAMIC mode —which splits nothing— is usually the right answer when the problem is one zone rather than the overall weight.</div>
   <h3>Frequency means two things</h3>
   <p>It is the one thing about this device you have to learn. In <b>DYNAMIC</b> the frequency is the <b>centre</b> of the band; in <b>MULTIBAND</b> it is <b>where the band begins</b>. The first band begins at zero, so there its frequency does nothing and the panel leaves it out — as it leaves out WIDTH, because a Linkwitz-Riley does not have one.</p>
   <h3>One band at a time</h3>
   <p>Four bands of nine controls make thirty-six knobs, and a DAWning panel <b>fits on screen or it is badly designed</b>. That is why it shows one band at a time, in three sections side by side:</p>
   <ul>
     <li><b>BAND</b> — at the top, the mode button and the band-number one, <b>1</b> to <b>4</b>, which picks the band you edit; in DYNAMIC, bands 1 and 4 add the <b>BELL</b> or <b>SHELF</b> one. Below, that band's knobs: <b>FREQUENCY</b>, <b>WIDTH</b> and <b>RANGE</b> in DYNAMIC; <b>CUTOFF</b> and <b>LEVEL</b> in MULTIBAND, where band 1 is left with LEVEL alone. At the foot, the <b>curve</b>.</li>
     <li><b>DYNAMIC</b>, called <b>COMPRESSOR</b> in MULTIBAND — the band's <b>ON</b> or <b>OFF</b> button, <b>THRESHOLD</b>, <b>RATIO</b>, <b>ATTACK</b> and <b>RELEASE</b>, with the meter beside them.</li>
     <li><b>OUTPUT</b> — <b>MIX</b> and <b>LEVEL</b> of the whole device, and the button for the <b>spectrum</b> behind the curve: <b>POST</b>, what comes out; <b>PRE</b>, what goes in; or <b>NO SPECTRUM</b>. It is the same analyser as EQFour's, from −90 to 0 dBFS, with its two views: <b>DETAIL</b> and <b>1/12 OCT</b>, on the button in the corner of the curve.</li>
   </ul>
   <p><b>All four bands are always working</b>, whichever one is on screen: the selector switches nothing on or off.</p>
   <p>The <b>meter</b> shows all four at once: how far each one is moving right now, in a column that drops from zero to 18 dB, marked every 6. Each column is in its band's colour, with its number at the top; the one being edited is framed in the ink colour and the switched-off ones are struck through; underneath it says what it is measuring, movement in DYNAMIC and compression in MULTIBAND. It is the only way to tell «nothing is going over the threshold» from «the range is at zero», which sound the same: like nothing.</p>
   <p>It is also the <b>selector</b>: click a column and you are editing that band. The band-number button does the same thing one step at a time — it is the keyboard route, because a canvas does not enter the tab order.</p>
   <p>The <b>curve</b> shows what the meter does not: <b>where</b> each band acts and <b>how</b> it dips or rises. It is the response of the whole device, from 20 Hz to 20 kHz and ±18 dB, computed with the same filters you hear —MIX and LEVEL included— and it has two traces:</p>
   <ul>
     <li><b>The faint one</b> — the curve <b>at rest</b>, the one the controls give without dynamics. In DYNAMIC it is the zero line, because below the threshold there is no filter at all; in MULTIBAND, the LEVEL of each band.</li>
     <li><b>The thick one, in the ink colour</b> — the curve <b>that is sounding</b>, with each band's movement applied. What lies between the two, shaded, is what the dynamics are taking away or adding.</li>
   </ul>
   <p>With no signal, or with playback stopped, the two coincide: each band returns to zero with its RELEASE. Each band has its own <b>colour</b>, the same as in EQFour and the Stripe, and its dot on the curve —larger for the one being edited, hollow when it is off—. Behind it goes the curve of the band on its own: in DYNAMIC, dashed, how far it can go —the RANGE— and, filled, what it is moving now, with a vertical line at its dot; in MULTIBAND, its slice with its LEVEL, and three dotted lines mark the crossovers.</p>
   <div class="gnota">The detector hears the <b>sum of both channels</b>, not each one separately. Compressing the channels apart shifts the stereo image, which is exactly what you do not want from a bus. It is the same decision <b>Compress</b> took.</div>
   <div class="gnota">In MULTIBAND, switching a band off <b>does not mute it</b>: it lets it through as it is, uncompressed. Muting a band of a multiband is not a bypass, it is a filter, and it would be another thing entirely — the sum would stop being flat.</div>`,
    notas: {
     modo: 'DYNAMIC moves the gain of four filters with the level of their own band. MULTIBAND splits the signal into four, compresses each piece and sums them.',
     banda: 'Which band you are editing. You can also pick it by clicking its column in the meter. It does not touch the sound: all four are always working, whichever one is on screen.',
     mix: 'How much of the processed signal comes out. At zero the signal passes untouched, bit for bit.',
     out: 'Output level of the whole device.',
     spec: 'Which spectrum is drawn behind the curve: POST, what comes out; PRE, what goes in; NO SPECTRUM, just the curve. Display only: it does not touch the sound.',
     tipo1: 'Bell or shelf. Only bands 1 and 4 can be a shelf: a shelf in the middle of the spectrum is nothing at all.',
     f1: 'In DYNAMIC, the centre of band 1. In MULTIBAND it does nothing —the first band begins at zero— and the panel leaves it out.',
     q1: 'Width of band 1 as a bell. In MULTIBAND it does not exist: the crossover is a fixed Linkwitz-Riley.',
     g1: 'In DYNAMIC this is the RANGE: how far band 1 can move and in which direction. Negative cuts when things get loud; positive lifts. In MULTIBAND it is the band level after it has been squeezed.',
     on1: 'Engages the dynamics on band 1. In MULTIBAND, switching it off does NOT mute the band: it lets it through as it is.',
     th1: 'The level at which band 1 starts to move.',
     rat1: 'How much of what goes over the threshold turns into movement, on band 1.',
     atk1: 'How long band 1 takes to react.',
     rel1: 'How long band 1 takes to come back.',
     tipo2: 'Bell or shelf. Only bands 1 and 4 can be a shelf: a shelf in the middle of the spectrum is nothing at all.',
     f2: 'In DYNAMIC, the centre of band 2. In MULTIBAND, where it BEGINS: the crossover with the band below.',
     q2: 'Width of band 2 as a bell. In MULTIBAND it does not exist: the crossover is a fixed Linkwitz-Riley.',
     g2: 'In DYNAMIC this is the RANGE: how far band 2 can move and in which direction. Negative cuts when things get loud; positive lifts. In MULTIBAND it is the band level after it has been squeezed.',
     on2: 'Engages the dynamics on band 2. In MULTIBAND, switching it off does NOT mute the band: it lets it through as it is.',
     th2: 'The level at which band 2 starts to move.',
     rat2: 'How much of what goes over the threshold turns into movement, on band 2.',
     atk2: 'How long band 2 takes to react.',
     rel2: 'How long band 2 takes to come back.',
     tipo3: 'Bell or shelf. Only bands 1 and 4 can be a shelf: a shelf in the middle of the spectrum is nothing at all.',
     f3: 'In DYNAMIC, the centre of band 3. In MULTIBAND, where it BEGINS: the crossover with the band below.',
     q3: 'Width of band 3 as a bell. In MULTIBAND it does not exist: the crossover is a fixed Linkwitz-Riley.',
     g3: 'In DYNAMIC this is the RANGE: how far band 3 can move and in which direction. Negative cuts when things get loud; positive lifts. In MULTIBAND it is the band level after it has been squeezed.',
     on3: 'Engages the dynamics on band 3. In MULTIBAND, switching it off does NOT mute the band: it lets it through as it is.',
     th3: 'The level at which band 3 starts to move.',
     rat3: 'How much of what goes over the threshold turns into movement, on band 3.',
     atk3: 'How long band 3 takes to react.',
     rel3: 'How long band 3 takes to come back.',
     tipo4: 'Bell or shelf. Only bands 1 and 4 can be a shelf: a shelf in the middle of the spectrum is nothing at all.',
     f4: 'In DYNAMIC, the centre of band 4. In MULTIBAND, where it BEGINS: the crossover with the band below.',
     q4: 'Width of band 4 as a bell. In MULTIBAND it does not exist: the crossover is a fixed Linkwitz-Riley.',
     g4: 'In DYNAMIC this is the RANGE: how far band 4 can move and in which direction. Negative cuts when things get loud; positive lifts. In MULTIBAND it is the band level after it has been squeezed.',
     on4: 'Engages the dynamics on band 4. In MULTIBAND, switching it off does NOT mute the band: it lets it through as it is.',
     th4: 'The level at which band 4 starts to move.',
     rat4: 'How much of what goes over the threshold turns into movement, on band 4.',
     atk4: 'How long band 4 takes to react.',
     rel4: 'How long band 4 takes to come back.'
    } },

  'fx-filter': { t: 'Filtr', busca: 'filter low pass high band notch resonance sweep',
    h: `<p>A standalone filter with four types and five models. It serves both to clean up and for sweeps: the cutoff is a natural automation destination.</p>
   <h3>The five models</h3>
   <p><b>MODEL</b> is the section's first button and it decides what the filter is made of. They are the same five <b>Modulor</b> and <b>Raids</b> carry, with the same controls, so you move between them by ear.</p>
   <ul>
     <li><b>CLEAN</b> — the one that comes selected: two poles, saturating nowhere, and the only one with the <b>notch</b>.</li>
     <li><b>MOOG</b> — a four-pole transistor ladder with one saturation at the loop's input. It rounds and fattens; it also gives high pass and band pass by mixing the taps of its four stages.</li>
     <li><b>303</b> — a <b>diode</b> ladder, saturating at every stage. It is a <b>low pass and nothing else</b>, like the machine it imitates, so its type button stays on <b>LOW PASS</b>.</li>
     <li><b>MS-20</b> — the Korg 35: two poles with the feedback adding and the saturation inside the loop. It rises to a peak without losing bass and, right at the top, takes off and screams; its band pass is its two sections in series.</li>
     <li><b>SEM</b> — a two-pole state variable that damps itself more the louder it goes. The roundest of the four.</li>
   </ul>
   <p>The button beside it is the <b>TYPE</b>: <b>LOW PASS</b>, <b>HIGH PASS</b>, <b>BAND PASS</b> and <b>NOTCH</b>, and it only offers the ones the selected model has.</p>
   <p>If a project carries a response the selected model does not have, what sounds is the <b>low pass</b>, the only one all five have — and the button shows it, so that it never says one thing while another is sounding.</p>
   <p><b>DRIVE</b> is how hard the signal is pushed against that non-linearity. On CLEAN there is none and the control does nothing —measured: the same sample, bit for bit, with the control at zero and at full—; on the other four it brings in odd harmonics and flattens the peaks.</p>
   <div class="gnota">What really separates the four analogue models from CLEAN is not the curve, it is that the <b>resonance depends on level</b>: on CLEAN the peak is the same whatever you feed it, and on the other four it rises the quieter the signal is, because the loop goes through a saturation. Measured with resonance at 85 %, with the source 48 dB lower the peak rises 21 dB on the MOOG, 19 on the 303, 23 on the MS-20 and 27 on the SEM. All of them <b>take off</b> right at the top —the MOOG from 92 %, the MS-20 from 91 % and the 303 from 94 %— except the SEM, which never does.</div>
   <div class="gnota">The five do not cost the same: the <b>303's diode ladder</b> uses about four times what CLEAN does, because it saturates at every stage on every sample, and moving the cutoff —with the follower or with automation— costs a little more on all of them. None of this shows on one track; on twenty Filtrs with the 303 selected and the follower sweeping, it does.</div>
   <h3>The envelope follower</h3>
   <p>The <b>FOLLOWER</b> section moves the cutoff with how LOUD the incoming signal is: a peak detector with its own <b>Attack</b> and <b>Decay</b>, and an <b>Amount</b> control saying how far it moves. It is the auto-wah of always — with <b>Amount</b> positive the filter opens on every hit and closes as it dies away; negative, the other way round.</p>
   <p>The amount is in <b>cents</b> and not in hertz because a sweep is heard in octaves: 1200 cents are one octave wherever the cutoff sits. In hertz, the same control would sweep enormously up top and imperceptibly down below. It reaches <b>±12000</b>, ten octaves, which is exactly the travel of the Frequency control: the follower can open it all the way from wherever it starts.</p>
   <h3>The external trigger</h3>
   <p>The section's drop-down chooses <b>which track moves the filter</b>. With <b>INTERNAL</b> it is moved by the signal here, which is the ordinary auto-wah; with a track chosen, what opens and closes the filter is <i>that</i> signal while what gets filtered is still the one here. A kick opening a pad, a vocal opening the backing.</p>
   <p>The trigger is taken <b>before the fader</b> of the source track, just like Compress's sidechain, so raising or lowering the kick's volume does not change the sweep. Muting it does switch it off: with no signal on the trigger, the follower closes.</p>
   <p>The envelope is computed <b>on the audio thread</b> and connected to the cutoff as a signal, not as a control someone moves: the sweep goes sample by sample and not at the speed the screen repaints. With <b>Amount</b> at zero the follower moves nothing and the filter stays where its controls say.</p>
   <div class="gnota">The detector looks at the <b>maximum of the two channels</b> and not at their sum: a signal with its channels out of phase cancels when summed, and the follower would have sat still in front of something audible.</div>`,
    notas: {
      mod: 'What the filter is made of: CLEAN —the default—, MOOG, 303, MS-20 or SEM. The controls are the same in all five, so you move between them by ear.',
      type: 'LOW PASS lets the low end through · HIGH PASS the top · BAND PASS only the zone around the cutoff · NOTCH removes exactly that zone. Each model offers only the ones it has: the notch is CLEAN\u2019s and the 303 is a low pass and nothing else.',
      freq: 'Cutoff frequency. With the follower in use, the starting point it moves from.',
      q: 'Resonance: boosts the signal right at the cutoff. On MOOG and 303 the filter whistles on its own at the top of the range, and stays there whatever the Drive.',
      env: 'How far the envelope moves the cutoff, in cents: ±12000 is ten octaves. At zero the follower does nothing. Negative closes the filter with the signal instead of opening it.',
      atk: 'How long the follower takes to react to a hit. Short bites the transient; long lets the attack through and rises afterwards.',
      rel: 'How long it takes to come back when the signal drops. Short gives the nervous effect; long leaves it open between hits.',
      drv: 'How hard the signal is pushed against the model\u2019s non-linearity: it brings in odd harmonics and flattens the peaks. It does nothing on CLEAN, which saturates nowhere.',
      out: 'Level at the device’s output, from −24 to +12 dB. At 0 dB it changes nothing.'
    } },

